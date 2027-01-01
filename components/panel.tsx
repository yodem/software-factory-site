'use client'
import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'

let width = 0
const subs = new Set<() => void>()
const tell = (w: number) => { if (w !== width) { width = w; subs.forEach((f) => f()) } }
/** How much of the scene the card covers, so the machines stay in view beside it. */
export const useCovered = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => width, () => 0)

/** The card beside the scene. As tall as its content; when that is more than the screen, it gets wider, and last a little smaller, until nothing has to scroll.
 *  Sizes 0 to 5; snug is the last resort, where a wide example shares its row and may break its lines. */
export default function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, body = el.querySelector<HTMLElement>('.scrolls')!
    const fit = () => {
      if (innerWidth <= 800) { el.dataset.size = '0'; tell(0); return } // a phone sheet may scroll
      // while the question about visits stands under it, it may scroll rather than grow over the machines
      let size = 0
      const last = document.documentElement.style.getPropertyValue('--ask') ? 1 : 6
      const tight = () => body.scrollHeight > body.clientHeight || body.scrollWidth > body.clientWidth || (size < 6 && [...body.querySelectorAll<HTMLElement>('pre > span')].some((l) => l.offsetHeight > 30))
      do { el.dataset.size = String(Math.min(size, 5)); el.toggleAttribute('data-snug', size === 6) } while (tight() && ++size <= last)
      if (size < 5) tell(el.offsetWidth + 16) // when it takes the whole width, the picture behind it stays where it was
    }
    fit()
    const seen = new MutationObserver(fit); seen.observe(body, { subtree: true, childList: true, characterData: true, attributeFilter: ['open', 'rows'] })
    addEventListener('resize', fit); document.fonts?.ready.then(fit)
    return () => { seen.disconnect(); removeEventListener('resize', fit); tell(0) }
  }, [])
  return <main id="main" className={`panel ${className}`} ref={ref}>{children}</main>
}
