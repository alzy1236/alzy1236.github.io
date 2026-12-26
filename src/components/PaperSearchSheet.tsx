import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { BUILTIN_PAPERS, SUBJECT_GROUPS, countPapersBySubject } from '../data/papers'
import type { UploadMeta } from '../types'

export interface PaperSearchValue {
  query: string
  subject: string
  year: number | 'all'
}

interface PaperSearchSheetProps {
  initialQuery: string
  initialSubject: string
  initialYear: number | 'all'
  uploads: UploadMeta[]
  onClose: () => void
  onApply: (value: PaperSearchValue) => void
}

export function PaperSearchSheet({
  initialQuery,
  initialSubject,
  initialYear,
  uploads,
  onClose,
  onApply,
}: PaperSearchSheetProps) {
  const [query, setQuery] = useState(initialQuery)
  const [subject, setSubject] = useState(initialSubject)
  const [year, setYear] = useState<number | 'all'>(initialYear)

  const years = useMemo(() => {
    const builtinPool =
      subject === 'all'
        ? BUILTIN_PAPERS
        : subject === '我的上传'
          ? []
          : BUILTIN_PAPERS.filter((paper) => paper.subject === subject)
    const uploadPool =
      subject === 'all' || subject === '我的上传'
        ? uploads
        : uploads.filter((upload) => upload.subject === subject)
    const pool = [
      ...builtinPool.map((paper) => paper.year),
      ...uploadPool.map((upload) => upload.year).filter((year): year is number => year !== null),
    ]
    return Array.from(new Set(pool)).sort((left, right) => right - left)
  }, [subject, uploads])

  const selectSubject = (value: string) => {
    setSubject(value)
    if (value !== 'all' && year !== 'all') {
      const stillAvailable =
        value === '我的上传'
          ? uploads.some((upload) => upload.year === year)
          : BUILTIN_PAPERS.some((paper) => paper.subject === value && paper.year === year) ||
            uploads.some((upload) => upload.subject === value && upload.year === year)
      if (!stillAvailable) setYear('all')
    }
  }

  const submit = () => {
    onApply({ query: query.trim(), subject, year })
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      className="paper-search-sheet"
      title="搜索真题"
      description="按科目和年份组合筛选，也可以搜索试卷或上传资料名称。"
      footer={
        <div className="sheet-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              setQuery('')
              setSubject('all')
              setYear('all')
            }}
          >
            重置
          </button>
          <button type="button" className="button button-primary" onClick={submit}>
            <Search size={17} strokeWidth={2} aria-hidden="true" />
            搜索真题
          </button>
        </div>
      }
    >
      <div className="paper-search-form">
        <label className="field-label" htmlFor="paper-search-keyword">
          关键词
        </label>
        <div className="search-box paper-search-input">
          <Search size={18} strokeWidth={1.9} aria-hidden="true" />
          <input
            id="paper-search-keyword"
            type="search"
            placeholder="试卷名称、科目或年份"
            value={query}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submit()
              }
            }}
          />
          {query ? (
            <button type="button" className="search-clear" onClick={() => setQuery('')}>
              清空
            </button>
          ) : null}
        </div>

        <div className="filter-panel paper-search-filters">
          <div className="filter-group">
            <span className="filter-group-label">科目</span>
            <div className="search-subject-groups">
              <div className="filter-chips" role="group" aria-label="按科目筛选">
                <button
                  type="button"
                  className={`filter-chip ${subject === 'all' ? 'is-active' : ''}`.trim()}
                  aria-pressed={subject === 'all'}
                  onClick={() => selectSubject('all')}
                >
                  全部科目
                  <small>{BUILTIN_PAPERS.length + uploads.length}</small>
                </button>
                <button
                  type="button"
                  className={`filter-chip ${subject === '我的上传' ? 'is-active' : ''}`.trim()}
                  aria-pressed={subject === '我的上传'}
                  onClick={() => selectSubject('我的上传')}
                >
                  我的上传
                  <small>{uploads.length}</small>
                </button>
              </div>
              {SUBJECT_GROUPS.map((group) => (
                <div className="search-subject-group" key={group.key}>
                  <span className="search-subject-group-label">{group.label}</span>
                  <div className="filter-chips" role="group" aria-label={`按${group.label}科目筛选`}>
                    {group.subjects.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`filter-chip ${subject === item ? 'is-active' : ''}`.trim()}
                        aria-pressed={subject === item}
                        onClick={() => selectSubject(item)}
                      >
                        {item}
                        <small>{countPapersBySubject(item)}</small>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-group-label">年份</span>
            <div className="filter-chips" role="group" aria-label="按年份筛选">
              <button
                type="button"
                className={`filter-chip ${year === 'all' ? 'is-active' : ''}`.trim()}
                aria-pressed={year === 'all'}
                onClick={() => setYear('all')}
              >
                全部年份
              </button>
              {years.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`filter-chip paper-search-year ${year === item ? 'is-active' : ''}`.trim()}
                  aria-pressed={year === item}
                  onClick={() => setYear(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
