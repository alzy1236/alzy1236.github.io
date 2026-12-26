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
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
const out = path.resolve('qa-screenshots')
fs.mkdirSync(out, { recursive: true })

async function goto(hash) {
  await page.goto(`http://127.0.0.1:4173/#${hash}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
}
async function getState() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('kaoyan-daka.state.v1') || 'null'))
}

// App lock: set a password, enable startup lock, reload, unlock.
await goto('/settings')
let passwordInputs = page.locator('section[aria-labelledby="password-heading"] input[type=password]')
await passwordInputs.nth(0).fill('test1234')
await passwordInputs.nth(1).fill('test1234')
await page.getByRole('button', { name: '保存密码', exact: true }).click()
await page.waitForTimeout(1200)
const lockSwitch = page.getByRole('switch', { name: '打开应用时需要密码' })
await lockSwitch.click()
await page.waitForTimeout(300)
let state = await getState()
if (!state.lockOnOpen) errors.push('startup lock was not enabled')
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(500)
if ((await page.locator('.lock-screen').count()) !== 1) errors.push('startup lock screen did not appear')
await page.locator('.lock-screen input[type=password]').fill('test1234')
await page.getByRole('button', { name: '进入学习', exact: true }).click()
await page.waitForTimeout(1400)
if ((await page.locator('.lock-screen').count()) !== 0) errors.push('unlock did not dismiss the lock screen')
await page.getByRole('switch', { name: '打开应用时需要密码' }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: path.join(out, '28-settings-sync-lock.png') })

// Upload search + edit.
fs.writeFileSync(path.join(out, '2025年考研英语一复习笔记.txt'), 'upload search QA\n')
await goto('/papers')
await page.locator('input[type=file]').setInputFiles(path.join(out, '2025年考研英语一复习笔记.txt'))
await page.waitForTimeout(900)
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.search-box input').fill('复习笔记')
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(500)
if ((await page.locator('.upload-row').count()) !== 1) errors.push('upload was not included in search results')
if (!(await page.locator('.library-result-summary').innerText()).includes('1')) {
  errors.push('search result count did not include the upload')
}
await page.locator('.upload-edit').click()
await page.locator('#upload-edit-form').waitFor()
await page.getByLabel('资料名称', { exact: true }).fill('2025 英语一复习笔记（冲刺）.txt')
await page.getByLabel('科目', { exact: true }).fill('英语一')
await page.getByLabel('年份', { exact: true }).fill('2025')
await page.getByRole('button', { name: '保存修改', exact: true }).click()
await page.waitForTimeout(500)
state = await getState()
if (state.uploads[0]?.subject !== '英语一' || state.uploads[0]?.year !== 2025) {
  errors.push('upload metadata edit did not save')
}
if (!state.uploads[0]?.name.includes('冲刺')) errors.push('upload rename did not save')
if ((await page.locator('.upload-row').count()) !== 1) errors.push('edited upload disappeared from search')
await page.locator('.search-clear-button').click()
await page.waitForTimeout(300)

// Generic answer sheet on a PDF paper.
await goto('/answer-sheet/cs408-2026')
if ((await page.locator('.answer-cell').count()) < 30) errors.push('generic answer sheet did not render')
await page.locator('.answer-cell').nth(0).click()
await page.waitForTimeout(300)
state = await getState()
if (!state.practiceSheets['cs408-2026']?.marks?.['1']) {
  errors.push('generic answer sheet did not save a mark')
}
await page.locator('.answer-cell').nth(0).click()
await page.waitForTimeout(300)
state = await getState()
if (state.practiceSheets['cs408-2026']?.marks?.['1'] !== 'wrong') {
  errors.push('generic answer sheet did not cycle to wrong')
}

// Structured practice, wrong book, and removal.
const bank = JSON.parse(fs.readFileSync('public/data/questions/management199.json', 'utf8'))
const question = bank.questions.find((item) => item.paperId === 'management199-2024' && item.number === 1)
if (!question) {
  errors.push('QA could not find management199-2024 question 1')
} else {
  const wrongIndex = ['A', 'B', 'C', 'D', 'E'].findIndex((letter) => letter !== question.answer)
  await goto('/practice/management199-2024?q=1')
  await page.locator('.practice-option').first().waitFor({ timeout: 20000 })
  await page.locator('.practice-option').nth(wrongIndex).click()
  await page.getByRole('button', { name: '提交答案', exact: true }).click()
  await page.locator('.practice-feedback.is-wrong').waitFor()
  await page.locator('.practice-feedback.is-wrong').screenshot({ path: path.join(out, '29-practice-wrong.png') })
  state = await getState()
  if (state.practiceSheets['management199-2024']?.marks?.['1'] !== 'wrong') {
    errors.push('structured practice did not record a wrong answer')
  }

  await goto('/wrong-book')
  if ((await page.locator('.wrong-book-row').count()) < 1) errors.push('wrong book did not show the wrong answer')
  await page.locator('.wrong-book-row').filter({ hasText: '管理类199' }).first().locator('.wrong-book-remove').click()
  await page.waitForTimeout(400)
  state = await getState()
  if (state.practiceSheets['management199-2024']?.marks?.['1']) {
    errors.push('wrong book removal did not clear the mark')
  }

  await goto('/practice/management199-2024?q=1')
  await page.locator('.practice-option').first().waitFor({ timeout: 20000 })
  await page.locator('.practice-option').nth(question.answer.charCodeAt(0) - 65).click()
  await page.getByRole('button', { name: '提交答案', exact: true }).click()
  await page.locator('.practice-feedback.is-correct').waitFor()
  state = await getState()
  if (state.practiceSheets['management199-2024']?.marks?.['1'] !== 'correct') {
    errors.push('structured practice did not record a correct answer')
  }
}

// GitHub Gist sync with a mocked API.
let uploadedContent = ''
const mockGistId = 'qa-mock-gist'
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version',
  'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
}
const jsonHeaders = { ...corsHeaders, 'content-type': 'application/json' }
await page.route('https://api.github.com/gists', async (route) => {
  if (route.request().method() === 'OPTIONS') {
    return route.fulfill({ status: 204, headers: corsHeaders })
  }
  if (route.request().method() !== 'POST') return route.continue()
  const body = JSON.parse(route.request().postData() || '{}')
  uploadedContent = body.files?.['kaoyan-daka-sync.json']?.content ?? ''
  await route.fulfill({
    status: 201,
    headers: jsonHeaders,
    body: JSON.stringify({ id: mockGistId }),
  })
})
await page.route(`https://api.github.com/gists/${mockGistId}`, async (route) => {
  if (route.request().method() === 'OPTIONS') {
    return route.fulfill({ status: 204, headers: corsHeaders })
  }
  if (route.request().method() !== 'GET') return route.continue()
  await route.fulfill({
    status: 200,
    headers: jsonHeaders,
    body: JSON.stringify({
      id: mockGistId,
      updated_at: new Date().toISOString(),
      files: { 'kaoyan-daka-sync.json': { content: uploadedContent } },
    }),
  })
})

await goto('/settings')
await page.getByLabel('GitHub Token', { exact: true }).fill('qa-token')
await page.getByRole('button', { name: '上传本机', exact: true }).click()
await page.waitForTimeout(800)
const syncConfig = await page.evaluate(() => JSON.parse(localStorage.getItem('kaoyan-daka.gist.v1') || 'null'))
if (syncConfig?.gistId !== mockGistId) errors.push('Gist upload did not save the gist id')
if (!uploadedContent.includes('management199-2024')) errors.push('Gist upload did not include practice data')
await page.screenshot({ path: path.join(out, '30-gist-sync.png') })

const originalExamDate = await page.evaluate(() => {
  const current = JSON.parse(localStorage.getItem('kaoyan-daka.state.v1') || '{}')
  const backup = current.examDate
  current.examDate = '2099-12-31'
  localStorage.setItem('kaoyan-daka.state.v1', JSON.stringify(current))
  return backup
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.getByRole('button', { name: '拉取云端', exact: true }).click()
await page.getByRole('button', { name: '拉取并覆盖', exact: true }).click()
await page.waitForTimeout(800)
state = await getState()
if (state.examDate !== originalExamDate) errors.push('Gist pull did not restore the study data')
if (state.uploads.length < 1) errors.push('Gist pull unexpectedly removed local uploads')

await context.close()
await browser.close()
console.log(JSON.stringify({ errors }, null, 2))
if (errors.length) process.exitCode = 1
