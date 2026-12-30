import type { Checkpoint, RouteOption } from '../types'

export interface TruckPosition {
  fraction: number
  mile: number
  checkpoint: Checkpoint
  arrived: boolean
}

export function arrivalHour({ checkpoints }: RouteOption, departure: string): number {
  return (Date.parse(checkpoints[checkpoints.length - 1].eta) - Date.parse(departure)) / 3_600_000
}

export function truckAt(route: RouteOption, departure: string, hour: number): TruckPosition {
  const { checkpoints, distanceMiles } = route
  const now = Date.parse(departure) + Math.round(hour * 3_600_000)
  const last = checkpoints[checkpoints.length - 1]
  if (now >= Date.parse(last.eta)) return { fraction: 1, mile: distanceMiles, checkpoint: last, arrived: true }

  const next = Math.max(1, checkpoints.findIndex((c) => Date.parse(c.eta) > now))
  const [from, to] = [checkpoints[next - 1], checkpoints[next]]
  const [start, end] = [Date.parse(from.eta), Date.parse(to.eta)]
  const t = Math.max(0, (now - start) / (end - start))
  const mile = from.mile + (to.mile - from.mile) * t
  return { fraction: mile / distanceMiles, mile, checkpoint: t < 0.5 ? from : to, arrived: false }
}
