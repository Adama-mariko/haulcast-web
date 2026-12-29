/** Contract between the React app and the Django API. */

/** 1 Low, 2 Moderate, 3 High, 4 Severe, 5 No Travel */
export type RiskLevel = 1 | 2 | 3 | 4 | 5

export type IntervalMiles = 10 | 25 | 50

/** storm: one route is No Travel and one is Severe. closed: every route is No Travel. */
export type DemoWeather = 'storm' | 'closed'

export type LonLat = [number, number]

export interface Place {
  label: string
  lat: number
  lon: number
}

export interface TripRequest {
  origin: Place
  destination: Place
  /** Wall-clock time at the origin, without an offset: "2026-12-30T06:00". */
  departureLocal: string
  loadLb: number
  intervalMiles: IntervalMiles
  /** Asks Django for invented weather instead of the live forecast. */
  demoWeather: DemoWeather | null
}

export interface Checkpoint {
  mile: number
  lat: number
  lon: number
  /** City or distance to it: "Salina, KS" or "12 mi N of Salina, KS". */
  near: string
  /** ISO 8601, UTC. */
  eta: string
  /** IANA zone at the checkpoint, e.g. "America/Denver". */
  timeZone: string
  windMph: number
  rainInHr: number
  snowInHr: number
  level: RiskLevel
  reason: string
}

export interface RouteOption {
  id: string
  name: string
  distanceMiles: number
  durationSeconds: number
  geometry: LonLat[]
  milesByLevel: Record<RiskLevel, number>
  /** Mile-weighted mean of the risk levels, from 1 to 5. */
  averageRisk: number
  checkpoints: Checkpoint[]
}

export interface TripPlan {
  request: TripRequest
  /** ISO 8601, UTC. */
  departure: string
  routes: RouteOption[]
  /** null when every route crosses No Travel weather. */
  recommendedRouteId: string | null
  recommendationReason: string
  /** ISO 8601, UTC. 48 hours after the search, or null with demo weather. */
  forecastWindowEnd: string | null
  /** ISO 8601, UTC. Set when live weather was refused and older forecasts are used instead. */
  weatherOutdatedSince: string | null
}

/** Hourly weather around the routes. Series are indexed [hour][node]. */
export interface CorridorForecast {
  nodes: { lat: number; lon: number }[]
  spacingMiles: number
  windMph: number[][]
  rainInHr: number[][]
  snowInHr: number[][]
  level: RiskLevel[][]
}

export type HeatmapLayer = 'risk' | 'wind' | 'rain' | 'snow' | 'off'
