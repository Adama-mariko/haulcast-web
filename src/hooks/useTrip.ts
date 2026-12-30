import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api'
import type { CorridorForecast, IntervalMiles, TripPlan, TripRequest } from '../types'

const toApiError = (cause: unknown) =>
  cause instanceof ApiError ? cause : new ApiError('network', 'Something went wrong. Try again in a minute.')

export function useTrip() {
  const [plan, setPlan] = useState<TripPlan | null>(null)
  const [forecast, setForecast] = useState<CorridorForecast | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [forecastError, setForecastError] = useState<ApiError | null>(null)
  const running = useRef<AbortController | null>(null)

  useEffect(() => () => running.current?.abort(), [])

  const begin = () => {
    running.current?.abort()
    running.current = new AbortController()
    setLoading(true)
    setError(null)
    return running.current.signal
  }

  const loadForecast = useCallback(async (request: TripRequest, signal?: AbortSignal) => {
    setForecastError(null)
    try {
      const next = await api.fetchCorridorForecast(request, signal)
      if (!signal?.aborted) setForecast(next)
    } catch (cause) {
      if (!signal?.aborted) setForecastError(toApiError(cause))
    }
  }, [])

  const submit = useCallback(async (request: TripRequest) => {
    const signal = begin()
    try {
      const next = await api.planTrip(request, signal)
      if (signal.aborted) return false
      setPlan(next)
      setForecast(null)
      void loadForecast(request, signal)
      return true
    } catch (cause) {
      if (!signal.aborted) setError(toApiError(cause))
      return false
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [loadForecast])

  const changeInterval = useCallback(async (intervalMiles: IntervalMiles) => {
    if (!plan) return
    const signal = begin()
    const request = { ...plan.request, intervalMiles }
    try {
      const next = await api.planTrip(request, signal)
      if (signal.aborted) return
      setPlan(next)
      if (!forecast) void loadForecast(request, signal)
    } catch (cause) {
      if (!signal.aborted) setError(toApiError(cause))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [plan, forecast, loadForecast])

  const cancel = useCallback(() => {
    running.current?.abort()
    setLoading(false)
  }, [])

  const reset = useCallback(() => {
    running.current?.abort()
    setLoading(false)
    setError(null)
    setPlan(null)
    setForecast(null)
    setForecastError(null)
  }, [])

  const retryForecast = useCallback(() => {
    if (plan) void loadForecast(plan.request, running.current?.signal)
  }, [plan, loadForecast])

  return { plan, forecast, loading, error, forecastError, submit, changeInterval, cancel, reset, retryForecast }
}
