import Alert from '@mui/material/Alert'
import { formatDayTime } from '../lib/format'
import type { TripPlan } from '../types'

export function StaleWeather({ plan }: { plan: TripPlan }) {
  if (!plan.weatherOutdatedSince) return null
  const time = formatDayTime(plan.weatherOutdatedSince, plan.routes[0].checkpoints[0].timeZone)
  return <Alert severity="warning">Weather from {time}, live service busy</Alert>
}
