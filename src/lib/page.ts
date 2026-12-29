export const APP_PATH = '/app'
export const HOME_PATH = '/'

/** The landing page is at /. Addresses that ask for demo or sample weather open the app wherever they point. */
export function isAppAddress({ pathname, search }: Pick<Location, 'pathname' | 'search'>): boolean {
  const query = new URLSearchParams(search)
  return pathname === APP_PATH || pathname === `${APP_PATH}/` || query.has('demo') || query.has('scenario')
}
