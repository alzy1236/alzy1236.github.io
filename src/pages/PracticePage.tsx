import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeRaw from 'rehype-raw'
import { ArrowRight, Check, ChevronLeft, ListChecks, X } from 'lucide-react'
import { SubPageHeader } from '../components/SubPageHeader'
import { getBuiltinPaper } from '../data/papers'
import { hasTextQuestionBank, loadTextQuestions, type TextQuestion } from '../data/practice'
import { useApp } from '../store/AppContext'
import type { PracticePaperInfo } from '../types'

function MarkdownBlock({ children, className }: { children: string; className?: string }) {
  return (
    <div className={`practice-markdown ${className ?? ''}`.trim()}>
      <ReactMarkdown remarkPlugins={[remarkMath, remarkBreaks]} rehypePlugins={[rehypeKatex, rehypeRaw]}>
        {children}
      </ReactMarkdown>
    </div>
  )
}

function normalizeAnswer(value: string) {
  return Array.from(new Set(value.toUpperCase().split(''))).sort().join('')
}

export function PracticePage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { state, markPracticeQuestion, setPracticeQuestionCount, showToast } = useApp()
  const builtin = id ? getBuiltinPaper(id) : null
  const [questions, setQuestions] = useState<TextQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const paper = useMemo<PracticePaperInfo | null>(() => {
    if (!builtin) return null
    return {
      paperId: builtin.id,
      title: builtin.title,
      subject: builtin.subject,
      year: builtin.year,
      source: 'builtin',
    }
  }, [builtin])

  useEffect(() => {
    if (!builtin || !hasTextQuestionBank(builtin)) {
      setLoading(false)
      setError('这套资料暂时没有可逐题作答的文字题库')
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    loadTextQuestions(builtin)
      .then((result) => {
        if (!alive) return
        setQuestions(result)
        if (result.length === 0) {
          setError('这份试卷暂时没有可用的逐题数据')
          return
        }
        const requested = Number(searchParams.get('q'))
        const startIndex = Number.isFinite(requested)
          ? Math.max(0, result.findIndex((question) => question.number === requested))
          : 0
        setIndex(startIndex)
        if (!state.practiceSheets[builtin.id]) {
          setPracticeQuestionCount(
            {
              paperId: builtin.id,
              title: builtin.title,
              subject: builtin.subject,
              year: builtin.year,
              source: 'builtin',
            },
            result.length,
          )
        }
      })
      .catch((reason) => {
        if (alive) setError(reason instanceof Error ? reason.message : '文字题库加载失败')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
    // The bank is loaded once per paper; the sheet only supplies a default count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [builtin])

  useEffect(() => {
    if (!builtin) return
    document.title = `刷题 · ${builtin.title}`
    return () => {
      document.title = '一战上岸'
    }
  }, [builtin])

  const question = questions[index]
  const sheet = builtin ? state.practiceSheets[builtin.id] : undefined
  const existingMark = question && sheet?.marks[String(question.number)]
  const correct = question ? normalizeAnswer(selected) === normalizeAnswer(question.answer) : false
  const multiple = question?.qtype === 'X'

  const goTo = (nextIndex: number) => {
    setIndex(Math.max(0, Math.min(nextIndex, questions.length - 1)))
    setSelected('')
    setSubmitted(false)
  }

  const toggleOption = (letter: string) => {
    if (submitted) return
    if (multiple) {
      setSelected((current) =>
        current.includes(letter)
          ? current.replace(letter, '')
          : `${current}${letter}`.split('').sort().join(''),
      )
    } else {
      setSelected(letter)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!question || !paper) return
    if (!selected) {
      showToast('先选一个答案', 'info')
      return
    }
    markPracticeQuestion(paper, question.number, correct ? 'correct' : 'wrong', questions.length)
    setSubmitted(true)
  }

  if (!builtin || !paper) {
    return (
      <div className="page practice-page">
        <SubPageHeader title="逐题刷题" eyebrow="PRACTICE" subtitle="没有找到这份资料" onBack={() => navigate('/papers')} />
        <div className="empty-card">
          <strong>没有找到这份试卷</strong>
          <p>请回到题库重新选择。</p>
          <button type="button" className="button button-secondary button-small" onClick={() => navigate('/papers')}>
            返回题库
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="page practice-page">
        <SubPageHeader title="逐题刷题" eyebrow="PRACTICE" subtitle={builtin.title} onBack={() => navigate(-1)} />
        <div className="practice-loading">正在加载文字题库…</div>
      </div>
    )
  }

  if (error || !question) {
    return (
      <div className="page practice-page">
        <SubPageHeader title="逐题刷题" eyebrow="PRACTICE" subtitle={builtin.title} onBack={() => navigate(-1)} />
        <div className="empty-card">
          <strong>暂时不能逐题作答</strong>
          <p>{error || '这套资料暂时没有可用的逐题数据。'}</p>
          <button type="button" className="button button-secondary button-small" onClick={() => navigate(`/answer-sheet/${builtin.id}`)}>
            先使用通用答题卡
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page practice-page">
      <SubPageHeader
        title="逐题刷题"
        eyebrow="PRACTICE"
        subtitle={`${paper.subject}${paper.year ? ` · ${paper.year}` : ''}`}
        onBack={() => navigate(`/answer-sheet/${builtin.id}`)}
      />

      <div className="practice-progress-row">
        <span>
          第 {question.number} 题 / 共 {questions.length} 题
        </span>
        <span className="practice-progress-meta">
          {question.qtype === 'X'
            ? '多选题'
            : question.qtype === 'B'
              ? paper.subject === '管理类199'
                ? '条件充分性判断'
                : 'B型题'
              : '单选题'}
          {question.part ? ` · ${question.part}` : ''}
          {question.chapter ? ` · ${question.chapter}` : ''}
        </span>
      </div>

      <form className="practice-card" onSubmit={handleSubmit}>
        <div className="practice-question-head">
          <span className="practice-number">{question.number}</span>
          <span>题目</span>
          {existingMark ? (
            <em className={`practice-existing is-${existingMark}`}>{existingMark === 'correct' ? '上次答对' : '上次答错'}</em>
          ) : null}
        </div>

        <MarkdownBlock>{question.stem}</MarkdownBlock>

        <div className="practice-options" role={multiple ? 'group' : 'radiogroup'} aria-label="选项">
          {Object.entries(question.options).map(([letter, content]) => {
            const active = selected.includes(letter)
            const isCorrectOption = question.answer.toUpperCase().includes(letter)
            return (
              <label
                key={letter}
                className={`practice-option ${active ? 'is-selected' : ''} ${submitted && isCorrectOption ? 'is-answer' : ''}`.trim()}
              >
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name="practice-option"
                  value={letter}
                  checked={active}
                  disabled={submitted}
                  onChange={() => toggleOption(letter)}
                />
                <span className="practice-option-letter">{letter}</span>
                <MarkdownBlock className="practice-option-copy">{content}</MarkdownBlock>
              </label>
            )
          })}
        </div>

        {!submitted ? (
          <button type="submit" className="button button-primary button-full practice-submit">
            提交答案
          </button>
        ) : (
          <div className={`practice-feedback ${correct ? 'is-correct' : 'is-wrong'}`.trim()} role="status">
            <div className="practice-feedback-head">
              {correct ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
              <strong>{correct ? '回答正确' : '回答错误'}</strong>
              <span>
                你的答案：{selected} · 正确答案：{question.answer}
              </span>
            </div>
            {question.analysis ? (
              <div className="practice-analysis">
                <span>解析</span>
                <MarkdownBlock>{question.analysis}</MarkdownBlock>
              </div>
            ) : null}
            <div className="practice-feedback-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setSelected('')
                  setSubmitted(false)
                }}
              >
                重新作答
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  if (index < questions.length - 1) {
                    goTo(index + 1)
                  } else {
                    navigate(`/answer-sheet/${builtin.id}`)
                  }
                }}
              >
                {index < questions.length - 1 ? '下一题' : '查看答题卡'}
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="practice-footer-nav">
        <button
          type="button"
          className="button button-secondary"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
        >
          <ChevronLeft size={17} aria-hidden="true" />
          上一题
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => navigate(`/answer-sheet/${builtin.id}`)}
        >
          <ListChecks size={17} aria-hidden="true" />
          答题卡
        </button>
      </div>
    </div>
  )
}
