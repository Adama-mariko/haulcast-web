import HomeIcon from '@mui/icons-material/Home'
import RouteIcon from '@mui/icons-material/Route'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { FieldRef } from '@mui/x-date-pickers/models'
import type { Dayjs } from 'dayjs'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { usesSampleData } from './api'
import { CheckpointsView } from './components/CheckpointsView'
import { ForecastDock } from './components/ForecastDock'
import { LayerToggle } from './components/LayerToggle'
import { LoadingPanel } from './components/LoadingPanel'
import { PlanForm } from './components/PlanForm'
import { RoutesPanel } from './components/RoutesPanel'
import { readDemoWeather } from './lib/demo'
import { useTrip } from './hooks/useTrip'
import { HOME_PATH } from './lib/page'
import { createForecastClock } from './lib/forecastClock'
import type { HeatmapLayer, TripRequest } from './types'

const MapView = lazy(() => import('./components/map/MapView'))

type View = 'plan' | 'routes' | 'checkpoints'

export default function App() {
  const trip = useTrip()
  const { plan } = trip
  const [view, setView] = useState<View>('plan')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [layer, setLayer] = useState<HeatmapLayer>('risk')
  const [clock] = useState(createForecastClock)
  const departureField = useRef<FieldRef<Dayjs | null>>(null)
  const [searchCount, setSearchCount] = useState(0)
  const [dockHeight, setDockHeight] = useState(0)
  const measureDock = useCallback((dock: HTMLElement) => {
    const observer = new ResizeObserver(() => setDockHeight(dock.offsetHeight))
    observer.observe(dock)
    return () => {
      observer.disconnect()
      setDockHeight(0)
    }
  }, [])
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'), { noSsr: true })
  const route = plan?.routes.find((r) => r.id === selectedId) ?? null

  useEffect(() => clock.pause, [clock])

  async function handleSubmit(request: TripRequest) {
    if (await trip.submit(request)) {
      clock.pause()
      clock.setHour(0)
      setView('routes')
      setSearchCount((count) => count + 1)
    }
  }

  // A new plan starts on its recommended route; a new interval keeps the driver's choice.
  const [shownPlan, setShownPlan] = useState(plan)
  if (plan !== shownPlan) {
    setShownPlan(plan)
    const sameTrip = plan && shownPlan && plan.request.origin === shownPlan.request.origin
      && plan.request.destination === shownPlan.request.destination && plan.departure === shownPlan.departure
      && plan.request.loadLb === shownPlan.request.loadLb
    if (plan && !sameTrip) setSelectedId(plan.recommendedRouteId ?? plan.routes[0].id)
  }

  function changeDeparture() {
    // The form must be visible before its field can take the focus.
    flushSync(() => setView('plan'))
    departureField.current?.focusField(0)
  }

  function openCheckpoints() {
    clock.pause()
    setView('checkpoints')
  }

  const showingTrip = view === 'routes' && plan && route

  return (
    <Box sx={{ position: 'relative', height: '100dvh', overflow: 'hidden', display: { xs: 'flex', md: 'block' }, flexDirection: 'column' }}>
      <Box sx={{
        position: { xs: 'relative', md: 'absolute' }, inset: { md: 0 },
        flex: { xs: `0 0 ${view === 'plan' ? '22dvh' : '46dvh'}`, md: 'none' },
      }}>
        <Suspense fallback={null}>
          <MapView
            plan={plan} forecast={trip.forecast} selectedId={selectedId} layer={layer} clock={clock}
            hasOverlays={isDesktop} dockHeight={dockHeight} searchCount={searchCount} onSelectRoute={setSelectedId}
          />
        </Suspense>
        <Stack
          direction="row" useFlexGap spacing={1}
          sx={{ position: 'absolute', top: { xs: 8, md: 20 }, right: { xs: 8, md: 20 }, zIndex: 10, flexWrap: { xs: 'wrap-reverse', md: 'wrap' }, rowGap: 0.5, justifyContent: 'flex-end', alignItems: 'center' }}
        >
          {usesSampleData && <Chip size="small" color="warning" label="Sample data" />}
          {readDemoWeather() && <Chip size="small" color="warning" label="Demo weather" />}
          {showingTrip && <LayerToggle value={layer} onChange={setLayer} />}
        </Stack>
      </Box>

      {showingTrip && (
        <Box ref={measureDock} sx={{ position: { md: 'absolute' }, left: { md: 444 }, right: { md: 20 }, bottom: { md: 32 }, zIndex: 10, flexShrink: 0 }}>
          <ForecastDock plan={plan} route={route} clock={clock} forecastError={trip.forecastError} onRetryForecast={trip.retryForecast} />
        </Box>
      )}

      <Paper
        variant="outlined"
        sx={{
          position: { md: 'absolute' }, top: { md: 20 }, left: { md: 20 }, zIndex: 10, width: { md: 408 },
          maxHeight: { md: 'calc(100dvh - 40px)' }, flex: { xs: '1 1 0', md: 'none' }, minHeight: 0,
          overflowY: 'auto', borderRadius: { xs: 0, md: 1 },
        }}
      >
        {/* The form stays mounted so its values survive a round trip to the results. */}
        <Box hidden={view !== 'plan'}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', pl: 2.5, pr: 1.25, py: 0.5 }}>
            <RouteIcon color="primary" />
            <Typography variant="h2" component="p" sx={{ flex: 1 }}>HaulCast</Typography>
            <Button href={HOME_PATH} color="inherit" startIcon={<HomeIcon />} sx={{ minHeight: 44, px: 1.5 }}>Home</Button>
          </Stack>
          <Divider />
          {trip.loading && <LoadingPanel onCancel={trip.cancel} />}
          <Box hidden={trip.loading}><PlanForm departureField={departureField} error={trip.error} onEdit={trip.reset} onSubmit={handleSubmit} /></Box>
        </Box>
        {view !== 'plan' && plan && route && (
          <RoutesPanel
            plan={plan} selectedId={route.id} loading={trip.loading} error={trip.error}
            onSelect={setSelectedId} onIntervalChange={trip.changeInterval}
            onEditTrip={() => setView('plan')} onChangeDeparture={changeDeparture} onShowCheckpoints={openCheckpoints}
          />
        )}
      </Paper>

      {view === 'checkpoints' && plan && route && (
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 20, overflowY: 'auto', bgcolor: 'background.default' }}>
          <CheckpointsView
            plan={plan} route={route} loading={trip.loading} error={trip.error}
            onBack={() => setView('routes')} onIntervalChange={trip.changeInterval}
          />
        </Box>
      )}
    </Box>
  )
}
