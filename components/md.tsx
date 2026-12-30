import { marked } from 'marked'
/** Server only. The text is this repo's own content. */
export const Md = ({ children }: { children: string }) => <div className="md" dangerouslySetInnerHTML={{ __html: (marked.parse(children, { async: false }) as string).replace(/<table>/g, '<div class="scroll" tabindex="0" role="group" aria-label="Table"><table>').replace(/<\/table>/g, '</table></div>') }} />
