import { isAppAddress } from './page'
import { bandText, riskWithCause } from './risk'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { assess } from '../api/sample/risk'
import { readDemoWeather } from './demo'
import { formatAverageRisk, formatDateTime, formatDayTime, formatDuration, formatOffset, formatTime, formatWeather } from './format'
import { createLineLocator, headingAt, labelSpots, milesBetween, splitLine } from './geo'
import { createForecastClock } from './forecastClock'
import { invert, severityScore } from './heatmapRaster'
import { arrivalHour, truckAt } from './truck'
import { isSameTrip } from './trip'
import type { Checkpoint, RouteOption, TripRequest } from '../types'

describe('time formatting', () => {
  it('shows the local time and zone of the place', () => {
    const eta = '2026-12-31T01:05:00Z'
    expect(formatTime(eta, 'America/Chicago')).toBe('7:05 PM CST')
    expect(formatTime(eta, 'America/Denver')).toBe('6:05 PM MST')
  })
  it('shows the local date, which can differ from the date at the origin', () => {
    const eta = '2027-01-01T06:30:00Z'
    expect(formatDateTime(eta, 'America/New_York')).toBe('Jan 1, 1:30 AM EST')
    expect(formatDayTime(eta, 'America/Los_Angeles')).toBe('Thu, Dec 31, 10:30 PM PST')
  })
  it('rounds before splitting hours and minutes', () => {
    expect(formatDuration(3599)).toBe('1 h 00 min')
  })
})

describe('geometry', () => {
  it('measures Dallas to Denver in a straight line', () => {
    expect(milesBetween([-96.797, 32.7767], [-104.9903, 39.7392])).toBeCloseTo(663, -1)
  })
  it('locates by distance, not by vertex count', () => {
    const at = createLineLocator([[0, 0], [1, 0], [10, 0]])
    expect(at(0)[0]).toBeCloseTo(0)
    expect(at(0.5)[0]).toBeCloseTo(5)
    expect(at(1)[0]).toBeCloseTo(10)
  })
})

describe('map labels and risk segments', () => {
  it('splits a line without gaps and keeps its corners', () => {
    const pieces = splitLine([[0, 0], [4, 0], [10, 0]], [0.2, 0.7])
    expect(pieces).toHaveLength(3)
    expect(pieces[1][0]).toEqual(pieces[0].at(-1))
    expect(pieces[1].map(([lon]) => Math.round(lon))).toEqual([2, 4, 7])
    expect(pieces[2].at(-1)).toEqual([10, 0])
  })
  it('puts neighboring route labels on opposite sides', () => {
    const [west, east] = labelSpots([[[0, 0], [0, 5]], [[1, 0], [1, 5]]])
    expect([west.side, east.side]).toEqual(['west', 'east'])
  })
})

describe('heatmap colors', () => {
  it.each([
    ['wind', 24.9, 0], ['wind', 25, 1], ['wind', 35, 2], ['wind', 45, 3], ['wind', 55, 4],
    ['rain', 0.09, 0], ['rain', 0.1, 1], ['rain', 0.5, 3], ['snow', 0.5, 1], ['snow', 2.5, 3],
    ['risk', 1, 0], ['risk', 5, 4],
  ] as const)('%s %d falls in band %d', (layer, value, band) => {
    expect(Math.floor(severityScore(layer, value))).toBe(band)
  })
  it('never exceeds the palette', () => {
    expect(severityScore('wind', 400)).toBe(5)
  })
})

describe('sample risk rules', () => {
  it.each([
    [55, 0, 0, 0, 5], [54.9, 0, 0, 30_000, 4], [45, 0, 0, 30_001, 5],
    [44.9, 0, 0, 40_000, 3], [35, 0, 0, 40_001, 4], [34.9, 0, 0, 80_000, 2],
    [0, 1, 0, 0, 4], [0, 1.01, 0, 0, 5], [0, 0, 3, 0, 4], [0, 0, 3.01, 0, 5], [0, 0.25, 0, 0, 3],
  ])('wind %d, rain %d, snow %d, load %d is level %d', (wind, rain, snow, load, level) => {
    expect(assess(wind, rain, snow, load).level).toBe(level)
  })
})

describe('truck position', () => {
  const stop = (mile: number, eta: string) => ({ mile, eta }) as Checkpoint
  const route = {
    distanceMiles: 100,
    checkpoints: [stop(0, '2026-01-01T00:00:00Z'), stop(25, '2026-01-01T01:00:00Z'), stop(100, '2026-01-01T02:00:00Z')],
  } as RouteOption
  it('follows checkpoint ETAs', () => {
    expect(truckAt(route, '2026-01-01T00:00:00Z', 0).mile).toBe(0)
    expect(truckAt(route, '2026-01-01T00:00:00Z', 0.5).mile).toBe(12.5)
    expect(truckAt(route, '2026-01-01T00:00:00Z', 1.5).mile).toBe(62.5)
  })
  it('stays at the destination after arrival', () => {
    expect(truckAt(route, '2026-01-01T00:00:00Z', 30)).toMatchObject({ arrived: true, fraction: 1 })
  })
})

describe('headingAt', () => {
  const locate = createLineLocator([[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]])

  it.each([[0, 0], [0.1, 0], [0.4, 90], [0.6, 180], [0.9, 270], [1, 270]])('at %s of the loop, faces %s degrees', (fraction, degrees) => {
    expect(headingAt(locate, fraction)).toBeCloseTo(degrees, 0)
  })
})

describe('matching times', () => {
  it('rounds the arrival like the duration', () => {
    const departure = Date.parse('2026-12-30T12:00:00Z')
    const seconds = 55_795
    expect(formatDuration(seconds)).toBe('15 h 30 min')
    expect(formatTime(departure + seconds * 1000, 'America/Denver')).toBe('8:30 PM MST')
  })

  it.each([[12, '+12 h'], [0.25, '+0 h 15 min'], [47.75, '+47 h 45 min']])('shows %s hours as %s', (hours, text) => {
    expect(formatOffset(hours)).toBe(text)
  })

  it('moves the clock to any hour', () => {
    const clock = createForecastClock()
    clock.setHour(12)
    expect(clock.getHour()).toBe(12)
  })
})

describe('invert', () => {
  it('returns the inverse, even when rows must be swapped', () => {
    const inverse = invert([[0, 2], [4, 0]])
    expect(inverse.map((row) => [...row])).toEqual([[0, 0.25], [0.5, 0]])
  })
})

describe('demo weather', () => {
  it.each([['', null], ['?demo=storm', 'storm'], ['?demo=closed', 'closed'], ['?demo=1', null], ['?scenario=storm', null]])(
    'reads %s as %s', (search, scenario) => expect(readDemoWeather(search)).toBe(scenario),
  )
})

it('writes the average risk so it can be checked by hand', () => {
  const route = { milesByLevel: { 1: 370.2, 2: 100, 3: 75, 4: 0, 5: 250 }, distanceMiles: 795.2, averageRisk: 2.572 } as RouteOption
  expect(formatAverageRisk(route)).toBe('(370 mi × 1 + 100 mi × 2 + 75 mi × 3 + 250 mi × 5) ÷ 795 mi = 2.57')
})

describe('playback at the arrival', () => {
  const departure = '2026-12-31T14:00:00Z'
  const route = { distanceMiles: 380, checkpoints: [{ mile: 0, eta: departure }, { mile: 380, eta: '2026-12-31T20:44:37Z' }] } as RouteOption
  const arrival = arrivalHour(route, departure)

  function playToArrival() {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const clock = createForecastClock()
    clock.stopAt(arrival)
    clock.play()
    const arrivedAt = performance.now() + 10_000
    const frameAt = (ms: number) => frames[frames.length - 1](arrivedAt + ms)
    frameAt(0)
    return { clock, frameAt }
  }
  afterEach(() => vi.unstubAllGlobals())

  it('waits 5 seconds, then plays the rest of the forecast', () => {
    const { clock, frameAt } = playToArrival()
    expect(clock.getHour()).toBe(arrival)
    expect(truckAt(route, departure, clock.getHour()).arrived).toBe(true)
    frameAt(4900)
    expect([clock.getHour(), clock.isPlaying()]).toEqual([arrival, true])
    frameAt(6000)
    expect(clock.getHour()).toBeCloseTo(arrival + 1.1)
    frameAt(60_000)
    expect([clock.getHour(), clock.isPlaying()]).toEqual([48, false])
  })

  it('stays at the arrival when paused during the wait', () => {
    const { clock } = playToArrival()
    clock.pause()
    expect([clock.getHour(), clock.isPlaying()]).toEqual([arrival, false])
  })
})

it('never plays before the departure when the first frame is older than the click', () => {
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  const clock = createForecastClock()
  clock.play()
  frames[0](performance.now() - 20)
  expect(clock.getHour()).toBe(0)
  vi.unstubAllGlobals()
})

it.each([
  ['/', '', false], ['/app', '', true], ['/app/', '?demo=storm', true], ['/', '?demo=storm', true], ['/', '?utm=x', false], ['/apple', '', false],
])('opens the app at %s%s: %s', (pathname, search, expected) => expect(isAppAddress({ pathname, search })).toBe(expected))

it('writes the risk bands of the brief', () => {
  expect(([1, 2, 3, 4, 5] as const).map((level) => bandText('wind', level))).toEqual(['Under 25', '25 to 34', '35 to 44', '45 to 54', '55 or more'])
  expect(bandText('rain', 2)).toBe('0.10 to 0.25')
  expect(bandText('snow', 5)).toBe('Over 3.0')
})

it('checkpoint weather is written with the units of the brief', () => {
  expect(formatWeather({ windMph: 38, rainInHr: 0.5, snowInHr: 0 } as Checkpoint)).toBe('Wind 38 mph, rain 0.50 in/hr, snow 0.0 in/hr')
})

it('a new interval is the same trip, even when the response brings new objects', () => {
  const place = (lat: number) => ({ label: 'A', lat, lon: -100 })
  const request = (change = {}): TripRequest => ({
    origin: place(34), destination: place(37), departureLocal: '2026-12-30T12:00', loadLb: 36_000, intervalMiles: 25, demoWeather: null, ...change,
  })
  expect(isSameTrip(request(), request({ intervalMiles: 10 }))).toBe(true)
  for (const change of [{ destination: place(38) }, { departureLocal: '2026-12-30T13:00' }, { loadLb: 45_000 }]) {
    expect(isSameTrip(request(), request(change))).toBe(false)
  }
})

it('the map names the cause of each risk', () => {
  const cause = (level: number, reason: string) => riskWithCause({ level, reason } as Checkpoint, 45_000)
  expect(cause(1, 'All below limits')).toBe('Low')
  expect(cause(5, 'Rain 1.63 in/hr')).toBe('No Travel: rain 1.63 in/hr')
  expect(cause(4, 'Wind 38 mph with a load over 40,000 lb')).toBe('Severe: wind 38 mph, 45,000 lb')
})
