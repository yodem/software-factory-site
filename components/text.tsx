import { Fragment, type ReactNode } from 'react'
/** The guide's texts use `code`, **bold** and [links]. Nothing else is read as markup. */
export function Inline({ children }: { children: string }) {
  const out: ReactNode[] = []
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:[^)\s]+)\)/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(children))) {
    out.push(children.slice(last, m.index))
    out.push(m[1] ? <code>{m[1]}</code> : m[2] ? <strong>{m[2]}</strong> : <a href={m[4]}>{m[3]}</a>)
    last = m.index + m[0].length
  }
  out.push(children.slice(last))
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>
}
export const Items = ({ items }: { items: string[] }) => <ul>{items.map((x, i) => <li key={i}><Inline>{x}</Inline></li>)}</ul>
