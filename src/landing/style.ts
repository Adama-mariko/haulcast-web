import { alpha, keyframes, type Theme } from '@mui/material/styles'

/** Overpass descends from the lettering of US highway signs. */
export const DISPLAY = '"Overpass Variable", "Inter Variable", sans-serif'
export const MOTION_OK = '@media (prefers-reduced-motion: no-preference)'

const rise = keyframes`from { opacity: 0; transform: translateY(20px) }`
/** Entrance of the first screen, once the page opens. */
export const arrive = (delay: number) => ({ [MOTION_OK]: { animation: `${rise} 700ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms backwards` } })

export const heading = { fontFamily: DISPLAY, fontWeight: 800, letterSpacing: '-0.02em', textWrap: 'balance' } as const
export const glow = (theme: Theme) => `0 0 0 1px ${alpha(theme.palette.primary.main, 0.25)}, 0 24px 90px ${alpha(theme.palette.primary.main, 0.22)}`
