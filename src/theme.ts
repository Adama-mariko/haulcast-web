import { createTheme } from '@mui/material/styles'

export const MONO = '"JetBrains Mono Variable", monospace'

/** All visual decisions live here; components only use theme values and sx. */
export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#4da3ff', contrastText: '#06121f' },
    success: { main: '#3ccf7a' },
    warning: { main: '#f2c230' },
    error: { main: '#ff4d4f' },
    background: { default: '#0e1620', paper: '#111a24' },
    text: { primary: '#e6edf3', secondary: '#9fb0c0' },
    divider: '#263546',
    action: { selected: '#1c3a5c', hover: 'rgba(77, 163, 255, 0.08)' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter Variable", system-ui, sans-serif',
    h1: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 },
    h2: { fontSize: '1rem', fontWeight: 700, lineHeight: 1.35 },
    body1: { fontSize: '0.9375rem' },
    body2: { fontSize: '0.875rem' },
    caption: { fontSize: '0.75rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    // Scrollbars are hidden everywhere; wheel, touch and keyboard scrolling still work.
    MuiCssBaseline: {
      styleOverrides: { '*': { scrollbarWidth: 'none' }, '*::-webkit-scrollbar': { display: 'none' } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          minHeight: 44,
          color: t.palette.text.secondary,
          '&.Mui-selected, &.Mui-selected:hover': {
            color: t.palette.common.white,
            backgroundColor: t.palette.action.selected,
          },
        }),
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
  },
})
