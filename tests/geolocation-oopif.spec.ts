import { test, expect, type Page } from '@playwright/test'

const TOP = 'https://top.example/'
const CROSS_ORIGIN = 'https://other.example/'

const getPosition = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve) =>
        navigator.geolocation.getCurrentPosition(
          (p) => resolve(`ok ${p.coords.latitude},${p.coords.longitude}`),
          (e) => resolve(`error code=${e.code} ${e.message}`),
          { timeout: 3000, maximumAge: 0 },
        ),
      ),
  )

test.beforeEach(async ({ context }) => {
  // serve both origins locally, no network needed
  await context.route(/https:\/\/(top|other)\.example\//, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' }),
  )
})

test('emulated geolocation survives removing a cross-origin iframe', async ({ page }) => {
  await page.goto(TOP)
  expect(await getPosition(page)).toBe('ok 51.5,-0.12')

  // what ad/tracking pixels commonly do: attach a cross-origin iframe, then remove it
  await page.evaluate(
    (src) =>
      new Promise<void>((resolve) => {
        const iframe = document.createElement('iframe')
        iframe.src = src
        iframe.onload = () => resolve()
        document.body.appendChild(iframe)
      }),
    CROSS_ORIGIN,
  )
  expect(await getPosition(page)).toBe('ok 51.5,-0.12')

  await page.evaluate(() => document.querySelector('iframe')!.remove())

  // channel: 'chromium' -> "error code=3 Timeout expired"; headless shell -> ok
  expect(await getPosition(page)).toBe('ok 51.5,-0.12')
})

test('control: same-origin iframe removal does not affect geolocation', async ({ page }) => {
  await page.goto(TOP)
  await page.evaluate(
    (src) =>
      new Promise<void>((resolve) => {
        const iframe = document.createElement('iframe')
        iframe.src = src
        iframe.onload = () => resolve()
        document.body.appendChild(iframe)
      }),
    TOP + 'frame',
  )
  await page.evaluate(() => document.querySelector('iframe')!.remove())
  expect(await getPosition(page)).toBe('ok 51.5,-0.12')
})
