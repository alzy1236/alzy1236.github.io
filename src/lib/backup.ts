import { parseDateKey } from './date'
import type { AppState, LastViewed, PracticeSheet, Profile, StudySession, Subject, UploadMeta } from '../types'

export interface StudyBackupData {
  examDate: string
  examDateConfirmed: boolean
  subjects: Subject[]
  sessions: StudySession[]
  profile: Profile
  lockOnOpen?: boolean
  uploads?: UploadMeta[]
  lastViewed?: LastViewed | null
  practiceSheets?: Record<string, PracticeSheet>
}

export interface StudyBackup {
  app: 'kaoyan-daka'
  version: 1 | 2
  exportedAt: string
  data: StudyBackupData
}

export type BackupParseResult = { ok: true; backup: StudyBackup } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function parseSubjects(value: unknown): Subject[] | null {
  if (!Array.isArray(value) || value.length > 200) return null
  const subjects: Subject[] = []
  for (const entry of value) {
    if (!isRecord(entry)) return null
    if (
      typeof entry.id !== 'string' ||
      typeof entry.name !== 'string' ||
      !entry.name.trim() ||
      typeof entry.color !== 'string' ||
      !isFiniteNumber(entry.createdAt)
    ) {
      return null
    }
    subjects.push({
      id: entry.id,
      name: entry.name,
      color: entry.color,
      createdAt: entry.createdAt,
    })
  }
  return subjects
}

function parseSessions(value: unknown): StudySession[] | null {
  if (!Array.isArray(value) || value.length > 200_000) return null
  const sessions: StudySession[] = []
  for (const entry of value) {
    if (!isRecord(entry)) return null
    if (
      typeof entry.id !== 'string' ||
      typeof entry.subjectId !== 'string' ||
      typeof entry.subjectName !== 'string' ||
      (entry.mode !== 'up' && entry.mode !== 'down') ||
      !isFiniteNumber(entry.startedAt) ||
      !isFiniteNumber(entry.endedAt) ||
      !isFiniteNumber(entry.durationSec) ||
      entry.durationSec < 0
    ) {
      return null
    }
    sessions.push({
      id: entry.id,
      subjectId: entry.subjectId,
      subjectName: entry.subjectName,
      mode: entry.mode,
      plannedSec: isFiniteNumber(entry.plannedSec) ? entry.plannedSec : undefined,
      startedAt: entry.startedAt,
      endedAt: entry.endedAt,
      durationSec: entry.durationSec,
    })
  }
  return sessions
}

function parseProfile(value: unknown): Profile | null {
  if (!isRecord(value)) return null
  if (
    typeof value.accountId !== 'string' ||
    typeof value.nickname !== 'string' ||
    typeof value.school !== 'string' ||
    typeof value.major !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.phone !== 'string' ||
    !isFiniteNumber(value.createdAt)
  ) {
    return null
  }
  return {
    accountId: value.accountId,
    nickname: value.nickname,
    school: value.school,
    major: value.major,
    email: value.email,
    phone: value.phone,
    createdAt: value.createdAt,
  }
}

function parseUploads(value: unknown): UploadMeta[] | null {
  if (!Array.isArray(value) || value.length > 10_000) return null
  const uploads: UploadMeta[] = []
  for (const entry of value) {
    if (!isRecord(entry)) return null
    if (
      typeof entry.id !== 'string' ||
      typeof entry.name !== 'string' ||
      typeof entry.subject !== 'string' ||
      (entry.year !== null && !isFiniteNumber(entry.year)) ||
      (entry.kind !== 'pdf' && entry.kind !== 'image' && entry.kind !== 'text') ||
      typeof entry.mime !== 'string' ||
      !isFiniteNumber(entry.size) ||
      entry.size < 0 ||
      !isFiniteNumber(entry.createdAt)
    ) {
      return null
    }
    uploads.push({
      id: entry.id,
      name: entry.name,
      subject: entry.subject,
      year: entry.year === null ? null : entry.year,
      kind: entry.kind,
      mime: entry.mime,
      size: entry.size,
      createdAt: entry.createdAt,
    })
  }
  return uploads
}

function parseLastViewed(value: unknown): LastViewed | null | undefined {
  if (value === null) return null
  if (!isRecord(value)) return undefined
  if (
    typeof value.paperId !== 'string' ||
    (value.source !== 'builtin' && value.source !== 'upload') ||
    typeof value.title !== 'string' ||
    typeof value.subject !== 'string' ||
    (value.year !== null && !isFiniteNumber(value.year)) ||
    !isFiniteNumber(value.page) ||
    (value.scrollRatio !== undefined && !isFiniteNumber(value.scrollRatio)) ||
    !isFiniteNumber(value.updatedAt)
  ) {
    return undefined
  }
  return {
    paperId: value.paperId,
    source: value.source,
    title: value.title,
    subject: value.subject,
    year: value.year === null ? null : value.year,
    page: value.page,
    scrollRatio: value.scrollRatio === undefined ? undefined : value.scrollRatio,
    updatedAt: value.updatedAt,
  }
}

function parsePracticeSheets(value: unknown): Record<string, PracticeSheet> | null {
  if (!isRecord(value)) return null
  const entries = Object.entries(value)
  if (entries.length > 2_000) return null
  const sheets: Record<string, PracticeSheet> = {}
  for (const [key, entry] of entries) {
    if (!isRecord(entry)) return null
    if (
      typeof entry.paperId !== 'string' ||
      typeof entry.title !== 'string' ||
      typeof entry.subject !== 'string' ||
      (entry.year !== null && !isFiniteNumber(entry.year)) ||
      (entry.source !== 'builtin' && entry.source !== 'upload') ||
      !isFiniteNumber(entry.questionCount) ||
      entry.questionCount < 1 ||
      entry.questionCount > 500 ||
      !isFiniteNumber(entry.updatedAt) ||
      !isRecord(entry.marks)
    ) {
      return null
    }
    const marks: PracticeSheet['marks'] = {}
    for (const [number, mark] of Object.entries(entry.marks)) {
      const parsedNumber = Number(number)
      if (
        !Number.isInteger(parsedNumber) ||
        parsedNumber < 1 ||
        parsedNumber > entry.questionCount ||
        (mark !== 'correct' && mark !== 'wrong')
      ) {
        return null
      }
      marks[number] = mark
    }
    sheets[key] = {
      paperId: entry.paperId,
      title: entry.title,
      subject: entry.subject,
      year: entry.year === null ? null : entry.year,
      source: entry.source,
      questionCount: entry.questionCount,
      marks,
      updatedAt: entry.updatedAt,
    }
  }
  return sheets
}

export function createStudyBackup(state: AppState, uploads: UploadMeta[] = state.uploads): StudyBackup {
  return {
    app: 'kaoyan-daka',
    version: 2,
    exportedAt: new Date().toISOString(),
    data: {
      examDate: state.examDate,
      examDateConfirmed: state.examDateConfirmed,
      subjects: state.subjects.map((subject) => ({ ...subject })),
      sessions: state.sessions.map((session) => ({ ...session })),
      profile: { ...state.profile },
      lockOnOpen: state.lockOnOpen,
      uploads: uploads.map((upload) => ({ ...upload })),
      lastViewed: state.lastViewed ? { ...state.lastViewed } : null,
      practiceSheets: Object.fromEntries(
        Object.entries(state.practiceSheets).map(([paperId, sheet]) => [
          paperId,
          { ...sheet, marks: { ...sheet.marks } },
        ]),
      ),
    },
  }
}

export function parseStudyBackup(text: string): BackupParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, error: '这不是有效的 JSON 备份文件' }
  }
  if (!isRecord(raw)) return { ok: false, error: '备份文件格式不正确' }
  if (raw.app !== 'kaoyan-daka') return { ok: false, error: '这不是一战上岸的学习数据备份' }
  if (raw.version !== 1 && raw.version !== 2) return { ok: false, error: '暂不支持这个备份版本' }
  const version: 1 | 2 = raw.version === 1 ? 1 : 2
  if (!isRecord(raw.data)) return { ok: false, error: '备份内容缺失' }

  const data = raw.data
  if (typeof data.examDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.examDate)) {
    return { ok: false, error: '备份中的考试日期无效' }
  }
  const [examYear, examMonth, examDay] = data.examDate.split('-').map(Number)
  const examDate = parseDateKey(data.examDate)
  if (
    examDate.getFullYear() !== examYear ||
    examDate.getMonth() !== examMonth - 1 ||
    examDate.getDate() !== examDay
  ) {
    return { ok: false, error: '备份中的考试日期无效' }
  }
  if (typeof data.examDateConfirmed !== 'boolean') return { ok: false, error: '备份中的考试日期状态无效' }

  const subjects = parseSubjects(data.subjects)
  if (!subjects) return { ok: false, error: '备份中的科目数据无效' }
  const sessions = parseSessions(data.sessions)
  if (!sessions) return { ok: false, error: '备份中的学习记录数据无效' }
  const profile = parseProfile(data.profile)
  if (!profile) return { ok: false, error: '备份中的个人信息无效' }

  let lockOnOpen: boolean | undefined
  if (data.lockOnOpen !== undefined) {
    if (typeof data.lockOnOpen !== 'boolean') return { ok: false, error: '备份中的启动锁设置无效' }
    lockOnOpen = data.lockOnOpen
  }

  let uploads: UploadMeta[] | undefined
  if (data.uploads !== undefined) {
    const parsedUploads = parseUploads(data.uploads)
    if (!parsedUploads) return { ok: false, error: '备份中的上传资料信息无效' }
    uploads = parsedUploads
  }

  let lastViewed: LastViewed | null | undefined
  if (data.lastViewed !== undefined) {
    const parsedLastViewed = parseLastViewed(data.lastViewed)
    if (parsedLastViewed === undefined) return { ok: false, error: '备份中的阅读进度无效' }
    lastViewed = parsedLastViewed
  }

  let practiceSheets: Record<string, PracticeSheet> | undefined
  if (data.practiceSheets !== undefined) {
    const parsedPracticeSheets = parsePracticeSheets(data.practiceSheets)
    if (!parsedPracticeSheets) return { ok: false, error: '备份中的答题卡数据无效' }
    practiceSheets = parsedPracticeSheets
  }

  return {
    ok: true,
    backup: {
      app: 'kaoyan-daka',
      version,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      data: {
        examDate: data.examDate,
        examDateConfirmed: data.examDateConfirmed,
        subjects,
        sessions,
        profile,
        lockOnOpen,
        uploads,
        lastViewed,
        practiceSheets,
      },
    },
  }
}
