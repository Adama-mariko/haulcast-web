import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import type { IntervalMiles } from '../types'

const INTERVALS: IntervalMiles[] = [10, 25, 50]

interface Props {
  value: IntervalMiles
  onChange: (value: IntervalMiles) => void
  disabled?: boolean
}

export function IntervalToggle({ value, onChange, disabled }: Props) {
  return (
    <ToggleButtonGroup
      exclusive fullWidth size="small" value={value} disabled={disabled}
      aria-label="Weather checkpoint interval"
      onChange={(_, next: IntervalMiles | null) => next && onChange(next)}
    >
      {INTERVALS.map((miles) => <ToggleButton key={miles} value={miles}>{miles} mi</ToggleButton>)}
    </ToggleButtonGroup>
  )
}
