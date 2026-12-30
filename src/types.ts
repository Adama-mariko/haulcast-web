export type RiskLevel = 1 | 2 | 3 | 4 | 5

export type IntervalMiles = 10 | 25 | 50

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
  departureLocal: string
  loadLb: number
  intervalMiles: IntervalMiles
  demoWeather: DemoWeather | null
}

export interface Checkpoint {
  mile: number
  lat: number
  lon: number
  near: string
  eta: string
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
  averageRisk: number
  checkpoints: Checkpoint[]
}

export interface TripPlan {
  request: TripRequest
  departure: string
  routes: RouteOption[]
  recommendedRouteId: string | null
  recommendationReason: string
  forecastWindowEnd: string | null
  weatherOutdatedSince: string | null
}

export interface CorridorForecast {
  nodes: { lat: number; lon: number }[]
  spacingMiles: number
  windMph: number[][]
  rainInHr: number[][]
  snowInHr: number[][]
  level: RiskLevel[][]
}

export type HeatmapLayer = 'risk' | 'wind' | 'rain' | 'snow' | 'off'
