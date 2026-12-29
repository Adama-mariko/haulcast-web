import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { RISK, RISK_LEVELS } from '../lib/risk'

export function RiskLegend() {
  return (
    <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.25 }}>
      {RISK_LEVELS.map((level) => (
        <Stack key={level} direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: RISK[level].color }} />
          <Typography variant="caption" color="textSecondary">{RISK[level].label}</Typography>
        </Stack>
      ))}
    </Stack>
  )
}
