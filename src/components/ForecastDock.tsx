import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Slider from '@mui/material/Slider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useMemo } from 'react'
import type { ApiError } from '../api'
import { FORECAST_HOURS, HOUR_STEP, toStep, useForecastHour, useIsPlaying, type ForecastClock } from '../lib/forecastClock'
import { formatDayTime, formatMiles, formatOffset, formatTick, formatWeather } from '../lib/format'
import { truckAt } from '../lib/truck'
import { MONO } from '../theme'
import type { RouteOption, TripPlan } from '../types'
import { ErrorAlert } from './ErrorAlert'
import { RiskChip } from './RiskChip'
import { RiskLegend } from './RiskLegend'

interface Props {
  plan: TripPlan
  route: RouteOption
  clock: ForecastClock
  forecastError: ApiError | null
  onRetryForecast: () => void
}

export function ForecastDock({ plan, route, clock, forecastError, onRetryForecast }: Props) {
  const hour = useForecastHour(clock)
  const shownHour = toStep(hour)
  const playing = useIsPlaying(clock)
  const departureMs = Date.parse(plan.departure)
  const originZone = route.checkpoints[0].timeZone
  const label = formatDayTime(departureMs + shownHour * 3_600_000, originZone)
  const truck = truckAt(route, plan.departure, hour)
  const marks = useMemo(
    () => [0, 12, 24, 36, 48].map((value) => ({ value, label: formatTick(departureMs + value * 3_600_000, originZone) })),
    [departureMs, originZone],
  )

  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.25, md: 2 }, borderRadius: { xs: 0, md: 1 } }}>
      {forecastError && (
        <Box sx={{ mb: 1.5 }}>
          <ErrorAlert error={forecastError} action={<Button color="inherit" onClick={onRetryForecast}>Try again</Button>} />
        </Box>
      )}
      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={{ xs: 0.5, lg: 3 }}>
        <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
          <IconButton
            aria-label={playing ? 'Pause forecast' : 'Play forecast'}
            onClick={() => (playing ? clock.pause() : clock.play())}
            sx={{ width: 48, height: 48, bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.light' } }}
          >
            {playing ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0, pl: 1, pr: { xs: 2, md: 3 } }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{label}</Typography>
              <Typography variant="caption" color="textSecondary" noWrap sx={{ fontFamily: MONO, flexShrink: 0 }}>
                {formatOffset(shownHour)}
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}> of 48 h</Box>
              </Typography>
            </Stack>
            <Slider
              aria-label="Forecast hour after departure" min={0} max={FORECAST_HOURS} step={HOUR_STEP} value={hour} marks={marks}
              getAriaValueText={() => label}
              onChange={(_, value) => {
                if (playing) clock.pause()
                clock.setHour(value as number)
              }}
              sx={{
                display: 'block', mb: 2,
                // The thumb must track the pointer and playback exactly.
                '& .MuiSlider-thumb, & .MuiSlider-track': { transition: 'none' },
                '& .MuiSlider-markLabel': { fontSize: '0.6875rem', color: 'text.secondary' },
              }}
            />
          </Box>
        </Stack>
        <Box sx={{ width: { lg: 270 }, flexShrink: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 24 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
              {truck.arrived ? `Arrived in ${plan.request.destination.label}` : `Truck at mile ${Math.round(truck.mile)}`}
            </Typography>
            {!truck.arrived && <RiskChip level={truck.checkpoint.level} />}
          </Stack>
          <Typography variant="caption" color="textSecondary" noWrap sx={{ display: 'block' }}>
            {truck.arrived ? `${formatMiles(route.distanceMiles)} on Route ${route.id}` : `${truck.checkpoint.near}. ${truck.checkpoint.reason}`}
          </Typography>
          <Typography variant="caption" sx={{ display: 'block' }}>{formatWeather(truck.checkpoint)}</Typography>
          <Box sx={{ mt: 0.75 }}><RiskLegend /></Box>
        </Box>
      </Stack>
    </Paper>
  )
}
