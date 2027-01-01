// Serves the built site from out/ for tests and local looks.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
const root = path.resolve(process.env.ROOT ?? 'out'), port = Number(process.env.PORT ?? 4173)
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.mp4': 'video/mp4', '.webp': 'image/webp' }
http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!f.startsWith(root)) { res.writeHead(403).end(); return }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  const ok = fs.existsSync(f)
  res.writeHead(ok ? 200 : 404, { 'content-type': type[ok ? path.extname(f) : '.html'] ?? 'application/octet-stream' })
  fs.createReadStream(ok ? f : path.join(root, '404.html')).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`))
