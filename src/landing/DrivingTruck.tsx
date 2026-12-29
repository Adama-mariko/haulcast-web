import Box from '@mui/material/Box'
import { keyframes } from '@mui/material/styles'

/** Route C from Dallas to Denver, in the pixels of routes-map.webp shown 800 wide. */
const ROUTE_C = 'M617 603L600.4 578.9Q595.3 571.5 595.6 562.5L597.7 497.5Q598.0 488.5 594.6 480.2L580.5 445.8Q577.1 437.5 577.1 429.8L577.1 429.8Q577.1 422.1 568.3 419.9L541.1 413.1Q532.4 410.9 529.0 402.6L527.5 398.8Q524.1 390.5 519.0 390.4L519.0 390.4Q513.8 390.4 508.0 383.5L500.5 374.7Q494.7 367.9 487.4 362.7L475.8 354.4Q468.5 349.2 468.8 340.2L469.4 327.4Q469.8 318.4 471.6 318.3L471.6 318.3Q473.5 318.2 473.3 309.2L472.6 274.8Q472.4 265.8 463.4 265.8L460.8 265.8Q451.8 265.8 445.4 260.9L445.4 260.9Q438.9 256.0 439.0 247.0L439.7 170.6Q439.8 161.6 430.9 160.4L396.7 155.6Q387.8 154.4 382.4 147.2L379.2 143.0Q373.9 135.8 364.9 136.3L232.9 143.0Q223.9 143.5 219.4 141.8L219.4 141.8Q214.8 140.2 210.1 132.5L202.0 119.5Q197.3 111.9 188.3 111.2L148 108'

const drive = keyframes`
  0% { offset-distance: 0%; opacity: 0 }
  4% { offset-distance: 0%; opacity: 1 }
  90% { offset-distance: 100%; opacity: 1 }
  96%, 100% { offset-distance: 100%; opacity: 0 }
`

/** The app's truck, driving the recommended route over the map picture. */
export function DrivingTruck() {
  return (
    <Box component="svg" viewBox="0 0 800 730" aria-hidden sx={{ position: 'absolute', inset: 0, width: 1, height: 1, pointerEvents: 'none' }}>
      <Box
        component="g"
        sx={{
          offsetPath: `path('${ROUTE_C}')`, offsetRotate: 'auto 90deg', offsetDistance: '45%',
          '@media (prefers-reduced-motion: no-preference)': { animation: `${drive} 18s linear infinite` },
        }}
      >
        <g transform="scale(0.72) translate(-14 -20)">
          <rect x="3" y="1" width="22" height="20" rx="6" fill="#0b1118" />
          <rect x="4" y="17" width="20" height="42" rx="3" fill="#0b1118" />
          <rect x="2.5" y="8" width="23" height="3" rx="1.5" fill="#fff" />
          <rect x="5" y="3" width="18" height="15" rx="4" fill="#fff" />
          <rect x="7" y="7" width="14" height="4" rx="1.5" fill="#0b1118" />
          <rect x="6" y="20" width="16" height="37" rx="1.5" fill="#fff" />
          <path d="M8 27h12M8 33h12M8 39h12M8 45h12M8 51h12" stroke="#b8c4d0" />
          <path d="M7 56h4M17 56h4" stroke="#e53935" strokeWidth="2" />
        </g>
      </Box>
    </Box>
  )
}
