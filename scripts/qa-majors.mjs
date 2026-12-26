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
  await page.waitForTimeout(350)
}

await goto('/papers')
if ((await page.locator('.category-toggle').count()) !== 6) errors.push('expected 6 category menus')
if ((await page.locator('.library-category').count()) !== 6) errors.push('expected 6 library categories')
if ((await page.locator('.subject-toggle').count()) !== 0) errors.push('subjects should be hidden until their category is opened')
if ((await page.locator('.paper-card').count()) !== 0) errors.push('collapsed categories still rendered paper cards')
const publicCategory = page.locator('.category-toggle').filter({ hasText: '公共课' })
if ((await publicCategory.getAttribute('aria-expanded')) !== 'false') errors.push('category menus should be collapsed by default')
await publicCategory.click()
await page.waitForTimeout(250)
if ((await page.locator('.subject-toggle').count()) !== 7) errors.push('opening 公共课 did not show its 7 subjects')
const politicsToggle = page.locator('.subject-toggle').filter({ hasText: '政治' })
if ((await politicsToggle.getAttribute('aria-expanded')) !== 'false') errors.push('subject rows should be collapsed by default')
await politicsToggle.click()
await page.waitForTimeout(250)
if ((await page.locator('.paper-card').count()) !== 6) errors.push('expanding politics did not show its 6 papers')
await politicsToggle.click()
await page.waitForTimeout(250)
if ((await page.locator('.paper-card').count()) !== 0) errors.push('collapsing politics did not hide its papers')
await publicCategory.click()
await page.waitForTimeout(250)
if ((await page.locator('.subject-toggle').count()) !== 0) errors.push('closing a category did not hide its subjects')
const medicalCategory = page.locator('.category-toggle').filter({ hasText: '医学类' })
await medicalCategory.click()
await page.waitForTimeout(250)
if ((await page.locator('.subject-toggle').count()) !== 3) errors.push('opening 医学类 did not show its 3 subjects')
const nursingToggle = page.locator('.subject-toggle').filter({ hasText: '护理308' })
await nursingToggle.click()
await page.waitForTimeout(250)
if ((await page.locator('.paper-card').count()) !== 5) errors.push('nursing308 should show 5 school papers')
await nursingToggle.click()
await medicalCategory.click()
await page.waitForTimeout(250)
const lawCategory = page.locator('.category-toggle').filter({ hasText: '法学类' })
await lawCategory.click()
await page.waitForTimeout(250)
const lawToggle = page.locator('.subject-toggle').filter({ hasText: '法硕（法学）' })
await lawToggle.click()
await page.waitForTimeout(250)
if ((await page.locator('.paper-card').count()) !== 20) errors.push('law subject should show 20 papers (2 per year)')
await lawToggle.click()
await page.waitForTimeout(250)
if ((await page.locator('.paper-card').count()) !== 0) errors.push('collapsing law did not hide its papers')
await lawCategory.click()
await page.waitForTimeout(250)

await goto('/reader/education333-2023')
await page.locator('.pdf-page-count').waitFor({ timeout: 60000 })
if (!(await page.locator('.pdf-page-count').innerText()).replace(/\s+/g, ' ').includes('/ 313')) {
  errors.push('education333 2023 compilation did not load with 313 pages')
}
if ((await page.locator('.reader-answer-banner').count()) !== 1) errors.push('education333 2023 question missing answer banner')
await page.screenshot({ path: path.join(out, '23-education333-2023.png') })

await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
if ((await page.locator('.paper-search-sheet .search-subject-group').count()) !== 6) {
  errors.push('search subject chips should be grouped into 6 categories')
}
const managementChip = await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '管理类199' }).innerText()
const medicineChip = await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '西医综合306' }).innerText()
const math2Chip = await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '数学二' }).innerText()
if (!managementChip.includes('15')) errors.push(`management filter count missing: ${managementChip}`)
if (!medicineChip.includes('15')) errors.push(`medicine filter count missing: ${medicineChip}`)
if (!math2Chip.includes('13')) errors.push(`math2 split count missing: ${math2Chip}`)
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '管理类199' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(400)
if ((await page.locator('.subject-toggle[aria-expanded="true"]').count()) !== 1) {
  errors.push('search should open the matching subject')
}
if ((await page.locator('.paper-group').count()) !== 1) errors.push('management filter did not narrow the library')
if ((await page.locator('.paper-card').count()) !== 15) errors.push('management filter does not show 15 papers')
await page.screenshot({ path: path.join(out, '22-management-papers.png') })

// Combine subject and year filters.
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet').getByRole('button', { name: '2024', exact: true }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(400)
if ((await page.locator('.paper-card').count()) !== 1) errors.push('year filter did not narrow the management library to one paper')
await page.locator('.paper-card').first().click()

await page.locator('.markdown-body').waitFor({ timeout: 15000 })
const managementText = await page.locator('.markdown-body').innerText()
if (!managementText.includes('问题求解')) errors.push('management reader did not load content')
if (!managementText.includes('参考答案与解析')) errors.push('management reader has no answer section')
const svgCount = await page.locator('.markdown-body svg').count()
if (svgCount === 0) errors.push('management reader did not render inline SVG figures')
await page.waitForTimeout(400)
await page.screenshot({ path: path.join(out, '23-management-reader.png') })

// New professional subjects: 10 years of law papers, two papers per year.
await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '法硕（法学）' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(400)
if ((await page.locator('.paper-card').count()) !== 20) errors.push('law filter should show 20 papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet').getByRole('button', { name: '2024', exact: true }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(400)
const lawCards = await page.locator('.paper-card').allInnerTexts()
if (lawCards.length !== 2) errors.push('law filter + 2024 should show 2 papers')
if (!lawCards.some((text) => text.includes('专业基础')) || !lawCards.some((text) => text.includes('专业综合'))) {
  errors.push('law 2024 papers should include both 专业基础 and 专业综合')
}
await page.screenshot({ path: path.join(out, '25-law-papers.png') })
await page.locator('.search-clear-button').click()

// 数学二合集已拆成 2015-2019 单年卷，原有 2020-2023 单年卷保留。
await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.paper-search-sheet .filter-chip').filter({ hasText: '数学二' }).click()
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(400)
const math2Cards = await page.locator('.paper-card').allInnerTexts()
if (math2Cards.length !== 13) errors.push('math2 should show 13 papers (12 year papers plus 2026 question bank)')
if (!math2Cards.some((text) => text.includes('2015')) || !math2Cards.some((text) => text.includes('2019'))) {
  errors.push('math2 split should include 2015 and 2019')
}
if (!math2Cards.some((text) => text.includes('2024')) || !math2Cards.some((text) => text.includes('2025'))) {
  errors.push('math2 should include the added 2024 and 2025 papers')
}
if (!math2Cards.some((text) => text.includes('2026'))) {
  errors.push('math2 should include the 2026 answer paper')
}
if (math2Cards.some((text) => text.includes('1987–2019 真题合集') || text.includes('数学二 1987'))) {
  errors.push('math2 legacy collection card is still visible')
}
await page.screenshot({ path: path.join(out, '26-math2-split.png') })
await page.locator('.search-clear-button').click()

await goto('/reader/quark-law-legal-2024-basis')
await page.locator('.pdf-page-count strong').waitFor({ timeout: 20000 })
const lawPdfCount = await page.locator('.pdf-page-count').innerText()
if (!lawPdfCount.includes('/')) errors.push('new Quark PDF reader was not ready')

await goto('/reader/math2-2015')
await page.locator('.pdf-page-count strong').waitFor({ timeout: 20000 })
const math2PageCount = (await page.locator('.pdf-page-count').innerText()).replace(/\s+/g, ' ')
if (!math2PageCount.includes('/ 6')) {
  errors.push('split math2 2015 reader has an unexpected page count')
}

await goto('/reader/math2-2021')
await page.locator('.pdf-page-count strong').waitFor({ timeout: 20000 })
const math2FixedPageCount = (await page.locator('.pdf-page-count').innerText()).replace(/\s+/g, ' ')
if (!math2FixedPageCount.includes('/ 14')) {
  errors.push('fixed math2 2021 reader has an unexpected page count')
}

await goto('/reader/math2-2026-questions')
await page.locator('.markdown-body').waitFor({ timeout: 20000 })
const math2QuestionText = await page.locator('.markdown-body').innerText()
if (!math2QuestionText.includes('22 题')) errors.push('math2 2026 question markdown did not load 22 questions')
if (!math2QuestionText.includes('解答题')) errors.push('math2 2026 question markdown missing sections')
if ((await page.locator('.reader-answer-banner').count()) !== 1) errors.push('math2 2026 question missing answer banner')
await page.locator('.reader-answer-banner button').click()
await page.waitForTimeout(600)
if (!page.url().includes('#/reader/math2-2026')) errors.push('math2 answer banner did not navigate to the answer paper')

await goto('/reader/med306-2024')
await page.locator('.markdown-body').waitFor({ timeout: 15000 })
const medicineText = await page.locator('.markdown-body').innerText()
if (!medicineText.includes('A 型题')) errors.push('medicine reader did not load content')
if (!medicineText.includes('内分泌学') && !medicineText.includes('生理学')) errors.push('medicine reader has no subject labels')
if (!medicineText.includes('答案：')) errors.push('medicine reader has no answers')
await page.waitForTimeout(400)
await page.screenshot({ path: path.join(out, '24-medicine-reader.png') })

await goto('/papers')
await page.locator('.search-trigger').click()
await page.locator('.paper-search-sheet').waitFor()
await page.locator('.search-box input').fill('管理类199')
await page.getByRole('button', { name: '搜索真题', exact: true }).click()
await page.waitForTimeout(350)
if ((await page.locator('.paper-group').count()) === 0) errors.push('search for management papers produced no results')
await page.locator('.search-clear-button').click()

// Static question-bank content should be cached for offline reading after first use.
await page.evaluate(() => navigator.serviceWorker.ready)
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, null, {
  timeout: 8000,
}).catch(() => {})
if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
  await page.reload({ waitUntil: 'networkidle' })
}
await goto('/reader/management199-2024')
await page.locator('.markdown-body').waitFor({ timeout: 15000 })
await page.waitForTimeout(500)
await context.setOffline(true)
try {
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 })
  await page.locator('.markdown-body').waitFor({ timeout: 8000 })
  if (!(await page.locator('.markdown-body').innerText()).includes('参考答案与解析')) {
    errors.push('offline cached question content did not load')
  }
} catch (error) {
  errors.push(`offline content reload failed: ${error.message}`)
}
await context.setOffline(false)

await context.close()
await browser.close()
console.log(JSON.stringify({ errors, svgCount }, null, 2))
if (errors.length) process.exitCode = 1
