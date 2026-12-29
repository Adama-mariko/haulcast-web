import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Place } from '../types'

const MIN_QUERY = 2
const DEBOUNCE_MS = 250

interface Props {
  label: string
  value: Place | null
  onChange: (place: Place | null) => void
  error?: string
}

/** US city search. The driver must pick a suggestion, so coordinates are always known. */
export function PlaceField({ label, value, onChange, error }: Props) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<Place[]>([])
  const [searching, setSearching] = useState(false)
  const [failed, setFailed] = useState(false)
  const active = query.trim().length >= MIN_QUERY && query !== value?.label

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearching(true)
      setFailed(false)
      try {
        const places = await api.searchPlaces(query, controller.signal)
        if (!controller.signal.aborted) setOptions(places)
      } catch {
        if (!controller.signal.aborted) {
          setOptions([])
          setFailed(true)
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false)
      }
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [active, query])

  return (
    <Autocomplete
      fullWidth
      value={value}
      inputValue={query}
      options={active ? options : value ? [value] : []}
      loading={active && searching}
      filterOptions={(places) => places}
      getOptionLabel={(place) => place.label}
      getOptionKey={(place) => `${place.label},${place.lat},${place.lon}`}
      isOptionEqualToValue={(a, b) => a.lat === b.lat && a.lon === b.lon}
      noOptionsText={
        failed ? 'City search is unavailable. Try again in a minute.'
          : active ? 'No US city found. Try a name like Dallas.'
            : 'Type a city'
      }
      onChange={(_, place) => onChange(place)}
      onInputChange={(_, text) => setQuery(text)}
      renderInput={(params) => (
        <TextField {...params} label={label} placeholder="City" error={!!error} helperText={error} />
      )}
    />
  )
}
