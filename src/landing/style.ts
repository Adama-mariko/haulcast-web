import { alpha, type Theme } from '@mui/material/styles'

/** Overpass descends from the lettering of US highway signs. */
export const DISPLAY = '"Overpass Variable", "Inter Variable", sans-serif'
export const heading = { fontFamily: DISPLAY, fontWeight: 800, letterSpacing: '-0.02em', textWrap: 'balance' } as const
export const glow = (theme: Theme) => `0 0 0 1px ${alpha(theme.palette.primary.main, 0.25)}, 0 24px 90px ${alpha(theme.palette.primary.main, 0.22)}`
