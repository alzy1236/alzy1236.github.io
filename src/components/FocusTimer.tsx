import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LockKeyhole, X } from 'lucide-react'
import { ConfirmDialog } from './ConfirmDialog'
import { useApp } from '../store/AppContext'
import { formatDurationCN, formatTimer } from '../lib/date'
import { lockBodyScroll, trapTabKey, unlockBodyScroll } from '../lib/scrollLock'

interface ExitInfo {
  elapsedSec: number
  counted: boolean
}

const QUOTES = [
  ['把这一段时间，交给当下。', '不必着急，先把这一页看完。'],
  ['慢一点也没关系，别停下来。', '你写下的每一笔，都算数。'],
  ['稳住，把会做的题做对。', '今天多走的一步，都通向岸边。'],
  ['先完成，再完美。', '专注眼前这一小时。'],
]

interface ScreenWakeLock {
  release: () => Promise<void>
  addEventListener: (type: 'release', listener: () => void) => void
}

type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<ScreenWakeLock> }
}

export function FocusTimer() {
  const { state, finishTimer, showToast } = useApp()
  const timer = state.activeTimer
  const timerActive = Boolean(timer)
  const [now, setNow] = useState(() => Date.now())
  const [exitInfo, setExitInfo] = useState<ExitInfo | null>(null)
  const [autoFinished, setAutoFinished] = useState(false)
  const [wakeLockActive, setWakeLockActive] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const exitButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const autoFinishedRef = useRef(false)

  const startedAt = timer?.startedAt ?? 0
  const plannedSec = timer?.plannedSec
  const elapsedRaw = timer ? Math.max(0, (now - startedAt) / 1000) : 0
  const elapsedSec = Math.floor(elapsedRaw)
  const policySec = timer?.mode === 'down' && plannedSec ? Math.min(elapsedSec, plannedSec) : elapsedSec

  const displaySeconds = useMemo(() => {
    if (!timer) return 0
    if (timer.mode === 'down' && plannedSec) {
      return Math.max(0, Math.ceil(plannedSec - elapsedRaw))
    }
    return elapsedSec
  }, [elapsedRaw, elapsedSec, plannedSec, timer])

  const ringProgress = useMemo(() => {
    if (!timer) return 0
    if (timer.mode === 'down' && plannedSec) {
      return Math.min(1, Math.max(0, 1 - displaySeconds / plannedSec))
    }
    return (elapsedRaw % 3600) / 3600
  }, [displaySeconds, elapsedRaw, plannedSec, timer])

  useEffect(() => {
    if (!timer) return
    setNow(Date.now())
    autoFinishedRef.current = false
    setAutoFinished(false)
    setExitInfo(null)
    const interval = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(interval)
  }, [timer])

  useEffect(() => {
    if (!timer) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    lockBodyScroll()
    const appRoot = document.getElementById('app-root')
    appRoot?.setAttribute('inert', '')
    const focusTimer = window.setTimeout(() => exitButtonRef.current?.focus(), 60)
    return () => {
      window.clearTimeout(focusTimer)
      appRoot?.removeAttribute('inert')
      unlockBodyScroll()
      previousFocusRef.current?.focus?.()
    }
  }, [Boolean(timer)])

  useEffect(() => {
    if (!timerActive) return
    const wakeLockApi = (navigator as WakeLockNavigator).wakeLock
    if (!wakeLockApi) return

    let lock: ScreenWakeLock | null = null
    let disposed = false
    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return
      try {
        const next = await wakeLockApi.request('screen')
        if (disposed) {
          await next.release()
          return
        }
        lock = next
        setWakeLockActive(true)
        next.addEventListener('release', () => {
          if (lock === next) {
            lock = null
            setWakeLockActive(false)
          }
        })
      } catch {
        setWakeLockActive(false)
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !lock) void acquire()
    }

    void acquire()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      disposed = true
      setWakeLockActive(false)
      document.removeEventListener('visibilitychange', handleVisibility)
      void lock?.release().catch(() => undefined)
    }
  }, [timerActive])

  const requestExit = useCallback(() => {
    if (!timer) return
    const counted = policySec >= 120
    setExitInfo({ elapsedSec: policySec, counted })
  }, [policySec, timer])

  useEffect(() => {
    if (!timer) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (exitInfo) return
      if (event.key === 'Escape') {
        event.preventDefault()
        requestExit()
      } else if (overlayRef.current) {
        trapTabKey(event, overlayRef.current)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [exitInfo, requestExit, timer])

  useEffect(() => {
    if (!timer || timer.mode !== 'down' || !plannedSec) return
    if (elapsedRaw < plannedSec) return
    if (autoFinishedRef.current) return
    autoFinishedRef.current = true
    const result = finishTimer()
    setAutoFinished(true)
    if (result.counted) {
      showToast(`专注完成，本次已计入 ${formatDurationCN(result.durationSec)}`)
    } else {
      showToast('专注完成，但不足 2 分钟，本次未计入学习时长', 'info')
    }
  }, [elapsedRaw, finishTimer, plannedSec, showToast, timer])

  const handleConfirmExit = () => {
    if (!timer) return
    const result = finishTimer()
    setExitInfo(null)
    if (result.counted) {
      showToast(`已结束专注，本次计入 ${formatDurationCN(result.durationSec)}`)
    } else {
      showToast('不足 2 分钟，本次未计入学习时长', 'info')
    }
  }

  if (!timer) return null

  const isCountdown = timer.mode === 'down'
  const plannedMinutes = plannedSec ? Math.round(plannedSec / 60) : 0
  const quote = QUOTES[Math.floor(elapsedRaw / 300) % QUOTES.length]
  const isHourLong = displaySeconds >= 3600
  const policyRemaining = Math.max(0, 120 - policySec)
  const canCount = policySec >= 120
  const title = isCountdown ? '剩余时间' : '已专注'
  const ringRadius = 148
  const ringCircumference = 2 * Math.PI * ringRadius

  return createPortal(
    <div className="focus-screen" ref={overlayRef} role="dialog" aria-modal="true" aria-label="专注计时">
      <div className="focus-glow focus-glow-one" aria-hidden="true" />
      <div className="focus-glow focus-glow-two" aria-hidden="true" />
      <div className="focus-watermark" aria-hidden="true">
        静
      </div>

      <header className="focus-top">
        <button ref={exitButtonRef} type="button" className="focus-exit" onClick={requestExit}>
          <X size={18} strokeWidth={2.2} aria-hidden="true" />
          退出
        </button>
        <span className="focus-status">
          <LockKeyhole size={15} aria-hidden="true" />
          专注中
        </span>
      </header>

      <main className="focus-main">
        <div className="focus-subject">
          <span className="focus-dot" aria-hidden="true" />
          {timer.subjectName}
          <span className="focus-separator" aria-hidden="true">·</span>
          {isCountdown ? '倒计时' : '正向计时'}
        </div>

        <div className="focus-ring-wrap">
          <svg className="focus-ring" viewBox="0 0 320 320" aria-hidden="true">
            <circle className="focus-ring-track" cx="160" cy="160" r={ringRadius} />
            <circle
              className="focus-ring-progress"
              cx="160"
              cy="160"
              r={ringRadius}
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - ringProgress)}
            />
          </svg>
          <div className="focus-time-block">
            <span className="focus-time-label">{title}</span>
            <strong className={`focus-time ${isHourLong ? 'is-hour-long' : ''}`.trim()}>
              {formatTimer(displaySeconds)}
            </strong>
            <span className="focus-time-hint">
              {isCountdown ? `共 ${plannedMinutes} 分钟` : '本小时进度'}
            </span>
          </div>
        </div>

        <p className="focus-quote">
          {quote[0]}
          <span>{quote[1]}</span>
        </p>
      </main>

      <footer className="focus-footer">
        <span className={`focus-policy ${canCount ? 'is-ready' : ''}`.trim()}>
          {canCount ? '已满足计入条件' : `再坚持 ${policyRemaining} 秒，才计入学习时长`}
        </span>
        <span className="focus-policy-sub">
          {wakeLockActive ? '屏幕保持常亮 · 退出前请先结束本次专注' : '退出前请先结束本次专注'}
        </span>
      </footer>

      {autoFinished ? null : (
        <ConfirmDialog
          open={Boolean(exitInfo)}
          title={exitInfo?.counted ? '结束本次专注？' : '要放弃这次专注吗？'}
          description={
            exitInfo
              ? exitInfo.counted
                ? `本次已专注 ${formatDurationCN(exitInfo.elapsedSec)}，结束后将计入学习时长。`
                : `已专注 ${formatTimer(exitInfo.elapsedSec)}，不足 2 分钟，退出后本次不计入学习时长。`
              : ''
          }
          confirmLabel={exitInfo?.counted ? '结束专注' : '仍然退出'}
          cancelLabel="继续学习"
          tone={exitInfo?.counted ? 'default' : 'danger'}
          onConfirm={handleConfirmExit}
          onClose={() => setExitInfo(null)}
        />
      )}
    </div>,
    document.body,
  )
}
