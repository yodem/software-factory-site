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
