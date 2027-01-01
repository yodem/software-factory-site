# Software Factory Builder

A site for planning a software factory: pick a level, walk through eight stations and Setup, choose, and leave with one prompt for your agent.

- `content/source/`: the guide (112 decisions, their options, sources and standards)
- `lib/levels.ts`: what each level shows, and which small decisions sit under a bigger question
- `lib/template.ts`: the template and the prompt people take away, and reading a template back in
- `scripts/agent-files.mjs`: plain files for agents (`/llms.txt`, `/agents/*.md`, the sitemap)
- `render/`: the factory pictures and loops, made in Blender by script
- `docs/direction.md`, `docs/lessons.md`: the design that was chosen, and what earlier rounds got wrong

```bash
pnpm install
pnpm build && pnpm start     # http://localhost:4173
pnpm test && pnpm test:e2e
```

Set `SITE_URL` when building for the web, so the prompt and the agent files link to the right address. Rendering on another machine needs `RENDER_HOST=user@host`.

## Analytics and Search Console

Two optional build variables. Both are read at build time, so a change needs a new build.

- `NEXT_PUBLIC_GA_ID`: a GA4 measurement id (`G-...`). With it, the site asks each visitor once and loads Google Analytics only after a yes; `/privacy/` changes the choice. Without it there is no card, no script and no setting. In GA4, keep enhanced measurement's "page changes based on browser history events" on (the site sends no page views by hand), set event data retention to 14 months and switch off enhanced measurement's scrolls and form interactions (`/privacy/` says what is left), and open any page with `?ga_internal=1` to mark your own visits (`=0` removes the mark).
- `GOOGLE_SITE_VERIFICATION`: the content of Search Console's HTML tag. Without it there is no tag.

The analytics tests use a dummy id and their own build in `out-ga/`, on port 4174, with every Google address intercepted:

```bash
pnpm build                   # the usual build, without an id
pnpm build:ga && pnpm test:ga
```
