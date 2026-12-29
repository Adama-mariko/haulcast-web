import type { RiskLevel } from '../types'

export interface ExampleRoute {
  id: string
  name: string
  minutes: number
  outcome: string
  /** Risk at each checkpoint, every 25 miles from Dallas to Denver. */
  levels: RiskLevel[]
}

const levels = (digits: string) => [...digits].map(Number) as RiskLevel[]

/** What the app answers for Dallas to Denver at 6:00 AM with 36,000 lb, on real roads with simulated weather. */
export const EXAMPLE: ExampleRoute[] = [
  { id: 'A', name: 'US-287 and I-25', minutes: 858, outcome: '250 miles of No Travel wind', levels: levels('111111111111223555555555533221111') },
  { id: 'B', name: 'I-35 and I-70', minutes: 910, outcome: '150 miles of Severe rain', levels: levels('1111111111111234444443211111111111111') },
  { id: 'C', name: 'US-283 and I-70', minutes: 958, outcome: 'Low risk all the way. Recommended', levels: levels('111111111111111111111111111111111111') },
]

export const worstLevel = (route: ExampleRoute) => Math.max(...route.levels) as RiskLevel
