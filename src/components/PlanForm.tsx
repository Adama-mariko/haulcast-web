import SwapVertIcon from '@mui/icons-material/SwapVert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Slider from '@mui/material/Slider'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import type { FieldRef } from '@mui/x-date-pickers/models'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import dayjs, { type Dayjs } from 'dayjs'
import { useState, type Ref } from 'react'
import type { ApiError } from '../api'
import { readDemoWeather } from '../lib/demo'
import { loadRuleHint, RISK } from '../lib/risk'
import type { IntervalMiles, Place, TripRequest } from '../types'
import { ErrorAlert } from './ErrorAlert'
import { IntervalToggle } from './IntervalToggle'
import { PlaceField } from './PlaceField'

const MAX_LOAD_LB = 80_000
/** Departures reach 48 hours ahead. The origin's clock can be a few hours ahead of the browser's. */
const MAX_HOURS_AHEAD = 48 + 6

interface Props {
  error: ApiError | null
  /** Lets the results send the driver straight to the departure date. */
  departureField: Ref<FieldRef<Dayjs | null>>
  /** Called when any field changes, so an error about the previous trip does not linger. */
  onEdit: () => void
  onSubmit: (request: TripRequest) => void
}

export function PlanForm({ error, departureField, onEdit, onSubmit }: Props) {
  const [origin, setOrigin] = useState<Place | null>(null)
  const [destination, setDestination] = useState<Place | null>(null)
  const [departure, setDeparture] = useState<Dayjs | null>(() => dayjs().add(1, 'day').hour(6).startOf('hour'))
  const [load, setLoad] = useState('36000')
  const [intervalMiles, setIntervalMiles] = useState<IntervalMiles>(25)
  const [submitted, setSubmitted] = useState(false)

  /** Wraps a setter so that using the field also clears the last error. */
  const editing = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    onEdit()
  }
  const loadLb = Number(load)
  const problems = {
    origin: origin ? undefined : 'Pick an origin from the list.',
    destination: !destination ? 'Pick a destination from the list.'
      : destination.lat === origin?.lat && destination.lon === origin.lon ? 'Destination must differ from the origin.'
        : undefined,
    departure: !departure?.isValid() ? 'Enter a date and time.'
      // One day of slack: the origin's time zone can differ from the browser's.
      : departure.isBefore(dayjs().startOf('day')) ? 'Departure is in the past.'
        // Django knows the origin's clock, so it decides whether the departure is too far ahead.
        : undefined,
    load: load !== '' && loadLb >= 0 && loadLb <= MAX_LOAD_LB ? undefined : 'Enter a weight from 0 to 80,000 lb.',
  }
  const shown = submitted ? problems : ({} as Partial<typeof problems>)
  const hint = loadRuleHint(loadLb)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!origin || !destination || !departure || Object.values(problems).some(Boolean)) return
    onSubmit({ origin, destination, departureLocal: departure.format('YYYY-MM-DDTHH:mm'), loadLb, intervalMiles, demoWeather: readDemoWeather() })
  }

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} onInput={onEdit} spacing={2.25} sx={{ p: 2.5 }}>
      <Box>
        <Typography variant="h1">Where are you hauling?</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.75 }}>
          Three routes, with the weather checked where your truck will be when it gets there.
        </Typography>
      </Box>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Stack spacing={1.75} sx={{ flex: 1, minWidth: 0 }}>
          <PlaceField label="Origin" value={origin} onChange={editing(setOrigin)} error={shown.origin} />
          <PlaceField label="Destination" value={destination} onChange={editing(setDestination)} error={shown.destination} />
        </Stack>
        <Tooltip title="Swap origin and destination">
          <IconButton
            aria-label="Swap origin and destination" sx={{ width: 44, height: 44 }}
            onClick={() => {
              setOrigin(destination)
              setDestination(origin)
              onEdit()
            }}
          >
            <SwapVertIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box>
        <Stack direction="row" spacing={1.25}>
          <DatePicker
            label="Departure date" value={departure} onChange={editing(setDeparture)}
            minDate={dayjs().startOf('day')} maxDate={dayjs().add(MAX_HOURS_AHEAD, 'hour')} format="MM/DD/YYYY"
            slotProps={{ field: { fieldRef: departureField }, textField: { fullWidth: true, error: !!shown.departure }, openPickerButton: { sx: { width: 44, height: 44 } } }}
          />
          <TimePicker
            label="Departure time" ampm value={departure} onChange={editing(setDeparture)} format="h:mm A"
            slotProps={{ textField: { fullWidth: true, error: !!shown.departure }, openPickerButton: { sx: { width: 44, height: 44 } } }}
          />
        </Stack>
        <Typography variant="caption" color={shown.departure ? 'error' : 'textSecondary'} sx={{ display: 'block', mt: 0.5, mx: 0.5 }}>
          {shown.departure ?? (origin ? `Local time in ${origin.label}` : 'Local time at the origin')}
        </Typography>
      </Box>

      <Box>
        <TextField
          fullWidth label="Load weight" value={load === '' ? '' : loadLb.toLocaleString('en-US')} error={!!shown.load}
          onChange={(event) => setLoad(event.target.value.replace(/\D/g, '').slice(0, 6))}
          slotProps={{
            htmlInput: { inputMode: 'numeric' },
            input: { endAdornment: <InputAdornment position="end">lb</InputAdornment> },
          }}
        />
        <Box sx={{ px: 1.25, pt: 0.5 }}>
          <Slider
            aria-label="Load weight" min={0} max={MAX_LOAD_LB} step={500} value={Math.min(loadLb, MAX_LOAD_LB)}
            getAriaValueText={(value) => `${value.toLocaleString('en-US')} pounds`}
            onChange={(_, value) => editing(setLoad)(String(value))}
          />
        </Box>
        <Typography variant="caption" sx={{ display: 'block', mx: 0.5, color: shown.load ? 'error.main' : hint.level ? RISK[hint.level].text : 'text.secondary' }}>
          {shown.load ?? hint.text}
        </Typography>
      </Box>

      <Box>
        <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 0.75 }}>
          Check the weather every
        </Typography>
        <IntervalToggle value={intervalMiles} onChange={editing(setIntervalMiles)} />
      </Box>

      {error && (
        <ErrorAlert error={error}>
          {error.latestDepartureLocal && (
            <Button
              color="inherit" variant="outlined" sx={{ mt: 1, display: 'block', minHeight: 44 }}
              onClick={() => editing(setDeparture)(dayjs(error.latestDepartureLocal))}
            >
              Use latest possible departure
            </Button>
          )}
        </ErrorAlert>
      )}

      <Button type="submit" variant="contained" size="large" sx={{ minHeight: 52 }}>
        {error ? 'Try again' : 'Compare 3 routes'}
      </Button>
    </Stack>
  )
}
