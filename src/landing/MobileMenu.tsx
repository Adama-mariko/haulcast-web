import CloseIcon from '@mui/icons-material/Close'
import MenuIcon from '@mui/icons-material/Menu'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useState } from 'react'
import { NAV } from './content'

/** The page sections behind a button, where the bar is too narrow to list them. */
export function MobileMenu() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const open = !!anchor
  const close = () => setAnchor(null)

  return (
    <>
      <IconButton
        aria-label={open ? 'Close menu' : 'Open menu'} aria-haspopup="menu" aria-expanded={open} color="inherit"
        onClick={(event) => setAnchor(event.currentTarget)} edge="end" sx={{ width: 44, height: 44, display: { md: 'none' } }}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </IconButton>
      <Menu
        anchorEl={anchor} open={open} onClose={close} disableScrollLock
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { variant: 'outlined', sx: { mt: 1, minWidth: 220 } } }}
      >
        {NAV.map(({ label, target }) => (
          <MenuItem key={target} component="a" href={`#${target}`} onClick={close} sx={{ minHeight: 48, fontWeight: 600 }}>{label}</MenuItem>
        ))}
      </Menu>
    </>
  )
}
