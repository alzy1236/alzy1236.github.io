export type TimerMode = 'up' | 'down'

export interface Subject {
  id: string
  name: string
  color: string
  createdAt: number
}

export interface StudySession {
  id: string
  subjectId: string
  subjectName: string
  mode: TimerMode
  plannedSec?: number
  startedAt: number
  endedAt: number
  durationSec: number
}

export interface ActiveTimer {
  subjectId: string
  subjectName: string
  mode: TimerMode
  plannedSec?: number
  startedAt: number
}

export interface Profile {
  accountId: string
  nickname: string
  school: string
  major: string
  email: string
  phone: string
  createdAt: number
}

export interface PasswordRecord {
  salt: string
  hash: string
  iterations: number
  updatedAt: number
}

export type PaperKind = 'pdf' | 'markdown' | 'image' | 'text'

export interface LastViewed {
  paperId: string
  source: 'builtin' | 'upload'
  title: string
  subject: string
  year: number | null
  page: number
  scrollRatio?: number
  updatedAt: number
}

export interface UploadMeta {
  id: string
  name: string
  subject: string
  year: number | null
  kind: Exclude<PaperKind, 'markdown'>
  mime: string
  size: number
  createdAt: number
}

export type PracticeMark = 'correct' | 'wrong'

export interface PracticePaperInfo {
  paperId: string
  title: string
  subject: string
  year: number | null
  source: 'builtin' | 'upload'
}

export interface PracticeSheet {
  paperId: string
  title: string
  subject: string
  year: number | null
  source: 'builtin' | 'upload'
  questionCount: number
  marks: Record<string, PracticeMark>
  updatedAt: number
}

export interface AppState {
  schemaVersion: 2
  examDate: string
  examDateConfirmed: boolean
  subjects: Subject[]
  sessions: StudySession[]
  activeTimer: ActiveTimer | null
  profile: Profile
  password: PasswordRecord | null
  lockOnOpen: boolean
  lastViewed: LastViewed | null
  uploads: UploadMeta[]
  practiceSheets: Record<string, PracticeSheet>
  createdAt: number
}

export interface BuiltinPaper {
  id: string
  subject: string
  subjectKey: string
  year: number
  title: string
  kind: 'pdf' | 'markdown'
  file?: string
  answerPaperId?: string
  source: string
  sourceUrl: string
  description?: string
}

export interface TimerFinishResult {
  counted: boolean
  durationSec: number
}
