import type { StudySession } from '../types'

export const DAY_MS = 24 * 60 * 60 * 1000
export const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']
export const WEEKDAYS_LONG = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

export function pad2(value: number) {
  return String(value).padStart(2, '0')
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function toDateKey(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function todayKey(now = new Date()) {
  return toDateKey(now)
}

/** Serial day number based on local calendar fields, immune to DST. */
export function dateSerial(date: Date) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

export function diffCalendarDays(target: Date, base: Date) {
  return dateSerial(target) - dateSerial(base)
}

export function weekdayCN(date: Date, long = false) {
  return long ? WEEKDAYS_LONG[date.getDay()] : `周${WEEKDAYS[(date.getDay() + 6) % 7]}`
}

export function formatDateCN(date: Date) {
  return `${date.getMonth() + 1}月${date.getDate()}日 · ${weekdayCN(date)}`
}

export function formatFullDateCN(date: Date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${weekdayCN(date, true)}`
}

export function formatDateDot(date: Date) {
  return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`
}

export function formatMonthCN(year: number, monthIndex: number) {
  return `${year}年${monthIndex + 1}月`
}

export function formatExamDateCN(key: string) {
  const date = parseDateKey(key)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${weekdayCN(date)}`
}

export function getThirdSaturdayOfDecember(year: number) {
  const first = new Date(year, 11, 1)
  const firstSaturday = 1 + ((6 - first.getDay() + 7) % 7)
  return new Date(year, 11, firstSaturday + 14)
}

/**
 * A sensible editable default: the third Saturday of the next December.
 * The UI labels this as "预计" until the user confirms a date.
 */
export function nextEstimatedExamDate(today = new Date()) {
  const base = startOfDay(today)
  let candidate = getThirdSaturdayOfDecember(base.getFullYear())
  if (candidate.getTime() < base.getTime()) {
    candidate = getThirdSaturdayOfDecember(base.getFullYear() + 1)
  }
  return toDateKey(candidate)
}

/** 42-cell month grid, Monday first. Includes faded leading/trailing days. */
export function getMonthGrid(year: number, monthIndex: number) {
  const first = new Date(year, monthIndex, 1)
  const leading = (first.getDay() + 6) % 7
  const start = addDays(first, -leading)
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

export function formatDurationCN(totalSeconds: number) {
  if (totalSeconds <= 0) return '0 分钟'
  const minutes = Math.floor(totalSeconds / 60)
  if (minutes === 0) return '不足 1 分钟'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} 分钟`
  if (rest === 0) return `${hours} 小时`
  return `${hours} 小时 ${rest} 分钟`
}

export function formatDurationShort(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  if (minutes === 0) return totalSeconds > 0 ? '<1m' : '0m'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h${pad2(rest)}m`
}

export function formatTimer(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)}`
  return `${pad2(minutes)}:${pad2(secs)}`
}

export function formatClock(timestamp: number) {
  const date = new Date(timestamp)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function formatRelativeTime(timestamp: number, now = Date.now()) {
  const diff = Math.max(0, now - timestamp)
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  const days = Math.floor(diff / 86_400_000)
  if (days === 1) return '昨天'
  if (days < 7) return `${days} 天前`
  return `${new Date(timestamp).getMonth() + 1}月${new Date(timestamp).getDate()}日`
}

export function groupSessionsByDay(sessions: StudySession[]) {
  const totals = new Map<string, number>()
  for (const session of sessions) {
    const key = toDateKey(new Date(session.startedAt))
    totals.set(key, (totals.get(key) ?? 0) + session.durationSec)
  }
  return totals
}

/** A day counts toward the streak once it has at least two minutes. */
export function getStudyStreak(sessions: StudySession[], now = new Date()) {
  const days = new Set(
    sessions.filter((session) => session.durationSec >= 120).map((session) => toDateKey(new Date(session.startedAt))),
  )
  let cursor = startOfDay(now)
  if (!days.has(toDateKey(cursor))) cursor = addDays(cursor, -1)
  let streak = 0
  while (days.has(toDateKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function countStudyDays(sessions: StudySession[]) {
  return new Set(sessions.filter((session) => session.durationSec >= 120).map((session) => toDateKey(new Date(session.startedAt)))).size
}

export function totalSeconds(sessions: StudySession[]) {
  return sessions.reduce((sum, session) => sum + session.durationSec, 0)
}
