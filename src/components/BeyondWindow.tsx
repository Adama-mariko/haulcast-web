import Alert from '@mui/material/Alert'
import { formatDayTime } from '../lib/format'
import type { RouteOption, TripPlan } from '../types'

/** Shown when the truck is still driving more than 48 hours from now, where forecasts are less certain. */
export function BeyondWindow({ plan, route }: { plan: TripPlan; route: RouteOption }) {
  const end = plan.forecastWindowEnd
  const first = end && route.checkpoints.find((c) => Date.parse(c.eta) > Date.parse(end))
  if (!first) return null
  return (
    <Alert severity="info">
      Forecast beyond 48 h for checkpoints after {formatDayTime(end, first.timeZone)}. It is less certain, so check again
      before you leave.
    </Alert>
  )
}
