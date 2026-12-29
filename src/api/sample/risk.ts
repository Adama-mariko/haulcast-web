import type { RiskLevel } from '../../types'

/** Sample-only copy of the Spotter rules. Django owns the real calculation. */
export function assess(windMph: number, rainInHr: number, snowInHr: number, loadLb: number) {
  const wind = (windMph < 25 ? 1 : windMph < 35 ? 2 : windMph < 45 ? 3 : windMph < 55 ? 4 : 5) as RiskLevel
  const rain = (rainInHr < 0.1 ? 1 : rainInHr < 0.25 ? 2 : rainInHr < 0.5 ? 3 : rainInHr <= 1 ? 4 : 5) as RiskLevel
  const snow = (snowInHr < 0.5 ? 1 : snowInHr < 1 ? 2 : snowInHr < 2 ? 3 : snowInHr <= 3 ? 4 : 5) as RiskLevel

  let loadedWind = wind
  let windReason = `Wind ${Math.round(windMph)} mph`
  if (wind === 4 && loadLb > 30_000) {
    loadedWind = 5
    windReason += ' with a load over 30,000 lb'
  } else if (wind === 3 && loadLb > 40_000) {
    loadedWind = 4
    windReason += ' with a load over 40,000 lb'
  }

  const level = Math.max(loadedWind, rain, snow) as RiskLevel
  const reasons = [
    loadedWind === level && windReason,
    rain === level && `Rain ${rainInHr.toFixed(2)} in/hr`,
    snow === level && `Snow ${snowInHr.toFixed(1)} in/hr`,
  ].filter(Boolean)
  return { level, reason: level === 1 ? 'All below limits' : reasons.join(', ') }
}
