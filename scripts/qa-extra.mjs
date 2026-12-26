import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs'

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
const errors = []
let offlineTest = false
page.on('console', (message) => {
  if (message.type() !== 'error') return
  if (offlineTest && message.text().startsWith('Failed to load resource: net::ERR_')) return
  errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
const out = path.resolve('qa-screenshots')
fs.mkdirSync(out, { recursive: true })
async function goto(hash) {
  await page.goto(`http://127.0.0.1:4173/#${hash}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
}
async function getState() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('kaoyan-daka.state.v1') || 'null'))
}

// Date picker
await goto('/')
await page.locator('.countdown-block').click()
await page.locator('#exam-date').fill('2027-12-20')
await page.getByRole('button', { name: '保存日期' }).click()
await page.waitForTimeout(400)
let state = await getState()
if (state.examDate !== '2027-12-20') errors.push('exam date did not save')
if (!state.examDateConfirmed) errors.push('exam date not confirmed')
if (!(await page.locator('.countdown-block').innerText()).includes('2027.12.20')) errors.push('home countdown date not updated')
await page.screenshot({ path: path.join(out, '16-date-changed.png') })

// Search
await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.search-box input').fill('数学二')
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(350)
if ((await page.locator('.paper-group').count()) === 0) errors.push('search produced no results')
await page.screenshot({ path: path.join(out, '17-papers-search.png') })
await page.locator('.search-clear-button').click()

// Uploaded text file opens in-app
fs.writeFileSync(path.join(out, '2025年考研英语一复习笔记.txt'), 'A local study note.\n')
await page.locator('input[type=file]').setInputFiles(path.join(out, '2025年考研英语一复习笔记.txt'))
await page.waitForTimeout(800)
await page.locator('.upload-main').first().click()
await page.locator('.text-reader').waitFor()
if (!(await page.locator('.text-reader').innerText()).includes('A local study note')) errors.push('uploaded text did not open')
await page.screenshot({ path: path.join(out, '18-upload-reader.png') })

// About sheet
await goto('/mine')
await page.getByRole('button', { name: /关于与资料说明/ }).click()
await page.locator('.about-content').waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: path.join(out, '19-about-sheet.png') })
await page.locator('.sheet-close').click()

// Countdown auto-finishes after time jumps past the planned duration
await goto('/checkin')
await page.locator('.subject-card .checkin-button').first().click()
await page.locator('.custom-duration input').fill('5')
await page.getByRole('button', { name: '开始专注' }).click()
await page.locator('.focus-screen').waitFor()
await page.evaluate(() => {
  const real = Date.now.bind(Date)
  window.__qaRealNow = real
  Date.now = () => real() + 301_000
})
await page.locator('.focus-screen').waitFor({ state: 'detached', timeout: 6000 })
await page.evaluate(() => {
  if (window.__qaRealNow) Date.now = window.__qaRealNow
})
await page.waitForTimeout(400)
state = await getState()
if (state.sessions.length !== 1) errors.push(`auto countdown did not record a session: ${state.sessions.length}`)
if (state.sessions[0]?.durationSec !== 300) errors.push(`auto countdown recorded wrong duration: ${state.sessions[0]?.durationSec}`)
await page.screenshot({ path: path.join(out, '20-auto-countdown-result.png') })

// Backup export -> delete the session -> restore it from the backup.
await goto('/settings')
const [backupDownload] = await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button', { name: '导出完整备份', exact: true }).click(),
])
const backupPath = path.join(out, 'qa-study-backup.zip')
await backupDownload.saveAs(backupPath)
if (!fs.existsSync(backupPath)) errors.push('study backup was not downloaded')
await page.screenshot({ path: path.join(out, '27-settings-backup.png') })

await goto('/calendar')
await page.locator('.session-delete').first().click()
await page.getByRole('button', { name: '删除记录', exact: true }).click()
await page.waitForTimeout(400)
state = await getState()
if (state.sessions.length !== 0) errors.push('calendar session delete did not remove the record')

await goto('/settings')
await page.locator('input[type=file][accept*=".zip"]').setInputFiles(backupPath)
await page.getByRole('button', { name: '导入并覆盖', exact: true }).click()
await page.waitForTimeout(700)
state = await getState()
if (state.sessions.length !== 1) errors.push('backup import did not restore the session')
if (state.examDate !== '2027-12-20') errors.push('backup import did not restore the exam date')
if (state.uploads.length !== 1) errors.push('backup import did not restore the upload')

await goto('/')

// Offline app shell
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, null, { timeout: 8000 }).catch(() => {})
const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker && navigator.serviceWorker.controller))
if (!controlled) {
  await page.reload({ waitUntil: 'networkidle' })
}
await page.waitForTimeout(600)
offlineTest = true
await context.setOffline(true)
try {
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 })
  await page.waitForTimeout(800)
  const title = await page.title()
  const navCount = await page.locator('.bottom-nav .nav-item').count()
  if (!title.includes('一战上岸') || navCount === 0) errors.push('offline app shell did not load')
} catch (error) {
  errors.push(`offline reload failed: ${error.message}`)
}
await context.setOffline(false)
offlineTest = false

// Narrow phone overflow checks
const narrow = await browser.newContext({
  viewport: { width: 360, height: 800 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
})
const narrowPage = await narrow.newPage()
const overflows = []
for (const hash of ['/', '/checkin', '/papers', '/mine', '/calendar', '/settings']) {
  await narrowPage.goto(`http://127.0.0.1:4173/#${hash}`, { waitUntil: 'networkidle' })
  await narrowPage.waitForTimeout(300)
  const metrics = await narrowPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  if (metrics.scrollWidth > metrics.innerWidth + 1) overflows.push(`${hash}: ${metrics.scrollWidth}/${metrics.innerWidth}`)
}
await narrowPage.goto('http://127.0.0.1:4173/#/papers', { waitUntil: 'networkidle' })
await narrowPage.waitForTimeout(300)
await narrowPage.screenshot({ path: path.join(out, '21-narrow-papers.png') })
await narrow.close()

await context.close()
await browser.close()
console.log(JSON.stringify({ errors, overflows, controlled }, null, 2))
if (errors.length || overflows.length) process.exitCode = 1
