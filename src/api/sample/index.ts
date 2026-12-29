/**
 * Sample backend for building the interface before Django is ready.
 * Roads are real (OSRM, Dallas to Denver); the weather is invented.
 * Add ?scenario=no-travel, ?scenario=weather-down or ?scenario=stale-weather to the URL to see those states.
 */
import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import { createLineLocator, milesBetween } from '../../lib/geo'
import type {
  Checkpoint, CorridorForecast, LonLat, Place, RiskLevel, RouteOption, TripPlan, TripRequest,
} from '../../types'
import { ApiError } from '../errors'
import roads from './dallasDenver.json'
import { assess } from './risk'
import { weatherAt } from './weather'

dayjs.extend(utc)
dayjs.extend(timezone)

const DALLAS: Place = { label: 'Dallas, TX', lat: 32.7767, lon: -96.797 }
const DENVER: Place = { label: 'Denver, CO', lat: 39.7392, lon: -104.9903 }
const PLACES: Place[] = [
  DALLAS,
  DENVER,
  { label: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
  { label: 'Kansas City, MO', lat: 39.0997, lon: -94.5786 },
  { label: 'Phoenix, AZ', lat: 33.4484, lon: -112.074 },
]

const CITIES: [string, number, number][] = [
  ['Dallas, TX', 32.78, -96.8], ['Denton, TX', 33.21, -97.13], ['Gainesville, TX', 33.63, -97.13],
  ['Ardmore, OK', 34.17, -97.14], ['Pauls Valley, OK', 34.74, -97.22], ['Oklahoma City, OK', 35.47, -97.52],
  ['Guthrie, OK', 35.88, -97.43], ['Perry, OK', 36.29, -97.29], ['Blackwell, OK', 36.8, -97.28],
  ['Wellington, KS', 37.27, -97.37], ['Wichita, KS', 37.69, -97.34], ['Newton, KS', 38.05, -97.35],
  ['McPherson, KS', 38.37, -97.66], ['Salina, KS', 38.84, -97.61], ['Ellsworth, KS', 38.73, -98.23],
  ['Russell, KS', 38.89, -98.86], ['Hays, KS', 38.88, -99.33], ['WaKeeney, KS', 39.03, -99.88],
  ['Oakley, KS', 39.13, -100.85], ['Colby, KS', 39.4, -101.05], ['Goodland, KS', 39.35, -101.71],
  ['Burlington, CO', 39.31, -102.27], ['Limon, CO', 39.26, -103.69], ['Denver, CO', 39.74, -104.99],
  ['Decatur, TX', 33.23, -97.59], ['Bowie, TX', 33.56, -97.85], ['Wichita Falls, TX', 33.91, -98.49],
  ['Vernon, TX', 34.15, -99.27], ['Childress, TX', 34.43, -100.2], ['Clarendon, TX', 34.94, -100.89],
  ['Amarillo, TX', 35.22, -101.83], ['Dumas, TX', 35.86, -101.97], ['Stratford, TX', 36.34, -102.07],
  ['Boise City, OK', 36.73, -102.51], ['Springfield, CO', 37.41, -102.61], ['Lamar, CO', 38.09, -102.62],
  ['Eads, CO', 38.48, -102.78], ['Kit Carson, CO', 38.76, -102.8], ['Dalhart, TX', 36.06, -102.52],
  ['Texline, TX', 36.38, -103.02], ['Clayton, NM', 36.45, -103.18], ['Des Moines, NM', 36.76, -103.83],
  ['Raton, NM', 36.9, -104.44], ['Trinidad, CO', 37.17, -104.5], ['Walsenburg, CO', 37.62, -104.78],
  ['Pueblo, CO', 38.25, -104.61], ['Colorado Springs, CO', 38.83, -104.82], ['Castle Rock, CO', 39.37, -104.86],
]

const ROUTES = [
  { id: 'A', name: 'US-287 via Amarillo', road: roads.A },
  { id: 'B', name: 'I-35 N and I-70 W', road: roads.B },
  { id: 'C', name: 'US-87 via Raton Pass', road: roads.C },
].map((route) => {
  const geometry = route.road.geometry as LonLat[]
  return { ...route, geometry, locate: createLineLocator(geometry) }
})

const scenario = () => new URLSearchParams(window.location.search).get('scenario')
const extraWind = () => (scenario() === 'no-travel' ? 34 : 0)

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** Same wording as Django: the city itself once, then a distance to it. */
function describePlace(at: LonLat, isTaken: (city: string) => boolean): string {
  let best = CITIES[0]
  let bestMiles = Infinity
  for (const city of CITIES) {
    const miles = milesBetween([city[2], city[1]], at)
    if (miles < bestMiles) [best, bestMiles] = [city, miles]
  }
  const [name, lat, lon] = best
  if (bestMiles <= 5 && !isTaken(name)) return name
  const east = (at[0] - lon) * Math.cos((lat * Math.PI) / 180)
  const direction = Math.round((Math.atan2(east, at[1] - lat) * 180) / Math.PI / 45)
  return `${Math.max(1, Math.round(bestMiles))} mi ${COMPASS[(direction + 8) % 8]} of ${name}`
}

const timeZoneAt = ([lon, lat]: LonLat) =>
  // Four counties of western Kansas keep Mountain Time.
  lon < -103.03 || (lat > 37 && lon < (lat > 38.7 ? -101.39 : -101.53)) ? 'America/Denver' : 'America/Chicago'

function buildRoute(route: (typeof ROUTES)[number], departureMs: number, request: TripRequest): RouteOption {
  const { distanceMiles, durationSeconds } = route.road
  const miles: number[] = []
  for (let mile = 0; mile < distanceMiles; mile += request.intervalMiles) miles.push(mile)
  miles.push(distanceMiles)

  const milesByLevel: Record<RiskLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let weightedRisk = 0
  const names = new Set<string>([DENVER.label])
  const checkpoints = miles.map((mile, i): Checkpoint => {
    const fraction = mile / distanceMiles
    const at = route.locate(fraction)
    const weather = weatherAt(at, (fraction * durationSeconds) / 3600, extraWind())
    const { level, reason } = assess(weather.windMph, weather.rainInHr, weather.snowInHr, request.loadLb)
    // Each checkpoint stands for the road up to halfway to its neighbours.
    const start = i === 0 ? 0 : (miles[i - 1] + mile) / 2
    const end = i === miles.length - 1 ? distanceMiles : (mile + miles[i + 1]) / 2
    milesByLevel[level] += end - start
    weightedRisk += level * (end - start)
    const near = i === miles.length - 1 ? DENVER.label : describePlace(at, (city) => names.has(city))
    names.add(near)
    return {
      mile, lon: at[0], lat: at[1], near, level, reason, ...weather,
      eta: new Date(departureMs + fraction * durationSeconds * 1000).toISOString(),
      timeZone: timeZoneAt(at),
    }
  })

  return {
    id: route.id, name: route.name, distanceMiles, durationSeconds, geometry: route.geometry,
    milesByLevel, averageRisk: weightedRisk / distanceMiles, checkpoints,
  }
}

const rank = (route: RouteOption) => [
  Math.round(route.milesByLevel[5]), Math.round(route.milesByLevel[4]), Math.round(route.milesByLevel[3]),
  Number(route.averageRisk.toFixed(2)), route.durationSeconds,
]

/** Says what rules out or beats each alternative, in ranking order. */
function explain(best: RouteOption, others: RouteOption[]): string {
  const mine = rank(best)
  const [, severe, high] = mine
  return others.map((route) => {
    const theirs = rank(route)
    if (theirs[0] > 0) return `Route ${route.id} crosses ${theirs[0]} No Travel miles.`
    if (theirs[1] > severe) return `Route ${route.id} has ${theirs[1]} Severe miles, against ${severe}.`
    if (theirs[2] > high) return `Route ${route.id} has ${theirs[2]} High miles, against ${high}.`
    if (theirs[3] > mine[3]) return `Route ${route.id} has a higher average risk.`
    return `Route ${route.id} takes longer.`
  }).join(' ')
}

const compareRoutes = (a: RouteOption, b: RouteOption) => {
  const [left, right] = [rank(a), rank(b)]
  const i = left.findIndex((value, index) => value !== right[index])
  return i < 0 ? 0 : left[i] - right[i]
}

function assertSampleTrip({ origin, destination }: TripRequest) {
  if (origin.label !== DALLAS.label || destination.label !== DENVER.label) {
    throw new ApiError('routes_unavailable', 'The sample data only covers Dallas, TX to Denver, CO.')
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  await wait(150, signal)
  return PLACES.filter((place) => place.label.toLowerCase().includes(query.trim().toLowerCase()))
}

export async function planTrip(request: TripRequest, signal?: AbortSignal): Promise<TripPlan> {
  await wait(900, signal)
  if (scenario() === 'weather-down') {
    throw new ApiError('weather_unavailable', 'The weather service did not answer. Try again in a minute.')
  }
  assertSampleTrip(request)
  const departureMs = dayjs.tz(request.departureLocal, 'America/Chicago').valueOf()
  const routes = ROUTES.map((route) => buildRoute(route, departureMs, request))
  const best = [...routes].sort(compareRoutes)[0]
  const safe = best.milesByLevel[5] === 0
  return {
    request,
    departure: new Date(departureMs).toISOString(),
    routes,
    recommendedRouteId: safe ? best.id : null,
    recommendationReason: safe
      ? explain(best, routes.filter((route) => route !== best))
      : 'All three routes cross No Travel weather.',
    forecastWindowEnd: new Date(Date.now() + 48 * 3_600_000).toISOString(),
    weatherOutdatedSince: scenario() === 'stale-weather' ? new Date(Date.now() - 2 * 3_600_000).toISOString() : null,
  }
}

export async function fetchCorridorForecast(request: TripRequest, signal?: AbortSignal): Promise<CorridorForecast> {
  await wait(300, signal)
  assertSampleTrip(request)
  const spacingMiles = 28
  const latStep = spacingMiles / 69
  const lonStep = latStep / Math.cos((36.5 * Math.PI) / 180)
  const cells = new Map<string, LonLat>()
  for (const route of ROUTES) {
    for (let i = 0; i <= 80; i++) {
      const [lon, lat] = route.locate(i / 80)
      const [column, row] = [Math.round(lon / lonStep), Math.round(lat / latStep)]
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          cells.set(`${column + dx},${row + dy}`, [(column + dx) * lonStep, (row + dy) * latStep])
        }
      }
    }
  }
  const nodes = [...cells.values()]
  const hourly = Array.from({ length: 49 }, (_, hour) => nodes.map((node) => weatherAt(node, hour, extraWind())))
  return {
    nodes: nodes.map(([lon, lat]) => ({ lon, lat })),
    spacingMiles,
    windMph: hourly.map((hour) => hour.map((w) => w.windMph)),
    rainInHr: hourly.map((hour) => hour.map((w) => w.rainInHr)),
    snowInHr: hourly.map((hour) => hour.map((w) => w.snowInHr)),
    level: hourly.map((hour) => hour.map((w) => assess(w.windMph, w.rainInHr, w.snowInHr, request.loadLb).level)),
  }
}
