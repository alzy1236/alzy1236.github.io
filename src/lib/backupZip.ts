import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { getFileBlob } from '../store/fileDb'
import type { AppState } from '../types'
import { createStudyBackup, parseStudyBackup, type StudyBackup } from './backup'

const MAX_ZIP_ENTRY = 1_000_000_000

export interface StudyBackupExport {
  blob: Blob
  filename: string
  includedUploads: number
  warnings: string[]
}

export type StudyBackupImport =
  | { ok: true; backup: StudyBackup; files?: Record<string, Blob>; warnings: string[] }
  | { ok: false; error: string }

function isZipBytes(bytes: Uint8Array) {
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b
}

export async function exportStudyBackup(state: AppState): Promise<StudyBackupExport> {
  const included = state.uploads.slice()
  const warnings: string[] = []
  const zipEntries: Zippable = {}
  const kept = []

  for (const upload of included) {
    const blob = await getFileBlob(upload.id)
    if (!blob) {
      warnings.push(`${upload.name}：本机找不到文件，未写入备份`)
      continue
    }
    kept.push(upload)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    zipEntries[`uploads/${upload.id}`] = [bytes, { level: 0 }]
  }

  const backup = createStudyBackup(state, kept)
  if (
    backup.data.lastViewed?.source === 'upload' &&
    !kept.some((upload) => upload.id === backup.data.lastViewed?.paperId)
  ) {
    backup.data.lastViewed = null
  }
  zipEntries['backup.json'] = [strToU8(JSON.stringify(backup, null, 2)), { level: 9 }]

  const zipped = zipSync(zipEntries)
  const date = new Date().toISOString().slice(0, 10)
  return {
    blob: new Blob([zipped], { type: 'application/zip' }),
    filename: `kaoyan-daka-backup-${date}.zip`,
    includedUploads: kept.length,
    warnings,
  }
}

export async function readStudyBackupFile(file: File): Promise<StudyBackupImport> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (isZipBytes(bytes)) {
      if (bytes.length > MAX_ZIP_ENTRY) return { ok: false, error: '备份文件过大' }
      let entries: Record<string, Uint8Array>
      try {
        entries = unzipSync(bytes)
      } catch {
        return { ok: false, error: '无法解压这个备份文件' }
      }
      const manifest = entries['backup.json']
      if (!manifest) return { ok: false, error: '备份中缺少 backup.json' }
      const parsed = parseStudyBackup(strFromU8(manifest))
      if (!parsed.ok) return { ok: false, error: parsed.error }

      const files: Record<string, Blob> = {}
      for (const upload of parsed.backup.data.uploads ?? []) {
        const fileBytes = entries[`uploads/${upload.id}`]
        if (!fileBytes) return { ok: false, error: `备份中缺少文件：${upload.name}` }
        files[upload.id] = new Blob([fileBytes.slice()], { type: upload.mime || 'application/octet-stream' })
      }
      return { ok: true, backup: parsed.backup, files, warnings: [] }
    }

    const parsed = parseStudyBackup(new TextDecoder().decode(bytes))
    if (!parsed.ok) return { ok: false, error: parsed.error }
    if (parsed.backup.version === 2 && (parsed.backup.data.uploads?.length ?? 0) > 0) {
      return { ok: false, error: '这个 JSON 不包含上传文件，请导入完整备份 ZIP' }
    }
    return { ok: true, backup: parsed.backup, warnings: [] }
  } catch {
    return { ok: false, error: '备份文件读取失败' }
  }
}

export async function importStudyBackupZip(file: File) {
  return readStudyBackupFile(file)
}
