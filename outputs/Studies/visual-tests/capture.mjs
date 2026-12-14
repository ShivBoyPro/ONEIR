import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const destination = resolve(process.argv[2] || 'captures/current')
const base = process.env.ONEIR_STUDIES_URL || 'http://127.0.0.1:4761'
const viewports = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'mobile', width: 390, height: 844, touch: true },
]
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir(destination, { recursive: true })
  for (const { name, width, height, touch } of viewports) {
    const page = await browser.newPage({
      viewport: { width, height }, deviceScaleFactor: 1, hasTouch: touch,
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto(new URL('/site/motion/?size=1000', base).href)
    if (!response?.ok()) throw new Error('Fictional Explore preview did not load')
    await page.getByRole('button', { name: 'Read dream' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: resolve(destination, `${name}-explore.png`), animations: 'disabled' })
    const reader = page.getByRole('button', { name: 'Read dream' })
    if (touch) await reader.tap()
    else await reader.press('Enter')
    await page.locator('[aria-haspopup=dialog]').click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    // Playwright's stable check waits for the spring to settle before capture.
    await dialog.click({ trial: true })
    await page.screenshot({ path: resolve(destination, `${name}-reader.png`), animations: 'disabled' })
    if (errors.length) throw new Error(errors.join('\n'))
    await page.close()
  }
} finally {
  await browser.close()
}
