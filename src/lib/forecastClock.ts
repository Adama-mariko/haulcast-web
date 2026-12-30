import { useSyncExternalStore } from 'react'

export const FORECAST_HOURS = 48
/** The slider moves by quarter hours. */
export const HOUR_STEP = 0.25
/** Slow enough to read each checkpoint as the truck passes it. */
const HOURS_PER_SECOND = 1

export const toStep = (hour: number) => Math.round(hour / HOUR_STEP) * HOUR_STEP

/**
 * Holds the slider hour outside React state. While it plays, only the slider
 * re-renders; the map subscribes directly and repaints without React.
 */
export function createForecastClock() {
  let hour = 0
  let playing = false
  let frame = 0
  let lastTick = 0
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  function tick(now: number) {
    // The first frame can carry a time slightly before play() was called.
    const elapsed = Math.max(0, now - lastTick)
    hour = Math.min(FORECAST_HOURS, hour + (elapsed / 1000) * HOURS_PER_SECOND)
    lastTick = now
    if (hour >= FORECAST_HOURS) playing = false
    else frame = requestAnimationFrame(tick)
    notify()
  }

  function pause() {
    cancelAnimationFrame(frame)
    // Stop on a step, so the position, the time and the map all agree.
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
