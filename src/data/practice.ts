import type { BuiltinPaper } from '../types'

export interface TextQuestion {
  paperId: string
  year: number
  number: number
  qtype: string
  part: string
  chapter: string
  stem: string
  options: Record<string, string>
  answer: string
  analysis: string
  questionId: string
}

interface QuestionBank {
  subjectKey: string
  subject: string
  questions: TextQuestion[]
}

const BANK_URLS: Record<string, string> = {
  med306: '/data/questions/med306.json',
  management199: '/data/questions/management199.json',
}

const bankCache = new Map<string, Promise<QuestionBank>>()

export function hasTextQuestionBank(paper: BuiltinPaper) {
  return Boolean(BANK_URLS[paper.subjectKey])
}

export function defaultQuestionCount(subjectKey: string) {
  if (subjectKey === 'med306') return 165
  if (subjectKey === 'management199') return 55
  return 30
}

async function loadBank(subjectKey: string): Promise<QuestionBank> {
  const url = BANK_URLS[subjectKey]
  if (!url) throw new Error('这个科目暂时没有文字题库')
  const cached = bankCache.get(subjectKey)
  if (cached) return cached
  const request = fetch(url).then(async (response) => {
    if (!response.ok) throw new Error('文字题库加载失败')
    return (await response.json()) as QuestionBank
  })
  bankCache.set(subjectKey, request)
  return request
}

export async function loadTextQuestions(paper: BuiltinPaper): Promise<TextQuestion[]> {
  const bank = await loadBank(paper.subjectKey)
  return bank.questions
    .filter((question) => question.paperId === paper.id)
    .sort((left, right) => left.number - right.number)
}
