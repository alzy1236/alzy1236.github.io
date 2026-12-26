import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SUBJECT_PALETTE } from '../data/subjects'
import { parseDateKey } from '../lib/date'
import { createId } from '../lib/ids'
import { MAX_UPLOAD_BYTES, buildUploadMeta } from '../lib/uploads'
import { verifyPassword } from '../lib/password'
import type { StudyBackup } from '../lib/backup'
import type {
  AppState,
  LastViewed,
  PasswordRecord,
  PracticeMark,
  PracticePaperInfo,
  Profile,
  StudySession,
  Subject,
  TimerFinishResult,
  TimerMode,
  UploadMeta,
} from '../types'
import { deleteFileBlob, putFileBlob } from './fileDb'
import { completeSessionFromTimer, loadState, saveState } from './storage'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: number
  message: string
  tone: ToastTone
}

type AddSubjectResult = { ok: true; subject: Subject } | { ok: false; error: string }
type ImportResult = { added: number; errors: string[] }

interface AppContextValue {
  state: AppState
  locked: boolean
  toast: ToastMessage | null
  showToast: (message: string, tone?: ToastTone) => void
  unlock: (password: string) => Promise<boolean>
  lockNow: () => void
  setLockOnOpen: (enabled: boolean) => void
  setExamDate: (dateKey: string) => void
  addSubject: (name: string) => AddSubjectResult
  removeSubject: (subjectId: string) => void
  removeSession: (sessionId: string) => void
  startTimer: (subjectId: string, mode: TimerMode, plannedSec?: number) => boolean
  finishTimer: () => TimerFinishResult
  updateProfile: (patch: Partial<Omit<Profile, 'accountId' | 'createdAt'>>) => void
  setPasswordRecord: (record: PasswordRecord) => void
  importStudyBackup: (backup: StudyBackup, files?: Record<string, Blob>) => Promise<void>
  markPracticeQuestion: (
    paper: PracticePaperInfo,
    number: number,
    mark: PracticeMark | null,
    questionCount?: number,
  ) => void
  setPracticeQuestionCount: (paper: PracticePaperInfo, questionCount: number) => void
  clearPracticeSheet: (paperId: string) => void
  recordLastViewed: (view: Omit<LastViewed, 'updatedAt'>) => void
  importUploads: (files: File[]) => Promise<ImportResult>
  updateUpload: (uploadId: string, patch: Pick<UploadMeta, 'name' | 'subject' | 'year'>) => void
  removeUpload: (uploadId: string) => Promise<void>
}

const AppContext = createContext<AppContextValue | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [locked, setLocked] = useState(() => Boolean(state.password && state.lockOnOpen))
  const stateRef = useRef(state)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)
  const toastSequence = useRef(0)
  const finishingRef = useRef(false)

  const commit = useCallback((updater: (previous: AppState) => AppState) => {
    const next = updater(stateRef.current)
    stateRef.current = next
    setState(next)
  }, [])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    toastSequence.current += 1
    const nextToast = { id: toastSequence.current, message, tone }
    setToast(nextToast)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current?.id === nextToast.id ? null : current))
    }, 2600)
  }, [])

  const unlock = useCallback(async (password: string) => {
    const record = stateRef.current.password
    if (!record) {
      setLocked(false)
      return true
    }
    const ok = await verifyPassword(password, record)
    if (ok) setLocked(false)
    return ok
  }, [])

  const lockNow = useCallback(() => {
    if (stateRef.current.password) setLocked(true)
  }, [])

  const setLockOnOpen = useCallback(
    (enabled: boolean) => {
      commit((previous) => ({ ...previous, lockOnOpen: enabled && Boolean(previous.password) }))
    },
    [commit],
  )

  const setExamDate = useCallback(
    (dateKey: string) => {
      parseDateKey(dateKey)
      commit((previous) => ({ ...previous, examDate: dateKey, examDateConfirmed: true }))
    },
    [commit],
  )

  const addSubject = useCallback(
    (rawName: string): AddSubjectResult => {
      const name = rawName.trim().replace(/\s+/g, ' ')
      if (!name) return { ok: false, error: '先写下科目名称吧' }
      if (Array.from(name).length > 16) return { ok: false, error: '科目名称最多 16 个字' }
      const existing = stateRef.current.subjects
      if (existing.some((subject) => subject.name.toLowerCase() === name.toLowerCase())) {
        return { ok: false, error: '这个科目已经添加过了' }
      }
      const usedColors = new Set(existing.map((subject) => subject.color))
      const color = SUBJECT_PALETTE.find((candidate) => !usedColors.has(candidate)) ?? SUBJECT_PALETTE[existing.length % SUBJECT_PALETTE.length]
      const subject: Subject = { id: createId('subject'), name, color, createdAt: Date.now() }
      commit((previous) => ({ ...previous, subjects: [...previous.subjects, subject] }))
      return { ok: true, subject }
    },
    [commit],
  )

  const removeSubject = useCallback(
    (subjectId: string) => {
      commit((previous) => ({
        ...previous,
        subjects: previous.subjects.filter((subject) => subject.id !== subjectId),
      }))
    },
    [commit],
  )

  const removeSession = useCallback(
    (sessionId: string) => {
      commit((previous) => ({
        ...previous,
        sessions: previous.sessions.filter((session) => session.id !== sessionId),
      }))
    },
    [commit],
  )

  const startTimer = useCallback(
    (subjectId: string, mode: TimerMode, plannedSec?: number) => {
      const current = stateRef.current
      if (current.activeTimer) return false
      const subject = current.subjects.find((item) => item.id === subjectId)
      if (!subject) return false
      if (mode === 'down' && (!plannedSec || plannedSec < 60)) return false
      const activeTimer = {
        subjectId: subject.id,
        subjectName: subject.name,
        mode,
        plannedSec: mode === 'down' ? Math.round(plannedSec ?? 0) : undefined,
        startedAt: Date.now(),
      }
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      setToast(null)
      commit((previous) => ({ ...previous, activeTimer }))
      return true
    },
    [commit],
  )

  const finishTimer = useCallback((): TimerFinishResult => {
    if (finishingRef.current) return { counted: false, durationSec: 0 }
    const current = stateRef.current
    const timer = current.activeTimer
    if (!timer) return { counted: false, durationSec: 0 }
    finishingRef.current = true
    try {
      const now = Date.now()
      let durationSec = Math.floor((now - timer.startedAt) / 1000)
      if (timer.mode === 'down' && timer.plannedSec) {
        durationSec = Math.min(durationSec, timer.plannedSec)
      }
      durationSec = Math.max(0, durationSec)
      const counted = durationSec >= 120
      let next: AppState = { ...current, activeTimer: null }
      if (counted) {
        const endedAt = timer.mode === 'down' ? timer.startedAt + durationSec * 1000 : now
        const session: StudySession = completeSessionFromTimer(timer, endedAt, durationSec)
        next = { ...next, sessions: [...next.sessions, session] }
      }
      commit(() => next)
      return { counted, durationSec }
    } finally {
      finishingRef.current = false
    }
  }, [commit])

  const updateProfile = useCallback(
    (patch: Partial<Omit<Profile, 'accountId' | 'createdAt'>>) => {
      commit((previous) => ({ ...previous, profile: { ...previous.profile, ...patch } }))
    },
    [commit],
  )

  const setPasswordRecord = useCallback(
    (record: PasswordRecord) => {
      commit((previous) => ({ ...previous, password: record }))
    },
    [commit],
  )

  const importStudyBackup = useCallback(
    async (backup: StudyBackup, files?: Record<string, Blob>) => {
      const previous = stateRef.current
      const uploads = backup.data.uploads
      const hasFullUploads = files !== undefined && uploads !== undefined
      if (hasFullUploads) {
        for (const upload of uploads) {
          const file = files[upload.id]
          if (!file) throw new Error(`备份中缺少文件：${upload.name}`)
          await putFileBlob(upload.id, file)
        }
      }
      commit((current) => ({
        ...current,
        examDate: backup.data.examDate,
        examDateConfirmed: backup.data.examDateConfirmed,
        subjects: backup.data.subjects,
        sessions: backup.data.sessions,
        profile: backup.data.profile,
        lockOnOpen: backup.data.lockOnOpen ?? current.lockOnOpen,
        lastViewed:
          backup.data.lastViewed !== undefined
            ? backup.data.lastViewed
            : hasFullUploads
              ? null
              : current.lastViewed,
        uploads: hasFullUploads ? uploads : current.uploads,
        practiceSheets: backup.data.practiceSheets ?? current.practiceSheets,
      }))
      if (hasFullUploads) {
        const keep = new Set(uploads.map((upload) => upload.id))
        for (const upload of previous.uploads) {
          if (!keep.has(upload.id)) {
            try {
              await deleteFileBlob(upload.id)
            } catch {
              // Keep going; an orphaned file is preferable to a failed restore.
            }
          }
        }
      }
    },
    [commit],
  )

  const markPracticeQuestion = useCallback(
    (paper: PracticePaperInfo, number: number, mark: PracticeMark | null, questionCount?: number) => {
      if (!Number.isInteger(number) || number < 1) return
      const previous = stateRef.current
      const existing = previous.practiceSheets[paper.paperId]
      const requestedCount = questionCount === undefined ? existing?.questionCount ?? 30 : questionCount
      const nextCount = Math.min(500, Math.max(1, Math.round(requestedCount), number))
      const marks = { ...(existing?.marks ?? {}) }
      if (mark) marks[String(number)] = mark
      else delete marks[String(number)]
      commit((current) => ({
        ...current,
        practiceSheets: {
          ...current.practiceSheets,
          [paper.paperId]: {
            paperId: paper.paperId,
            title: paper.title,
            subject: paper.subject,
            year: paper.year,
            source: paper.source,
            questionCount: nextCount,
            marks,
            updatedAt: Date.now(),
          },
        },
      }))
    },
    [commit],
  )

  const setPracticeQuestionCount = useCallback(
    (paper: PracticePaperInfo, questionCount: number) => {
      const nextCount = Math.min(500, Math.max(1, Math.round(questionCount)))
      const previous = stateRef.current.practiceSheets[paper.paperId]
      const marks: Record<string, PracticeMark> = {}
      for (const [key, mark] of Object.entries(previous?.marks ?? {})) {
        if (Number(key) <= nextCount) marks[key] = mark
      }
      commit((current) => ({
        ...current,
        practiceSheets: {
          ...current.practiceSheets,
          [paper.paperId]: {
            paperId: paper.paperId,
            title: paper.title,
            subject: paper.subject,
            year: paper.year,
            source: paper.source,
            questionCount: nextCount,
            marks,
            updatedAt: Date.now(),
          },
        },
      }))
    },
    [commit],
  )

  const clearPracticeSheet = useCallback(
    (paperId: string) => {
      commit((current) => {
        const existing = current.practiceSheets[paperId]
        if (!existing) return current
        return {
          ...current,
          practiceSheets: {
            ...current.practiceSheets,
            [paperId]: { ...existing, marks: {}, updatedAt: Date.now() },
          },
        }
      })
    },
    [commit],
  )

  const recordLastViewed = useCallback(
    (view: Omit<LastViewed, 'updatedAt'>) => {
      commit((previous) => ({ ...previous, lastViewed: { ...view, updatedAt: Date.now() } }))
    },
    [commit],
  )

  const importUploads = useCallback(
    async (files: File[]): Promise<ImportResult> => {
      const added: UploadMeta[] = []
      const errors: string[] = []
      for (const file of files) {
        if (file.size > MAX_UPLOAD_BYTES) {
          errors.push(`${file.name}：超过 80MB`)
          continue
        }
        const meta = buildUploadMeta(createId('upload'), file)
        if (!meta) {
          errors.push(`${file.name}：仅支持 PDF、图片、TXT 和 Markdown`)
          continue
        }
        try {
          await putFileBlob(meta.id, file)
          added.push(meta)
        } catch {
          errors.push(`${file.name}：保存失败`)
        }
      }
      if (added.length > 0) {
        commit((previous) => ({ ...previous, uploads: [...added, ...previous.uploads] }))
      }
      return { added: added.length, errors }
    },
    [commit],
  )

  const updateUpload = useCallback(
    (uploadId: string, patch: Pick<UploadMeta, 'name' | 'subject' | 'year'>) => {
      commit((previous) => ({
        ...previous,
        uploads: previous.uploads.map((upload) => (upload.id === uploadId ? { ...upload, ...patch } : upload)),
        lastViewed:
          previous.lastViewed?.paperId === uploadId
            ? {
                ...previous.lastViewed,
                title: patch.name.replace(/\.[^.]+$/, ''),
                subject: patch.subject,
                year: patch.year,
              }
            : previous.lastViewed,
      }))
    },
    [commit],
  )

  const removeUpload = useCallback(
    async (uploadId: string) => {
      try {
        await deleteFileBlob(uploadId)
      } catch {
        // The metadata should still be removable even if the blob is already gone.
      }
      commit((previous) => ({
        ...previous,
        uploads: previous.uploads.filter((upload) => upload.id !== uploadId),
        lastViewed: previous.lastViewed?.paperId === uploadId ? null : previous.lastViewed,
      }))
    },
    [commit],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      locked,
      toast,
      showToast,
      unlock,
      lockNow,
      setLockOnOpen,
      setExamDate,
      addSubject,
      removeSubject,
      removeSession,
      startTimer,
      finishTimer,
      updateProfile,
      setPasswordRecord,
      importStudyBackup,
      markPracticeQuestion,
      setPracticeQuestionCount,
      clearPracticeSheet,
      recordLastViewed,
      importUploads,
      updateUpload,
      removeUpload,
    }),
    [
      state,
      locked,
      toast,
      showToast,
      unlock,
      lockNow,
      setLockOnOpen,
      setExamDate,
      addSubject,
      removeSubject,
      removeSession,
      startTimer,
      finishTimer,
      updateProfile,
      setPasswordRecord,
      importStudyBackup,
      markPracticeQuestion,
      setPracticeQuestionCount,
      clearPracticeSheet,
      recordLastViewed,
      importUploads,
      updateUpload,
      removeUpload,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
