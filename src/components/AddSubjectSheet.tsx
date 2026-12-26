import { useEffect, useState, type FormEvent } from 'react'
import { FolderPlus } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { useApp } from '../store/AppContext'

interface AddSubjectSheetProps {
  open: boolean
  onClose: () => void
}

export function AddSubjectSheet({ open, onClose }: AddSubjectSheetProps) {
  const { addSubject, showToast } = useApp()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setName('')
      setError('')
    }
  }, [open])

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault()
    const result = addSubject(name)
    if (!result.ok) {
      setError(result.error)
      return
    }
    showToast(`已添加「${result.subject.name}」`)
    onClose()
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="添加科目"
      description="新科目会出现在打卡页，随时可以开始专注。"
      footer={
        <div className="sheet-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="add-subject-form" className="button button-primary">
            保存科目
          </button>
        </div>
      }
    >
      <form id="add-subject-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>科目名称</span>
          <div className="input-with-icon">
            <FolderPlus size={18} aria-hidden="true" />
            <input
              type="text"
              value={name}
              autoFocus
              maxLength={16}
              placeholder="例如：政治、英语、数学"
              onChange={(event) => {
                setName(event.target.value)
                setError('')
              }}
              aria-invalid={Boolean(error)}
            />
          </div>
        </label>
        <div className="subject-suggestions">
          {['政治', '英语', '数学', '专业课'].map((suggestion) => (
            <button key={suggestion} type="button" className="suggestion-chip" onClick={() => setName(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
      </form>
    </BottomSheet>
  )
}
