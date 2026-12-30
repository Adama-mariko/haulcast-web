import { useSyncExternalStore } from 'react'

export const FORECAST_HOURS = 48
export const HOUR_STEP = 0.25
const HOURS_PER_SECOND = 1

export const toStep = (hour: number) => Math.round(hour / HOUR_STEP) * HOUR_STEP

export function createForecastClock() {
  let hour = 0
  let playing = false
  let frame = 0
  let lastTick = 0
  let stopHour = FORECAST_HOURS
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  function tick(now: number) {
    const elapsed = Math.max(0, now - lastTick)
    const end = hour < stopHour ? Math.min(stopHour, FORECAST_HOURS) : FORECAST_HOURS
    hour = Math.min(end, hour + (elapsed / 1000) * HOURS_PER_SECOND)
    lastTick = now
    if (hour >= end) playing = false
    else frame = requestAnimationFrame(tick)
    notify()
  }

  function pause() {
    cancelAnimationFrame(frame)
    if (playing) hour = toStep(hour)
    playing = false
    notify()
  }

  return {
    getHour: () => hour,
    isPlaying: () => playing,
    setHour(next: number) {
      hour = Math.min(FORECAST_HOURS, Math.max(0, next))
      notify()
    },
    stopAt(next: number) {
      stopHour = next
    },
    play() {
      if (playing) return
      if (hour >= FORECAST_HOURS) hour = 0
      playing = true
      lastTick = performance.now()
      frame = requestAnimationFrame(tick)
      notify()
    },
    pause,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

export type ForecastClock = ReturnType<typeof createForecastClock>

export const useForecastHour = (clock: ForecastClock) => useSyncExternalStore(clock.subscribe, clock.getHour)
export const useIsPlaying = (clock: ForecastClock) => useSyncExternalStore(clock.subscribe, clock.isPlaying)
