import type { Feature, FeatureCollection } from 'geojson'
import type { ExpressionSpecification, GeoJSONSource, Map } from 'maplibre-gl'
import { formatRain, formatSnow, formatTime, formatWind } from '../../lib/format'
import { splitLine } from '../../lib/geo'
import { RISK, RISK_LEVELS, riskWithCause } from '../../lib/risk'
import type { Checkpoint, HeatmapLayer, LonLat, RouteOption, TripPlan } from '../../types'
import { drawTruckIcon, TRUCK_ICON } from './truckIcon'

export const HEATMAP = 'weather-heatmap'
export const ROUTES = 'routes'
export const ROUTES_HIT = 'routes-hit'
export const CHECKPOINTS = 'checkpoints'
export const TRUCK = 'truck'

const ROUTES_SELECTED = 'routes-selected'
const ROUTES_CASING = 'routes-casing'
const ETAS = 'checkpoint-etas'
const ETA_PADDING: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 5, 26, 7, 14, 9, 4]
const RESERVED = 'reserved-labels'

/** Denser checkpoints get smaller dots, so they never merge into a band. */
const DOT_SCALE = { 10: 0.6, 25: 1, 50: 1.2 }

export const collection = (features: Feature[] = []): FeatureCollection => ({ type: 'FeatureCollection', features })

const riskColor = [
  'match', ['get', 'level'], ...RISK_LEVELS.flatMap((level) => [level, RISK[level].color]), '#888888',
] as unknown as ExpressionSpecification

const ENGLISH_NAME: ExpressionSpecification = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]
const TOWN_LAYERS = ['place_city_large', 'place_city', 'place_town', 'place_village']

/** Hides the map's own name of the trip's cities ("Dallas, TX"), which our labels already show. */
export function hideTownNames(map: Map, places: string[]) {
  const towns = places.map((place) => place.split(',')[0])
  for (const layer of TOWN_LAYERS) {
    if (map.getLayer(layer)) map.setLayoutProperty(layer, 'text-field', ['case', ['in', ENGLISH_NAME, ['literal', towns]], '', ENGLISH_NAME])
  }
}

/** The base style is very dim. Lighter names keep the map readable under the weather. */
function brightenBaseMap(map: Map) {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== 'symbol') continue
    // The style also writes names in local scripts, such as Osage in Oklahoma, that its fonts lack.
    if (JSON.stringify(layer.layout?.['text-field'] ?? '').includes('name:nonlatin')) {
      map.setLayoutProperty(layer.id, 'text-field', ENGLISH_NAME)
    }
    if (!layer.id.startsWith('place_')) continue
    if (layer.id.startsWith('place_country')) {
      map.setLayoutProperty(layer.id, 'visibility', 'none')
      continue
    }
    map.setPaintProperty(layer.id, 'text-color', layer.id === 'place_state' ? '#7d8fa1' : '#aebccb')
    map.setPaintProperty(layer.id, 'text-halo-color', '#0b1118')
    map.setPaintProperty(layer.id, 'text-halo-width', 1.5)
  }
}

export function addTripLayers(map: Map) {
  brightenBaseMap(map)
  for (const id of [ROUTES, CHECKPOINTS, TRUCK, RESERVED]) map.addSource(id, { type: 'geojson', data: collection() })

  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({
    id: ROUTES, type: 'line', source: ROUTES, layout: { 'line-join': 'round' },
    paint: { 'line-color': riskColor, 'line-width': 3, 'line-opacity': 0.6 },
  })
  map.addLayer({ id: ROUTES_CASING, type: 'line', source: ROUTES, layout: round, paint: { 'line-color': '#4da3ff', 'line-width': 11 } })
  map.addLayer({
    id: ROUTES_SELECTED, type: 'line', source: ROUTES, layout: { 'line-join': 'round' },
    paint: { 'line-color': riskColor, 'line-width': 5 },
  })
  // Invisible and wide, so thin lines are easy to tap.
  map.addLayer({ id: ROUTES_HIT, type: 'line', source: ROUTES, layout: round, paint: { 'line-width': 24, 'line-opacity': 0 } })
  map.addLayer({
    id: CHECKPOINTS, type: 'circle', source: CHECKPOINTS,
    paint: { 'circle-color': riskColor, 'circle-stroke-color': '#0b1118' },
  })
  map.addLayer({
    id: ETAS, type: 'symbol', source: CHECKPOINTS,
    layout: {
      'text-field': ['get', 'eta'], 'text-font': ['Noto Sans Regular'], 'text-size': 13,
      'text-anchor': ['get', 'anchor'], 'text-offset': ['get', 'offset'],
      // Worst weather is labeled first; more times appear while zooming in.
      'symbol-sort-key': ['-', 0, ['get', 'level']],
      'text-padding': ETA_PADDING,
    },
    paint: { 'text-color': '#ffffff', 'text-halo-color': '#0b1118', 'text-halo-width': 2.5 },
  })
  // Transparent copies of the HTML labels. MapLibre then keeps its own text from running under them.
  map.addLayer({
    id: RESERVED, type: 'symbol', source: RESERVED,
    layout: {
      'text-field': ['get', 'text'], 'text-font': ['Noto Sans Regular'], 'text-size': 15,
      'text-anchor': ['get', 'anchor'], 'text-offset': ['get', 'offset'],
      'text-allow-overlap': true, 'text-padding': 8, 'text-max-width': 40,
    },
    paint: { 'text-opacity': 0 },
  })
  const { image, pixelRatio } = drawTruckIcon()
  map.addImage(TRUCK_ICON, image, { pixelRatio })
  map.addLayer({
    id: TRUCK, type: 'symbol', source: TRUCK,
    layout: {
      'icon-image': TRUCK_ICON, 'icon-rotate': ['get', 'heading'], 'icon-rotation-alignment': 'map',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.65, 6, 0.75, 10, 1.1],
      // The cab marks the position, so the trailer never covers the road ahead.
      'icon-offset': [0, 10],
      'icon-allow-overlap': true, 'icon-ignore-placement': true,
    },
  })
}

/** Puts the time beside the road, whatever direction the road runs. */
function labelPlacement(before: Checkpoint, after: Checkpoint) {
  const dx = (after.lon - before.lon) * Math.cos((after.lat * Math.PI) / 180)
  const dy = after.lat - before.lat
  const steepness = Math.abs(dy) / (Math.abs(dx) || 1e-9)
  if (steepness > 2.4) return { anchor: 'left', offset: [0.9, 0] }
  if (steepness < 0.4) return { anchor: 'bottom', offset: [0, -0.8] }
  return dx * dy < 0 ? { anchor: 'bottom-left', offset: [0.5, -0.4] } : { anchor: 'top-left', offset: [0.5, 0.4] }
}

/** The road cut halfway between checkpoints wherever the risk level changes. */
function riskSegments({ id, geometry, distanceMiles, checkpoints }: RouteOption): Feature[] {
  const levels = [checkpoints[0].level]
  const cuts: number[] = []
  for (let i = 1; i < checkpoints.length; i++) {
    if (checkpoints[i].level === checkpoints[i - 1].level) continue
    cuts.push((checkpoints[i].mile + checkpoints[i - 1].mile) / 2 / distanceMiles)
    levels.push(checkpoints[i].level)
  }
  return splitLine(geometry, cuts).map((coordinates, i) => ({
    type: 'Feature', properties: { routeId: id, level: levels[i] }, geometry: { type: 'LineString', coordinates },
  }))
}

export function setTripData(map: Map, plan: TripPlan) {
  map.getSource<GeoJSONSource>(ROUTES)?.setData(collection(plan.routes.flatMap(riskSegments)))
  map.getSource<GeoJSONSource>(CHECKPOINTS)?.setData(collection(plan.routes.flatMap((route) =>
    route.checkpoints.map((c, index, all): Feature => {
      const last = all.length - 1
      // Departure and arrival times are shown with the city names.
      const eta = index === 0 || index === last ? '' : formatTime(c.eta, c.timeZone)
      const withEta = (value: string) => eta && `${eta}\n${value}`
      return {
        type: 'Feature',
        properties: {
          routeId: route.id, index, level: c.level,
          eta, risk: withEta(riskWithCause(c, plan.request.loadLb)), wind: withEta(formatWind(c.windMph)), rain: withEta(formatRain(c.rainInHr)), snow: withEta(formatSnow(c.snowInHr)),
          ...labelPlacement(all[Math.max(0, index - 1)], all[Math.min(last, index + 1)]),
        },
        geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
      }
    }))))
}

/** Writes the risk, wind, rain or snow at the truck's arrival under each time, to match the heatmap shown. */
export function labelCheckpoints(map: Map, layer: HeatmapLayer) {
  const hasValues = layer !== 'off'
  map.setLayoutProperty(ETAS, 'text-field', ['get', hasValues ? layer : 'eta'])
  map.setLayoutProperty(ETAS, 'text-padding', hasValues ? 3 : ETA_PADDING)
  // Values try every side of their checkpoint, so the worst ones find room next to the route names.
  map.setLayoutProperty(ETAS, 'text-max-width', hasValues ? 24 : 10)
  map.setLayoutProperty(ETAS, 'text-variable-anchor', hasValues ? ['bottom', 'top', 'bottom-right', 'top-right', 'bottom-left', 'top-left'] : undefined)
  map.setLayoutProperty(ETAS, 'text-radial-offset', hasValues ? 0.9 : undefined)
}

export function clearTripData(map: Map) {
  for (const id of [ROUTES, CHECKPOINTS, TRUCK, RESERVED]) map.getSource<GeoJSONSource>(id)?.setData(collection())
}

export interface ReservedLabel {
  at: LonLat
  text: string
  anchor: 'left' | 'right' | 'top' | 'bottom' | 'center'
}

/** Keeps checkpoint times from showing under the truck at the departure and the arrival. */
export const CITY_SPOT = 'MMM\nMMM\nMMM'

const RESERVED_OFFSET = { left: [1.6, 0], right: [-1.6, 0], top: [0, 2.7], bottom: [0, -2.7], center: [0, 0] }

export function reserveLabels(map: Map, labels: ReservedLabel[]) {
  map.getSource<GeoJSONSource>(RESERVED)?.setData(collection(labels.map(({ at, text, anchor }) => ({
    type: 'Feature', properties: { text, anchor, offset: RESERVED_OFFSET[anchor] }, geometry: { type: 'Point', coordinates: at },
  }))))
}

export function highlightRoute(map: Map, id: string, intervalMiles: keyof typeof DOT_SCALE) {
  const selected: ExpressionSpecification = ['==', ['get', 'routeId'], id]
  const scale = DOT_SCALE[intervalMiles]
  map.setFilter(ROUTES, ['!=', ['get', 'routeId'], id])
  for (const layer of [ROUTES_CASING, ROUTES_SELECTED, ETAS]) map.setFilter(layer, selected)
  map.setLayoutProperty(CHECKPOINTS, 'circle-sort-key', ['case', selected, 1, 0])
  map.setPaintProperty(CHECKPOINTS, 'circle-stroke-width', ['case', selected, 1.5, 1])
  map.setPaintProperty(CHECKPOINTS, 'circle-radius', [
    'interpolate', ['linear'], ['zoom'],
    5, ['case', selected, 4.5 * scale, 2.5 * scale],
    9, ['case', selected, 9, 6],
  ])
}
