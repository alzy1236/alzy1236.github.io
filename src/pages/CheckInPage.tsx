import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronRight, Plus, Timer, Trash2 } from 'lucide-react'
import { AddSubjectSheet } from '../components/AddSubjectSheet'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { TimerSetupSheet } from '../components/TimerSetupSheet'
import { subjectInitial } from '../data/subjects'
import { useApp } from '../store/AppContext'
import { useNow } from '../hooks/useNow'
import {
  formatDurationCN,
  formatDurationShort,
  getStudyStreak,
  toDateKey,
  totalSeconds,
} from '../lib/date'
import type { Subject } from '../types'

export function CheckInPage() {
  const { state, removeSubject, showToast } = useApp()
  const navigate = useNavigate()
  const now = useNow(30_000)
  const [addOpen, setAddOpen] = useState(false)
  const [timerSubject, setTimerSubject] = useState<Subject | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null)

  const todayKey = toDateKey(now)
  const todaySessions = useMemo(
    () => state.sessions.filter((session) => toDateKey(new Date(session.startedAt)) === todayKey),
    [state.sessions, todayKey],
  )
  const todayTotal = totalSeconds(todaySessions)
  const streak = getStudyStreak(state.sessions, now)

  const subjectTotals = useMemo(() => {
    const totals = new Map<string, { today: number; all: number }>()
    for (const session of state.sessions) {
      const current = totals.get(session.subjectId) ?? { today: 0, all: 0 }
      current.all += session.durationSec
      if (toDateKey(new Date(session.startedAt)) === todayKey) current.today += session.durationSec
      totals.set(session.subjectId, current)
    }
    return totals
  }, [state.sessions, todayKey])

  const handleDelete = () => {
    if (!deleteTarget) return
    const target = deleteTarget
    removeSubject(target.id)
    setDeleteTarget(null)
    showToast(`已移除「${target.name}」，历史学习记录仍会保留`, 'info')
  }

  return (
    <div className="page checkin-page">
      <header className="page-topbar checkin-topbar">
        <div>
          <span className="eyebrow">DAILY RHYTHM</span>
          <h1>打卡</h1>
        </div>
        <button type="button" className="add-subject-button" onClick={() => setAddOpen(true)}>
          <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          添加科目
        </button>
      </header>
      <p className="page-subtitle">把时间，花在离上岸更近的地方。</p>

      <section className="study-summary" aria-label="今日学习概况">
        <div className="summary-main">
          <span className="eyebrow">今日专注</span>
          <strong>{todayTotal > 0 ? formatDurationCN(todayTotal) : '0 分钟'}</strong>
          <span className="summary-sub">
            {todaySessions.length > 0 ? `${todaySessions.length} 段专注` : '今天还没有开始'}
            <i aria-hidden="true" />
            {streak > 0 ? `连续 ${streak} 天` : '从今天开始'}
          </span>
        </div>
        <button type="button" className="calendar-entry" onClick={() => navigate('/calendar')}>
          <span className="calendar-entry-icon" aria-hidden="true">
            <CalendarDays size={21} strokeWidth={1.8} />
          </span>
          <span>
            <strong>学习日历</strong>
            <small>查看每日时长</small>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </section>

      <section className="subjects-section" aria-labelledby="subjects-heading">
        <div className="section-heading">
          <h2 id="subjects-heading">我的科目</h2>
          <span className="section-kicker">{state.subjects.length} 个</span>
        </div>

        {state.subjects.length === 0 ? (
          <div className="empty-card">
            <span className="empty-card-icon" aria-hidden="true">
              <Plus size={26} strokeWidth={1.7} />
            </span>
            <strong>还差一个开始</strong>
            <p>添加今天想学的科目，然后开始第一段专注。</p>
            <button type="button" className="button button-primary button-small" onClick={() => setAddOpen(true)}>
              添加科目
            </button>
          </div>
        ) : (
          <div className="subject-list">
            {state.subjects.map((subject) => {
              const totals = subjectTotals.get(subject.id) ?? { today: 0, all: 0 }
              return (
                <article className="subject-card" key={subject.id} style={{ '--subject-color': subject.color } as React.CSSProperties}>
                  <div className="subject-card-top">
                    <span
                      className="subject-orb"
                      style={{ backgroundColor: `${subject.color}1A`, color: subject.color }}
                      aria-hidden="true"
                    >
                      {subjectInitial(subject.name)}
                    </span>
                    <div className="subject-name-block">
                      <h3>{subject.name}</h3>
                      <span>
                        今日 {formatDurationShort(totals.today)}
                        <i aria-hidden="true" />
                        累计 {formatDurationShort(totals.all)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="subject-delete-button"
                      onClick={() => setDeleteTarget(subject)}
                      aria-label={`删除科目 ${subject.name}`}
                    >
                      <Trash2 size={16} strokeWidth={1.7} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="subject-card-bottom">
                    <span className="subject-today">
                      {totals.today > 0 ? `今天已学 ${formatDurationShort(totals.today)}` : '今天还没打卡'}
                    </span>
                    <button type="button" className="checkin-button" onClick={() => setTimerSubject(subject)}>
                      <Timer size={17} strokeWidth={2.1} aria-hidden="true" />
                      打卡
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <p className="checkin-note">学习满 2 分钟才计入时长，少于 2 分钟的专注不会被记录。</p>

      <AddSubjectSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <TimerSetupSheet open={Boolean(timerSubject)} subject={timerSubject} onClose={() => setTimerSubject(null)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`删除“${deleteTarget?.name ?? ''}”？`}
        description="这个科目会从打卡页移除，已经产生的学习记录会保留。"
        confirmLabel="删除科目"
        tone="danger"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
