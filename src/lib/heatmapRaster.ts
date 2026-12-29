import type { CorridorForecast, HeatmapLayer, LonLat } from '../types'
import { createLineLocator } from './geo'
import { RISK, RISK_LEVELS, THRESHOLDS } from './risk'

/**
 * Paints forecast values (not point density) onto a canvas laid over the map.
 * Neighbours and weights are computed once per trip, so moving the slider only
 * costs a few multiplications per pixel. MapLibre's own heatmap layer shows how
 * many points are close together, so it would paint a wrong risk level.
 */

const LONGEST_SIDE_PX = 260
const ROAD_SAMPLES = 160
const NEIGHBOURS = 16
const PALETTE_STEPS_PER_LEVEL = 50

type VisibleLayer = Exclude<HeatmapLayer, 'off'>

export const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const inverseMercatorY = (y: number) => ((Math.atan(Math.exp(y)) - Math.PI / 4) * 360) / Math.PI

/** Position on the risk scale: 0–1 is Low, 1–2 Moderate, ... 4–5 No Travel. */
export function severityScore(layer: VisibleLayer, value: number): number {
  if (layer === 'risk') return value - 0.5
  const bounds = THRESHOLDS[layer]
  let lower = 0
  for (let level = 0; level < bounds.length; level++) {
    if (value < bounds[level]) return level + (value - lower) / (bounds[level] - lower)
    lower = bounds[level]
  }
  return Math.min(5, 4 + (value - lower) / lower)
}

/** RGBA lookup: each level's colour at its middle, blended into the next one. */
const PALETTE = (() => {
  const size = 5 * PALETTE_STEPS_PER_LEVEL + 1
  const palette = new Uint8ClampedArray(size * 4)
  const colors = RISK_LEVELS.map((level) => {
    const hex = RISK[level].color
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  })
  const alphas = [0.2, 0.5, 0.58, 0.66, 0.74]
  for (let i = 0; i < size; i++) {
    const score = i / PALETTE_STEPS_PER_LEVEL
    const position = Math.min(4, Math.max(0, score - 0.5))
    const from = Math.min(3, Math.floor(position))
    const t = position - from
    for (let c = 0; c < 3; c++) {
      palette[i * 4 + c] = colors[from][c] + (colors[from + 1][c] - colors[from][c]) * t
    }
    // Calm weather fades out so it does not hide the map.
    const alpha = score < 0.5 ? 0.05 + (alphas[0] - 0.05) * score * 2 : alphas[from] + (alphas[from + 1] - alphas[from]) * t
    palette[i * 4 + 3] = alpha * 255
  }
  return palette
})()

export interface HeatmapRaster {
  canvas: HTMLCanvasElement
  /** Top-left, top-right, bottom-right, bottom-left. */
  corners: [LonLat, LonLat, LonLat, LonLat]
  draw: (layer: VisibleLayer, hour: number) => void
}

/** Inverse of a small square matrix (Gauss-Jordan with row swaps). */
export function invert(matrix: number[][]): Float64Array[] {
  const n = matrix.length
  const rows = matrix.map((row, i) => Float64Array.from({ length: 2 * n }, (_, j) => (j < n ? row[j] : Number(j - n === i))))
  for (let i = 0; i < n; i++) {
    let pivot = i
    for (let r = i + 1; r < n; r++) if (Math.abs(rows[r][i]) > Math.abs(rows[pivot][i])) pivot = r
    ;[rows[i], rows[pivot]] = [rows[pivot], rows[i]]
    const scale = rows[i][i]
    for (let j = i; j < 2 * n; j++) rows[i][j] /= scale
    for (let r = 0; r < n; r++) {
      const factor = rows[r][i]
      if (r === i || factor === 0) continue
      for (let j = i; j < 2 * n; j++) rows[r][j] -= factor * rows[i][j]
    }
  }
  return rows.map((row) => row.slice(n))
}

/** `roads` are the route lines: the colour fades with the distance to them. */
export function createHeatmapRaster(forecast: CorridorForecast, roads: LonLat[][]): HeatmapRaster {
  const { nodes, spacingMiles } = forecast
  const lats = nodes.map((n) => n.lat)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  // Work in Mercator "degrees" so pixels line up with the map projection.
  const degreesPerMile = 1 / (69.17 * Math.cos((midLat * Math.PI) / 180))
  const spacing = spacingMiles * degreesPerMile
  const reach = spacing * 1.25
  // Wide enough to hide the grid. Local peaks are restored by `sharpen` below.
  const sigma = spacing * 0.55
  const xs = nodes.map((n) => n.lon)
  const ys = nodes.map((n) => (mercatorY(n.lat) * 180) / Math.PI)
  const west = Math.min(...xs) - reach
  const east = Math.max(...xs) + reach
  const south = Math.min(...ys) - reach
  const north = Math.max(...ys) + reach

  const pixelSize = Math.max(east - west, north - south) / LONGEST_SIDE_PX
  const width = Math.max(2, Math.round((east - west) / pixelSize))
  const height = Math.max(2, Math.round((north - south) / pixelSize))
  const pixels = width * height
  const neighbours = new Uint16Array(pixels * NEIGHBOURS)
  const weights = new Float32Array(pixels * NEIGHBOURS)
  const fade = new Float32Array(pixels)

  const roadPoints = roads.flatMap((road) => {
    const at = createLineLocator(road)
    return Array.from({ length: ROAD_SAMPLES }, (_, i) => at(i / (ROAD_SAMPLES - 1)))
  }).map(([lon, lat]) => [lon, (mercatorY(lat) * 180) / Math.PI])

  const nearest = new Int32Array(NEIGHBOURS)
  const nearestDistance = new Float64Array(NEIGHBOURS)
  for (let p = 0; p < pixels; p++) {
    const x = west + ((p % width) + 0.5) * pixelSize
    const y = north - (Math.floor(p / width) + 0.5) * pixelSize
    nearest.fill(0)
    nearestDistance.fill(Infinity)
    for (let n = 0; n < nodes.length; n++) {
      const d = (xs[n] - x) ** 2 + (ys[n] - y) ** 2
      if (d >= nearestDistance[NEIGHBOURS - 1]) continue
      let slot = NEIGHBOURS - 1
      while (slot > 0 && nearestDistance[slot - 1] > d) {
        nearestDistance[slot] = nearestDistance[slot - 1]
        nearest[slot] = nearest[slot - 1]
        slot--
      }
      nearestDistance[slot] = d
      nearest[slot] = n
    }
    let total = 0
    for (let k = 0; k < NEIGHBOURS; k++) {
      const w = Math.exp(-nearestDistance[k] / (2 * sigma ** 2))
      weights[p * NEIGHBOURS + k] = w
      neighbours[p * NEIGHBOURS + k] = nearest[k]
      total += w
    }
    let toRoad = Infinity
    for (const [roadX, roadY] of roadPoints) toRoad = Math.min(toRoad, (roadX - x) ** 2 + (roadY - y) ** 2)
    // A band that follows the roads, with a soft edge.
    const inside = Math.min(1, Math.max(0, (reach - Math.sqrt(toRoad)) / (reach * 0.6)))
    fade[p] = inside * inside * (3 - 2 * inside)
    if (total > 0) for (let k = 0; k < NEIGHBOURS; k++) weights[p * NEIGHBOURS + k] /= total
  }

  // Smoothing alone would dilute a single No Travel node. These weights make the surface pass through every node.
  const kernel = nodes.map((_, i) => {
    const row = nodes.map((_, j) => Math.exp(-((xs[i] - xs[j]) ** 2 + (ys[i] - ys[j]) ** 2) / (2 * sigma ** 2)))
    const total = row.reduce((sum, w) => sum + w, 0)
    return row.map((w) => w / total)
  })
  const sharpen = invert(kernel)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const image = context.createImageData(width, height)
  const scores = new Float32Array(nodes.length)
  const values = new Float32Array(nodes.length)
  const series = { risk: forecast.level, wind: forecast.windMph, rain: forecast.rainInHr, snow: forecast.snowInHr }

  function draw(layer: VisibleLayer, hour: number) {
    const hours = series[layer]
    const before = Math.min(hours.length - 1, Math.floor(hour))
    const after = Math.min(hours.length - 1, before + 1)
    const t = hour - before
    for (let n = 0; n < scores.length; n++) {
      scores[n] = severityScore(layer, hours[before][n] + (hours[after][n] - hours[before][n]) * t)
    }
    for (let n = 0; n < values.length; n++) {
      let sum = 0
      for (let m = 0; m < scores.length; m++) sum += sharpen[n][m] * scores[m]
      values[n] = sum
    }
    const data = image.data
    for (let p = 0; p < pixels; p++) {
      const alpha = fade[p]
      if (alpha === 0) continue
      const k = p * NEIGHBOURS
      let score = 0
      for (let i = k; i < k + NEIGHBOURS; i++) score += values[neighbours[i]] * weights[i]
      const color = Math.round(Math.min(5, Math.max(0, score)) * PALETTE_STEPS_PER_LEVEL) * 4
      const o = p * 4
      data[o] = PALETTE[color]
      data[o + 1] = PALETTE[color + 1]
      data[o + 2] = PALETTE[color + 2]
      data[o + 3] = PALETTE[color + 3] * alpha
    }
    context.putImageData(image, 0, 0)
  }

  const top = inverseMercatorY((north * Math.PI) / 180)
  const bottomY = north - height * pixelSize
  const bottom = inverseMercatorY((bottomY * Math.PI) / 180)
  const right = west + width * pixelSize
  return { canvas, corners: [[west, top], [right, top], [right, bottom], [west, bottom]], draw }
}
