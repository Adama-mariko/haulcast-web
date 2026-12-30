export const APP_PATH = '/app'
export const HOME_PATH = '/'

export function isAppAddress({ pathname, search }: Pick<Location, 'pathname' | 'search'>): boolean {
  const query = new URLSearchParams(search)
  return pathname === APP_PATH || pathname === `${APP_PATH}/` || query.has('demo') || query.has('scenario')
}
