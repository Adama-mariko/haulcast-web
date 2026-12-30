import 'maplibre-gl/dist/maplibre-gl.css'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { Map, NavigationControl, setWorkerUrl, type CanvasSource, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ForecastClock } from '../../lib/forecastClock'
import { formatDuration, formatTime, formatWeather } from '../../lib/format'
import { boundsOf, createLineLocator, headingAt, labelSpots } from '../../lib/geo'
import { createHeatmapRaster } from '../../lib/heatmapRaster'
import { truckAt } from '../../lib/truck'
import type { CorridorForecast, HeatmapLayer, LonLat, RouteOption, TripPlan } from '../../types'
import { RiskChip } from '../RiskChip'
import { addTripLayers, CHECKPOINTS, CITY_SPOT, clearTripData, collection, HEATMAP, hideTownNames, highlightRoute, labelCheckpoints, reserveLabels, ROUTES_HIT, setTripData, TRUCK } from './layers'
import { MapMarker } from './MapMarker'

setWorkerUrl(workerUrl)

const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark'
const LOWER_48: [[number, number], [number, number]] = [[-124.8, 24.5], [-66.9, 49.4]]

function describe({ id, durationSeconds, milesByLevel }: RouteOption) {
  const worst = milesByLevel[5] > 0 ? ', No Travel' : milesByLevel[4] > 0 ? ', Severe' : ''
  return `${id}: ${formatDuration(durationSeconds)}${worst}`
}

/** The plan panel and its margins, on desktop. */
const PANEL_WIDTH = 444
const DOCK_MARGIN = 32
/** A city label with its gap to the route. */
const LABEL_HEIGHT = 95

/** Room for the panels and city labels. A small window keeps only what the labels need, so the trip stays large. */
function desktopPadding({ clientWidth, clientHeight }: HTMLElement, dockHeight: number) {
  const side = Math.min(120, (clientWidth - PANEL_WIDTH) * 0.12)
  return {
    left: PANEL_WIDTH + side, right: side,
    top: Math.max(LABEL_HEIGHT, Math.min(135, clientHeight * 0.15)), bottom: dockHeight + DOCK_MARGIN + LABEL_HEIGHT + 20,
  }
}

/** Folds the map credits behind their button, as MapLibre does when the map is dragged. */
function foldCredits(map: Map) {
  const credits = map.getContainer().querySelector('.maplibregl-ctrl-attrib')
  credits?.classList.remove('maplibregl-compact-show')
  credits?.removeAttribute('open')
}

function fitTrip(map: Map, bounds: [LonLat, LonLat], hasOverlays: boolean, dockHeight: number) {
  // On a phone the map is a short strip until the results open; the resize that follows fits the trip.
  if (!hasOverlays && map.getCanvas().clientHeight < 280) return
  if (!hasOverlays) foldCredits(map)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  map.fitBounds(bounds, {
    padding: hasOverlays ? desktopPadding(map.getCanvas(), dockHeight) : { left: 45, right: 45, top: 135, bottom: 78 },
    duration: reduceMotion ? 0 : 900,
  })
}

interface Props {
  plan: TripPlan | null
  forecast: CorridorForecast | null
  selectedId: string | null
  layer: HeatmapLayer
  clock: ForecastClock
  /** True when panels float over the map, so the trip must fit beside them. */
  hasOverlays: boolean
  /** Height of the forecast dock, or 0 while it is closed. */
  dockHeight: number
  /** Grows with each search, which frames the map again. */
  searchCount: number
  onSelectRoute: (id: string) => void
}

export default function MapView({ plan, forecast, selectedId, layer, clock, hasOverlays, dockHeight, searchCount, onSelectRoute }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<Map | null>(null)
  const [active, setActive] = useState<{ plan: TripPlan; routeId: string; index: number } | null>(null)
  const fittedTrip = useRef('')
  const route = plan?.routes.find((r) => r.id === selectedId) ?? null

  useEffect(() => {
    const instance = new Map({
      container: container.current!, style: STYLE_URL, bounds: LOWER_48,
      dragRotate: false, pitchWithRotate: false, attributionControl: {
        compact: true,
        customAttribution: [
          '<a href="https://open-meteo.com/">Open-Meteo</a>',
          '<a href="https://project-osrm.org/">OSRM</a>',
          '<a href="https://www.geonames.org/">GeoNames</a>',
        ],
      },
    })
    // The base style names a city dot missing from its sprite; an empty pixel stands in for it.
    instance.setMissingStyleImageResolver((id) => {
      instance.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) })
    })
    instance.touchZoomRotate.disableRotation()
    instance.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    instance.on('load', () => {
      addTripLayers(instance)
      setMap(instance)
    })
    return () => {
      fittedTrip.current = ''
      setMap(null)
      instance.remove()
    }
  }, [])

  // Clicks: a checkpoint opens its details, a route line selects the route.
  useEffect(() => {
    if (!map) return
    const onClick = (event: { point: { x: number; y: number } }) => {
      const { x, y } = event.point
      const hit = map.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]], { layers: [CHECKPOINTS, ROUTES_HIT] })
      const checkpoint = hit.find((f) => f.layer.id === CHECKPOINTS)
      setActive(checkpoint && plan ? { plan, routeId: checkpoint.properties.routeId, index: checkpoint.properties.index } : null)
      if (hit[0]) onSelectRoute((checkpoint ?? hit[0]).properties.routeId)
    }
    const onMove = (event: { point: { x: number; y: number } }) => {
      const over = map.queryRenderedFeatures([event.point.x, event.point.y], { layers: [CHECKPOINTS, ROUTES_HIT] })
      map.getCanvas().style.cursor = over.length ? 'pointer' : ''
    }
    map.on('click', onClick)
    map.on('mousemove', onMove)
    return () => {
      map.off('click', onClick)
      map.off('mousemove', onMove)
    }
  }, [map, plan, onSelectRoute])

  useEffect(() => {
    if (!map) return
    hideTownNames(map, plan ? [plan.request.origin.label, plan.request.destination.label] : [])
    if (plan) setTripData(map, plan)
    else clearTripData(map)
  }, [map, plan])

  useEffect(() => {
    if (map) labelCheckpoints(map, layer)
  }, [map, layer])

  // Refit after a search, not when the checkpoint interval changes.
  const intervalMiles = plan?.request.intervalMiles
  const bounds = useMemo(() => plan && boundsOf(plan.routes.flatMap((r) => r.geometry)), [plan])
  useEffect(() => {
    const fitKey = `${searchCount}|${hasOverlays}`
    if (!map || !bounds || fittedTrip.current === fitKey || (hasOverlays && !dockHeight)) return
    fittedTrip.current = fitKey
    fitTrip(map, bounds, hasOverlays, dockHeight)
  }, [map, searchCount, bounds, hasOverlays, dockHeight])

  // The phone map grows when results open, and any window can be resized or rotated.
  useEffect(() => {
    if (!map || !bounds) return
    const refit = () => fitTrip(map, bounds, hasOverlays, dockHeight)
    map.on('resize', refit)
    return () => void map.off('resize', refit)
  }, [map, bounds, hasOverlays, dockHeight])

  useEffect(() => {
    if (map && selectedId && intervalMiles) highlightRoute(map, selectedId, intervalMiles)
  }, [map, selectedId, intervalMiles])

  const raster = useMemo(
    () => forecast && plan && createHeatmapRaster(forecast, plan.routes.map((r) => r.geometry)),
    [forecast, plan],
  )
  useEffect(() => {
    if (!map || !raster) return
    map.addSource(HEATMAP, { type: 'canvas', canvas: raster.canvas, coordinates: raster.corners, animate: false })
    const firstRoad = map.getStyle().layers.find((l) => l.id.startsWith('highway') || l.type === 'symbol')
    map.addLayer({ id: HEATMAP, type: 'raster', source: HEATMAP, paint: { 'raster-fade-duration': 0 } }, firstRoad?.id)
    return () => {
      if (!map.getSource(HEATMAP)) return
      map.removeLayer(HEATMAP)
      map.removeSource(HEATMAP)
    }
  }, [map, raster])

  // Repaint straight from the clock, without a React render, at most once per frame.
  useEffect(() => {
    if (!map || !raster) return
    map.setLayoutProperty(HEATMAP, 'visibility', layer === 'off' ? 'none' : 'visible')
    if (layer === 'off') return
    let frame = 0
    const paint = () => {
      frame = 0
      raster.draw(layer, clock.getHour())
      const source = map.getSource<CanvasSource>(HEATMAP)
      // play() then pause() uploads the canvas once instead of on every frame.
      source?.play()
      source?.pause()
    }
    paint()
    const unsubscribe = clock.subscribe(() => {
      frame ||= requestAnimationFrame(paint)
    })
    return () => {
      unsubscribe()
      cancelAnimationFrame(frame)
    }
  }, [map, raster, layer, clock])

  useEffect(() => {
    if (!map || !plan || !route) return
    const locate = createLineLocator(route.geometry)
    const move = () => {
      const { fraction } = truckAt(route, plan.departure, clock.getHour())
      map.getSource<GeoJSONSource>(TRUCK)?.setData(collection([
        { type: 'Feature', properties: { heading: headingAt(locate, fraction) }, geometry: { type: 'Point', coordinates: locate(fraction) } },
      ]))
    }
    move()
    return clock.subscribe(move)
  }, [map, plan, route, clock])

  const spots = useMemo(() => (plan ? labelSpots(plan.routes.map((r) => r.geometry)) : []), [plan])
  const places = useMemo(() => {
    if (!plan || !route) return []
    const { origin, destination } = plan.request
    const [first, last] = [route.checkpoints[0], route.checkpoints[route.checkpoints.length - 1]]
    // Each city name sits on the side facing away from the trip, clear of every route.
    const originIsNorth = origin.lat > destination.lat
    return [
      { place: origin, anchor: originIsNorth ? 'bottom' as const : 'top' as const, time: `Leave ${formatTime(first.eta, first.timeZone)}` },
      { place: destination, anchor: originIsNorth ? 'top' as const : 'bottom' as const, time: `Arrive ${formatTime(last.eta, last.timeZone)}` },
    ]
  }, [plan, route])
  useEffect(() => {
    if (!map || !plan) return
    reserveLabels(map, [
      ...plan.routes.map((r, i) => ({
        at: spots[i].at, text: hasOverlays ? describe(r) : r.id, anchor: spots[i].side === 'east' ? 'left' as const : 'right' as const,
      })),
      ...places.map(({ place, time, anchor }) => ({
        at: [place.lon, place.lat] as LonLat, text: hasOverlays ? `${place.label}\n${time}` : place.label, anchor,
      })),
      ...places.map(({ place }) => ({ at: [place.lon, place.lat] as LonLat, text: CITY_SPOT, anchor: 'center' as const })),
    ])
  }, [map, plan, spots, places, hasOverlays])

  // A checkpoint opened on an earlier plan closes by itself.
  const checkpoint = active && active.plan === plan && plan.routes.find((r) => r.id === active.routeId)?.checkpoints[active.index]

  return (
    <Box
      sx={{
        position: 'absolute', inset: 0,
        '& .maplibregl-ctrl-top-right': { top: 64, right: { xs: 2, md: 10 }, display: { xs: 'none', md: 'block' } },
        '& .maplibregl-ctrl-group': { bgcolor: 'background.paper', '& button': { width: 44, height: 44 } },
        '& .maplibregl-ctrl-icon': { filter: 'invert(1)' },
        '& .maplibregl-ctrl.maplibregl-ctrl-attrib': { bgcolor: 'background.paper', color: 'text.secondary', fontSize: 11, '& a': { color: 'inherit' } },
        '& .maplibregl-ctrl .maplibregl-ctrl-attrib-button': { filter: 'invert(1)' },
      }}
    >
      <Box ref={container} role="region" aria-label="Map of routes, checkpoints and weather" sx={{ width: 1, height: 1 }} />
      {map && plan && (
        <>
          {plan.routes.map((r, i) => {
            const selected = r.id === selectedId
            return (
              <MapMarker
                key={r.id} map={map} at={spots[i].at} zIndex={selected ? 3 : 2}
                anchor={spots[i].side === 'east' ? 'left' : 'right'} offset={[spots[i].side === 'east' ? 14 : -14, 0]}
              >
                <Chip
                  clickable size="small" color={selected ? 'primary' : 'default'} onClick={(event) => {
                    event.stopPropagation()
                    onSelectRoute(r.id)
                  }}
                  label={hasOverlays ? describe(r) : r.id}
                  aria-label={describe(r)}
                  sx={{
                    // The chip stays small on the map, with a 44 px touch area around it.
                    '&::after': { content: '""', position: 'absolute', inset: '-10px -9px' },
                    ...(!selected && { bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'divider' } }),
                  }}
                />
              </MapMarker>
            )
          })}
          {places.map(({ place, time, anchor }) => (
            <MapMarker key={place.label} map={map} at={[place.lon, place.lat]} anchor={anchor} zIndex={2}>
              <Box sx={{ my: { xs: 4, md: 5 }, px: 1.25, py: 0.5, borderRadius: 1, textAlign: 'center', bgcolor: 'text.primary', color: 'background.default' }}>
                <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>{place.label}</Typography>
                {hasOverlays && <Typography variant="caption" sx={{ display: 'block', lineHeight: 1.3 }}>{time}</Typography>}
              </Box>
            </MapMarker>
          ))}
          {checkpoint && (
            <MapMarker map={map} at={[checkpoint.lon, checkpoint.lat]} anchor="bottom" zIndex={5}>
              <Paper elevation={8} sx={{ p: 1.5, mb: 1.75, width: 230 }} role="status">
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{checkpoint.near}</Typography>
                <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 0.75 }}>
                  Mile {Math.round(checkpoint.mile)}, arriving {formatTime(checkpoint.eta, checkpoint.timeZone)}
                </Typography>
                <RiskChip level={checkpoint.level} />
                <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 600 }}>{checkpoint.reason}</Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.75 }}>
                  {formatWeather(checkpoint)}
                </Typography>
              </Paper>
            </MapMarker>
          )}
        </>
      )}
    </Box>
  )
}
