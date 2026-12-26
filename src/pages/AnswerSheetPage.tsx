import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, ListChecks, NotebookPen, Play, RotateCcw } from 'lucide-react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { SubPageHeader } from '../components/SubPageHeader'
import { getBuiltinPaper } from '../data/papers'
import { defaultQuestionCount, hasTextQuestionBank } from '../data/practice'
import { useApp } from '../store/AppContext'
import type { PracticePaperInfo } from '../types'

export function AnswerSheetPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { state, markPracticeQuestion, setPracticeQuestionCount, clearPracticeSheet, showToast } = useApp()
  const builtin = id ? getBuiltinPaper(id) : null
  const upload = id ? state.uploads.find((item) => item.id === id) ?? null : null
  const sheet = id ? state.practiceSheets[id] : undefined

  const paper = useMemo<PracticePaperInfo | null>(() => {
    if (builtin) {
      return {
        paperId: builtin.id,
        title: builtin.title,
        subject: builtin.subject,
        year: builtin.year,
        source: 'builtin',
      }
    }
    if (upload) {
      return {
        paperId: upload.id,
        title: upload.name.replace(/\.[^.]+$/, ''),
        subject: upload.subject,
        year: upload.year,
        source: 'upload',
      }
    }
    return null
  }, [builtin, upload])

  const defaultCount = builtin ? defaultQuestionCount(builtin.subjectKey) : 30
  const total = sheet?.questionCount ?? defaultCount
  const [countDraft, setCountDraft] = useState(String(total))
  const [clearOpen, setClearOpen] = useState(false)

  useEffect(() => {
    setCountDraft(String(total))
  }, [total])

  useEffect(() => {
    if (paper) {
      document.title = `答题卡 · ${paper.title}`
      return () => {
        document.title = '一战上岸'
      }
    }
    return undefined
  }, [paper])

  if (!paper) {
    return (
      <div className="page practice-page">
        <SubPageHeader title="答题卡" eyebrow="ANSWER SHEET" subtitle="没有找到这份资料" onBack={() => navigate(-1)} />
        <div className="empty-card">
          <strong>没有找到这份资料</strong>
          <p>它可能已经被删除，返回题库重新选择。</p>
          <button type="button" className="button button-secondary button-small" onClick={() => navigate('/papers')}>
            返回题库
          </button>
        </div>
      </div>
    )
  }

  const marks = sheet?.marks ?? {}
  const correctCount = Object.values(marks).filter((mark) => mark === 'correct').length
  const wrongCount = Object.values(marks).filter((mark) => mark === 'wrong').length
  const answeredCount = correctCount + wrongCount
  const unansweredCount = Math.max(0, total - answeredCount)

  const handleCountSubmit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = Number(countDraft)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 500) {
      showToast('题数需要在 1–500 之间', 'error')
      return
    }
    setPracticeQuestionCount(paper, parsed)
    showToast(`答题卡已设置为 ${parsed} 题`)
  }

  const cycleMark = (number: number) => {
    const current = marks[String(number)]
    const next = current === undefined ? 'correct' : current === 'correct' ? 'wrong' : null
    markPracticeQuestion(paper, number, next, total)
  }

  return (
    <div className="page practice-page answer-sheet-page">
      <SubPageHeader
        title="答题卡"
        eyebrow="ANSWER SHEET"
        subtitle={`${paper.subject}${paper.year ? ` · ${paper.year}` : ''} · ${paper.title}`}
        onBack={() => navigate(-1)}
      />

      <section className="answer-card" aria-label="答题卡">
        <div className="answer-card-head">
          <div>
            <span className="answer-card-kicker">本套题</span>
            <h2>{total} 题</h2>
            <p>{paper.title}</p>
          </div>
          <form className="answer-count-form" onSubmit={handleCountSubmit}>
            <label htmlFor="answer-count">题数</label>
            <div>
              <input
                id="answer-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={500}
                value={countDraft}
                onChange={(event) => setCountDraft(event.target.value)}
              />
              <button type="submit" className="button button-secondary button-small">
                更新
              </button>
            </div>
          </form>
        </div>

        <div className="answer-stats" aria-label="统计">
          <div>
            <span>正确</span>
            <strong>{correctCount}</strong>
          </div>
          <div>
            <span>错误</span>
            <strong>{wrongCount}</strong>
          </div>
          <div>
            <span>未答</span>
            <strong>{unansweredCount}</strong>
          </div>
        </div>

        <div className="answer-legend">
          <span><i className="is-correct" />正确</span>
          <span><i className="is-wrong" />错误</span>
          <span><i />未标记</span>
          <small>点题号循环切换：正确 → 错误 → 清除</small>
        </div>

        <div className="answer-grid" role="group" aria-label="题号">
          {Array.from({ length: total }, (_, index) => {
            const number = index + 1
            const mark = marks[String(number)]
            return (
              <button
                key={number}
                type="button"
                className={`answer-cell ${mark ? `is-${mark}` : ''}`.trim()}
                aria-label={`第 ${number} 题，${mark === 'correct' ? '正确' : mark === 'wrong' ? '错误' : '未标记'}`}
                onClick={() => cycleMark(number)}
              >
                {number}
              </button>
            )
          })}
        </div>

        <div className="answer-actions">
          <button type="button" className="button button-secondary" onClick={() => setClearOpen(true)} disabled={answeredCount === 0}>
            <RotateCcw size={16} strokeWidth={1.9} aria-hidden="true" />
            清空标记
          </button>
          <button type="button" className="button button-secondary" onClick={() => navigate('/wrong-book')}>
            <NotebookPen size={16} strokeWidth={1.9} aria-hidden="true" />
            错题本 {wrongCount > 0 ? `· ${wrongCount}` : ''}
          </button>
        </div>
      </section>

      {builtin && hasTextQuestionBank(builtin) ? (
        <button type="button" className="practice-entry-card" onClick={() => navigate(`/practice/${paper.paperId}`)}>
          <span className="practice-entry-icon" aria-hidden="true">
            <ListChecks size={22} strokeWidth={1.8} />
          </span>
          <span>
            <strong>开始逐题刷题</strong>
            <small>这套题有文字题库，可以直接作答、查看答案与解析</small>
          </span>
          <Play size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
      ) : (
        <div className="practice-entry-card is-muted">
          <span className="practice-entry-icon" aria-hidden="true">
            <ListChecks size={22} strokeWidth={1.8} />
          </span>
          <span>
            <strong>通用答题卡</strong>
            <small>这套资料先用答题卡记录对错；逐题模式目前支持管理类199、西医综合306的文字题库</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.9} aria-hidden="true" />
        </div>
      )}

      <ConfirmDialog
        open={clearOpen}
        title="清空答题卡标记？"
        description="只清除对错标记，题数设置会保留；错题本里对应的题目也会一起移除。"
        confirmLabel="清空标记"
        tone="danger"
        onConfirm={() => {
          clearPracticeSheet(paper.paperId)
          setClearOpen(false)
          showToast('答题卡标记已清空', 'info')
        }}
        onClose={() => setClearOpen(false)}
      />
    </div>
  )
}
