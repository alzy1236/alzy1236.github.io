import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeRaw from 'rehype-raw'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  ArrowLeft,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileQuestion,
  KeyRound,
  ListChecks,
  LoaderCircle,
  Minus,
  Play,
  Plus,
  UploadCloud,
} from 'lucide-react'
import { getBuiltinPaper } from '../data/papers'
import { hasTextQuestionBank } from '../data/practice'
import { getFileBlob } from '../store/fileDb'
import { useApp } from '../store/AppContext'
import type { UploadMeta } from '../types'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface ViewBase {
  paperId: string
  source: 'builtin' | 'upload'
  title: string
  subject: string
  year: number | null
}

interface ReaderViewProps {
  view: ViewBase
}

interface PdfViewProps extends ReaderViewProps {
  url?: string
  blobId?: string
  initialPage: number
  sourceUrl?: string
}

export function ReaderPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { state } = useApp()
  const builtin = id ? getBuiltinPaper(id) : null
  const upload = id ? state.uploads.find((item) => item.id === id) ?? null : null
  const pageParam = Number(searchParams.get('page'))

  const view = useMemo<ViewBase | null>(() => {
    if (builtin) {
      return {
        paperId: builtin.id,
        source: 'builtin',
        title: builtin.title,
        subject: builtin.subject,
        year: builtin.year,
      }
    }
    if (upload) {
      return {
        paperId: upload.id,
        source: 'upload',
        title: upload.name.replace(/\.[^.]+$/, ''),
        subject: upload.subject,
        year: upload.year,
      }
    }
    return null
  }, [builtin, upload])

  useEffect(() => {
    if (!view) return
    const previous = document.title
    document.title = `${view.title} · 一战上岸`
    return () => {
      document.title = previous
    }
  }, [view])

  if (!view || !id) {
    return (
      <div className="reader-page reader-missing">
        <button type="button" className="button button-secondary" onClick={() => navigate('/papers')}>
          <ArrowLeft size={17} aria-hidden="true" />
          返回真题
        </button>
        <FileQuestion size={38} strokeWidth={1.6} aria-hidden="true" />
        <h1>没有找到这份资料</h1>
        <p>它可能已经被删除，或者浏览器数据被清理了。</p>
      </div>
    )
  }

  const savedPosition = state.lastViewed?.paperId === id ? state.lastViewed : null
  const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : (savedPosition?.page ?? 1)
  const canGoBack = window.history.length > 1

  const handleBack = () => {
    if (canGoBack) navigate(-1)
    else navigate('/papers')
  }

  return (
    <div className="reader-page">
      <header className="reader-header">
        <button type="button" className="reader-back" onClick={handleBack} aria-label="返回">
          <ArrowLeft size={21} strokeWidth={2} />
        </button>
        <div className="reader-heading">
          <span className="reader-meta">
            {view.subject}
            {view.year ? ` · ${view.year}` : ''}
            {builtin ? ` · ${builtin.kind === 'pdf' ? 'PDF' : '文字版'}` : ' · 我的资料'}
          </span>
          <h1>{view.title}</h1>
        </div>
        <div className="reader-tools">
          {builtin?.answerPaperId ? (
            <button
              type="button"
              className="reader-tool"
              onClick={() => navigate(`/reader/${builtin.answerPaperId}`)}
              aria-label="查看答案"
              title="查看答案"
            >
              <KeyRound size={18} strokeWidth={1.9} aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            className="reader-tool"
            onClick={() => navigate(`/answer-sheet/${view.paperId}`)}
            aria-label="打开答题卡"
            title="答题卡"
          >
            <ListChecks size={18} strokeWidth={1.9} aria-hidden="true" />
          </button>
          {builtin && hasTextQuestionBank(builtin) ? (
            <button
              type="button"
              className="reader-tool"
              onClick={() => navigate(`/practice/${view.paperId}`)}
              aria-label="开始逐题刷题"
              title="逐题刷题"
            >
              <Play size={18} strokeWidth={1.9} aria-hidden="true" />
            </button>
          ) : null}
          {builtin ? (
            <a
              className="reader-source-link"
              href={builtin.sourceUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="查看试卷来源"
              title="查看试卷来源"
            >
              <ExternalLink size={18} strokeWidth={1.9} aria-hidden="true" />
            </a>
          ) : (
            <span className="reader-source-link is-muted" aria-hidden="true">
              <UploadCloud size={18} strokeWidth={1.9} />
            </span>
          )}
        </div>
      </header>

      {builtin?.answerPaperId ? (
        <div className="reader-answer-banner">
          <KeyRound size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>这份试卷有参考答案</span>
          <button type="button" onClick={() => navigate(`/reader/${builtin.answerPaperId}`)}>
            查看答案
          </button>
        </div>
      ) : null}

      {builtin?.kind === 'markdown' && builtin.file ? (
        <MarkdownReader
          key={builtin.id}
          view={view}
          contentUrl={builtin.file}
          source={builtin.source}
          sourceUrl={builtin.sourceUrl}
        />
      ) : null}

      {builtin?.kind === 'pdf' && builtin.file ? (
        <PdfReader
          key={builtin.id}
          view={view}
          url={builtin.file}
          initialPage={initialPage}
          sourceUrl={builtin.sourceUrl}
        />
      ) : null}

      {upload?.kind === 'pdf' ? (
        <PdfReader key={upload.id} view={view} blobId={upload.id} initialPage={initialPage} />
      ) : null}

      {upload?.kind === 'image' || upload?.kind === 'text' ? (
        <BlobReader key={upload.id} view={view} upload={upload} />
      ) : null}
    </div>
  )
}

function MarkdownReader({
  view,
  contentUrl,
  source,
  sourceUrl,
}: ReaderViewProps & { contentUrl: string; source: string; sourceUrl: string }) {
  const { state, recordLastViewed } = useApp()
  const [markdown, setMarkdown] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const initialRatioRef = useRef(
    state.lastViewed?.paperId === view.paperId ? (state.lastViewed.scrollRatio ?? 0) : 0,
  )
  const ratioRef = useRef(0)
  const body = useMemo(() => markdown.replace(/^#\s+.*(?:\r?\n)+/, ''), [markdown])

  useEffect(() => {
    let active = true
    fetch(contentUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`http-${response.status}`)
        return response.text()
      })
      .then((text) => {
        if (!active) return
        setMarkdown(text)
        setLoading(false)
      })
      .catch((loadError) => {
        if (!active) return
        console.error(loadError)
        setError('这份试卷暂时无法打开，请检查网络后再试。')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [contentUrl])

  useEffect(() => {
    if (!markdown) return
    const initialRatio = initialRatioRef.current
    ratioRef.current = initialRatio
    recordLastViewed({ ...view, page: 1, scrollRatio: initialRatio })
    window.scrollTo(0, 0)
    const restoreTimer = window.setTimeout(() => {
      if (initialRatio > 0.01) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        if (maxScroll > 0) window.scrollTo(0, maxScroll * initialRatio)
      }
    }, 180)

    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      ratioRef.current = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.clearTimeout(restoreTimer)
      window.removeEventListener('scroll', onScroll)
      recordLastViewed({ ...view, page: 1, scrollRatio: ratioRef.current })
    }
  }, [markdown, recordLastViewed, view])

  if (loading) {
    return (
      <div className="reader-loading">
        <LoaderCircle size={26} className="spinner" aria-hidden="true" />
        正在打开试卷…
      </div>
    )
  }

  if (error) {
    return (
      <div className="reader-error reader-error-page">
        <FileQuestion size={32} strokeWidth={1.6} aria-hidden="true" />
        <strong>{error}</strong>
        <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-button">
          尝试查看原始来源
        </a>
      </div>
    )
  }

  return (
    <article className="markdown-reader">
      <div className="markdown-sheet">
        <div className="markdown-body">
          <ReactMarkdown
            remarkPlugins={[remarkMath, remarkBreaks]}
            rehypePlugins={[rehypeKatex, rehypeRaw]}
          >
            {body}
          </ReactMarkdown>
        </div>
      </div>
      <footer className="reader-provenance">
        <BookOpenText size={16} strokeWidth={1.7} aria-hidden="true" />
        <div>
          <span>试题来源</span>
          <a href={sourceUrl} target="_blank" rel="noreferrer">
            {source}
            <ExternalLink size={13} aria-hidden="true" />
          </a>
          <p>公开整理版，仅作个人学习使用。如发现年份或文字有误，请以官方原卷为准。</p>
        </div>
      </footer>
    </article>
  )
}

function PdfReader({ view, url, blobId, initialPage, sourceUrl }: PdfViewProps) {
  const { recordLastViewed } = useApp()
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(() => Math.max(1, Math.floor(initialPage)))
  const [zoom, setZoom] = useState(1)
  const [loading, setLoading] = useState(true)
  const [rendering, setRendering] = useState(false)
  const [error, setError] = useState('')
  const [availableWidth, setAvailableWidth] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        let data: Uint8Array
        if (blobId) {
          const blob = await getFileBlob(blobId)
          if (!blob) throw new Error('missing-file')
          data = new Uint8Array(await blob.arrayBuffer())
        } else if (url) {
          const response = await fetch(url)
          if (!response.ok) throw new Error(`http-${response.status}`)
          data = new Uint8Array(await response.arrayBuffer())
        } else {
          throw new Error('missing-source')
        }
        loadingTask = pdfjsLib.getDocument({ data })
        const documentProxy = await loadingTask.promise
        if (cancelled) {
          void loadingTask.destroy()
          return
        }
        setPdfDoc(documentProxy)
        setTotalPages(documentProxy.numPages)
        setPage((current) => Math.min(Math.max(1, current), documentProxy.numPages))
      } catch (loadError) {
        if (!cancelled) {
          console.error(loadError)
          setError('这份试卷暂时无法打开，请检查网络或重新上传。')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
      if (loadingTask) void loadingTask.destroy()
    }
  }, [blobId, url])

  useEffect(() => {
    if (!pdfDoc) return
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const style = window.getComputedStyle(stage)
      const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      setAvailableWidth(Math.max(240, stage.clientWidth - horizontalPadding))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [pdfDoc])

  useEffect(() => {
    if (loading || !pdfDoc || !canvasRef.current || availableWidth === 0) return
    let cancelled = false
    let renderTask: pdfjsLib.RenderTask | null = null

    const render = async () => {
      setRendering(true)
      try {
        const pdfPage = await pdfDoc.getPage(page)
        if (cancelled || !canvasRef.current) return
        const baseViewport = pdfPage.getViewport({ scale: 1 })
        const fitScale = availableWidth / baseViewport.width
        const outputScale = Math.min(window.devicePixelRatio || 1, 2)
        const viewport = pdfPage.getViewport({ scale: fitScale * zoom * outputScale })
        const canvas = canvasRef.current
        canvas.width = Math.max(1, Math.floor(viewport.width))
        canvas.height = Math.max(1, Math.floor(viewport.height))
        canvas.style.width = `${Math.floor(viewport.width / outputScale)}px`
        canvas.style.height = `${Math.floor(viewport.height / outputScale)}px`
        renderTask = pdfPage.render({ canvas, viewport })
        await renderTask.promise
      } catch (renderError) {
        const name = (renderError as { name?: string } | null)?.name
        if (!cancelled && name !== 'RenderingCancelledException') {
          console.error(renderError)
          setError('这一页渲染失败了，试试切换页码。')
        }
      } finally {
        if (!cancelled) setRendering(false)
      }
    }

    void render()
    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [availableWidth, loading, page, pdfDoc, zoom])

  useEffect(() => {
    if (!pdfDoc) return
    recordLastViewed({ ...view, page })
  }, [page, pdfDoc, recordLastViewed, view])

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages || 1)
    setPage(clamped)
    window.scrollTo(0, 0)
  }

  const zoomOut = () => setZoom((current) => Math.max(0.7, Math.round((current - 0.15) * 100) / 100))
  const zoomIn = () => setZoom((current) => Math.min(2.2, Math.round((current + 0.15) * 100) / 100))

  return (
    <div className="pdf-reader">
      <div className="pdf-stage" ref={stageRef}>
        {loading ? (
          <div className="reader-loading">
            <LoaderCircle size={26} className="spinner" aria-hidden="true" />
            正在打开试卷…
          </div>
        ) : null}
        {error ? (
          <div className="reader-error">
            <FileQuestion size={32} strokeWidth={1.6} aria-hidden="true" />
            <strong>{error}</strong>
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-button">
                尝试查看原始来源
              </a>
            ) : null}
          </div>
        ) : null}
        {!loading && !error ? (
          <div className="pdf-scroll">
            <div className={`pdf-canvas-wrap ${rendering ? 'is-rendering' : ''}`.trim()}>
              <canvas ref={canvasRef} aria-label={`${view.title} 第 ${page} 页`} />
              {rendering ? (
                <span className="pdf-rendering-indicator" aria-hidden="true">
                  <LoaderCircle size={20} className="spinner" />
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {!loading && !error ? (
        <>
          <div className="pdf-zoom-controls" role="group" aria-label="缩放试卷">
            <button type="button" className="icon-button" onClick={zoomOut} disabled={zoom <= 0.71} aria-label="缩小">
              <Minus size={17} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" className="icon-button" onClick={zoomIn} disabled={zoom >= 2.19} aria-label="放大">
              <Plus size={17} />
            </button>
          </div>

          <nav className="pdf-page-bar" aria-label="翻页">
            <button
              type="button"
              className="pdf-page-button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft size={19} aria-hidden="true" />
              上一页
            </button>
            <span className="pdf-page-count">
              <strong>{page}</strong>
              <em>/</em>
              {totalPages}
            </span>
            <button
              type="button"
              className="pdf-page-button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages}
            >
              下一页
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </nav>
        </>
      ) : null}
    </div>
  )
}

function BlobReader({ view, upload }: ReaderViewProps & { upload: UploadMeta }) {
  const { recordLastViewed } = useApp()
  const [imageUrl, setImageUrl] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    const load = async () => {
      try {
        const blob = await getFileBlob(upload.id)
        if (!blob) throw new Error('missing-file')
        if (upload.kind === 'image') {
          objectUrl = URL.createObjectURL(blob)
          if (active) setImageUrl(objectUrl)
        } else {
          const value = await blob.text()
          if (active) setText(value)
        }
      } catch {
        if (active) setError('这份资料暂时无法打开，请重新上传。')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [upload.id, upload.kind])

  useEffect(() => {
    recordLastViewed({ ...view, page: 1 })
  }, [recordLastViewed, view])

  if (error) {
    return (
      <div className="reader-error reader-error-page">
        <FileQuestion size={34} strokeWidth={1.6} aria-hidden="true" />
        <strong>{error}</strong>
      </div>
    )
  }

  return (
    <div className="blob-reader">
      {upload.kind === 'image' ? (
        imageUrl ? (
          <img className="reader-image" src={imageUrl} alt={view.title} />
        ) : (
          <div className="reader-loading">
            <LoaderCircle size={26} className="spinner" aria-hidden="true" />
            正在打开图片…
          </div>
        )
      ) : loading ? (
        <div className="reader-loading">
          <LoaderCircle size={26} className="spinner" aria-hidden="true" />
          正在打开资料…
        </div>
      ) : (
        <article className="text-reader">
          <pre>{text}</pre>
        </article>
      )}
    </div>
  )
}
