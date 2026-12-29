import Paper from '@mui/material/Paper'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import type { HeatmapLayer } from '../types'

const LAYERS: { value: HeatmapLayer; label: string }[] = [
  { value: 'risk', label: 'Risk' },
  { value: 'wind', label: 'Wind' },
  { value: 'rain', label: 'Rain' },
  { value: 'snow', label: 'Snow' },
  { value: 'off', label: 'Off' },
]

export function LayerToggle({ value, onChange }: { value: HeatmapLayer; onChange: (layer: HeatmapLayer) => void }) {
  return (
    <Paper variant="outlined">
      <ToggleButtonGroup
        exclusive size="small" value={value} aria-label="Weather heatmap layer"
        onChange={(_, next: HeatmapLayer | null) => next && onChange(next)}
      >
        {LAYERS.map((layer) => (
          <ToggleButton key={layer.value} value={layer.value} sx={{ px: 1.75, border: 0 }}>{layer.label}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Paper>
  )
}
