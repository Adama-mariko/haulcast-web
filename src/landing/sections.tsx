import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { RiskChip } from '../components/RiskChip'
import { RiskLegend } from '../components/RiskLegend'
import { formatDuration } from '../lib/format'
import { bandText, RISK, RISK_LEVELS } from '../lib/risk'
import { FEATURES, LOAD_RULES, STEPS } from './content'
import { EXAMPLE, worstLevel } from './example'
import { Card, IconTile, RiskBar, Section } from './parts'
import { Reveal } from './Reveal'
import { glow, heading } from './style'

const LONGEST = Math.max(...EXAMPLE.map((route) => route.minutes))
const cardTitle = { fontSize: '1.1875rem', mt: 2.5 } as const

export function Example() {
  return (
    <Section
      dark title="The fastest route can be the wrong one"
      intro="A road can be clear when you leave and dangerous six hours later. Dallas to Denver, leaving at 6:00 AM with 36,000 lb:"
    >
      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 5 } }}>
        <Stack spacing={4}>
          {EXAMPLE.map((route) => (
            <Box key={route.id}>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', columnGap: 3, mb: 1.25 }}>
                <Typography sx={{ fontWeight: 600, fontSize: '1.0625rem' }}>
                  Route {route.id}, {formatDuration(route.minutes * 60)}
                  <Typography component="span" color="textSecondary" sx={{ ml: 1.5 }}>{route.name}</Typography>
                </Typography>
                <Typography sx={{ fontWeight: 600, color: RISK[worstLevel(route)].text }}>{route.outcome}</Typography>
              </Stack>
              <Box sx={{ width: `${(route.minutes / LONGEST) * 100}%` }}><RiskBar levels={route.levels} height={28} minutes={route.minutes} delay={300} /></Box>
            </Box>
          ))}
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ mt: 4, gap: 1.5, justifyContent: 'space-between' }}>
          <RiskLegend />
          <Typography variant="caption" color="textSecondary">Longer bar, longer drive. Real roads, simulated weather.</Typography>
        </Stack>
      </Paper>
    </Section>
  )
}

export function Features() {
  return (
    <Section id="features" title="Everything you need to make the call" intro="Routes, risk and weather on one screen, on your computer or your phone.">
      <Reveal>
        <Box component="picture" sx={{ display: 'block', textAlign: 'center', mb: { xs: 5, md: 8 } }}>
          <source media="(max-width: 599px)" srcSet="/landing/app-phone.webp" width={780} height={1688} />
          <Box
            component="img" src="/landing/app-desktop.webp" width={2880} height={1800} loading="lazy"
            alt="HaulCast showing three compared routes, the recommended one, the weather map and the forecast slider."
            sx={{ width: { xs: 'min(100%, 320px)', sm: 1 }, maxWidth: 1040, height: 'auto', borderRadius: 1.5, boxShadow: glow }}
          />
        </Box>
      </Reveal>
      <Box sx={{ display: 'grid', gridTemplateColumns: { sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2.5 }}>
        {FEATURES.map(({ icon, title, text }, i) => (
          <Reveal key={title} delay={(i % 3) * 110}>
            <Card>
              <IconTile icon={icon} />
              <Typography variant="h3" sx={{ ...heading, ...cardTitle }}>{title}</Typography>
              <Typography color="textSecondary" sx={{ mt: 1, lineHeight: 1.6 }}>{text}</Typography>
            </Card>
          </Reveal>
        ))}
      </Box>
    </Section>
  )
}

export function HowItWorks() {
  return (
    <Section dark id="how-it-works" title="From trip to decision in three steps" intro="Fill in one short form. HaulCast does the rest.">
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 2.5 }}>
        {STEPS.map(({ icon, title, text }, i) => (
          <Box component="li" key={title}>
            <Reveal delay={i * 160}>
              <Card>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <IconTile icon={icon} size={56} />
                  <Typography aria-hidden sx={{ ...heading, fontSize: '3.5rem', lineHeight: 1, color: 'divider' }}>{i + 1}</Typography>
                </Stack>
                <Typography variant="h3" sx={{ ...heading, ...cardTitle }}>{title}</Typography>
                <Typography color="textSecondary" sx={{ mt: 1, lineHeight: 1.6 }}>{text}</Typography>
              </Card>
            </Reveal>
          </Box>
        ))}
      </Box>
    </Section>
  )
}

export function RiskLimits() {
  return (
    <Section id="risk-limits" title="Clear limits, not guesses" intro="Each checkpoint takes the worst of wind, rain and snow. A route with any No Travel weather is never recommended.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 8fr) minmax(0, 5fr)' }, gap: 2.5 }}>
        <Paper variant="outlined" sx={{ px: { xs: 1, sm: 2 }, py: 1, minWidth: 0, overflowX: 'auto' }}>
          <Table sx={{ '& th, & td': { px: { xs: 0.5, sm: 2 }, whiteSpace: 'nowrap', borderColor: 'divider' }, '& td': { fontSize: { xs: '0.8125rem', sm: '0.9375rem' } }, '& tbody tr:last-of-type td': { borderBottom: 0 } }}>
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
        </Paper>
        <Card>
          <Typography variant="h3" sx={{ ...heading, fontSize: '1.1875rem' }}>Heavy loads lower the wind limit</Typography>
          <Stack divider={<Divider />} spacing={1.25} sx={{ mt: 2 }}>
            {LOAD_RULES.map(({ load, rule }) => (
              <Box key={load}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{load}</Typography>
                <Typography variant="body2" color="textSecondary">{rule}</Typography>
              </Box>
            ))}
          </Stack>
        </Card>
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 3, textAlign: 'center' }}>
        HaulCast does not check low bridges, truck weight limits or rest stops, and drive times are for cars. Check your route before you leave.
      </Typography>
    </Section>
  )
}
