import type { BuiltinPaper } from '../types'
import { QUARK_PAPERS } from './quarkPapers.generated'

export const SUBJECT_GROUPS = [
  {
    key: 'public',
    label: '公共课',
    subjects: ['政治', '英语一', '英语二', '数学一', '数学二', '数学三', '日语203'],
  },
  {
    key: 'management',
    label: '经管类',
    subjects: ['管理类199', '经济类396'],
  },
  {
    key: 'medical',
    label: '医学类',
    subjects: ['西医综合306', '中医综合307'],
  },
  {
    key: 'law',
    label: '法学类',
    subjects: ['法硕（法学）', '法硕（非法学）'],
  },
  {
    key: 'humanities',
    label: '教育·心理·历史',
    subjects: ['教育学311', '教育学333', '心理学312', '历史学313'],
  },
  {
    key: 'computer',
    label: '计算机类',
    subjects: ['计算机408'],
  },
] as const

export const SUBJECT_ORDER: string[] = SUBJECT_GROUPS.flatMap((group) => [...group.subjects])

const math1: BuiltinPaper[] = Array.from({ length: 15 }, (_, index) => 2011 + index).map<BuiltinPaper>((year) => ({
  id: `math1-${year}`,
  subject: '数学一',
  subjectKey: 'math1',
  year,
  title: `${year} 年考研数学一真题`,
  kind: 'markdown',
  file: `/content/math1/${year}.md`,
  source: 'TsekaLuk/Kaoyan-Math1-Papers',
  sourceUrl: 'https://github.com/TsekaLuk/Kaoyan-Math1-Papers',
  description: '全国硕士研究生招生考试数学（一）试题',
}))

const math2: BuiltinPaper[] = [
  ...[2015, 2016, 2017, 2018, 2019].map<BuiltinPaper>((year) => ({
    id: `math2-${year}`,
    subject: '数学二',
    subjectKey: 'math2',
    year,
    title: `${year} 年考研数学二真题及解答`,
    kind: 'pdf',
    file: `/papers/math2/math2-${year}.pdf`,
    source: 'TsekaLuk/Kaoyan-Math2-Papers',
    sourceUrl: 'https://github.com/TsekaLuk/Kaoyan-Math2-Papers/blob/main/papers/math2_1987-2019.pdf',
    description: '由 1987–2019 真题合集拆分的单年试卷，包含试题与解答',
  })),
  ...[2020, 2022, 2023].map<BuiltinPaper>((year) => ({
    id: `math2-${year}`,
    subject: '数学二',
    subjectKey: 'math2',
    year,
    title: `${year} 年考研数学二真题`,
    kind: 'pdf',
    file: `/papers/math2/math2-${year}.pdf`,
    source: 'TsekaLuk/Kaoyan-Math2-Papers',
    sourceUrl: `https://github.com/TsekaLuk/Kaoyan-Math2-Papers/blob/main/papers/math2_${year}.pdf`,
    description: '全国硕士研究生招生考试数学（二）试题',
  })),
  ...[2021, 2024, 2025].map<BuiltinPaper>((year) => ({
    id: `math2-${year}`,
    subject: '数学二',
    subjectKey: 'math2',
    year,
    title: `${year} 年考研数学二真题${year === 2025 ? '及答案解析' : '及答案'}`,
    kind: 'pdf',
    file: `/papers/math2/math2-${year}.pdf`,
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试数学（二）试题，含参考答案',
  })),
]

const english1: BuiltinPaper[] = Array.from({ length: 15 }, (_, index) => 2010 + index).map<BuiltinPaper>((year) => {
  const earlySource = year <= 2016
  return {
    id: `english1-${year}`,
    subject: '英语一',
    subjectKey: 'english1',
    year,
    title: `${year} 年考研英语一真题`,
    kind: 'pdf',
    file: `/papers/english1/english1-${year}.pdf`,
    source: earlySource ? 'youngflysky/KaoYanZhenTi-PDF' : 'TsekaLuk/Kaoyan-English1-Papers',
    sourceUrl: earlySource
      ? `https://github.com/youngflysky/KaoYanZhenTi-PDF/blob/main/%E8%8B%B1%E4%B8%80%E5%8E%86%E5%B9%B4%E7%9C%9F%E9%A2%98/${year}.pdf`
      : year <= 2022
        ? `https://github.com/TsekaLuk/Kaoyan-English1-Papers/blob/main/english1_from_github/english1_${year}.pdf`
        : `https://github.com/TsekaLuk/Kaoyan-English1-Papers/blob/main/papers/english1_${year}.pdf`,
    description: '全国硕士研究生招生考试英语（一）试题',
  }
})

const politics: BuiltinPaper[] = [2021, 2023, 2024].map<BuiltinPaper>((year) => ({
  id: `politics-${year}`,
  subject: '政治',
  subjectKey: 'politics',
  year,
  title: `${year} 年考研政治真题及答案解析`,
  kind: 'markdown',
  file: `/content/politics/${year}.md`,
  source: 'TsekaLuk/Kaoyan-Politics-Papers',
  sourceUrl: 'https://github.com/TsekaLuk/Kaoyan-Politics-Papers',
  description: '全国硕士研究生招生考试思想政治理论试题及答案解析',
}))

const cs408: BuiltinPaper[] = Array.from({ length: 15 }, (_, index) => 2011 + index).map<BuiltinPaper>((year) => ({
  id: `cs408-${year}`,
  subject: '计算机408',
  subjectKey: 'cs408',
  year,
  title: `${year} 年考研计算机 408 真题`,
  kind: 'pdf',
  file: `/papers/cs408/408-${year}.pdf`,
  source: 'neville-studio/408-exam-paper',
  sourceUrl: `https://github.com/neville-studio/408-exam-paper/blob/main/papers-rebuild/${year}.pdf`,
  description: '全国硕士研究生招生考试计算机学科专业基础（408）试题',
}))

const management199: BuiltinPaper[] = Array.from({ length: 15 }, (_, index) => 2012 + index).map<BuiltinPaper>((year) => ({
  id: `management199-${year}`,
  subject: '管理类199',
  subjectKey: 'management199',
  year,
  title: `${year} 年管理类联考 199 真题`,
  kind: 'markdown',
  file: `/content/management199/${year}.md`,
  source: 'dollarser/kaoyan-199-guanzong-real-exams',
  sourceUrl: 'https://github.com/dollarser/kaoyan-199-guanzong-real-exams',
  description: '管理类联考综合能力（199）试题与答案解析',
}))

const med306: BuiltinPaper[] = Array.from({ length: 15 }, (_, index) => 2012 + index).map<BuiltinPaper>((year) => ({
  id: `med306-${year}`,
  subject: '西医综合306',
  subjectKey: 'med306',
  year,
  title: `${year} 年西医综合 306 真题题库`,
  kind: 'markdown',
  file: `/content/med306/${year}.md`,
  source: 'cstao6898/kaoyan-306-medical-quiz',
  sourceUrl: 'https://github.com/cstao6898/kaoyan-306-medical-quiz',
  description: '按题号整理的文字题库，含答案与解析',
}))

const lateQuarkPapers: BuiltinPaper[] = [
  {
    id: 'politics-2022',
    subject: '政治',
    subjectKey: 'politics',
    year: 2022,
    title: '2022 年考研政治真题及答案解析',
    kind: 'pdf',
    file: '/papers/politics/politics-2022.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试思想政治理论试题，含答案解析',
  },
  {
    id: 'politics-2025',
    subject: '政治',
    subjectKey: 'politics',
    year: 2025,
    title: '2025 年考研政治真题及答案',
    kind: 'pdf',
    file: '/papers/politics/politics-2025.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试思想政治理论试题，含参考答案',
  },
  {
    id: 'politics-2026',
    subject: '政治',
    subjectKey: 'politics',
    year: 2026,
    title: '2026 年考研政治真题及答案',
    kind: 'pdf',
    file: '/papers/politics/politics-2026.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试思想政治理论试题，含参考答案',
  },
  {
    id: 'english1-2025',
    subject: '英语一',
    subjectKey: 'english1',
    year: 2025,
    title: '2025 年考研英语一真题及答案',
    kind: 'pdf',
    file: '/papers/english1/english1-2025.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试英语（一）试题，含参考答案',
  },
  {
    id: 'english1-2026',
    subject: '英语一',
    subjectKey: 'english1',
    year: 2026,
    title: '2026 年考研英语一真题及答案',
    kind: 'pdf',
    file: '/papers/english1/english1-2026.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试英语（一）试题，含参考答案',
  },
  {
    id: 'english2-2026',
    subject: '英语二',
    subjectKey: 'english2',
    year: 2026,
    title: '2026 年考研英语二真题及答案',
    kind: 'pdf',
    file: '/papers/english2/2026.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试英语（二）试题，含参考答案',
  },
  {
    id: 'economics396-2026',
    subject: '经济类396',
    subjectKey: 'economics396',
    year: 2026,
    title: '2026 年考研经济类联考 396 真题及答案',
    kind: 'pdf',
    file: '/papers/economics396/2026.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '全国硕士研究生招生考试经济类联考综合能力试题，含参考答案',
  },
  {
    id: 'cs408-2026',
    subject: '计算机408',
    subjectKey: 'cs408',
    year: 2026,
    title: '2026 年考研计算机 408 真题',
    kind: 'pdf',
    file: '/papers/cs408/408-2026.pdf',
    source: 'neville-studio/408-exam-paper',
    sourceUrl: 'https://github.com/neville-studio/408-exam-paper/blob/main/papers-rebuild/2026.pdf',
    description: '全国硕士研究生招生考试计算机学科专业基础（408）试题',
  },
  ...[
    ['math1', '数学一', '2026 年考研数学一参考答案（合卷）'],
    ['math2', '数学二', '2026 年考研数学二参考答案（合卷）'],
    ['math3', '数学三', '2026 年考研数学三参考答案（合卷）'],
  ].map<BuiltinPaper>(([subjectKey, subject, title]) => ({
    id: `${subjectKey}-2026`,
    subject,
    subjectKey,
    year: 2026,
    title,
    kind: 'pdf',
    file: '/papers/math/math-2026-answers.pdf',
    source: '夸克网盘 · 2027考研资料合集',
    sourceUrl: 'https://pan.quark.cn/s/52693608446a',
    description: '2026 年数学一、二、三参考答案合卷，暂未含试题',
  })),
]

export const BUILTIN_PAPERS: BuiltinPaper[] = [
  ...politics,
  ...english1,
  ...math1,
  ...math2,
  ...cs408,
  ...management199,
  ...med306,
  ...QUARK_PAPERS,
  ...lateQuarkPapers,
].sort((left, right) => {
  const subjectDifference = SUBJECT_ORDER.indexOf(left.subject) - SUBJECT_ORDER.indexOf(right.subject)
  if (subjectDifference !== 0) return subjectDifference
  return right.year - left.year
})

export function getBuiltinPaper(id: string) {
  return BUILTIN_PAPERS.find((paper) => paper.id === id) ?? null
}

export function countPapersBySubject(subject: string) {
  return BUILTIN_PAPERS.filter((paper) => paper.subject === subject).length
}
