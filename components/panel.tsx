'use client'
import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'

let width = 0
const subs = new Set<() => void>()
const tell = (w: number) => { if (w !== width) { width = w; subs.forEach((f) => f()) } }
/** How much of the scene the card covers, so the machines stay in view beside it. */
export const useCovered = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => width, () => 0)

/** The card beside the scene. As tall as its content; when that is more than the screen, it gets wider until nothing has to scroll. */
export default function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, body = el.querySelector<HTMLElement>('.scrolls')!
    const fit = () => {
      let size = 0
      const tight = () => body.scrollHeight > body.clientHeight + 1 || (size < 2 && [...body.querySelectorAll('pre')].some((p) => p.scrollWidth > p.clientWidth + 1))
      do el.dataset.size = String(size); while (tight() && ++size < 4)
      tell(innerWidth > 800 ? el.offsetWidth + 16 : 0)
    }
    fit()
    const seen = new MutationObserver(fit); seen.observe(body, { subtree: true, childList: true, characterData: true, attributeFilter: ['open', 'rows'] })
    addEventListener('resize', fit); document.fonts?.ready.then(fit)
    return () => { seen.disconnect(); removeEventListener('resize', fit); tell(0) }
  }, [])
  return <main id="main" className={`panel ${className}`} ref={ref}>{children}</main>
}
