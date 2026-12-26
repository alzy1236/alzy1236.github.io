import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, NotebookPen, Play, Trash2 } from 'lucide-react'
import { SubPageHeader } from '../components/SubPageHeader'
import { getBuiltinPaper } from '../data/papers'
import { hasTextQuestionBank } from '../data/practice'
import { useApp } from '../store/AppContext'
import type { PracticePaperInfo } from '../types'

export function WrongBookPage() {
  const { state, markPracticeQuestion, showToast } = useApp()
  const navigate = useNavigate()

  const entries = useMemo(() => {
    return Object.values(state.practiceSheets)
      .flatMap((sheet) =>
        Object.entries(sheet.marks)
          .filter(([, mark]) => mark === 'wrong')
          .map(([number]) => ({ sheet, number: Number(number) })),
      )
      .sort((left, right) => {
        if (left.sheet.subject !== right.sheet.subject) {
          return left.sheet.subject.localeCompare(right.sheet.subject, 'zh-CN')
        }
        if ((left.sheet.year ?? 0) !== (right.sheet.year ?? 0)) {
          return (right.sheet.year ?? 0) - (left.sheet.year ?? 0)
        }
        return left.number - right.number
      })
  }, [state.practiceSheets])

  const removeEntry = (entry: (typeof entries)[number]) => {
    const paper: PracticePaperInfo = {
      paperId: entry.sheet.paperId,
      title: entry.sheet.title,
      subject: entry.sheet.subject,
      year: entry.sheet.year,
      source: entry.sheet.source,
    }
    markPracticeQuestion(paper, entry.number, null, entry.sheet.questionCount)
    showToast('已移出错题本', 'info')
  }

  return (
    <div className="page practice-page wrong-book-page">
      <SubPageHeader
        title="错题本"
        eyebrow="WRONG ANSWERS"
        subtitle={entries.length > 0 ? `还有 ${entries.length} 道题需要再看一遍` : '把做错的题留在这里'}
        onBack={() => navigate(-1)}
      />

      {entries.length === 0 ? (
        <div className="empty-card">
          <span className="empty-card-icon" aria-hidden="true">
            <NotebookPen size={24} strokeWidth={1.7} />
          </span>
          <strong>错题本还是空的</strong>
          <p>在答题卡或逐题刷题里把题目标成「错误」后，会自动收进这里。</p>
          <button type="button" className="button button-secondary button-small" onClick={() => navigate('/papers')}>
            去题库看看
          </button>
        </div>
      ) : (
        <>
          <p className="wrong-book-tip">在答题卡里把标记改成「正确」或清除，题目会从错题本移出。</p>
          <div className="wrong-book-list">
            {entries.map((entry) => {
              const builtin = getBuiltinPaper(entry.sheet.paperId)
              const canPractice = Boolean(builtin && hasTextQuestionBank(builtin))
              return (
                <article className="wrong-book-row" key={`${entry.sheet.paperId}-${entry.number}`}>
                  <div className="wrong-book-number">{entry.number}</div>
                  <div className="wrong-book-copy">
                    <span>{entry.sheet.subject}{entry.sheet.year ? ` · ${entry.sheet.year}` : ''}</span>
                    <strong>{entry.sheet.title}</strong>
                    <small>第 {entry.number} 题</small>
                  </div>
                  <div className="wrong-book-actions">
                    {canPractice ? (
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => navigate(`/practice/${entry.sheet.paperId}?q=${entry.number}`)}
                      >
                        <Play size={14} aria-hidden="true" />
                        看解析
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => navigate(`/answer-sheet/${entry.sheet.paperId}`)}
                      >
                        <ChevronRight size={14} aria-hidden="true" />
                        答题卡
                      </button>
                    )}
                    <button
                      type="button"
                      className="wrong-book-remove"
                      onClick={() => removeEntry(entry)}
                      aria-label={`把第 ${entry.number} 题移出错题本`}
                    >
                      <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
