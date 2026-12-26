import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ma-shan-zheng/chinese-simplified-400.css'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.tsx'
import { initPwaInstall } from './pwaInstall'

initPwaInstall()

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // The app still works online when service workers are unavailable.
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
