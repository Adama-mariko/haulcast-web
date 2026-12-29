import { useCallback, useState } from 'react'

/** Turns true once, when the element scrolls into view. */
export function useSeen() {
  const [seen, setSeen] = useState(false)
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setSeen(true)
      observer.disconnect()
    }, { rootMargin: '0px 0px -12% 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, seen] as const
}
