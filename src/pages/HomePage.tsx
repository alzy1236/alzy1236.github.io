import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, BookOpenText, CalendarClock, ChevronRight, Feather, Timer } from 'lucide-react'
import { ExamDateSheet } from '../components/ExamDateSheet'
import { useApp } from '../store/AppContext'
import { useNow } from '../hooks/useNow'
import {
  diffCalendarDays,
  formatDateCN,
  formatDateDot,
  formatDurationShort,
  formatExamDateCN,
  formatRelativeTime,
  parseDateKey,
  toDateKey,
  totalSeconds,
} from '../lib/date'

export function HomePage() {
  const { state } = useApp()
  const navigate = useNavigate()
  const now = useNow(30_000)
  const [dateSheetOpen, setDateSheetOpen] = useState(false)
  const closeDateSheet = useCallback(() => setDateSheetOpen(false), [])
  const examDate = parseDateKey(state.examDate)
  const daysLeft = diffCalendarDays(examDate, now)
  const examPassed = daysLeft < 0
  const lastViewed = state.lastViewed
  const todayKey = toDateKey(now)
  const todaySessions = state.sessions.filter((session) => toDateKey(new Date(session.startedAt)) === todayKey)
  const todayTotal = totalSeconds(todaySessions)

  const resumeLabel = lastViewed
    ? lastViewed.scrollRatio !== undefined
      ? `上次读到 ${Math.max(1, Math.round(lastViewed.scrollRatio * 100))}%`
      : `上次看到第 ${lastViewed.page} 页`
    : ''

  const openLastPaper = () => {
    if (!lastViewed) return
    navigate(`/reader/${encodeURIComponent(lastViewed.paperId)}?page=${lastViewed.page}`)
  }

  return (
    <div className="page home-page">
      <header className="home-topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">研</span>
          <span className="brand-name">研途</span>
        </div>
        <div className="home-date">{formatDateCN(now)}</div>
      </header>

      <section className="home-overview" aria-label="考研倒计时与今日学习">
        <button
          type="button"
          className={`countdown-block ${examPassed ? 'is-passed' : ''}`.trim()}
          onClick={() => setDateSheetOpen(true)}
          aria-label={`考研倒计时，目标日期 ${formatExamDateCN(state.examDate)}，点击修改`}
        >
          <span className="countdown-eyebrow">
            <CalendarClock size={13} aria-hidden="true" />
            {examPassed ? '初试已结束' : '距考研初试'}
          </span>
          <span className="countdown-number-line">
            {examPassed ? <strong>已结束</strong> : <><strong>{daysLeft}</strong><span>天</span></>}
          </span>
          <span className="countdown-date">
            {formatDateDot(examDate)}
            <em>{state.examDateConfirmed ? '目标日' : '预计'}</em>
            <ChevronRight size={13} aria-hidden="true" />
          </span>
        </button>

        <button type="button" className="today-tile" onClick={() => navigate('/checkin')}>
          <span className="today-tile-label">
            <Timer size={13} aria-hidden="true" />
            今日专注
          </span>
          <strong>{todayTotal > 0 ? formatDurationShort(todayTotal) : '0 分钟'}</strong>
          <span className="today-tile-foot">
            {todaySessions.length > 0 ? `${todaySessions.length} 段专注` : '还没开始'}
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </button>
      </section>

      <section className="hero-panel" aria-label="一战上岸">
        <div className="hero-paper-grain" aria-hidden="true" />
        <span className="hero-kicker">考研季 · {examDate.getFullYear()}</span>
        <span className="hero-seal" aria-hidden="true">
          如
          <br />
          愿
        </span>

        <svg className="hero-art" viewBox="0 0 420 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <radialGradient id="sun-gradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F08A6D" />
              <stop offset="70%" stopColor="#E0684A" />
              <stop offset="100%" stopColor="#D95B3D" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mountain-far" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7770A7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#7770A7" stopOpacity="0.015" />
            </linearGradient>
            <linearGradient id="mountain-near" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#373064" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#373064" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <circle cx="333" cy="74" r="65" fill="url(#sun-gradient)" />
          <circle cx="333" cy="74" r="47" fill="#E0684A" opacity="0.7" />
          <path
            d="M0 268 C58 228 94 228 138 197 C172 172 197 185 231 150 C263 118 283 135 310 161 C348 198 382 168 420 185 L420 330 L0 330 Z"
            fill="url(#mountain-far)"
          />
          <path
            d="M0 295 C48 279 84 266 121 280 C171 299 199 250 244 263 C283 274 311 243 349 256 C379 266 403 271 420 276 L420 330 L0 330 Z"
            fill="url(#mountain-near)"
          />
          <path d="M252 225 C276 212 294 207 320 200 C343 194 358 188 381 178" fill="none" stroke="#C7A268" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
          <path d="M54 292 C82 286 104 286 130 290" fill="none" stroke="#F7F1E5" strokeWidth="1" strokeLinecap="round" opacity="0.36" />
          <g className="hero-boat" transform="translate(262 250)">
            <path d="M0 14 C13 18 29 18 42 14 L35 22 C24 25 14 25 6 22 Z" fill="#373064" opacity="0.58" />
            <path d="M21 13 L21 -8 L37 9 Z" fill="#F1E6D0" opacity="0.9" />
            <path d="M19 13 L19 -2 L10 9 Z" fill="#E0684A" opacity="0.68" />
          </g>
          <path d="M276 115 q8 -7 16 0 q8 -7 16 0" fill="none" stroke="#5C5785" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
        </svg>

        <div className="hero-title-wrap">
          <h1 className="hero-title-row" aria-label="一战上岸">
            <span>一战</span>
            <span className="is-accent">上岸</span>
          </h1>
        </div>

        <p className="hero-quote">
          <Feather size={14} aria-hidden="true" />
          把每一天，写进录取通知书
        </p>
      </section>

      <section className="resume-section" aria-labelledby="resume-heading">
        <div className="section-heading">
          <h2 id="resume-heading">继续上次做题</h2>
          <span className="section-kicker">RESUME</span>
        </div>

        {lastViewed ? (
          <button type="button" className="resume-card" onClick={openLastPaper}>
            <span className="resume-icon" aria-hidden="true">
              <BookOpenText size={23} strokeWidth={1.8} />
            </span>
            <span className="resume-copy">
              <span className="resume-meta">
                {lastViewed.subject}
                {lastViewed.year ? ` · ${lastViewed.year}` : ''}
              </span>
              <strong>{lastViewed.title}</strong>
              <span className="resume-position">
                {resumeLabel}
                <i aria-hidden="true" />
                {formatRelativeTime(lastViewed.updatedAt)}
              </span>
            </span>
            <span className="resume-arrow" aria-hidden="true">
              <ArrowUpRight size={21} strokeWidth={1.9} />
            </span>
          </button>
        ) : (
          <button type="button" className="resume-card resume-card-empty" onClick={() => navigate('/papers')}>
            <span className="resume-icon" aria-hidden="true">
              <BookOpenText size={23} strokeWidth={1.8} />
            </span>
            <span className="resume-copy">
              <span className="resume-meta">还没有做题记录</span>
              <strong>从一套真题开始</strong>
              <span className="resume-position">打开一套试卷，这里会记住你上次看到的位置</span>
            </span>
            <span className="resume-arrow" aria-hidden="true">
              <ArrowUpRight size={21} strokeWidth={1.9} />
            </span>
          </button>
        )}
      </section>

      <p className="home-motto">一念既出，万山无阻。</p>

      <ExamDateSheet open={dateSheetOpen} onClose={closeDateSheet} />
    </div>
  )
}
