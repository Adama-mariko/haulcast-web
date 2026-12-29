import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { isAppAddress } from './lib/page'
import { theme } from './theme'

const Page = isAppAddress(window.location) ? lazy(() => import('./AppPage')) : lazy(() => import('./landing/LandingPage'))

// The hosted API sleeps when unused. Waking it now hides the start from the first search.
if (import.meta.env.PROD) void fetch('/api/health').catch(() => undefined)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <Suspense fallback={null}><Page /></Suspense>
    </ThemeProvider>
  </StrictMode>,
)
