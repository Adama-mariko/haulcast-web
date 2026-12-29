import Chip from '@mui/material/Chip'
import { alpha } from '@mui/material/styles'
import { RISK } from '../lib/risk'
import type { RiskLevel } from '../types'

/** Always spells the level out, so color is never the only signal. */
export function RiskChip({ level }: { level: RiskLevel }) {
  const { label, color, text } = RISK[level]
  return <Chip size="small" label={label} sx={{ color: text, bgcolor: alpha(color, 0.15) }} />
}
