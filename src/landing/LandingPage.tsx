import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import GlobalStyles from '@mui/material/GlobalStyles'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import { alpha } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { NAV, SOURCE_CODE, SOURCES } from './content'
import { Hero } from './Hero'
import { MobileMenu } from './MobileMenu'
import { Logo, PlanButton } from './parts'
import { heading } from './style'
import { Example, Features, HowItWorks, RiskLimits } from './sections'

function Header() {
  return (
    <AppBar
      position="sticky" elevation={0}
      sx={(theme) => ({ bgcolor: alpha(theme.palette.background.default, 0.85), backgroundImage: 'none', backdropFilter: 'blur(12px)', borderBottom: 1, borderColor: 'divider', color: 'text.primary' })}
    >
      <Container maxWidth={false} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: { md: 5 }, py: 1.25 }}>
        <Logo />
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center' }}>
          <Stack component="nav" aria-label="Page sections" direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' }, pr: 1.5 }}>
            {NAV.map(({ label, target }) => <Button key={target} href={`#${target}`} color="inherit" sx={{ minHeight: 44, px: 2 }}>{label}</Button>)}
          </Stack>
          <PlanButton />
          <MobileMenu />
        </Stack>
      </Container>
    </AppBar>
  )
}

function CallToAction() {
  return (
    <Container component="section" maxWidth="lg" sx={{ pb: { xs: 8, md: 13 } }}>
      <Box sx={(theme) => ({
        px: 3, py: { xs: 6, md: 9 }, textAlign: 'center', borderRadius: 2, border: `1px solid ${alpha(theme.palette.primary.main, 0.35)}`,
        backgroundImage: `radial-gradient(ellipse 70% 120% at 50% 0%, ${alpha(theme.palette.primary.main, 0.28)}, ${alpha(theme.palette.primary.main, 0.05)})`,
      })}>
        <Typography variant="h2" sx={{ ...heading, fontSize: { xs: '2rem', md: '2.875rem' }, lineHeight: 1.12 }}>Check your next haul</Typography>
        <Typography color="textSecondary" sx={{ mt: 1.5, mb: 4, fontSize: '1.125rem' }}>Free to use, with no account.</Typography>
        <PlanButton large />
      </Box>
    </Container>
  )
}

function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: '#0a1018' }}>
      <Divider />
      <Container maxWidth="lg" sx={{ py: 6, display: 'grid', gridTemplateColumns: { sm: '2fr 1fr 1fr' }, gap: 4 }}>
        <Box>
          <Logo />
          <Typography variant="body2" color="textSecondary" sx={{ mt: 2, maxWidth: '36ch' }}>Weather-aware truck routing across the US.</Typography>
        </Box>
        <Stack spacing={1.25} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>Product</Typography>
          {NAV.map(({ label, target }) => <Link key={target} href={`#${target}`} variant="body2" color="textSecondary" underline="hover">{label}</Link>)}
          <Link href={SOURCE_CODE} variant="body2" color="textSecondary" underline="hover">Source code</Link>
        </Stack>
        <Stack spacing={1.25} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>Data</Typography>
          {SOURCES.map(({ name, url }) => <Link key={name} href={url} variant="body2" color="textSecondary" underline="hover">{name}</Link>)}
        </Stack>
      </Container>
    </Box>
  )
}

export default function LandingPage() {
  return (
    <>
      <GlobalStyles styles={{ '@media (prefers-reduced-motion: no-preference)': { html: { scrollBehavior: 'smooth' } } }} />
      <Header />
      <main>
        <Hero />
        <Example />
        <Features />
        <HowItWorks />
        <RiskLimits />
        <CallToAction />
      </main>
      <Footer />
    </>
  )
}
