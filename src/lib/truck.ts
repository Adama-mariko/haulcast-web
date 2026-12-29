import type { Checkpoint, RouteOption } from '../types'

export interface TruckPosition {
  /** Share of the route already driven, from 0 to 1. */
  fraction: number
  mile: number
  checkpoint: Checkpoint
  arrived: boolean
}

/** Where the truck is `hour` hours after departure, read from the checkpoint ETAs. */
export function truckAt(route: RouteOption, departure: string, hour: number): TruckPosition {
  const { checkpoints, distanceMiles } = route
  const now = Date.parse(departure) + hour * 3_600_000
  const last = checkpoints[checkpoints.length - 1]
  if (now >= Date.parse(last.eta)) return { fraction: 1, mile: distanceMiles, checkpoint: last, arrived: true }

  const next = Math.max(1, checkpoints.findIndex((c) => Date.parse(c.eta) > now))
  const [from, to] = [checkpoints[next - 1], checkpoints[next]]
  const [start, end] = [Date.parse(from.eta), Date.parse(to.eta)]
  const t = Math.max(0, (now - start) / (end - start))
  const mile = from.mile + (to.mile - from.mile) * t
  return { fraction: mile / distanceMiles, mile, checkpoint: t < 0.5 ? from : to, arrived: false }
}
