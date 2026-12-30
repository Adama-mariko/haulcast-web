import * as http from './http'

export { ApiError } from './errors'

export const usesSampleData = import.meta.env.VITE_USE_SAMPLE_DATA === 'true'

export const api: typeof http =
  import.meta.env.VITE_USE_SAMPLE_DATA === 'true' ? await import('./sample') : http
