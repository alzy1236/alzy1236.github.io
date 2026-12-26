import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { FocusTimer } from './components/FocusTimer'
import { LockScreen } from './components/LockScreen'
import { ToastViewport } from './components/ToastViewport'
import { AnswerSheetPage } from './pages/AnswerSheetPage'
import { CalendarPage } from './pages/CalendarPage'
import { CheckInPage } from './pages/CheckInPage'
import { HomePage } from './pages/HomePage'
import { MinePage } from './pages/MinePage'
import { PapersPage } from './pages/PapersPage'
import { SettingsPage } from './pages/SettingsPage'
import { WrongBookPage } from './pages/WrongBookPage'
import { AppProvider, useApp } from './store/AppContext'

const ReaderPage = lazy(() => import('./pages/ReaderPage').then((module) => ({ default: module.ReaderPage })))
const PracticePage = lazy(() => import('./pages/PracticePage').then((module) => ({ default: module.PracticePage })))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function MainLayout() {
  return (
    <div className="app-frame" id="app-frame">
      <div className="app-content">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  )
}

function AppGate() {
  const { locked } = useApp()
  if (locked) return <LockScreen />
  return (
    <HashRouter>
      <ScrollToTop />
      <div id="app-root">
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/checkin" element={<CheckInPage />} />
            <Route path="/papers" element={<PapersPage />} />
            <Route path="/mine" element={<MinePage />} />
          </Route>
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/answer-sheet/:id" element={<AnswerSheetPage />} />
          <Route
            path="/practice/:id"
            element={
              <Suspense fallback={<div className="page-loader">正在加载逐题模式…</div>}>
                <PracticePage />
              </Suspense>
            }
          />
          <Route path="/wrong-book" element={<WrongBookPage />} />
          <Route
            path="/reader/:id"
            element={
              <Suspense fallback={<div className="page-loader">正在打开试卷…</div>}>
                <ReaderPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <FocusTimer />
      <ToastViewport />
    </HashRouter>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppGate />
    </AppProvider>
  )
}
