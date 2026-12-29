import '@fontsource-variable/overpass'
import RouteIcon from '@mui/icons-material/Route'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import { alpha } from '@mui/material/styles'
import type SvgIcon from '@mui/material/SvgIcon'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { APP_PATH } from '../lib/page'
import { RISK } from '../lib/risk'
import type { RiskLevel } from '../types'
import { useSeen } from '../hooks/useSeen'
import { Reveal } from './Reveal'
import { DISPLAY, heading, MOTION_OK } from './style'

export function Logo() {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 36, height: 36, borderRadius: 0.75, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText' }}>
        <RouteIcon fontSize="small" />
      </Box>
      <Typography component="span" sx={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: '1.375rem', letterSpacing: '-0.02em', lineHeight: 1, pt: 0.5 }}>HaulCast</Typography>
    </Stack>
  )
}

export function PlanButton({ large = false }: { large?: boolean }) {
  return (
    <Button href={APP_PATH} variant="contained" size={large ? 'large' : 'medium'} sx={{ minHeight: large ? 54 : 44, px: large ? 4 : { xs: 1.75, sm: 2.5 }, whiteSpace: 'nowrap', fontSize: large ? '1.0625rem' : undefined }}>
      Plan a trip
    </Button>
  )
}

export function IconTile({ icon: Icon, size = 48 }: { icon: typeof SvgIcon; size?: number }) {
  return (
    <Box sx={(theme) => ({
      width: size, height: size, flexShrink: 0, borderRadius: 1, display: 'grid', placeItems: 'center',
      color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.12), border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
    })}>
      <Icon />
    </Box>
  )
}

export function Card({ children }: { children: ReactNode }) {
  return <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 }, height: 1, transition: 'border-color 200ms', '&:hover': { borderColor: 'primary.main' } }}>{children}</Paper>
}

/** One gradient with hard stops, so no seam shows between checkpoints. */
interface RiskBarProps {
  levels: RiskLevel[]
  height: number
  /** Drive time of the route: longer drives fill more slowly. */
  minutes: number
  delay?: number
}

export function RiskBar({ levels, height, minutes, delay = 0 }: RiskBarProps) {
  const [ref, seen] = useSeen()
  const stops = levels.map((level, i) => `${RISK[level].color} ${(i / levels.length) * 100}% ${((i + 1) / levels.length) * 100}%`)
  return (
    <Box
      ref={ref} aria-hidden
      sx={{
        height, borderRadius: 1, backgroundImage: `linear-gradient(to right, ${stops.join(', ')})`,
        [MOTION_OK]: { clipPath: seen ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)', transition: `clip-path ${minutes * 2.2}ms linear ${delay}ms` },
      }}
    />
  )
}

interface SectionProps {
  id?: string
  title: string
  intro: string
  /** Alternate sections sit on a darker band. */
  dark?: boolean
  children: ReactNode
}

export function Section({ id, title, intro, dark, children }: SectionProps) {
  return (
    <Box component="section" id={id} sx={{ scrollMarginTop: 68, py: { xs: 8, md: 13 }, bgcolor: dark ? '#0a1018' : undefined }}>
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', maxWidth: 720, mx: 'auto', mb: { xs: 5, md: 7 } }}>
          <Reveal>
            <Typography variant="h2" sx={{ ...heading, fontSize: { xs: '2rem', md: '2.875rem' }, lineHeight: 1.12 }}>{title}</Typography>
            <Typography color="textSecondary" sx={{ mt: 2, fontSize: { xs: '1.0625rem', md: '1.125rem' }, lineHeight: 1.6 }}>{intro}</Typography>
          </Reveal>
        </Box>
        {children}
      </Container>
    </Box>
  )
}
