import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import App from './App'

/** The app with what only its form needs, loaded apart from the landing page. */
export default function AppPage() {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
      <App />
    </LocalizationProvider>
  )
}
