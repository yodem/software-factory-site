import { expect, test } from '@playwright/test'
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
// How much of the plant below the smoke (where the people are) looks clearly different 3 seconds later.
for (const level of [1, 2, 3]) test(`home: people move at level ${level}`, async ({ page }) => {
  await page.goto('/')
  await page.locator('dialog.levels').getByRole('button', { name: ['Beginner', 'Intermediate', 'Advanced'][level - 1] }).first().click({ timeout: 8000 })
  const film = page.locator('.plant video'); await expect(film).toHaveAttribute('src', `/scene/home-${level}.mp4`)
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(1.8)
  const changed = await film.evaluate(async (v: HTMLVideoElement) => {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!; c.width = 1632; c.height = 360
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), look = () => { x.drawImage(v, 0, 918 - 360, 1632, 360, 0, 0, 1632, 360); return x.getImageData(0, 0, 1632, 360).data }
    const count = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n }
    const a = look(); await wait(3000); return count(a, look())
  })
  expect(changed, 'people have moved after 3 seconds').toBeGreaterThan(1500)
})
