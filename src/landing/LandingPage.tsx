import RouteIcon from '@mui/icons-material/Route'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { RiskChip } from '../components/RiskChip'
import { RiskLegend } from '../components/RiskLegend'
import { formatDuration } from '../lib/format'
import { APP_PATH } from '../lib/page'
import { bandText, RISK, RISK_LEVELS } from '../lib/risk'
import type { RiskLevel } from '../types'
import { EXAMPLE } from './example'

const STEPS = [
  { title: 'Enter the trip', text: 'Origin, destination, departure time and load weight. Heavier loads get stricter wind limits.' },
  { title: 'Compare three routes', text: 'Each route is checked every 10, 25 or 50 miles, for the hour your truck gets there.' },
  { title: 'Go, or wait', text: 'See the safest route and why. If none is safe, SafeHaul tells you not to depart.' },
]

const LOAD_RULES = [
  'Wind of 35 to 44 mph is Severe over 40,000 lb.',
  'Wind of 45 to 54 mph is No Travel over 30,000 lb.',
  'Wind of 55 mph or more is No Travel with any load.',
]

const SOURCES = [
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
  { name: 'OpenFreeMap', url: 'https://openfreemap.org/' },
  { name: 'OSRM', url: 'https://project-osrm.org/' },
  { name: 'Open-Meteo', url: 'https://open-meteo.com/' },
  { name: 'GeoNames', url: 'https://www.geonames.org/' },
]

const LONGEST = Math.max(...EXAMPLE.map((route) => route.minutes))

/** One gradient with hard stops, so no seam shows between checkpoints. */
function riskBar(levels: RiskLevel[]) {
  const stops = levels.map((level, i) => `${RISK[level].color} ${(i / levels.length) * 100}% ${((i + 1) / levels.length) * 100}%`)
  return `linear-gradient(to right, ${stops.join(', ')})`
}

function PlanButton({ large = false }: { large?: boolean }) {
  return (
    <Button href={APP_PATH} variant="contained" size={large ? 'large' : 'medium'} sx={{ minHeight: large ? 52 : 44, px: large ? 4 : 2.5 }}>
      Plan a trip
    </Button>
  )
}

function Section({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <Container component="section" maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
      <Typography variant="h2" sx={{ fontSize: { xs: '1.625rem', md: '2.25rem' }, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{title}</Typography>
      <Typography color="textSecondary" sx={{ mt: 1.5, mb: { xs: 4, md: 5 }, maxWidth: '62ch', fontSize: '1.0625rem' }}>{intro}</Typography>
      {children}
    </Container>
  )
}

function Hero() {
  return (
    <Container
      component="section" maxWidth="lg"
      sx={{ display: 'grid', gridTemplateColumns: { md: '5fr 6fr' }, alignItems: 'center', columnGap: 4, pt: { xs: 4, md: 0 } }}
    >
      <Box>
        <Typography variant="h1" sx={{ fontSize: { xs: '2.375rem', sm: '3rem', lg: '3.75rem' }, lineHeight: 1.06, letterSpacing: '-0.035em', textWrap: 'balance' }}>
          Know the weather before your truck gets there
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 2.5, mb: 4, maxWidth: '46ch', fontSize: { xs: '1.0625rem', md: '1.1875rem' }, lineHeight: 1.55 }}>
          SafeHaul compares three truck routes across the US, checks the forecast for the hour you reach each point, and
          recommends the safest one.
        </Typography>
        <PlanButton large />
      </Box>
      <Box component="figure" sx={{
        m: 0, mt: { xs: 3, md: 0 },
        // Wide windows let the map grow past the text column.
        mr: { lg: 'max(-112px, calc((1200px - 100vw) / 2))' },
      }}>
        <Box
          component="img" src="/landing/routes-map.webp" width={1600} height={1460} fetchPriority="high"
          alt="Map of three routes from Dallas to Denver. Route A crosses No Travel weather, Route B crosses Severe weather, and Route C is clear."
          sx={{
            display: 'block', width: 1, height: 'auto', maxHeight: { md: 'calc(100dvh - 110px)' }, objectFit: 'contain',
            // The map has no frame: its edges fade into the page.
            maskImage: 'linear-gradient(to right, transparent, #000 9%, #000 91%, transparent), linear-gradient(to bottom, transparent, #000 5%, #000 93%, transparent)',
            maskComposite: 'intersect',
          }}
        />
        <Typography component="figcaption" variant="caption" color="textSecondary" sx={{ display: 'block', textAlign: 'center' }}>
          Dallas to Denver in SafeHaul, with simulated weather
        </Typography>
      </Box>
    </Container>
  )
}

function Example() {
  return (
    <Section
      title="The fastest route can be the wrong one"
      intro="The road can be clear when you leave and dangerous six hours later. Here is Dallas to Denver, leaving at 6:00 AM with 36,000 lb. The longer the bar, the longer the drive."
    >
      <Stack spacing={4}>
        {EXAMPLE.map((route) => {
          const worst = RISK[Math.max(...route.levels) as keyof typeof RISK]
          return (
            <Box key={route.id}>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', columnGap: 3, mb: 1.25 }}>
                <Typography sx={{ fontWeight: 600, fontSize: '1.0625rem' }}>
                  Route {route.id}, {formatDuration(route.minutes * 60)}
                  <Typography component="span" color="textSecondary" sx={{ ml: 1.5 }}>{route.name}</Typography>
                </Typography>
                <Typography sx={{ fontWeight: 600, color: worst.text }}>{route.outcome}</Typography>
              </Stack>
              <Box aria-hidden sx={{ width: `${(route.minutes / LONGEST) * 100}%`, height: 28, borderRadius: 1, backgroundImage: riskBar(route.levels) }} />
            </Box>
          )
        })}
      </Stack>
      <Stack direction={{ xs: 'column', md: 'row' }} sx={{ mt: 4, gap: 1.5, justifyContent: 'space-between' }}>
        <RiskLegend />
        <Typography variant="caption" color="textSecondary">Real roads and drive times, simulated weather</Typography>
      </Stack>
    </Section>
  )
}

function HowItWorks() {
  return (
    <Section title="From trip to decision in three steps" intro="No account and no setup. Move the slider to see how the weather changes over the 48 hours after you leave.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '4fr 8fr' }, gap: { xs: 4, md: 6 }, alignItems: 'center' }}>
        <Stack component="ol" spacing={3.5} sx={{ m: 0, pl: 3, '& > li::marker': { color: 'primary.main', fontWeight: 700 } }}>
          {STEPS.map(({ title, text }) => (
            <Box component="li" key={title} sx={{ pl: 1 }}>
              <Typography sx={{ fontWeight: 700, fontSize: '1.0625rem' }}>{title}</Typography>
              <Typography color="textSecondary" sx={{ mt: 0.5 }}>{text}</Typography>
            </Box>
          ))}
        </Stack>
        <Box component="picture" sx={{ display: 'block', textAlign: 'center' }}>
          <source media="(max-width: 899px)" srcSet="/landing/app-phone.webp" width={780} height={1688} />
          <Box
            component="img" src="/landing/app-desktop.webp" width={2880} height={1800} loading="lazy"
            alt="SafeHaul showing three compared routes, the recommended one, the weather map and the forecast slider."
            sx={{ width: { xs: 'min(100%, 320px)', md: 1 }, height: 'auto', borderRadius: 1, border: 1, borderColor: 'divider' }}
          />
        </Box>
      </Box>
    </Section>
  )
}

function Rules() {
  return (
    <Section title="Clear limits, not guesses" intro="Each checkpoint takes the worst of wind, rain and snow. A route with any No Travel weather is never recommended.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '8fr 4fr' }, gap: { xs: 4, md: 6 } }}>
        <Table sx={{ '& th, & td': { px: { xs: 0.5, sm: 2 } }, '& td': { fontSize: { xs: '0.8125rem', sm: '0.9375rem' }, whiteSpace: 'nowrap' } }}>
          <TableHead>
            <TableRow>
              <TableCell>Risk</TableCell>
              <TableCell>Wind (mph)</TableCell>
              <TableCell>Rain (in/hr)</TableCell>
              <TableCell>Snow (in/hr)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {RISK_LEVELS.map((level) => (
              <TableRow key={level}>
                <TableCell><RiskChip level={level} /></TableCell>
                <TableCell>{bandText('wind', level)}</TableCell>
                <TableCell>{bandText('rain', level)}</TableCell>
                <TableCell>{bandText('snow', level)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Box>
          <Typography variant="h2" component="h3">Heavy loads lower the wind limit</Typography>
          <Stack spacing={1.5} sx={{ mt: 1.5 }}>
            {LOAD_RULES.map((rule) => <Typography key={rule} color="textSecondary">{rule}</Typography>)}
          </Stack>
          <Typography variant="h2" component="h3" sx={{ mt: 4 }}>What SafeHaul does not check</Typography>
          <Typography color="textSecondary" sx={{ mt: 1.5 }}>
            Low bridges, truck weight limits and rest stops. Drive times are for cars, so check your route before you leave.
          </Typography>
        </Box>
      </Box>
    </Section>
  )
}

export default function LandingPage() {
  return (
    <>
      <Container component="header" maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <RouteIcon color="primary" />
          <Typography variant="h2" component="p">SafeHaul</Typography>
        </Stack>
        <PlanButton />
      </Container>
      <main>
        <Hero />
        <Example />
        <HowItWorks />
        <Rules />
        <Container component="section" maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
          <Typography variant="h2" sx={{ mb: 3, fontSize: { xs: '1.625rem', md: '2.25rem' }, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            Check your next haul
          </Typography>
          <PlanButton large />
        </Container>
      </main>
      <Divider />
      <Container component="footer" maxWidth="lg" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 2, py: 3 }}>
        <Typography variant="body2" color="textSecondary">
          Data from{' '}
          {SOURCES.map(({ name, url }, i) => (
            <span key={name}>
              {i > 0 && (i === SOURCES.length - 1 ? ' and ' : ', ')}
              <Link href={url} color="inherit">{name}</Link>
            </span>
          ))}
        </Typography>
        <Link href="https://github.com/Adama-mariko/safehaul-web" variant="body2">Source code on GitHub</Link>
      </Container>
    </>
  )
}
