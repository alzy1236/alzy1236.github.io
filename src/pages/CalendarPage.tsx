import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CalendarCheck2, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { SubPageHeader } from '../components/SubPageHeader'
import { useApp } from '../store/AppContext'
import { useNow } from '../hooks/useNow'
import {
  WEEKDAYS,
  formatClock,
  formatDateCN,
  formatDurationCN,
  formatDurationShort,
  formatFullDateCN,
  formatMonthCN,
  getMonthGrid,
  groupSessionsByDay,
  startOfDay,
  toDateKey,
} from '../lib/date'
import type { StudySession } from '../types'

interface ViewMonth {
  year: number
  month: number
}

export function CalendarPage() {
  const { state, removeSession, showToast } = useApp()
  const navigate = useNavigate()
  const now = useNow(30_000)
  const today = startOfDay(now)
  const todayDateKey = toDateKey(today)
  const [viewMonth, setViewMonth] = useState<ViewMonth>({ year: today.getFullYear(), month: today.getMonth() })
  const [selectedKey, setSelectedKey] = useState<string | null>(todayDateKey)
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null)

  const grid = useMemo(() => getMonthGrid(viewMonth.year, viewMonth.month), [viewMonth])
  const totalsByDay = useMemo(() => groupSessionsByDay(state.sessions), [state.sessions])
  const monthPrefix = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}`

  const monthTotals = useMemo(() => {
    let seconds = 0
    let days = 0
    for (const [key, secondsForDay] of totalsByDay) {
      if (key.startsWith(monthPrefix) && secondsForDay > 0) {
        seconds += secondsForDay
        days += 1
      }
    }
    return { seconds, days }
  }, [monthPrefix, totalsByDay])

  const selectedDate = selectedKey ? new Date(`${selectedKey}T00:00:00`) : null
  const selectedSessions = useMemo(
    () =>
      selectedKey
        ? state.sessions
            .filter((session) => toDateKey(new Date(session.startedAt)) === selectedKey)
            .sort((left, right) => right.startedAt - left.startedAt)
        : [],
    [selectedKey, state.sessions],
  )
  const selectedTotal = selectedSessions.reduce((sum, session) => sum + session.durationSec, 0)

  const changeMonth = (delta: number) => {
    setViewMonth((current) => {
      const next = new Date(current.year, current.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
    setSelectedKey(null)
  }

  const goToToday = () => {
    setViewMonth({ year: today.getFullYear(), month: today.getMonth() })
    setSelectedKey(todayDateKey)
  }

  const selectDay = (date: Date) => {
    const key = toDateKey(date)
    setSelectedKey(key)
    if (date.getMonth() !== viewMonth.month || date.getFullYear() !== viewMonth.year) {
      setViewMonth({ year: date.getFullYear(), month: date.getMonth() })
    }
  }

  const subjectColor = (subjectId: string, fallback: string) =>
    state.subjects.find((subject) => subject.id === subjectId)?.color ?? fallback

  const handleDeleteSession = () => {
    if (!deleteTarget) return
    const target = deleteTarget
    removeSession(target.id)
    setDeleteTarget(null)
    showToast('已删除这条学习记录', 'info')
  }

  return (
    <div className="page calendar-page">
      <SubPageHeader
        title="学习日历"
        eyebrow="STUDY CALENDAR"
        subtitle="每一天的努力，都留在这里"
        onBack={() => navigate(-1)}
      />

      <section className="calendar-card" aria-label="学习日历">
        <header className="calendar-toolbar">
          <button type="button" className="calendar-nav" onClick={() => changeMonth(-1)} aria-label="上个月">
            <ChevronLeft size={20} strokeWidth={2} />
          </button>
          <div className="calendar-title-block">
            <h2>{formatMonthCN(viewMonth.year, viewMonth.month)}</h2>
            <button type="button" className="calendar-today-button" onClick={goToToday}>
              回到本月
            </button>
          </div>
          <button type="button" className="calendar-nav" onClick={() => changeMonth(1)} aria-label="下个月">
            <ChevronRight size={20} strokeWidth={2} />
          </button>
        </header>

        <div className="calendar-month-summary">
          <span>
            本月累计 <strong>{monthTotals.seconds > 0 ? formatDurationCN(monthTotals.seconds) : '0 分钟'}</strong>
          </span>
          <i aria-hidden="true" />
          <span>
            学习 <strong>{monthTotals.days}</strong> 天
          </span>
        </div>

        <div className="weekday-row" aria-hidden="true">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday}>{weekday}</span>
          ))}
        </div>

        <div className="calendar-grid">
          {grid.map((date) => {
            const key = toDateKey(date)
            const total = totalsByDay.get(key) ?? 0
            const isOutside = date.getMonth() !== viewMonth.month
            const isToday = key === todayDateKey
            const isSelected = key === selectedKey
            const minutes = Math.floor(total / 60)
            const heat = total === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : minutes < 120 ? 3 : minutes < 240 ? 4 : 5
            return (
              <button
                key={key}
                type="button"
                className={[
                  'calendar-cell',
                  isOutside ? 'is-outside' : '',
                  isToday ? 'is-today' : '',
                  isSelected ? 'is-selected' : '',
                  total > 0 ? 'has-study' : '',
                  heat > 0 ? `heat-${heat}` : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => selectDay(date)}
                aria-label={`${formatFullDateCN(date)}，${total > 0 ? `学习 ${formatDurationCN(total)}` : '没有学习记录'}`}
                aria-pressed={isSelected}
              >
                <span className="calendar-day">{date.getDate()}</span>
                <span className="calendar-time">{total > 0 ? formatDurationShort(total) : ''}</span>
              </button>
            )
          })}
        </div>

        <div className="calendar-legend" aria-hidden="true">
          <span>少</span>
          {[1, 2, 3, 4, 5].map((level) => (
            <i key={level} className={`legend-square heat-${level}`} />
          ))}
          <span>多</span>
          <em>点选任意日期查看当天记录</em>
        </div>
      </section>

      <section className="day-detail" aria-live="polite">
        {selectedDate ? (
          <>
            <div className="day-detail-head">
              <div>
                <span className="eyebrow">DAY DETAIL</span>
                <h2>{formatDateCN(selectedDate)}</h2>
              </div>
              <span className="day-total">{selectedTotal > 0 ? formatDurationCN(selectedTotal) : '没有记录'}</span>
            </div>
            {selectedSessions.length > 0 ? (
              <div className="session-list">
                {selectedSessions.map((session) => (
                  <article className="session-row" key={session.id}>
                    <i
                      className="session-color"
                      style={{ backgroundColor: subjectColor(session.subjectId, '#7D8A82') }}
                      aria-hidden="true"
                    />
                    <div className="session-copy">
                      <strong>{session.subjectName}</strong>
                      <span>
                        {formatClock(session.startedAt)} – {formatClock(session.endedAt)}
                        <em>{session.mode === 'down' ? '倒计时' : '正向计时'}</em>
                      </span>
                    </div>
                    <span className="session-duration">{formatDurationShort(session.durationSec)}</span>
                    <button
                      type="button"
                      className="session-delete"
                      onClick={() => setDeleteTarget(session)}
                      aria-label={`删除 ${session.subjectName} 的这条学习记录`}
                    >
                      <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="day-empty">
                <CalendarCheck2 size={22} strokeWidth={1.6} aria-hidden="true" />
                <p>这一天还没有学习记录。</p>
              </div>
            )}
          </>
        ) : (
          <div className="day-empty">
            <CalendarCheck2 size={24} strokeWidth={1.6} aria-hidden="true" />
            <p>点选日历上的任意一天，查看当天的学习记录。</p>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这条学习记录？"
        description={
          deleteTarget
            ? `${formatDateCN(new Date(deleteTarget.startedAt))} · ${deleteTarget.subjectName} · ${formatDurationShort(deleteTarget.durationSec)}。删除后当天与本月统计会同步更新，且无法恢复。`
            : ''
        }
        confirmLabel="删除记录"
        tone="danger"
        onConfirm={handleDeleteSession}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
