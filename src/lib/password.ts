import type { PasswordRecord } from '../types'

const ITERATIONS = 210_000
const KEY_LENGTH = 32

function bytesToBase64(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function subtleCrypto() {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('当前环境不支持安全加密，请通过 HTTPS 或 localhost 打开应用')
  }
  return crypto.subtle
}

async function deriveHash(password: string, salt: Uint8Array, iterations: number) {
  const subtle = subtleCrypto()
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    key,
    KEY_LENGTH * 8,
  )
  return new Uint8Array(bits)
}

export async function hashPassword(password: string): Promise<PasswordRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await deriveHash(password, salt, ITERATIONS)
  return {
    salt: bytesToBase64(salt),
    hash: bytesToBase64(hash),
    iterations: ITERATIONS,
    updatedAt: Date.now(),
  }
}

export async function verifyPassword(password: string, record: PasswordRecord) {
  const salt = base64ToBytes(record.salt)
  const expected = base64ToBytes(record.hash)
  const actual = await deriveHash(password, salt, record.iterations)
  if (actual.length !== expected.length) return false
  let difference = 0
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual[index] ^ expected[index]
  }
  return difference === 0
}

export function validatePassword(password: string) {
  if (password.length < 6) return '密码至少需要 6 位'
  if (password.length > 32) return '密码最多 32 位'
  return null
}
