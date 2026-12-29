import { Marker, type Map, type PositionAnchor } from 'maplibre-gl'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { LonLat } from '../../types'

interface Props {
  map: Map
  at: LonLat
  anchor?: PositionAnchor
  /** Pixels right and down from the map position. */
  offset?: [number, number]
  zIndex?: number
  children: ReactNode
}

/** Renders Material UI content at a map position. */
export function MapMarker({ map, at: [lon, lat], anchor = 'center', offset: [dx, dy] = [0, 0], zIndex = 1, children }: Props) {
  const [element] = useState(() => document.createElement('div'))

  useEffect(() => {
    const marker = new Marker({ element, anchor, offset: [dx, dy] }).setLngLat([lon, lat]).addTo(map)
    marker.getElement().style.zIndex = String(zIndex)
    return () => void marker.remove()
  }, [map, element, anchor, dx, dy, zIndex, lon, lat])

  return createPortal(children, element)
}
