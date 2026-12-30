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
