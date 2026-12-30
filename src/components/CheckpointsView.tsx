import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ApiError } from '../api'
import { formatAverageRisk, formatDayTime, formatDuration, formatMiles, formatPounds, formatTime } from '../lib/format'
import { RISK } from '../lib/risk'
import { MONO } from '../theme'
import type { IntervalMiles, RiskLevel, RouteOption, TripPlan } from '../types'
import { BeyondWindow } from './BeyondWindow'
import { ErrorAlert } from './ErrorAlert'
import { IntervalToggle } from './IntervalToggle'
import { RiskChip } from './RiskChip'
import { RiskLegend } from './RiskLegend'
import { StaleWeather } from './StaleWeather'

const mono = { fontFamily: MONO, whiteSpace: 'nowrap' } as const

function Summary({ label, value, note, color }: { label: string; value: string; note: string; color?: string }) {
  return (
    <Box>
      <Typography variant="body2" color="textSecondary">{label}</Typography>
      <Typography sx={{ fontSize: '1.375rem', fontWeight: 700, color }}>{value}</Typography>
      <Typography variant="caption" color="textSecondary">{note}</Typography>
    </Box>
  )
}

interface Props {
  plan: TripPlan
  route: RouteOption
  loading: boolean
  error: ApiError | null
  onBack: () => void
  onIntervalChange: (interval: IntervalMiles) => void
}

export function CheckpointsView({ plan, route, loading, error, onBack, onIntervalChange }: Props) {
  const { checkpoints, milesByLevel } = route
  const first = checkpoints[0]
  const last = checkpoints[checkpoints.length - 1]
  const tint = (level: RiskLevel) => (milesByLevel[level] > 0 ? RISK[level].text : undefined)

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
      <Stack direction="row" useFlexGap spacing={2} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Button startIcon={<ArrowBackIcon />} variant="outlined" onClick={onBack} sx={{ minHeight: 44 }}>Map</Button>
        <Box sx={{ flex: '1 1 260px' }}>
          <Stack direction="row" useFlexGap spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="h1">Route {route.id}: {route.name}</Typography>
            {route.id === plan.recommendedRouteId && <Chip size="small" color="success" label="Recommended" />}
            {plan.request.demoWeather && <Chip size="small" color="warning" label="Demo weather" />}
          </Stack>
          <Typography variant="body2" color="textSecondary">
            {plan.request.origin.label} to {plan.request.destination.label}, {formatDayTime(plan.departure, first.timeZone)},{' '}
            {formatPounds(plan.request.loadLb)} load
          </Typography>
        </Box>
        <Box sx={{ width: 210 }}>
          <IntervalToggle value={plan.request.intervalMiles} onChange={onIntervalChange} disabled={loading} />
        </Box>
      </Stack>
      <Box sx={{ height: 4, my: 1.5 }}>{loading && <LinearProgress aria-label="Updating checkpoints" />}</Box>
      {plan.weatherOutdatedSince && <Box sx={{ mb: 2 }}><StaleWeather plan={plan} /></Box>}
      <Box sx={{ mb: 2, '&:empty': { display: 'none' } }}><BeyondWindow plan={plan} route={route} /></Box>
      {error && <Box sx={{ mb: 2 }}><ErrorAlert error={error} /></Box>}

      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)', lg: 'repeat(7, auto)' }, gap: 2.5 }}>
          <Summary label="Arrival" value={formatTime(last.eta, last.timeZone)}
            note={`${formatDuration(route.durationSeconds)}, ${formatMiles(route.distanceMiles)}`} />
          <Summary label="Low" value={formatMiles(milesByLevel[1])} note="Below every limit" color={tint(1)} />
          <Summary label="Moderate" value={formatMiles(milesByLevel[2])} note="Counts in average risk" color={tint(2)} />
          <Summary label="High" value={formatMiles(milesByLevel[3])} note="Second ranking rule" color={tint(3)} />
          <Summary label="Severe" value={formatMiles(milesByLevel[4])} note="First ranking rule" color={tint(4)} />
          <Summary label="No Travel" value={formatMiles(milesByLevel[5])} note="Must be 0 to recommend" color={tint(5)} />
          <Summary label="Average risk" value={`${route.averageRisk.toFixed(2)} / 5`} note="1 is Low, 5 is No Travel" />
        </Box>

        <Stack direction="row" sx={{ alignItems: 'flex-end', height: 72, gap: '2px', mt: 3 }}>
          {checkpoints.map((c) => (
            <Tooltip key={c.mile} title={`Mile ${Math.round(c.mile)}, ${formatTime(c.eta, c.timeZone)}: ${RISK[c.level].label}`}>
              <Box sx={{ flex: 1, height: `${c.level * 20}%`, bgcolor: RISK[c.level].color, borderRadius: '2px 2px 0 0' }} />
            </Tooltip>
          ))}
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75, mb: 1.5 }}>
          <Typography variant="caption" color="textSecondary">{first.near}, {formatTime(first.eta, first.timeZone)}</Typography>
          <Typography variant="caption" color="textSecondary">{last.near}, {formatTime(last.eta, last.timeZone)}</Typography>
        </Stack>
        <RiskLegend />
        <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1.5 }}>
          Average risk is miles at each level × level (Low 1 to No Travel 5): {formatAverageRisk(route)}
        </Typography>
      </Paper>

      <Typography variant="h2" sx={{ mt: 3, mb: 1 }}>
        {checkpoints.length} checkpoints, each with the weather at the truck’s arrival
      </Typography>
      <TableContainer component={Paper} variant="outlined" tabIndex={0} aria-label="Checkpoints">
        <Table size="small" sx={{ minWidth: 860 }}>
          <TableHead>
            <TableRow>
              <TableCell align="right">Mile</TableCell>
              <TableCell>Near</TableCell>
              <TableCell>Arrival (local)</TableCell>
              <TableCell align="right">Wind (mph)</TableCell>
              <TableCell align="right">Rain (in/hr)</TableCell>
              <TableCell align="right">Snow (in/hr)</TableCell>
              <TableCell>Risk</TableCell>
              <TableCell>Reason</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {checkpoints.map((c) => (
              <TableRow key={c.mile} hover>
                <TableCell align="right" sx={mono}>{Math.round(c.mile)}</TableCell>
                <TableCell>{c.near}</TableCell>
                <TableCell sx={mono}>{formatTime(c.eta, c.timeZone)}</TableCell>
                <TableCell align="right" sx={mono}>{Math.round(c.windMph)}</TableCell>
                <TableCell align="right" sx={mono}>{c.rainInHr.toFixed(2)}</TableCell>
                <TableCell align="right" sx={mono}>{c.snowInHr.toFixed(1)}</TableCell>
                <TableCell><RiskChip level={c.level} /></TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{c.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  )
}
