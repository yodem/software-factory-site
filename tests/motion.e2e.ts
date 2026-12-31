import { readFileSync } from 'node:fs'
import { expect, test, type Locator } from '@playwright/test'
const scenes = JSON.parse(readFileSync('lib/scenes.json', 'utf8')) as { roomLoops: string[] }
// Playwright's own Chromium cannot play H.264, so this file needs Chrome.
test.use({ channel: 'chrome' })

test('a room moves when you are in it, and stays still for people who ask for less motion', async ({ page }) => {
  await page.goto('/plan/'); await page.keyboard.press('Escape')
  const film = page.locator('.room video'); await expect(film).toHaveCount(1)
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.3)
  await expect.poll(() => page.locator('.plant video').evaluateAll((v) => v.every((x) => (x as HTMLVideoElement).paused))).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.reload(); await page.keyboard.press('Escape')
  await expect(page.locator('.room img')).toBeVisible(); await expect(page.locator('video')).toHaveCount(0)
})

// Speed is not checked here: changed pixels cannot tell a stroll from a run. Watch the film for that.
// How much of the picture below `from` (0 is the top) looks clearly different `ms` later, on a canvas of the same size for every film.
const moved = (film: Locator, from: number, ms: number) => film.evaluate(async (v: HTMLVideoElement, [from, ms]) => {
  const W = 1632, H = Math.round(W * v.videoHeight / v.videoWidth), h = Math.round(H * (1 - from)), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!; c.width = W; c.height = h
  const look = () => { x.drawImage(v, 0, v.videoHeight * from, v.videoWidth, v.videoHeight * (1 - from), 0, 0, W, h); return x.getImageData(0, 0, W, h).data }
  const a = look(); await new Promise((r) => setTimeout(r, ms)); const b = look(); let n = 0
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++
  return n
}, [from, ms])
const small = (project: string) => project === 'phone' ? '-s' : '' // phones get a smaller film

for (const level of [1, 2, 3]) test(`home: people move at level ${level}`, async ({ page }, info) => {
  await page.goto('/')
  await page.locator('dialog.levels').getByRole('button', { name: ['Beginner', 'Intermediate', 'Advanced'][level - 1] }).first().click({ timeout: 8000 })
  const film = page.locator('.plant video'); await expect(film).toHaveAttribute('src', `/scene/home-${level}${small(info.project.name)}.mp4`)
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(1.8)
  const n = await moved(film, .6, 3000); console.log(`moved home-${level} ${info.project.name} ${n}`); expect(n, 'people have moved after 3 seconds').toBeGreaterThan(1500)
})

for (const name of scenes.roomLoops) test(`${name}: people move in the room`, async ({ page }, info) => {
  const [room, level] = name.split('-'); await page.addInitScript((v) => localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: v })), Number(level)); await page.goto(`/${room}/`)
  const film = page.locator('.room video'); await expect(film).toHaveAttribute('src', `/scene/${name}${small(info.project.name)}.mp4`)
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(.3)
  const n = await moved(film, 0, 6000); console.log(`moved ${name} ${info.project.name} ${n}`); expect(n, 'people have moved after 6 seconds').toBeGreaterThan(300)
})
