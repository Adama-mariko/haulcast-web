import { Marker, type Map } from 'maplibre-gl'
import type { LonLat } from '../../types'

const PIXEL_RATIO = 3
const WIDTH = 28
const HEIGHT = 60
/** The point of the drawing, inside the cab, that marks the position, so the trailer never covers the road ahead. */
const CAB_Y = 20

/** A semi-truck seen from above, facing north, so the map can turn it along the road. */
function drawTruck(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * PIXEL_RATIO
  canvas.height = HEIGHT * PIXEL_RATIO
  const context = canvas.getContext('2d')!
  context.scale(PIXEL_RATIO, PIXEL_RATIO)
  context.lineJoin = 'round'

  const block = (x: number, y: number, width: number, height: number, radius: number | number[], color: string) => {
    context.beginPath()
    context.roundRect(x, y, width, height, radius)
    context.fillStyle = color
    context.fill()
  }

  // Dark outline: keeps the truck readable on the blue route and on any heatmap color.
  block(3, 1, 22, 20, 6, '#0b1118')
  block(4, 17, 20, 42, 3, '#0b1118')
  // Mirrors, then the cab with its windshield.
  block(2.5, 8, 23, 3, 1.5, '#ffffff')
  block(5, 3, 18, 15, [5, 5, 2, 2], '#ffffff')
  block(7, 7, 14, 4, [2, 2, 1, 1], '#0b1118')
  block(8, 13, 12, 3, 1, '#8fa1b3')
  // Trailer with roof ribs and tail lights.
  block(6, 20, 16, 37, 1.5, '#ffffff')
  for (let y = 26; y < 54; y += 6) block(8, y, 12, 1, 0.5, '#b8c4d0')
  block(7, 55, 4, 2, 0.5, '#e53935')
  block(17, 55, 4, 2, 0.5, '#e53935')

  Object.assign(canvas.style, {
    position: 'absolute', width: `${WIDTH}px`, height: `${HEIGHT}px`, left: `${-WIDTH / 2}px`, top: `${-CAB_Y}px`,
    transformOrigin: `${WIDTH / 2}px ${CAB_Y}px`,
  })
  return canvas
}

export interface TruckMarker {
  moveTo: (at: LonLat, heading: number) => void
  remove: () => void
}

/**
 * The truck as a map marker. Unlike a map layer, whose data goes through a worker first, a marker moves at once,
 * so the truck never falls behind the time on the slider.
 */
export function addTruck(map: Map): TruckMarker {
  const element = document.createElement('div')
  element.style.pointerEvents = 'none'
  const truck = drawTruck()
  element.append(truck)
  const marker = new Marker({ element, subpixelPositioning: true })
  let heading = 0
  let shown = false

  const turn = () => {
    // Larger when closer: 0.65 across the country, 1.1 in a city.
    const scale = Math.min(1.1, Math.max(0.65, 0.65 + (map.getZoom() - 4) * 0.075))
    truck.style.transform = `rotate(${heading}deg) scale(${scale})`
  }
  map.on('zoom', turn)

  return {
    moveTo(at, nextHeading) {
      heading = nextHeading
      turn()
      marker.setLngLat(at)
      if (!shown) marker.addTo(map)
      shown = true
    },
    remove() {
      map.off('zoom', turn)
      marker.remove()
    },
  }
}
