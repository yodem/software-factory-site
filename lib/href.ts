import { leavesOf, type Level, type Part } from './levels'
import { isDecided } from './template'
import type { Answer } from './types'
/** A machine opens at its first question that has no answer yet. */
export const hrefOf = (p: Part, level: Level, answers: Record<string, Answer>) => { const l = leavesOf(p, level), next = l.find((id) => !isDecided(answers[id])) ?? l[0]; return `/${p.room}/${next.split('.')[1]}/` }
