import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpenText,
  ChevronDown,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PaperSearchSheet, type PaperSearchValue } from '../components/PaperSearchSheet'
import { UploadEditSheet } from '../components/UploadEditSheet'
import { BUILTIN_PAPERS, SUBJECT_GROUPS } from '../data/papers'
import { subjectInitial } from '../data/subjects'
import { useApp } from '../store/AppContext'
import { formatDateDot } from '../lib/date'
import { MAX_UPLOAD_BYTES, UPLOAD_ACCEPT, formatFileSize } from '../lib/uploads'
import type { BuiltinPaper, UploadMeta } from '../types'

const SUBJECT_ACCENTS: Record<string, string> = {
  '政治': '#E0684A',
  '英语一': '#4F6F92',
  '英语二': '#5B6FA8',
  '数学一': '#4E46A0',
  '数学二': '#8060A7',
  '数学三': '#6B4FA4',
  '日语203': '#A25E75',
  '计算机408': '#3B7C80',
  '管理类199': '#C0915A',
  '经济类396': '#A9773F',
  '西医综合306': '#8C5A44',
  '中医综合307': '#6F7F3D',
  '法硕（法学）': '#9C4F6B',
  '法硕（非法学）': '#8E4F60',
  '教育学311': '#3E7D6F',
  '教育学333': '#4C8A75',
  '心理学312': '#8660A8',
  '历史学313': '#7E5B6B',
}

function paperMatches(paper: BuiltinPaper, query: string, subject: string, year: number | 'all') {
  if (subject !== 'all' && paper.subject !== subject) return false
  if (year !== 'all' && paper.year !== year) return false
  if (!query) return true
  return [paper.title, paper.subject, paper.year ? String(paper.year) : '', paper.description ?? '']
    .join(' ')
    .toLowerCase()
    .includes(query)
}

function uploadMatches(upload: UploadMeta, query: string, subject: string, year: number | 'all') {
  if (subject !== 'all' && subject !== '我的上传' && upload.subject !== subject) return false
  if (year !== 'all' && upload.year !== year) return false
  if (!query) return true
  return [upload.name, upload.subject, upload.year ? String(upload.year) : '', '我的上传']
    .join(' ')
    .toLowerCase()
    .includes(query)
}

export function PapersPage() {
  const { state, importUploads, removeUpload, showToast } = useApp()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const libraryRef = useRef<HTMLElement>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [yearFilter, setYearFilter] = useState<number | 'all'>('all')
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => new Set())
  const [openSubjects, setOpenSubjects] = useState<Set<string>>(() => new Set())
  const [searchOpen, setSearchOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<UploadMeta | null>(null)
  const [editTarget, setEditTarget] = useState<UploadMeta | null>(null)

  const normalizedQuery = query.trim().toLowerCase()
  const hasActiveSearch = Boolean(normalizedQuery) || filter !== 'all' || yearFilter !== 'all'

  const filteredPapers = useMemo(
    () => BUILTIN_PAPERS.filter((paper) => paperMatches(paper, normalizedQuery, filter, yearFilter)),
    [filter, normalizedQuery, yearFilter],
  )
  const filteredUploads = useMemo(
    () => state.uploads.filter((upload) => uploadMatches(upload, normalizedQuery, filter, yearFilter)),
    [filter, normalizedQuery, state.uploads, yearFilter],
  )

  const sections = useMemo(
    () =>
      SUBJECT_GROUPS.map((section) => ({
        ...section,
        groups: section.subjects
          .map((subject) => ({
            subject,
            papers: filteredPapers.filter((paper) => paper.subject === subject),
          }))
          .filter((group) => group.papers.length > 0),
      })).filter((section) => section.groups.length > 0),
    [filteredPapers],
  )

  const filteredCount = filteredPapers.length + filteredUploads.length
  const visibleUploads = hasActiveSearch ? filteredUploads : state.uploads
  const showUploads = !hasActiveSearch || visibleUploads.length > 0
  const activeSummary =
    [filter !== 'all' ? filter : '', yearFilter !== 'all' ? `${yearFilter} 年` : '', query.trim() ? `“${query.trim()}”` : '']
      .filter(Boolean)
      .join(' · ') || '年份、科目或试卷'

  const closeSearchSheet = useCallback(() => setSearchOpen(false), [])

  const clearSearch = () => {
    setQuery('')
    setFilter('all')
    setYearFilter('all')
    setOpenCategories(new Set())
    setOpenSubjects(new Set())
  }

  const toggleCategory = (section: (typeof sections)[number]) => {
    const closing = openCategories.has(section.key)
    setOpenCategories((current) => {
      const next = new Set(current)
      if (closing) next.delete(section.key)
      else next.add(section.key)
      return next
    })
    if (closing) {
      setOpenSubjects((subjects) => {
        const remaining = new Set(subjects)
        for (const subject of section.subjects) remaining.delete(subject)
        return remaining
      })
    }
  }

  const toggleSubject = (subject: string) => {
    setOpenSubjects((current) => {
      const next = new Set(current)
      if (next.has(subject)) next.delete(subject)
      else next.add(subject)
      return next
    })
  }

  const handleSearchApply = (value: PaperSearchValue) => {
    const nextOpen = new Set<string>()
    if (value.subject !== 'all') {
      nextOpen.add(value.subject)
    } else if (value.query || value.year !== 'all') {
      const normalized = value.query.toLowerCase()
      for (const paper of BUILTIN_PAPERS) {
        if (paperMatches(paper, normalized, 'all', value.year)) nextOpen.add(paper.subject)
      }
    }
    const nextCategories = new Set(
      SUBJECT_GROUPS.filter((group) => group.subjects.some((subject) => nextOpen.has(subject))).map((group) => group.key),
    )
    setQuery(value.query)
    setFilter(value.subject)
    setYearFilter(value.year)
    setOpenCategories(nextCategories)
    setOpenSubjects(nextOpen)
    setSearchOpen(false)
    window.setTimeout(() => {
      libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 160)
  }

  const openFilePicker = () => {
    if (uploading) return
    fileInputRef.current?.click()
  }

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return
    setUploading(true)
    try {
      const result = await importUploads(files)
      if (result.added > 0 && result.errors.length === 0) {
        showToast(`已导入 ${result.added} 份资料，随时可以查看`)
      } else if (result.added > 0) {
        showToast(`已导入 ${result.added} 份，${result.errors.length} 份未导入`, 'info')
      } else {
        showToast(result.errors[0] ?? '没有可导入的文件', 'error')
      }
    } catch {
      showToast('导入失败，请稍后再试', 'error')
    } finally {
      setUploading(false)
    }
  }

  const confirmDeleteUpload = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)
    await removeUpload(target.id)
    showToast('已删除这份资料', 'info')
  }

  return (
    <div className="page papers-page">
      <header className="page-topbar papers-topbar">
        <div>
          <span className="eyebrow">PAST PAPERS</span>
          <h1>历年真题</h1>
        </div>
        <button type="button" className="upload-button" onClick={openFilePicker} disabled={uploading}>
          <UploadCloud size={17} strokeWidth={2.1} aria-hidden="true" />
          {uploading ? '导入中…' : '上传文件'}
        </button>
      </header>
      <p className="page-subtitle">公共课与多专业真题，按分类和年份慢慢刷。</p>

      <div className="search-bar-row">
        <button
          type="button"
          className={`search-trigger ${hasActiveSearch ? 'is-active' : ''}`.trim()}
          onClick={() => setSearchOpen(true)}
          aria-label="搜索真题，可按科目、年份筛选"
        >
          <span className="search-trigger-icon" aria-hidden="true">
            <Search size={19} strokeWidth={1.9} />
          </span>
          <span className="search-trigger-copy">
            <small>搜索真题</small>
            <strong>{hasActiveSearch ? activeSummary : '年份、科目或试卷'}</strong>
          </span>
          <span className="search-trigger-filter" aria-hidden="true">
            <SlidersHorizontal size={16} strokeWidth={1.9} />
          </span>
        </button>
        {hasActiveSearch ? (
          <button
            type="button"
            className="search-clear-button"
            onClick={clearSearch}
            aria-label="清除搜索和筛选"
          >
            <X size={15} strokeWidth={2} aria-hidden="true" />
            清除
          </button>
        ) : null}
      </div>

      <section className="library-section" ref={libraryRef} aria-label="真题卷库">
        {hasActiveSearch ? <p className="library-result-summary">找到 {filteredCount} 份资料</p> : null}

        {sections.length === 0 && filteredUploads.length === 0 ? (
          <div className="empty-card">
            <span className="empty-card-icon" aria-hidden="true">
              <Search size={24} strokeWidth={1.7} />
            </span>
            <strong>没有找到这套试卷</strong>
            <p>换一个关键词或年份，也可以重置筛选。</p>
            <button type="button" className="button button-secondary button-small" onClick={clearSearch}>
              清除筛选
            </button>
          </div>
        ) : (
          <div className="subject-paper-groups">
            {sections.map((section) => {
              const isCategoryOpen = openCategories.has(section.key)
              return (
                <section
                  className={`library-category ${isCategoryOpen ? 'is-open' : ''}`.trim()}
                  key={section.key}
                  aria-label={`${section.label}真题`}
                >
                  <button
                    type="button"
                    className="category-toggle"
                    aria-expanded={isCategoryOpen}
                    onClick={() => toggleCategory(section)}
                  >
                    <span className="category-toggle-label">{section.label}</span>
                    <ChevronDown
                      size={17}
                      strokeWidth={1.9}
                      className={isCategoryOpen ? 'is-open' : undefined}
                      aria-hidden="true"
                    />
                  </button>
                  {isCategoryOpen ? (
                    <div className="category-body">
                      {section.groups.map(({ subject, papers }) => {
                        const isOpen = openSubjects.has(subject)
                        const accent = SUBJECT_ACCENTS[subject] ?? '#5E567F'
                        return (
                          <section className="paper-group" key={subject} aria-label={`${subject}真题`}>
                            <button
                              type="button"
                              className={`subject-toggle ${isOpen ? 'is-open' : ''}`.trim()}
                              aria-expanded={isOpen}
                              onClick={() => toggleSubject(subject)}
                            >
                              <span
                                className="subject-toggle-icon"
                                style={{ color: accent, backgroundColor: `${accent}18` }}
                                aria-hidden="true"
                              >
                                {subjectInitial(subject)}
                              </span>
                              <span className="subject-toggle-copy">
                                <strong>{subject}</strong>
                                <small>{papers.length} 份</small>
                              </span>
                              <span className="subject-toggle-action">
                                {isOpen ? '收起' : '展开'}
                                <ChevronDown
                                  size={16}
                                  strokeWidth={1.9}
                                  className={isOpen ? 'is-open' : undefined}
                                  aria-hidden="true"
                                />
                              </span>
                            </button>
                            {isOpen ? (
                              <div className="subject-papers">
                                <div className="paper-grid">
                                  {papers.map((paper) => {
                                    const isLast = state.lastViewed?.paperId === paper.id
                                    return (
                                      <button
                                        type="button"
                                        className="paper-card"
                                        key={paper.id}
                                        onClick={() => navigate(`/reader/${encodeURIComponent(paper.id)}`)}
                                      >
                                        <span className="paper-year">{paper.year}</span>
                                        <span className="paper-copy">
                                          <strong>{paper.title.replace(`${paper.year} 年`, '')}</strong>
                                          <small>
                                            {paper.kind === 'pdf' ? 'PDF' : '文字版'}
                                            {isLast ? ' · 上次看到' : ''}
                                          </small>
                                        </span>
                                        <span className="paper-arrow" aria-hidden="true">
                                          <ChevronRight size={17} strokeWidth={1.9} />
                                        </span>
                                        {isLast ? <span className="paper-last-dot" aria-hidden="true" /> : null}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            ) : null}
                          </section>
                        )
                      })}
                    </div>
                  ) : null}
                </section>
              )
            })}
          </div>
        )}
      </section>

      {showUploads ? (
        <section className="uploads-section" aria-labelledby="uploads-heading">
          <div className="section-heading">
            <h2 id="uploads-heading">我的上传</h2>
            <span className="section-kicker">{visibleUploads.length} 份</span>
          </div>

          {visibleUploads.length === 0 ? (
            <button type="button" className="upload-empty" onClick={openFilePicker} disabled={uploading}>
              <span className="upload-empty-icon" aria-hidden="true">
                <UploadCloud size={24} strokeWidth={1.7} />
              </span>
              <span>
                <strong>把讲义、试卷放到这里</strong>
                <small>支持 PDF / 图片 / TXT / Markdown，单文件不超过 {MAX_UPLOAD_BYTES / 1024 / 1024}MB</small>
              </span>
              <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : (
            <div className="upload-list">
              {visibleUploads.map((upload) => (
                <article className="upload-row" key={upload.id}>
                  <button
                    type="button"
                    className="upload-main"
                    onClick={() => navigate(`/reader/${encodeURIComponent(upload.id)}`)}
                  >
                    <span className={`upload-icon ${upload.kind}`} aria-hidden="true">
                      {upload.kind === 'image' ? <ImageIcon size={20} strokeWidth={1.8} /> : <FileText size={20} strokeWidth={1.8} />}
                    </span>
                    <span className="upload-copy">
                      <strong>{upload.name.replace(/\.[^.]+$/, '')}</strong>
                      <small>
                        {upload.subject}
                        {upload.year ? ` · ${upload.year}` : ''}
                        <i aria-hidden="true" />
                        {formatFileSize(upload.size)}
                        <i aria-hidden="true" />
                        {formatDateDot(new Date(upload.createdAt))}
                      </small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="upload-edit"
                    onClick={() => setEditTarget(upload)}
                    aria-label={`编辑 ${upload.name}`}
                  >
                    <Pencil size={15} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="upload-delete"
                    onClick={() => setDeleteTarget(upload)}
                    aria-label={`删除 ${upload.name}`}
                  >
                    <Trash2 size={16} strokeWidth={1.7} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <details className="source-note">
        <summary>
          <BookOpenText size={16} strokeWidth={1.8} aria-hidden="true" />
          真题来源与使用说明
        </summary>
        <div className="source-note-body">
          <p>
            题库由公开网络与夸克网盘分享的考研真题整理而成，仅用于个人学习。公共课与专业课按分类折叠展示；
            部分年份暂未收齐，可在「我的」中查看补充说明。
          </p>
          <ul>
            <li><a href="https://github.com/TsekaLuk/Kaoyan-Math1-Papers" target="_blank" rel="noreferrer">数学一</a></li>
            <li><a href="https://github.com/TsekaLuk/Kaoyan-Math2-Papers" target="_blank" rel="noreferrer">数学二</a></li>
            <li><a href="https://github.com/TsekaLuk/Kaoyan-English1-Papers" target="_blank" rel="noreferrer">英语一</a></li>
            <li><a href="https://github.com/TsekaLuk/Kaoyan-Politics-Papers" target="_blank" rel="noreferrer">政治</a></li>
            <li><a href="https://github.com/neville-studio/408-exam-paper" target="_blank" rel="noreferrer">计算机408</a></li>
            <li><a href="https://github.com/dollarser/kaoyan-199-guanzong-real-exams" target="_blank" rel="noreferrer">管理类199</a></li>
            <li><a href="https://github.com/cstao6898/kaoyan-306-medical-quiz" target="_blank" rel="noreferrer">西医综合306</a></li>
            <li>
              <a href="https://pan.quark.cn/s/52693608446a" target="_blank" rel="noreferrer">
                夸克网盘 · 2027考研资料合集
              </a>
              （英语二、数学三、日语203、经济类396、法硕、教育学311/333、心理学312、历史学313、中医综合307）
            </li>
          </ul>
          <p className="source-note-muted">
            已导出的资料会保存在本机；删除浏览器数据会清空本机记录和上传内容。
          </p>
        </div>
      </details>

      <input
        ref={fileInputRef}
        type="file"
        accept={UPLOAD_ACCEPT}
        multiple
        hidden
        onChange={handleFiles}
      />

      {searchOpen ? (
        <PaperSearchSheet
          initialQuery={query}
          initialSubject={filter}
          initialYear={yearFilter}
          uploads={state.uploads}
          onClose={closeSearchSheet}
          onApply={handleSearchApply}
        />
      ) : null}

      <UploadEditSheet open={Boolean(editTarget)} upload={editTarget} onClose={() => setEditTarget(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这份资料？"
        description={deleteTarget ? `「${deleteTarget.name}」将从本机移除，删除后无法恢复。` : ''}
        confirmLabel="删除资料"
        tone="danger"
        onConfirm={confirmDeleteUpload}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
