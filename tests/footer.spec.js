import { test, expect } from '@playwright/test'

test('footer shows the NVIDIA Inception badge, linked and loaded', async ({ page }) => {
  await page.goto('/landing/')
  const badge = page.locator('.footer').getByRole('link', { name: 'NVIDIA Inception Program' })
  await badge.scrollIntoViewIfNeeded()
  await expect(badge).toBeVisible()
  await expect(badge).toHaveAttribute('href', 'https://www.nvidia.com/en-us/startups/')
  await expect.poll(() => badge.locator('img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
})

test('footer shows the Google for Startups badge, linked and loaded', async ({ page }) => {
  await page.goto('/landing/')
  const badge = page.locator('.footer').getByRole('link', { name: 'Google for Startups' })
  await badge.scrollIntoViewIfNeeded()
  await expect(badge).toBeVisible()
  await expect(badge).toHaveAttribute('href', 'https://startup.google.com/')
  await expect.poll(() => badge.locator('img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
})

test('footer badges stay on screen on a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/landing/')
  const badges = page.locator('.footer-grants img')
  await expect(badges).not.toHaveCount(0)
  for (const img of await badges.all()) {
    const { x, width } = await img.boundingBox()
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x + width).toBeLessThanOrEqual(320)
    expect(width).toBeGreaterThanOrEqual(120)
  }
})
