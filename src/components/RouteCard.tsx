import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatDuration, formatMiles, formatTime } from '../lib/format'
import { RISK, RISK_LEVELS } from '../lib/risk'
import { MONO } from '../theme'
import type { RouteOption } from '../types'

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Box>
      <Typography variant="caption" color="textSecondary" noWrap sx={{ display: 'block' }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontFamily: MONO, fontSize: '0.8125rem', fontWeight: 600, whiteSpace: 'nowrap', color }}>{value}</Typography>
    </Box>
  )
}

/** Risk of each checkpoint in driving order, from origin to destination. */
export function RiskStrip({ route }: { route: RouteOption }) {
  return (
    <Stack direction="row" aria-hidden sx={{ height: 8, borderRadius: 1, overflow: 'hidden' }}>
      {route.checkpoints.map((c) => <Box key={c.mile} sx={{ flex: 1, bgcolor: RISK[c.level].color }} />)}
    </Stack>
  )
}

interface Props {
  route: RouteOption
  selected: boolean
  recommended: boolean
  onSelect: () => void
}

export function RouteCard({ route, selected, recommended, onSelect }: Props) {
  const arrival = route.checkpoints[route.checkpoints.length - 1]
  const status = route.milesByLevel[5] > 0
    ? { text: 'Do not drive', color: RISK[5].text }
    : recommended ? { text: 'Recommended', color: RISK[1].text } : null

  return (
    <Card variant="outlined" sx={{ flexShrink: 0, bgcolor: selected ? 'action.selected' : 'background.default', borderColor: selected ? 'primary.main' : 'divider' }}>
      <CardActionArea onClick={onSelect} aria-pressed={selected} sx={{ p: 1.5 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Box sx={{
            width: 32, height: 32, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', fontWeight: 700,
            bgcolor: selected ? 'primary.main' : 'divider', color: selected ? 'primary.contrastText' : 'text.primary',
          }}>
            {route.id}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{route.name}</Typography>
            <Typography variant="caption" color="textSecondary">
              {formatMiles(route.distanceMiles)}, arrives {formatTime(arrival.eta, arrival.timeZone)}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatDuration(route.durationSeconds)}</Typography>
            {status && <Typography variant="caption" sx={{ fontWeight: 600, color: status.color }}>{status.text}</Typography>}
          </Box>
        </Stack>
        <Box sx={{ my: 1.25 }}><RiskStrip route={route} /></Box>
        {/* One line on desktop, where all three cards must fit without scrolling. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', md: '1.3fr 1.15fr 0.95fr 0.95fr 1.15fr 0.95fr' }, gap: { xs: 1, md: 0.5 } }}>
          {RISK_LEVELS.map((level) => (
            <Stat key={level} label={RISK[level].label} value={formatMiles(route.milesByLevel[level])}
              color={route.milesByLevel[level] > 0 ? RISK[level].text : undefined} />
          ))}
          <Stat label="Avg risk" value={route.averageRisk.toFixed(2)} />
        </Box>
      </CardActionArea>
    </Card>
  )
}
