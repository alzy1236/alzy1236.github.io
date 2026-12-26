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
  colorScheme: 'light',
})

const page = await context.newPage()
const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

const out = path.resolve('qa-screenshots')
fs.mkdirSync(out, { recursive: true })
async function shot(name) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(out, name) })
}
async function ready() {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(450)
}
async function getState() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('kaoyan-daka.state.v1') || 'null'))
}
async function goto(hash) {
  await page.goto(`http://127.0.0.1:4173/#${hash}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
}

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await ready()
await shot('01-home.png')

// 打卡 page + add-subject sheet
await goto('/checkin')
await shot('02-checkin.png')
await page.getByRole('button', { name: '添加科目' }).click()
await page.getByPlaceholder('例如：政治、英语、数学').fill('法学')
await shot('03-add-subject.png')
await page.getByRole('button', { name: '保存科目' }).click()
await page.waitForTimeout(300)
let state = await getState()
if (!state.subjects.some((subject) => subject.name === '法学')) errors.push('add subject failed')

// Timer: immediate exit should not count
await page.locator('.subject-card .checkin-button').first().click()
await shot('04-timer-setup.png')
await page.getByRole('button', { name: '开始专注' }).click()
await page.locator('.focus-screen').waitFor()
await shot('05-focus-timer.png')
await page.locator('.focus-exit').click()
await page.locator('.confirm-dialog').waitFor()
await shot('06-timer-exit-confirm.png')
await page.getByRole('button', { name: '仍然退出' }).click()
await page.locator('.focus-screen').waitFor({ state: 'detached' })
await page.waitForTimeout(300)
state = await getState()
if (state.sessions.length !== 0) errors.push('short session should not be counted')

// Count-up timer, resumed with 3+ minutes elapsed; exit should count
await page.locator('.subject-card .checkin-button').first().click()
await page.getByRole('button', { name: /正向计时/ }).click()
await page.getByRole('button', { name: '开始专注' }).click()
await page.locator('.focus-screen').waitFor()
await page.evaluate(() => {
  const key = 'kaoyan-daka.state.v1'
  const current = JSON.parse(localStorage.getItem(key))
  current.activeTimer.startedAt = Date.now() - 185000
  localStorage.setItem(key, JSON.stringify(current))
})
await page.reload({ waitUntil: 'networkidle' })
await page.locator('.focus-screen').waitFor()
await page.waitForTimeout(500)
await page.locator('.focus-exit').click()
await page.locator('.confirm-dialog').waitFor()
await shot('07-timer-exit-counted.png')
await page.getByRole('button', { name: '结束专注' }).click()
await page.locator('.focus-screen').waitFor({ state: 'detached' })
await page.waitForTimeout(350)
state = await getState()
if (state.sessions.length !== 1) errors.push(`counted session missing, got ${state.sessions.length}`)
if ((state.sessions[0]?.durationSec ?? 0) < 180) errors.push('counted duration too short')

// Calendar shows real-time session
await goto('/calendar')
await shot('08-calendar.png')
if (!(await page.locator('.session-row').count())) errors.push('calendar did not show today session')

// Papers page + markdown reader + resume
await goto('/papers')
await shot('09-papers.png')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '数学一' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(350)
await page.locator('.paper-card').filter({ hasText: '2025' }).first().click()
await page.locator('.markdown-body').waitFor()
await page.waitForTimeout(600)
await shot('10-math-reader.png')
await page.evaluate(() => window.scrollBy(0, 700))
await page.waitForTimeout(600)
const markdownMeta = await page.evaluate(() => ({
  katex: document.querySelectorAll('.katex').length,
  height: document.documentElement.scrollHeight,
}))
if (markdownMeta.katex === 0) errors.push('math reader rendered no KaTeX')
await page.locator('.reader-back').click()
await page.waitForTimeout(500)
await goto('/')
await shot('11-home-resume.png')
if (!(await page.locator('.resume-card').innerText()).includes('上次读到')) errors.push('home resume card did not update')
const savedHome = await getState()
if (!savedHome.lastViewed) errors.push('lastViewed not persisted')

// PDF reader
await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '408' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(350)
await page.locator('.paper-card').first().click()
await page.locator('.pdf-page-count strong').waitFor({ timeout: 20000 })
await page.waitForTimeout(900)
await shot('12-pdf-reader.png')
const pageCount = await page.locator('.pdf-page-count').innerText()
if (!pageCount.includes('/')) errors.push('pdf page counter missing')
await page.getByRole('button', { name: /下一页/ }).click()
await page.waitForTimeout(900)
const pageCountAfter = await page.locator('.pdf-page-count').innerText()
if (pageCountAfter === pageCount) errors.push('pdf next page did not work')

// Upload a text file
fs.writeFileSync(path.join('qa-screenshots', '2025年考研英语一复习笔记.txt'), 'This is a small local study note for QA.\n第二行。\n')
await goto('/papers')
await page.locator('input[type=file]').setInputFiles(path.join('qa-screenshots', '2025年考研英语一复习笔记.txt'))
await page.waitForTimeout(900)
if (!(await page.locator('.upload-row').count())) errors.push('upload did not show up')
await shot('13-papers-upload.png')

// Settings: profile + local password
await goto('/settings')
await shot('14-settings.png')
const nicknameInput = page.locator('.settings-form input').first()
await nicknameInput.fill('上岸同学')
await page.getByRole('button', { name: '保存个人信息' }).click()
await page.waitForTimeout(400)
state = await getState()
if (state.profile.nickname !== '上岸同学') errors.push('profile save failed')

const passwordInputs = page.locator('section[aria-labelledby="password-heading"] input[type=password]')
await passwordInputs.nth(0).fill('test1234')
await passwordInputs.nth(1).fill('test1234')
await page.getByRole('button', { name: '保存密码' }).click()
await page.waitForTimeout(1400)
state = await getState()
if (!state.password || state.password.hash === 'test1234') errors.push('password not stored/hashed')
const currentPasswordInput = page.getByLabel('当前密码')
await currentPasswordInput.fill('test1234')
await page.getByLabel('新密码', { exact: true }).fill('test5678')
await page.getByLabel('确认新密码', { exact: true }).fill('test5678')
await page.getByRole('button', { name: '更新密码' }).click()
await page.waitForTimeout(1400)
const updatedState = await getState()
if (updatedState.password?.hash === state.password?.hash) errors.push('password update did not change hash')

// Mine page and install instructions
await goto('/mine')
await shot('15-mine.png')

// Service worker / PWA
const sw = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'unsupported'
  const registration = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
  ])
  return registration ? 'ready' : 'not-ready'
})
if (sw !== 'ready') errors.push(`service worker: ${sw}`)

await context.close()
await browser.close()

console.log(JSON.stringify({ errors, pageCount, pageCountAfter, sw, markdownMeta }, null, 2))
if (errors.length > 0) process.exitCode = 1
