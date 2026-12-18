import { test, expect } from '@playwright/test'

// e2e coverage for /open-app.html, the page the activation, invitation and
// password reset emails link to: a 3s loader, then the token is handed to the mobile app.

const BASE = 'http://localhost:5188/landing/open-app.html'
const DEEP_LINK = 'nearhealthapp://onboarding/policy_activation?care_link=aaa.bbb-_.ccc'
const RESET_DEEP_LINK = 'nearhealthapp://password-reset?care_link=aaa.bbb-_.ccc&type=password_reset'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

// The browser never resolves the app's scheme, so read the launch off CDP.
async function open(page, query) {
  const launches = []
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Page.enable')
  cdp.on('Page.frameRequestedNavigation', ({ url }) => launches.push(url))
  await page.clock.install()
  await page.goto(BASE + query)
  return launches
}

for (const [device, userAgent, hint, href] of [
  ['iPhone', IPHONE, /contact support/i, './support.html'],
  ['Android', ANDROID, /google play/i, 'https://play.google.com/store/apps/details?id=com.nearhealth.app'],
]) {
  test.describe(device, () => {
    test.use({ userAgent })

    test('shows the loader for 3 seconds, then opens the app with the care link', async ({ page }) => {
      const launches = await open(page, '?care_link=aaa.bbb-_.ccc')
      await expect(page.getByRole('status')).toHaveText('Redirecting')

      await page.clock.runFor(2900)
      expect(launches).toEqual([])

      await page.clock.runFor(200)
      await expect.poll(() => launches).toEqual([DEEP_LINK])
      await expect(page.getByRole('status')).toHaveText('Redirecting')
    })

    test('offers a button and a way to get the app when it did not open', async ({ page }) => {
      await open(page, '?care_link=aaa.bbb-_.ccc')
      await page.clock.runFor(5000)
      await expect(page.getByRole('link', { name: 'Open the app' })).toHaveAttribute('href', DEEP_LINK)
      await expect(page.getByRole('link', { name: hint })).toHaveAttribute('href', href)
    })
  })
}

test.describe('password reset link', () => {
  test.use({ userAgent: IPHONE })

  test('opens the app on the reset screen, and the button does too', async ({ page }) => {
    const launches = await open(page, '?password_reset=aaa.bbb-_.ccc')
    await page.clock.runFor(3100)
    await expect.poll(() => launches).toEqual([RESET_DEEP_LINK])
    await page.clock.runFor(2000)
    await expect(page.getByRole('link', { name: 'Open the app' })).toHaveAttribute('href', RESET_DEEP_LINK)
  })
})

test.describe('computer', () => {
  test.use({ userAgent: MAC, hasTouch: false })

  test('asks to open the link on a phone and never launches the app', async ({ page }) => {
    const launches = await open(page, '?care_link=aaa.bbb-_.ccc')
    await page.clock.runFor(5000)
    await expect(page.getByRole('status')).toHaveText('Open this link on your phone')
    await expect(page.locator('#open')).toBeHidden()
    expect(launches).toEqual([])
  })
})

test.describe('link without a token', () => {
  test.use({ userAgent: IPHONE })

  test('says the link is incomplete and never launches the app', async ({ page }) => {
    const launches = await open(page, '')
    await expect(page.getByRole('status')).toHaveText('This link is incomplete')
    await page.clock.runFor(5000)
    await expect(page.locator('#open')).toBeHidden()
    expect(launches).toEqual([])
  })
})

test.describe('on a short phone screen', () => {
  test.use({ userAgent: IPHONE, viewport: { width: 375, height: 548 } })

  test('the logo stays in the middle and the fallback fits without scrolling', async ({ page, viewport }) => {
    await open(page, '?care_link=aaa.bbb-_.ccc')
    await page.clock.runFor(5000)
    await expect(page.locator('#open')).toBeVisible()
    const loader = await page.locator('#loader').evaluate((el) => ({
      x: el.offsetLeft + el.offsetWidth / 2,
      y: el.offsetTop + el.offsetHeight / 2,
    }))
    expect(Math.abs(loader.x - viewport.width / 2)).toBeLessThan(2)
    expect(Math.abs(loader.y - viewport.height / 2)).toBeLessThan(2)
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(viewport.height)
  })
})
