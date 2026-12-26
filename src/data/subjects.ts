import type { Subject } from '../types'

export const SUBJECT_PALETTE = [
  '#4E46A0',
  '#E0684A',
  '#C0915A',
  '#4F6F92',
  '#8060A7',
  '#8C5A44',
  '#3B7C80',
  '#A55470',
]

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'subject-politics', name: '政治', color: '#E0684A', createdAt: 0 },
  { id: 'subject-english', name: '英语', color: '#4F6F92', createdAt: 0 },
  { id: 'subject-math', name: '数学', color: '#4E46A0', createdAt: 0 },
  { id: 'subject-major', name: '专业课', color: '#C0915A', createdAt: 0 },
]

export function subjectInitial(name: string) {
  return Array.from(name.trim())[0] ?? '学'
}
