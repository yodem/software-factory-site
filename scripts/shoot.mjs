// node scripts/shoot.mjs <folder> "name|path|level|theme|WxH|hover-selector" ... : pictures of the built site
import { chromium } from '@playwright/test'
const [, , out, ...jobs] = process.argv, b = await chromium.launch()
const run = async (j) => {
  const [name, path, level, theme, size, hover] = j.split('|'), [width, height] = (size || '1440x900').split('x').map(Number)
  const c = await b.newContext({ viewport: { width, height }, colorScheme: theme || 'light' }); await c.addInitScript((v) => { if (+v) localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: +v })) }, level); const g = await c.newPage()
  g.on('console', (m) => m.type() === 'error' && console.log(name, m.text().slice(0, 300))); g.on('pageerror', (e) => console.log(name, 'ERR', e.message.slice(0, 300)))
  await g.goto('http://localhost:4173' + path); await g.waitForTimeout(1800); if (hover) { await g.locator(hover).first().hover({ force: true }); await g.waitForTimeout(300) }
  await g.screenshot({ path: `${out}/${name}.png` }); await c.close()
}
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(run)); await b.close()
