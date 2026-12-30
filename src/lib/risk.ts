import type { Checkpoint, RiskLevel } from '../types'

export const RISK_LEVELS: RiskLevel[] = [1, 2, 3, 4, 5]

export const RISK: Record<RiskLevel, { label: string; color: string; text: string }> = {
  1: { label: 'Low', color: '#3ccf7a', text: '#5fe096' },
  2: { label: 'Moderate', color: '#f2c230', text: '#f5d064' },
  3: { label: 'High', color: '#ff8a3d', text: '#ffa366' },
  4: { label: 'Severe', color: '#ff4d4f', text: '#ff8587' },
  5: { label: 'No Travel', color: '#c77dff', text: '#d9a6ff' },
}

/** Lower bounds of Moderate, High, Severe and No Travel. */
export const THRESHOLDS = {
  wind: [25, 35, 45, 55],
  rain: [0.1, 0.25, 0.5, 1],
  snow: [0.5, 1, 2, 3],
} as const

/** The range of one level, such as "25 to 34". Wind limits are whole numbers, so bands do not share a value. */
export function bandText(kind: keyof typeof THRESHOLDS, level: RiskLevel): string {
  const digits = { wind: 0, rain: 2, snow: 1 }[kind]
  const limits = THRESHOLDS[kind].map((limit) => limit.toFixed(digits))
  if (level === 1) return `Under ${limits[0]}`
  if (level === 5) return kind === 'wind' ? `${limits[3]} or more` : `Over ${limits[3]}`
  const upper = kind === 'wind' ? String(THRESHOLDS.wind[level - 1] - 1) : limits[level - 1]
  return `${limits[level - 2]} to ${upper}`
}

/** The level with its cause, short enough for the map: "Severe: wind 38 mph, 45,000 lb". */
export function riskWithCause({ level, reason }: Checkpoint, loadLb: number): string {
  if (level === 1) return RISK[level].label
  const cause = reason.replace(/ with a load over [\d,]+ lb/, `, ${loadLb.toLocaleString('en-US')} lb`)
  return `${RISK[level].label}: ${cause.toLowerCase()}`
}

/** What the load weight changes, in the driver's words. */
export function loadRuleHint(loadLb: number): { text: string; level: RiskLevel | null } {
  if (loadLb > 40_000) {
    return { text: 'Over 40,000 lb: wind of 35–44 mph is Severe, 45 mph or more is No Travel.', level: 3 }
  }
  if (loadLb > 30_000) {
    return { text: 'Over 30,000 lb: wind of 45 mph or more is No Travel.', level: 2 }
  }
  return { text: 'Standard wind limits apply.', level: null }
}
