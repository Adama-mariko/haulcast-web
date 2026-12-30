import type { TripRequest } from '../types'

export function isSameTrip(a: TripRequest, b: TripRequest): boolean {
  const samePlace = (key: 'origin' | 'destination') => a[key].lat === b[key].lat && a[key].lon === b[key].lon
  return samePlace('origin') && samePlace('destination') && a.departureLocal === b.departureLocal && a.loadLb === b.loadLb
    && a.demoWeather === b.demoWeather
}
