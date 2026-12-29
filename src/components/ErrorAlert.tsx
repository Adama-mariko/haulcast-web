import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import type { ApiError, ApiErrorCode } from '../api/errors'

const TITLES: Record<ApiErrorCode, string> = {
  places_unavailable: 'City search unavailable',
  departure_out_of_range: 'No forecast for this departure',
  routes_unavailable: 'Routes unavailable',
  weather_unavailable: 'Weather unavailable',
  invalid_request: 'Check the trip details',
  rate_limited: 'Too many requests',
  network: 'Connection problem',
}

export function ErrorAlert({ error, action, children }: { error: ApiError; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Alert severity="error" action={action}>
      <AlertTitle>{TITLES[error.code]}</AlertTitle>
      {error.message}
      {children}
    </Alert>
  )
}
