'use client'
import { useSyncExternalStore } from 'react'
/** Two ways to use the same guide: the factory, or one plain document. The last one used is remembered. */
export type View = 'factory' | 'doc'
const KEY = 'view', subs = new Set<() => void>()
let now: View | null = null
const read = (): View => { if (now === null) { try { now = localStorage.getItem(KEY) === 'doc' ? 'doc' : 'factory' } catch { now = 'factory' } } return now }
export const setView = (v: View) => { now = v; try { localStorage.setItem(KEY, v) } catch { /* the choice lasts for this visit */ } subs.forEach((f) => f()) }
export const useView = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, read, () => 'factory' as View)
