import { milesBetween } from '../../lib/geo'
import type { LonLat } from '../../types'

interface Storm {
  center: LonLat
  /** Degrees of longitude and latitude per hour. */
  drift: LonLat
  radiusMiles: number
  peakHour: number
  halfLifeHours: number
  peak: number
}

const strength = (storm: Storm, at: LonLat, hour: number) => {
  const elapsed = hour - storm.peakHour
  const center: LonLat = [storm.center[0] + storm.drift[0] * elapsed, storm.center[1] + storm.drift[1] * elapsed]
  const distance = milesBetween(center, at) / storm.radiusMiles
  return storm.peak * Math.exp(-(distance ** 2) - (elapsed / storm.halfLifeHours) ** 2)
}

const WIND: Storm[] = [
  { center: [-102.5, 36.9], drift: [0.09, 0.02], radiusMiles: 75, peakHour: 9, halfLifeHours: 14, peak: 37 },
  { center: [-98.3, 38.85], drift: [0.12, 0.05], radiusMiles: 85, peakHour: 9, halfLifeHours: 12, peak: 23 },
  { center: [-99.5, 35.2], drift: [0.1, 0], radiusMiles: 130, peakHour: 34, halfLifeHours: 10, peak: 28 },
]
const RAIN: Storm[] = [
  { center: [-97.2, 34.3], drift: [0.1, 0.05], radiusMiles: 70, peakHour: 2, halfLifeHours: 10, peak: 0.19 },
  { center: [-97.0, 35.5], drift: [0.05, 0.08], radiusMiles: 110, peakHour: 36, halfLifeHours: 9, peak: 0.62 },
]
const SNOW: Storm[] = [
  { center: [-104.5, 37.0], drift: [0.02, 0.03], radiusMiles: 45, peakHour: 11, halfLifeHours: 13, peak: 2.6 },
  { center: [-103.5, 39.2], drift: [0.06, 0], radiusMiles: 80, peakHour: 30, halfLifeHours: 9, peak: 1.3 },
]

const total = (storms: Storm[], at: LonLat, hour: number) =>
  storms.reduce((sum, storm) => sum + strength(storm, at, hour), 0)

/** Invented weather that moves smoothly in space and time. */
export function weatherAt(at: LonLat, hour: number, extraWindMph = 0) {
  return {
    windMph: 14 + 2 * Math.sin(at[0] * 2 + hour / 5) + total(WIND, at, hour) + extraWindMph,
    rainInHr: total(RAIN, at, hour),
    snowInHr: total(SNOW, at, hour),
  }
}
