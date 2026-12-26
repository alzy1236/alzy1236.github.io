import { createStudyBackup, parseStudyBackup, type StudyBackup } from './backup'
import type { AppState } from '../types'

const CONFIG_KEY = 'kaoyan-daka.gist.v1'
const FILE_NAME = 'kaoyan-daka-sync.json'
const API = 'https://api.github.com'

export interface GistSyncConfig {
  token: string
  gistId: string
  lastSyncAt: number | null
}

interface GithubFile {
  content?: string
  truncated?: boolean
  raw_url?: string
}

interface GithubGist {
  id?: string
  updated_at?: string
  files?: Record<string, GithubFile>
}

export interface GistUploadResult {
  config: GistSyncConfig
  createdAt: number
}

export interface GistDownloadResult {
  backup: StudyBackup
  updatedAt: string
}

function headers(token: string) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function cleanConfig(value: unknown): GistSyncConfig {
  if (!value || typeof value !== 'object') return { token: '', gistId: '', lastSyncAt: null }
  const record = value as Record<string, unknown>
  return {
    token: typeof record.token === 'string' ? record.token : '',
    gistId: typeof record.gistId === 'string' ? record.gistId : '',
    lastSyncAt: typeof record.lastSyncAt === 'number' ? record.lastSyncAt : null,
  }
}

export function loadGistConfig(): GistSyncConfig {
  if (typeof window === 'undefined') return { token: '', gistId: '', lastSyncAt: null }
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY)
    return raw ? cleanConfig(JSON.parse(raw)) : { token: '', gistId: '', lastSyncAt: null }
  } catch {
    return { token: '', gistId: '', lastSyncAt: null }
  }
}

export function saveGistConfig(config: GistSyncConfig) {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
  } catch {
    // The UI can still use the token until refresh; there is no safe fallback for localStorage.
  }
}

function syncPayload(state: AppState) {
  const backup = createStudyBackup(state, [])
  delete backup.data.uploads
  delete backup.data.lockOnOpen
  delete backup.data.lastViewed
  return backup
}

async function readErrorMessage(response: Response) {
  try {
    const data = (await response.json()) as { message?: string }
    if (data.message) return data.message
  } catch {
    // Fall through to the status-based message.
  }
  if (response.status === 401) return 'GitHub Token 无效'
  if (response.status === 403) return 'GitHub 拒绝访问，请检查 Token 权限或频率限制'
  if (response.status === 404) return '找不到这个 Gist，请检查 Gist ID'
  return `GitHub 请求失败（${response.status}）`
}

export async function uploadGistSync(state: AppState, config: GistSyncConfig): Promise<GistUploadResult> {
  const token = config.token.trim()
  const gistId = config.gistId.trim()
  if (!token) throw new Error('请先填写 GitHub Token')
  const content = JSON.stringify(syncPayload(state))
  const body = JSON.stringify({
    description: '一战上岸 · 学习数据同步',
    public: false,
    files: {
      [FILE_NAME]: { content },
    },
  })
  const url = gistId ? `${API}/gists/${encodeURIComponent(gistId)}` : `${API}/gists`
  const response = await fetch(url, {
    method: gistId ? 'PATCH' : 'POST',
    headers: headers(token),
    body,
  })
  if (!response.ok) throw new Error(await readErrorMessage(response))
  const data = (await response.json()) as GithubGist
  const nextId = data.id ?? gistId
  if (!nextId) throw new Error('GitHub 没有返回 Gist ID')
  const now = Date.now()
  const nextConfig = { ...config, token, gistId: nextId, lastSyncAt: now }
  saveGistConfig(nextConfig)
  return { config: nextConfig, createdAt: now }
}

export async function downloadGistSync(config: GistSyncConfig): Promise<GistDownloadResult> {
  const token = config.token.trim()
  const gistId = config.gistId.trim()
  if (!token) throw new Error('请先填写 GitHub Token')
  if (!gistId) throw new Error('还没有 Gist，先在另一台设备上传一次')
  const response = await fetch(`${API}/gists/${encodeURIComponent(gistId)}`, {
    headers: headers(token),
  })
  if (!response.ok) throw new Error(await readErrorMessage(response))
  const data = (await response.json()) as GithubGist
  const files = data.files ?? {}
  const file = files[FILE_NAME] ?? Object.values(files)[0]
  if (!file) throw new Error('Gist 里没有找到同步文件')
  let content = file.content ?? ''
  if (file.truncated && file.raw_url) {
    const rawResponse = await fetch(file.raw_url, { headers: { Authorization: `Bearer ${token}` } })
    if (!rawResponse.ok) throw new Error('同步文件过大，且无法读取完整内容')
    content = await rawResponse.text()
  }
  if (!content) throw new Error('Gist 同步文件是空的')
  const parsed = parseStudyBackup(content)
  if (!parsed.ok) throw new Error(parsed.error)
  return { backup: parsed.backup, updatedAt: data.updated_at ?? '' }
}
