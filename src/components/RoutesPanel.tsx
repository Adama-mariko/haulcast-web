import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import BlockIcon from '@mui/icons-material/Block'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import { alpha } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import type { ApiError } from '../api'
import { formatDayTime, formatPounds } from '../lib/format'
import { RISK } from '../lib/risk'
import type { IntervalMiles, TripPlan } from '../types'
import { BeyondWindow } from './BeyondWindow'
import { ErrorAlert } from './ErrorAlert'
import { IntervalToggle } from './IntervalToggle'
import { RouteCard } from './RouteCard'
import { StaleWeather } from './StaleWeather'

interface Props {
  plan: TripPlan
  selectedId: string
  loading: boolean
  error: ApiError | null
  onSelect: (id: string) => void
  onIntervalChange: (interval: IntervalMiles) => void
  onEditTrip: () => void
  onChangeDeparture: () => void
  onShowCheckpoints: () => void
}

export function RoutesPanel({
  plan, selectedId, loading, error, onSelect, onIntervalChange, onEditTrip, onChangeDeparture, onShowCheckpoints,
}: Props) {
  const { request, recommendedRouteId } = plan
  const originZone = plan.routes[0].checkpoints[0].timeZone

  const selected = plan.routes.find((route) => route.id === selectedId)
  const routes = [...plan.routes].sort((a, b) => Number(b.id === recommendedRouteId) - Number(a.id === recommendedRouteId))

  return (
    <>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.5 }}>
        <IconButton aria-label="Edit trip" onClick={onEditTrip} sx={{ width: 44, height: 44 }}><ArrowBackIcon /></IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h2" component="h1">{request.origin.label} to {request.destination.label}</Typography>
          <Typography variant="caption" color="textSecondary">
            {formatDayTime(plan.departure, originZone)}, {formatPounds(request.loadLb)} load
          </Typography>
        </Box>
      </Stack>
      <Divider />
      {loading && <LinearProgress aria-label="Updating routes" />}

      <Stack spacing={1.5} sx={{ p: 1.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="textSecondary" sx={{ flexShrink: 0 }}>Weather checked every</Typography>
          <IntervalToggle value={request.intervalMiles} onChange={onIntervalChange} disabled={loading} />
        </Stack>
        {recommendedRouteId ? (
          <Alert severity="success" icon={<VerifiedUserIcon fontSize="inherit" />}>
            <AlertTitle>Take Route {recommendedRouteId}</AlertTitle>
            {plan.recommendationReason}
          </Alert>
        ) : (
          <Alert
            severity="error" icon={<BlockIcon fontSize="inherit" />}
            sx={{ color: RISK[5].text, bgcolor: alpha(RISK[5].color, 0.14), border: 1, borderColor: RISK[5].color, '& .MuiAlert-icon': { color: RISK[5].color } }}
          >
            <AlertTitle>No safe route at this departure time. Do not depart.</AlertTitle>
            {plan.recommendationReason}
            <Button color="inherit" variant="outlined" onClick={onChangeDeparture} sx={{ mt: 1, display: 'block', minHeight: 44 }}>
              Change departure time
            </Button>
          </Alert>
        )}
        <StaleWeather plan={plan} />
        {selected && <BeyondWindow plan={plan} route={selected} />}
        {error && <ErrorAlert error={error} />}
        {plan.routes.length < 3 && (
          <Alert severity="info">
            Only {plan.routes.length === 1 ? 'one distinct route was' : `${plan.routes.length} distinct routes were`} found between these places.
          </Alert>
        )}
        {routes.map((route) => (
          <RouteCard
            key={route.id} route={route} selected={route.id === selectedId}
            recommended={route.id === recommendedRouteId} onSelect={() => onSelect(route.id)}
          />
        ))}
        <Button variant="contained" size="large" onClick={onShowCheckpoints} sx={{ minHeight: 44 }}>
          View Route {selectedId} checkpoints
        </Button>
        <Typography variant="caption" color="textSecondary">
          Routes with No Travel weather are never recommended. The others rank by fewest Severe miles, fewest High
          miles, lowest average risk, then shortest time. Average risk is weighted by miles.
        </Typography>
        <Typography variant="caption" color="textSecondary">
          Routes don’t account for low bridges or truck weight limits, and times don’t include rest stops. Check before you drive.
        </Typography>
      </Stack>
    </>
  )
}
