import { useEffect, useState } from 'react'
import { Timer, TimerReset } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { subjectInitial } from '../data/subjects'
import { useApp } from '../store/AppContext'
import type { Subject, TimerMode } from '../types'

const DURATIONS = [25, 45, 60, 90]

interface TimerSetupSheetProps {
  open: boolean
  subject: Subject | null
  onClose: () => void
}

export function TimerSetupSheet({ open, subject, onClose }: TimerSetupSheetProps) {
  const { startTimer } = useApp()
  const [mode, setMode] = useState<TimerMode>('down')
  const [minutes, setMinutes] = useState(25)
  const [customMinutes, setCustomMinutes] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setMode('down')
    setMinutes(25)
    setCustomMinutes('')
    setError('')
  }, [open, subject?.id])

  if (!subject) return null

  const plannedMinutes = customMinutes.trim() ? Number(customMinutes) : minutes
  const validMinutes =
    Number.isFinite(plannedMinutes) && plannedMinutes >= 5 && plannedMinutes <= 240 && Number.isInteger(plannedMinutes)

  const handleStart = () => {
    if (mode === 'down' && !validMinutes) {
      setError('倒计时请在 5–240 分钟之间选择')
      return
    }
    const started = startTimer(subject.id, mode, mode === 'down' ? plannedMinutes * 60 : undefined)
    if (!started) {
      setError('计时暂时无法开始，请稍后再试')
      return
    }
    onClose()
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="开始专注"
      description="开始后全屏计时，退出前请先结束本次专注。"
      footer={
        <div className="sheet-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            先不开始
          </button>
          <button type="button" className="button button-primary button-with-icon" onClick={handleStart}>
            <Timer size={18} aria-hidden="true" />
            开始专注
          </button>
        </div>
      }
    >
      <div className="timer-subject-banner">
        <span className="subject-orb" style={{ backgroundColor: `${subject.color}1A`, color: subject.color }}>
          {subjectInitial(subject.name)}
        </span>
        <div>
          <span className="eyebrow">正在为</span>
          <strong>{subject.name}</strong>
        </div>
      </div>

      <div className="mode-switch" role="group" aria-label="计时方式">
        <button
          type="button"
          className={mode === 'down' ? 'is-active' : ''}
          aria-pressed={mode === 'down'}
          onClick={() => {
            setMode('down')
            setError('')
          }}
        >
          <Timer size={18} aria-hidden="true" />
          倒计时
          <small>到点自动结束</small>
        </button>
        <button
          type="button"
          className={mode === 'up' ? 'is-active' : ''}
          aria-pressed={mode === 'up'}
          onClick={() => {
            setMode('up')
            setError('')
          }}
        >
          <TimerReset size={18} aria-hidden="true" />
          正向计时
          <small>想学多久学多久</small>
        </button>
      </div>

      {mode === 'down' ? (
        <div className="duration-picker">
          <div className="field-label">专注时长</div>
          <div className="duration-grid">
            {DURATIONS.map((duration) => (
              <button
                key={duration}
                type="button"
                className={`duration-chip ${!customMinutes && minutes === duration ? 'is-active' : ''}`.trim()}
                aria-pressed={!customMinutes && minutes === duration}
                onClick={() => {
                  setMinutes(duration)
                  setCustomMinutes('')
                  setError('')
                }}
              >
                {duration}
                <small>分钟</small>
              </button>
            ))}
          </div>
          <label className="custom-duration">
            <span>自定义</span>
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={240}
              placeholder="5–240"
              value={customMinutes}
              onChange={(event) => {
                setCustomMinutes(event.target.value)
                setError('')
              }}
              aria-label="自定义倒计时分钟数"
            />
            <span>分钟</span>
          </label>
        </div>
      ) : (
        <div className="mode-note">
          <TimerReset size={20} aria-hidden="true" />
          <p>正向计时会从 00:00 开始累计，直到你点击“结束专注”。</p>
        </div>
      )}

      <p className="focus-policy-note">
        学习满 2 分钟才会计入学习时长；不足 2 分钟退出，本次不计入。
      </p>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </BottomSheet>
  )
}
