import type { UploadMeta } from '../types'

export const MAX_UPLOAD_BYTES = 80 * 1024 * 1024
export const UPLOAD_ACCEPT = 'application/pdf,image/png,image/jpeg,image/webp,image/gif,text/plain,text/markdown,.pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.markdown'

function extensionOf(name: string) {
  const index = name.lastIndexOf('.')
  return index === -1 ? '' : name.slice(index).toLowerCase()
}

export function detectUploadKind(file: File): UploadMeta['kind'] | null {
  const extension = extensionOf(file.name)
  const type = file.type.toLowerCase()
  if (type === 'application/pdf' || extension === '.pdf') return 'pdf'
  if (type.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(extension)) {
    if (extension === '.heic' || extension === '.heif') return null
    return 'image'
  }
  if (type.startsWith('text/') || ['.txt', '.md', '.markdown'].includes(extension)) return 'text'
  return null
}

export function inferSubject(name: string) {
  if (/数学\s*[（(]?[一1]|数一/.test(name)) return '数学一'
  if (/数学\s*[（(]?[二2]|数二/.test(name)) return '数学二'
  if (/数学\s*[（(]?[三3]|数三/.test(name)) return '数学三'
  if (/英语\s*[（(]?[一1]|英一/.test(name)) return '英语一'
  if (/英语\s*[（(]?[二2]|英二/.test(name)) return '英语二'
  if (/203|日语/.test(name)) return '日语203'
  if (/政治|思想政治/.test(name)) return '政治'
  if (/408|计算机/.test(name)) return '计算机408'
  if (/199|管理类|管综/.test(name)) return '管理类199'
  if (/396|经济类联考|经综/.test(name)) return '经济类396'
  if (/306|西医综合|西综/.test(name)) return '西医综合306'
  if (/307|中医综合|中医/.test(name)) return '中医综合307'
  if (/法硕|法律硕士/.test(name)) {
    if (/非法学/.test(name)) return '法硕（非法学）'
    if (/法学/.test(name)) return '法硕（法学）'
  }
  if (/311|教育学.*311/.test(name)) return '教育学311'
  if (/333/.test(name)) return '教育学333'
  if (/312|心理学/.test(name)) return '心理学312'
  if (/313|历史学/.test(name)) return '历史学313'
  return '我的资料'
}

export function inferYear(name: string) {
  const matches = name.match(/(?:19|20)\d{2}/g)
  if (!matches || matches.length === 0) return null
  const currentYear = new Date().getFullYear()
  const plausible = matches.map(Number).filter((year) => year >= 1980 && year <= currentYear + 1)
  return plausible.length > 0 ? plausible[0] : null
}

export function buildUploadMeta(id: string, file: File): UploadMeta | null {
  const kind = detectUploadKind(file)
  if (!kind) return null
  const mime =
    file.type ||
    (kind === 'pdf'
      ? 'application/pdf'
      : kind === 'text'
        ? 'text/plain'
        : extensionOf(file.name) === '.png'
          ? 'image/png'
          : 'image/jpeg')
  return {
    id,
    name: file.name,
    subject: inferSubject(file.name),
    year: inferYear(file.name),
    kind,
    mime,
    size: file.size,
    createdAt: Date.now(),
  }
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
