import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { useApp } from '../store/AppContext'
import { diffCalendarDays, formatExamDateCN, nextEstimatedExamDate, parseDateKey, todayKey } from '../lib/date'

interface ExamDateSheetProps {
  open: boolean
  onClose: () => void
}

export function ExamDateSheet({ open, onClose }: ExamDateSheetProps) {
  const { state, setExamDate, showToast } = useApp()
  const [value, setValue] = useState(state.examDate)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setValue(state.examDate)
      setError('')
    }
  }, [open, state.examDate])

  const today = new Date()
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDateKey(value) : null
  const diff = selected ? diffCalendarDays(selected, today) : null

  const handleSave = () => {
    if (!selected || Number.isNaN(selected.getTime())) {
      setError('请选择一个有效的考试日期')
      return
    }
    if (diff === null || diff < 0) {
      setError('考试日期不能早于今天')
      return
    }
    setExamDate(value)
    showToast(`目标日期已设为 ${formatExamDateCN(value)}`)
    onClose()
  }

  const useEstimate = () => {
    setValue(nextEstimatedExamDate(new Date()))
    setError('')
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="选择初试日期"
      description="倒计时会从今天开始，一天一天地数到这一天。"
      footer={
        <div className="sheet-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            取消
          </button>
          <button type="button" className="button button-primary" onClick={handleSave}>
            保存日期
          </button>
        </div>
      }
    >
      <div className="date-picker-field">
        <label htmlFor="exam-date">
          <CalendarDays size={17} aria-hidden="true" />
          考试日期
        </label>
        <input
          id="exam-date"
          type="date"
          value={value}
          min={todayKey(today)}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
          }}
        />
      </div>

      {selected && !Number.isNaN(selected.getTime()) && diff !== null ? (
        <div className="date-preview" aria-live="polite">
          <span>{formatExamDateCN(value)}</span>
          {diff >= 0 ? (
            <strong>
              还有 <b>{diff}</b> 天
            </strong>
          ) : (
            <strong>这个日期已经过去</strong>
          )}
        </div>
      ) : null}

      <div className="date-hints">
        <p>不知道具体日期？可以先按往年规律估算，之后随时回来修改。</p>
        <button type="button" className="text-button" onClick={useEstimate}>
          使用预计日期
        </button>
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </BottomSheet>
  )
}
