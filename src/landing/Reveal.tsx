import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { useSeen } from '../hooks/useSeen'
import { MOTION_OK } from './style'

interface Props {
  /** Milliseconds, to bring neighbors in one after the other. */
  delay?: number
  children: ReactNode
}

/** Brings its content up into place the first time it is seen. */
export function Reveal({ delay = 0, children }: Props) {
  const [ref, seen] = useSeen()
  return (
    <Box
      ref={ref}
      sx={{
        height: 1,
        [MOTION_OK]: {
          opacity: seen ? 1 : 0, transform: seen ? 'none' : 'translateY(24px)',
          transition: `opacity 600ms ease-out ${delay}ms, transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms`,
        },
      }}
    >
      {children}
    </Box>
  )
}
