import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
})
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
})
const page = await context.newPage()
const out = path.resolve('docs/screenshots')
fs.mkdirSync(out, { recursive: true })

async function open(hash) {
  await page.goto(`http://127.0.0.1:4173/#${hash}`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(700)
}
async function shot(name) {
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(out, name) })
}

await open('/')
await shot('01-home.png')
await open('/checkin')
await shot('02-checkin.png')

await page.locator('.subject-card .checkin-button').first().click()
await page.getByRole('button', { name: '开始专注' }).click()
await page.locator('.focus-screen').waitFor()
await page.waitForTimeout(500)
await shot('03-focus.png')

await page.locator('.focus-exit').click()
await page.getByRole('button', { name: '仍然退出' }).click()
await page.locator('.focus-screen').waitFor({ state: 'detached' })
await page.waitForTimeout(3000)

await open('/papers')
await shot('04-papers.png')

await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.waitForTimeout(400)
await shot('08-search-sheet.png')
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '数学一' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.locator('.paper-card').first().waitFor()
await page.locator('.paper-card').filter({ hasText: '2025' }).first().click()
await page.locator('.markdown-body').waitFor()
await page.waitForTimeout(800)
await shot('05-math-reader.png')

await open('/reader/management199-2024')
await page.locator('.markdown-body').waitFor()
await page.waitForTimeout(500)
await shot('06-199-reader.png')

await open('/reader/med306-2024')
await page.locator('.markdown-body').waitFor()
await page.waitForTimeout(500)
await shot('07-306-reader.png')

await context.close()
await browser.close()
console.log('screenshots written to', out)
