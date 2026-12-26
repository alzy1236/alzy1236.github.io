import { useEffect, useState, type FormEvent } from 'react'
import { BottomSheet } from './BottomSheet'
import { SUBJECT_ORDER } from '../data/papers'
import { useApp } from '../store/AppContext'
import { formatFileSize } from '../lib/uploads'
import type { UploadMeta } from '../types'

interface UploadEditSheetProps {
  open: boolean
  upload: UploadMeta | null
  onClose: () => void
}

const MAX_YEAR = new Date().getFullYear() + 1

export function UploadEditSheet({ open, upload, onClose }: UploadEditSheetProps) {
  const { updateUpload, showToast } = useApp()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('我的资料')
  const [year, setYear] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !upload) return
    setName(upload.name)
    setSubject(upload.subject || '我的资料')
    setYear(upload.year ? String(upload.year) : '')
    setError('')
  }, [open, upload])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!upload) return
    const nextName = name.trim()
    if (!nextName) {
      setError('资料名称不能为空')
      return
    }
    if (Array.from(nextName).length > 120) {
      setError('资料名称最多 120 个字')
      return
    }
    const nextSubject = subject.trim()
    if (!nextSubject) {
      setError('请选择或填写一个科目')
      return
    }
    let nextYear: number | null = null
    if (year.trim()) {
      const parsed = Number(year)
      if (!Number.isInteger(parsed) || parsed < 1980 || parsed > MAX_YEAR) {
        setError(`年份请填 1980–${MAX_YEAR}，或留空`)
        return
      }
      nextYear = parsed
    }
    updateUpload(upload.id, { name: nextName, subject: nextSubject, year: nextYear })
    showToast('资料信息已更新')
    onClose()
  }

  if (!upload) return null

  const subjectOptions = Array.from(new Set([...SUBJECT_ORDER, '我的资料', upload.subject]))

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="编辑资料信息"
      description="文件本身不会改动，只修改显示名称、科目和年份。"
      footer={
        <div className="sheet-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="upload-edit-form" className="button button-primary">
            保存修改
          </button>
        </div>
      }
    >
      <form id="upload-edit-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>资料名称</span>
          <input
            type="text"
            value={name}
            maxLength={120}
            autoFocus
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            placeholder="例如：2025 英语一复习笔记.pdf"
          />
        </label>
        <div className="form-row">
          <label className="form-field">
            <span>科目</span>
            <input
              type="text"
              value={subject}
              list="upload-subject-options"
              maxLength={30}
              onChange={(event) => {
                setSubject(event.target.value)
                setError('')
              }}
              placeholder="例如：英语一"
            />
          </label>
          <label className="form-field">
            <span>年份</span>
            <input
              type="number"
              inputMode="numeric"
              value={year}
              min={1980}
              max={MAX_YEAR}
              onChange={(event) => {
                setYear(event.target.value)
                setError('')
              }}
              placeholder="可留空"
            />
          </label>
        </div>
        <datalist id="upload-subject-options">
          {subjectOptions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
        <p className="settings-note">
          当前文件：{upload.kind.toUpperCase()} · {formatFileSize(upload.size)}
        </p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
      </form>
    </BottomSheet>
  )
}
