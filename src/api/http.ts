import type { CorridorForecast, Place, TripPlan, TripRequest } from '../types'
import { ApiError } from './errors'

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, init)
  } catch (cause) {
    if (init?.signal?.aborted) throw cause
    throw new ApiError('network', 'The server could not be reached. Check your connection and try again.')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      body?.code ?? 'network', body?.message ?? 'The server returned an error. Try again in a minute.', body?.latestDepartureLocal,
    )
  }
  return body as T
}

const post = <T>(path: string, data: unknown, signal?: AbortSignal) =>
  call<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })

export const searchPlaces = (query: string, signal?: AbortSignal) =>
  call<Place[]>(`/places?q=${encodeURIComponent(query)}`, { signal })

export const planTrip = (request: TripRequest, signal?: AbortSignal) => post<TripPlan>('/plan', request, signal)

export const fetchCorridorForecast = (request: TripRequest, signal?: AbortSignal) =>
  post<CorridorForecast>('/corridor', request, signal)
