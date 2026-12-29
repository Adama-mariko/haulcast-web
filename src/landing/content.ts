import AltRouteIcon from '@mui/icons-material/AltRoute'
import EditLocationAltIcon from '@mui/icons-material/EditLocationAlt'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import LayersIcon from '@mui/icons-material/Layers'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import PublicIcon from '@mui/icons-material/Public'
import ScaleIcon from '@mui/icons-material/Scale'
import ScheduleIcon from '@mui/icons-material/Schedule'
import StraightenIcon from '@mui/icons-material/Straighten'
import VerifiedIcon from '@mui/icons-material/Verified'

export const NAV = [
  { label: 'Features', target: 'features' },
  { label: 'How it works', target: 'how-it-works' },
  { label: 'Risk limits', target: 'risk-limits' },
]

export const PROMISES = [
  'Forecast matched to your arrival time at every checkpoint',
  'Wind limits adjusted to your load weight',
  'A clear answer: take this route, or do not depart',
]

export const FACTS = [
  { icon: AltRouteIcon, value: '3 routes', label: 'compared on every trip' },
  { icon: StraightenIcon, value: '10 to 50 miles', label: 'between weather checks' },
  { icon: ScheduleIcon, value: '48 hours', label: 'of weather on the map' },
]

export const FEATURES = [
  { icon: ScheduleIcon, title: 'Weather at your arrival', text: 'Every checkpoint uses the forecast for the hour your truck gets there, not for right now.' },
  { icon: ScaleIcon, title: 'Limits that know your load', text: 'High winds become Severe or No Travel sooner when you haul over 30,000 or 40,000 lb.' },
  { icon: VerifiedIcon, title: 'A recommendation you can check', text: 'See why a route wins: Severe miles, High miles, average risk, then drive time.' },
  { icon: LayersIcon, title: 'Live weather layers', text: 'Switch between risk, wind, rain and snow. Press play to watch 48 hours move along your route.' },
  { icon: FactCheckIcon, title: 'Every checkpoint explained', text: 'Wind, rain, snow, arrival time and the reason for the risk level, mile by mile.' },
  { icon: PublicIcon, title: 'Local time, everywhere', text: 'Arrival times follow the time zone of each place, from Eastern to Pacific.' },
]

export const STEPS = [
  { icon: EditLocationAltIcon, title: 'Enter the trip', text: 'Origin, destination, departure time and load weight. No account needed.' },
  { icon: AltRouteIcon, title: 'Compare three routes', text: 'Risk, miles and drive time side by side, on the map and in a list.' },
  { icon: LocalShippingIcon, title: 'Go, or wait', text: 'Take the safest route. If none is safe, you know before you leave the yard.' },
]

export const LOAD_RULES = [
  { load: 'Over 40,000 lb', rule: '35 to 44 mph wind is Severe' },
  { load: 'Over 30,000 lb', rule: '45 to 54 mph wind is No Travel' },
  { load: 'Any load', rule: '55 mph wind or more is No Travel' },
]

export const SOURCES = [
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
  { name: 'OpenFreeMap', url: 'https://openfreemap.org/' },
  { name: 'OSRM', url: 'https://project-osrm.org/' },
  { name: 'Open-Meteo', url: 'https://open-meteo.com/' },
  { name: 'GeoNames', url: 'https://www.geonames.org/' },
]

export const SOURCE_CODE = 'https://github.com/Adama-mariko/haulcast-web'
