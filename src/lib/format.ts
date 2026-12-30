import type { Checkpoint, RouteOption } from '../types'
import { RISK_LEVELS } from './risk'

const LOCALE = 'en-US'

const MINUTE = 60_000
/** Nearest minute, like formatDuration, so departure plus duration equals arrival. */
const toMinute = (time: string | number) => new Date(Math.round(new Date(time).getTime() / MINUTE) * MINUTE)

export function formatTime(iso: string | number, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: 'numeric', minute: '2-digit', timeZone, timeZoneName: 'short',
  }).format(toMinute(iso))
}

export function formatDayTime(iso: string | number, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone, timeZoneName: 'short',
  }).format(toMinute(iso))
}

/** Compact slider mark: "Wed 6 AM". */
export function formatTick(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'short', hour: 'numeric', timeZone })
    .format(new Date(ms)).replace(',', '')
}

export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} h ${String(minutes % 60).padStart(2, '0')} min` : `${minutes} min`
}

/** Slider position: "+12 h" or "+12 h 15 min". */
export function formatOffset(hours: number): string {
  const minutes = Math.round((hours % 1) * 60)
  return `+${Math.floor(hours)} h${minutes ? ` ${minutes} min` : ''}`
}

export const formatMiles = (miles: number) => `${Math.round(miles).toLocaleString(LOCALE)} mi`

/** The average risk written out, so anyone can check it by hand. */
export function formatAverageRisk({ milesByLevel, distanceMiles, averageRisk }: RouteOption): string {
  const terms = RISK_LEVELS.filter((level) => milesByLevel[level] > 0).map((level) => `${formatMiles(milesByLevel[level])} × ${level}`)
  return `(${terms.join(' + ')}) ÷ ${formatMiles(distanceMiles)} = ${averageRisk.toFixed(2)}`
}

export const formatWind = (mph: number) => `${Math.round(mph)} mph`
export const formatRain = (inches: number) => `${inches.toFixed(2)} in/hr`
export const formatSnow = (inches: number) => `${inches.toFixed(1)} in/hr`

export const formatWeather = ({ windMph, rainInHr, snowInHr }: Checkpoint) =>
  `Wind ${formatWind(windMph)}, rain ${formatRain(rainInHr)}, snow ${formatSnow(snowInHr)}`

export const formatPounds = (pounds: number) => `${pounds.toLocaleString(LOCALE)} lb`
