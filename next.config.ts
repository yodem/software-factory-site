import type { NextConfig } from 'next'
export default { output: 'export', trailingSlash: true, reactStrictMode: true, turbopack: { root: import.meta.dirname }, env: { NEXT_PUBLIC_SITE_URL: (process.env.SITE_URL ?? '').replace(/\/+$/, '') } } satisfies NextConfig
