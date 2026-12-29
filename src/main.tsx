import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { theme } from './theme'

// The hosted API sleeps when unused. Waking it now hides the start from the first search.
if (import.meta.env.PROD) void fetch('/api/health').catch(() => undefined)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
        <App />
      </LocalizationProvider>
    </ThemeProvider>
  </StrictMode>,
)
