import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
let installedDuringSession = false
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

export function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
}

export function isIOS() {
  if (typeof navigator === 'undefined') return false
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export interface PwaInstallState {
  canPrompt: boolean
  installed: boolean
  ios: boolean
}

export function getPwaInstallState(): PwaInstallState {
  return {
    canPrompt: Boolean(deferredPrompt),
    installed: installedDuringSession || isStandalone(),
    ios: isIOS(),
  }
}

export function initPwaInstall() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    installedDuringSession = true
    notify()
  })
}

export function subscribePwaInstall(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable'
  const promptEvent = deferredPrompt
  deferredPrompt = null
  await promptEvent.prompt()
  const result = await promptEvent.userChoice
  notify()
  return result.outcome
}

export function usePwaInstall() {
  const [snapshot, setSnapshot] = useState<PwaInstallState>(() => getPwaInstallState())
  useEffect(() => {
    const update = () => setSnapshot(getPwaInstallState())
    update()
    return subscribePwaInstall(update)
  }, [])
  return snapshot
}
