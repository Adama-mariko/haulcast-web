export type ApiErrorCode =
  | 'places_unavailable'
  | 'departure_out_of_range'
  | 'routes_unavailable'
  | 'weather_unavailable'
  | 'invalid_request'
  | 'rate_limited'
  | 'network'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly latestDepartureLocal?: string

  constructor(code: ApiErrorCode, message: string, latestDepartureLocal?: string) {
    super(message)
    this.code = code
    this.latestDepartureLocal = latestDepartureLocal
  }
}
