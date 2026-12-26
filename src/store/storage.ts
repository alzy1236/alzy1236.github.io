import { DEFAULT_SUBJECTS } from '../data/subjects'
import { createAccountId, createId } from '../lib/ids'
import { nextEstimatedExamDate } from '../lib/date'
import type { ActiveTimer, AppState, LastViewed, Profile, StudySession, Subject } from '../types'

export const STORAGE_KEY = 'kaoyan-daka.state.v1'

const LEGACY_SUBJECT_COLORS: Record<string, string> = {
  '#315B4C': '#4E46A0',
  '#B64A37': '#E0684A',
  '#A77B3E': '#C0915A',
  '#476A7C': '#4F6F92',
  '#74567B': '#8060A7',
  '#8A6343': '#8C5A44',
  '#3B6B65': '#3B7C80',
  '#9B4C64': '#A55470',
}

const RETIRED_MATH2_COLLECTION_ID = 'math2-collection-1987-2019'
const MATH2_SPLIT_PAGES: Array<[number, number, number]> = [
  [145, 150, 2015],
  [151, 156, 2016],
  [157, 161, 2017],
  [162, 167, 2018],
  [168, 174, 2019],
]

function migrateRetiredMath2Collection(lastViewed: LastViewed | null): LastViewed | null {
  if (!lastViewed || lastViewed.paperId !== RETIRED_MATH2_COLLECTION_ID) return lastViewed
  const range = MATH2_SPLIT_PAGES.find(([start, end]) => lastViewed.page >= start && lastViewed.page <= end)
  if (!range) return null
  const [start, , year] = range
  return {
    ...lastViewed,
    paperId: `math2-${year}`,
    title: `${year} 年考研数学二真题及解答`,
    subject: '数学二',
    year,
    page: lastViewed.page - start + 1,
    scrollRatio: undefined,
  }
}

export function createInitialState(): AppState {
  const now = Date.now()
  return {
    schemaVersion: 2,
    examDate: nextEstimatedExamDate(),
    examDateConfirmed: false,
    subjects: DEFAULT_SUBJECTS.map((subject) => ({ ...subject, createdAt: now })),
    sessions: [],
    activeTimer: null,
    profile: {
      accountId: createAccountId(),
      nickname: '考研人',
      school: '',
      major: '',
      email: '',
      phone: '',
      createdAt: now,
    },
    password: null,
    lockOnOpen: false,
    lastViewed: null,
    uploads: [],
    practiceSheets: {},
    createdAt: now,
  }
}

export function completeSessionFromTimer(timer: ActiveTimer, endedAt: number, durationSec: number): StudySession {
  return {
    id: createId('session'),
    subjectId: timer.subjectId,
    subjectName: timer.subjectName,
    mode: timer.mode,
    plannedSec: timer.plannedSec,
    startedAt: timer.startedAt,
    endedAt,
    durationSec,
  }
}

/** If the app was closed while a countdown was running, settle it once on open. */
function recoverExpiredTimer(state: AppState, now: number): AppState {
  const timer = state.activeTimer
  if (!timer || timer.mode !== 'down' || !timer.plannedSec) return state
  const endedAt = timer.startedAt + timer.plannedSec * 1000
  if (now < endedAt) return state

  const durationSec = Math.floor(timer.plannedSec)
  if (durationSec < 120) {
    return { ...state, activeTimer: null }
  }
  const session = completeSessionFromTimer(timer, endedAt, durationSec)
  return { ...state, activeTimer: null, sessions: [...state.sessions, session] }
}

export function loadState(now = Date.now()): AppState {
  const base = createInitialState()
  if (typeof window === 'undefined') return base
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || typeof parsed !== 'object') return base

    const subjects: Subject[] = Array.isArray(parsed.subjects) ? parsed.subjects : base.subjects
    const profile: Profile = { ...base.profile, ...(parsed.profile ?? {}) }
    const state: AppState = {
      ...base,
      ...parsed,
      schemaVersion: 2,
      subjects: subjects
        .filter((subject) => subject && typeof subject.id === 'string' && typeof subject.name === 'string')
        .map((subject) => ({
          ...subject,
          color: LEGACY_SUBJECT_COLORS[subject.color?.toUpperCase()] ?? subject.color,
        })),
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      uploads: Array.isArray(parsed.uploads) ? parsed.uploads : [],
      practiceSheets:
        parsed.practiceSheets && typeof parsed.practiceSheets === 'object' && !Array.isArray(parsed.practiceSheets)
          ? parsed.practiceSheets
          : {},
      profile,
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : base.examDate,
      examDateConfirmed: Boolean(parsed.examDateConfirmed),
      activeTimer: parsed.activeTimer ?? null,
      lastViewed: migrateRetiredMath2Collection(parsed.lastViewed ?? null),
      password: parsed.password ?? null,
      lockOnOpen: Boolean(parsed.lockOnOpen),
    } 
    return recoverExpiredTimer(state, now)
  } catch {
    return base
  }
}

export function saveState(state: AppState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Local storage can fail in private browsing or when full; keep the in-memory state usable.
  }
}

