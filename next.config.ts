import type { NextConfig } from 'next'
// DIST_DIR puts the export somewhere else than out/: the analytics tests build their own copy of the site
export default { ...(process.env.DIST_DIR && { distDir: process.env.DIST_DIR }), output: 'export', trailingSlash: true, reactStrictMode: true, turbopack: { root: import.meta.dirname }, env: { NEXT_PUBLIC_SITE_URL: (process.env.SITE_URL ?? '').replace(/\/+$/, '') } } satisfies NextConfig
