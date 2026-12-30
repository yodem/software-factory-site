'use client'
import { useSyncExternalStore } from 'react'
import type { Level } from './levels.ts'
import type { Answer, Template } from './types.ts'

const KEY = 'factory-template'
const EMPTY: Template = { answers: {}, extra: '' }
let state = EMPTY
let loaded = false
let saved = true
const subs = new Set<() => void>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  read()
  window.addEventListener('storage', (e) => { if (e.key === KEY) { read(); subs.forEach((f) => f()) } })
}
function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    state = v && typeof v.answers === 'object' && v.answers ? { answers: v.answers, extra: typeof v.extra === 'string' ? v.extra : '', ...([1, 2, 3].includes(v.level) ? { level: v.level } : {}) } : EMPTY
  } catch { state = EMPTY }
}
export function setTemplate(t: Template) {
  state = t
  try { localStorage.setItem(KEY, JSON.stringify(t)); saved = true } catch { saved = false }
  subs.forEach((f) => f())
}
export function setAnswer(id: string, patch: Partial<Answer>) {
  setTemplate({ ...state, answers: { ...state.answers, [id]: { ...(state.answers[id] ?? { picks: [] }), ...patch } } })
}
/** Takes back the choice and keeps the note and the standard. */
export const clearAnswer = (id: string) => setAnswer(id, { picks: [], own: undefined, skipped: false })
export const setLevel = (level: Level) => setTemplate({ ...state, level })
export const getLevel = () => { load(); return state.level }
const subscribe = (f: () => void) => { load(); subs.add(f); f(); return () => { subs.delete(f) } }
export const useTemplate = () => useSyncExternalStore(subscribe, () => state, () => EMPTY)
export const useSaved = () => useSyncExternalStore(subscribe, () => saved, () => true)
