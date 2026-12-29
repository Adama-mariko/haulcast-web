import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export function LoadingPanel({ onCancel }: { onCancel: () => void }) {
  return (
    <Box sx={{ p: 1.5 }}>
      <Stack role="status" direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 1.5 }}>
        <CircularProgress size={24} aria-hidden />
        <Typography sx={{ fontWeight: 600 }}>Finding 3 routes and checking the weather…</Typography>
      </Stack>
      <Stack spacing={1.5} aria-hidden>
        {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={128} />)}
      </Stack>
      <Button fullWidth onClick={onCancel} sx={{ mt: 1.5, minHeight: 44 }}>Cancel</Button>
    </Box>
  )
}
