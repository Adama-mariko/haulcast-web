import type { DemoWeather } from '../types'

const SCENARIOS: DemoWeather[] = ['storm', 'closed']

/** Invented weather for presentations. Only on when the address says so: /app?demo=storm or /app?demo=closed. */
export function readDemoWeather(search = window.location.search): DemoWeather | null {
  const asked = new URLSearchParams(search).get('demo')
  return SCENARIOS.find((scenario) => scenario === asked) ?? null
}
