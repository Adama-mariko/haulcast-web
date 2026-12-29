import type { LonLat } from '../types'

const EARTH_RADIUS_MILES = 3958.8
const rad = (degrees: number) => (degrees * Math.PI) / 180

export function milesBetween([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(a))
}

function cumulativeMiles(line: LonLat[]): number[] {
  const cumulative = [0]
  for (let i = 1; i < line.length; i++) {
    cumulative.push(cumulative[i - 1] + milesBetween(line[i - 1], line[i]))
  }
  return cumulative
}

/** Returns a function giving the position at a fraction (0 to 1) of a line's length. */
export function createLineLocator(line: LonLat[]): (fraction: number) => LonLat {
  const cumulative = cumulativeMiles(line)
  const total = cumulative[cumulative.length - 1]

  return (fraction) => {
    const target = Math.min(1, Math.max(0, fraction)) * total
    let low = 1
    let high = line.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (cumulative[middle] < target) low = middle + 1
      else high = middle
    }
    const length = cumulative[low] - cumulative[low - 1]
    const t = length ? (target - cumulative[low - 1]) / length : 0
    const [a, b] = [line[low - 1], line[low]]
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
}

/** Direction of travel at a fraction of a line, in degrees clockwise from north. */
export function headingAt(locate: (fraction: number) => LonLat, fraction: number): number {
  // Looking a little behind and ahead ignores small bends and the last city streets.
  const [lon1, lat1] = locate(fraction - 0.015)
  const [lon2, lat2] = locate(fraction + 0.015)
  const east = (lon2 - lon1) * Math.cos(rad((lat1 + lat2) / 2))
  return ((Math.atan2(east, lat2 - lat1) * 180) / Math.PI + 360) % 360
}

/** Cuts a line at increasing fractions of its length. Pieces share their end points. */
export function splitLine(line: LonLat[], cuts: number[]): LonLat[][] {
  const cumulative = cumulativeMiles(line)
  const total = cumulative[cumulative.length - 1]
  const at = createLineLocator(line)
  const stops = [0, ...cuts, 1]
  return stops.slice(1).map((end, i) => {
    const start = stops[i]
    const inside = line.filter((_, p) => cumulative[p] > start * total && cumulative[p] < end * total)
    return [at(start), ...inside, at(end)]
  })
}

export interface LabelSpot {
  at: LonLat
  /** Side of the line that faces away from the closest other route. */
  side: 'east' | 'west'
}

/** A spot for each line's label: away from the other lines and from labels already placed. */
export function labelSpots(lines: LonLat[][]): LabelSpot[] {
  const samples = lines.map((line) => {
    const at = createLineLocator(line)
    return Array.from({ length: 25 }, (_, i) => at(0.15 + (0.7 * i) / 24))
  })
  const placed: LonLat[] = []
  return samples.map((own, index) => {
    const others = samples.filter((_, i) => i !== index).flat()
    const clearance = (p: LonLat) =>
      Math.min(...others.map((q) => milesBetween(p, q)), ...placed.map((q) => milesBetween(p, q) / 3))
    const at = own.reduce((best, p) => (clearance(p) > clearance(best) ? p : best))
    placed.push(at)
    const closest = others.length
      ? others.reduce((best, q) => (milesBetween(at, q) < milesBetween(at, best) ? q : best))
      : at
    return { at, side: closest[0] <= at[0] ? 'east' : 'west' }
  })
}

export function boundsOf(points: LonLat[]): [LonLat, LonLat] {
  const lons = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ]
}
