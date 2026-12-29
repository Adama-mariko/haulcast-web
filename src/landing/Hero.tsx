import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import { alpha } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { formatDuration } from '../lib/format'
import { RISK } from '../lib/risk'
import { FACTS, PROMISES } from './content'
import { EXAMPLE, worstLevel } from './example'
import { IconTile, PlanButton, RiskBar } from './parts'
import { DrivingTruck } from './DrivingTruck'
import { arrive, glow, heading } from './style'

const VERDICT = { 1: 'Recommended', 4: 'Severe', 5: 'Do not drive' } as Record<number, string>

/** The three compared routes, over the corner of the map. */
function RoutesPanel() {
  return (
    <Paper
      variant="outlined"
      sx={{
        position: { sm: 'absolute' }, left: { sm: 20, md: -24, lg: -44 }, bottom: { sm: 20, md: -36 }, width: { sm: 290, md: 230, lg: 290 }, mt: { xs: 1.5, sm: 0 },
        p: 2, bgcolor: 'background.paper', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
      }}
    >
      <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Take Route C</Typography>
      <Stack spacing={1.5}>
        {[...EXAMPLE].reverse().map((route) => {
          const worst = worstLevel(route)
          return (
            <Box key={route.id}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>{route.id}: {formatDuration(route.minutes * 60)}</Typography>
                <Typography variant="caption" sx={{ fontWeight: 600, color: RISK[worst].text }}>{VERDICT[worst]}</Typography>
              </Stack>
              <RiskBar levels={route.levels} height={8} minutes={route.minutes} delay={900} />
            </Box>
          )
        })}
      </Stack>
    </Paper>
  )
}

export function Hero() {
  return (
    <Box
      component="section"
      sx={(theme) => ({
        pt: { xs: 5, md: 9 }, pb: { xs: 7, md: 10 },
        backgroundImage: `radial-gradient(ellipse 60% 70% at 75% 35%, ${alpha(theme.palette.primary.main, 0.14)}, transparent)`,
      })}
    >
      <Container maxWidth="lg">
        <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'minmax(0, 11fr) minmax(0, 13fr)' }, alignItems: 'center', gap: { xs: 5, md: 5, lg: 10 } }}>
          <Box sx={arrive(0)}>
            <Typography variant="h1" sx={{ ...heading, fontSize: { xs: '2.625rem', sm: '3.25rem', md: '3rem', lg: '3.75rem' }, lineHeight: 1.04 }}>
              Know the weather before your truck gets there
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 2.5, fontSize: { xs: '1.0625rem', lg: '1.1875rem' }, lineHeight: 1.6 }}>
              SafeHaul compares three routes across the US, reads the forecast along each one and recommends the safest.
            </Typography>
            <Stack component="ul" spacing={1.5} sx={{ m: 0, mt: 3, p: 0, listStyle: 'none' }}>
              {PROMISES.map((promise) => (
                <Stack component="li" key={promise} direction="row" spacing={1.5}>
                  <CheckCircleIcon color="primary" fontSize="small" sx={{ mt: 0.25 }} />
                  <Typography>{promise}</Typography>
                </Stack>
              ))}
            </Stack>
            <Stack direction="row" useFlexGap spacing={1.5} sx={{ mt: 4, flexWrap: 'wrap' }}>
              <PlanButton large />
              <Button href="#how-it-works" variant="outlined" size="large" sx={{ minHeight: 54, px: 3 }}>See how it works</Button>
            </Stack>
          </Box>
          <Box component="figure" sx={{ m: 0, position: 'relative', ...arrive(200) }}>
            <Box sx={{ position: 'relative' }}>
              <Box
                component="img" src="/landing/routes-map.webp" width={1600} height={1460} fetchPriority="high"
                alt="Map of three routes from Dallas to Denver. Route A crosses No Travel weather, Route B crosses Severe weather, and Route C is clear."
                sx={{ display: 'block', width: 1, height: 'auto', borderRadius: 1.5, boxShadow: glow }}
              />
              <DrivingTruck />
            </Box>
            <RoutesPanel />
            <Typography
              component="figcaption" variant="caption" color="textSecondary"
              sx={{ position: { md: 'absolute' }, right: 0, bottom: -30, display: 'block', mt: 1.5, textAlign: 'right' }}
            >
              Dallas to Denver, simulated weather
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { sm: 'repeat(3, 1fr)' }, gap: 2, mt: { xs: 6, md: 12 }, ...arrive(400) }}>
          {FACTS.map(({ icon, value, label }) => (
            <Paper key={label} variant="outlined" sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <IconTile icon={icon} />
              <Box>
                <Typography sx={{ ...heading, fontSize: '1.375rem', lineHeight: 1.2 }}>{value}</Typography>
                <Typography variant="body2" color="textSecondary">{label}</Typography>
              </Box>
            </Paper>
          ))}
        </Box>
      </Container>
    </Box>
  )
}
