import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useApp } from '../store/AppContext'

export function LockScreen() {
  const { state, unlock } = useApp()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!password) {
      setError('请输入本地密码')
      return
    }
    setBusy(true)
    setError('')
    try {
      const ok = await unlock(password)
      if (!ok) {
        setError('密码不正确，请再试一次')
        setPassword('')
      }
    } catch {
      setError('当前环境无法验证密码，请重新打开应用')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="lock-screen">
      <div className="lock-glow lock-glow-one" aria-hidden="true" />
      <div className="lock-glow lock-glow-two" aria-hidden="true" />
      <section className="lock-card" aria-labelledby="lock-title">
        <div className="lock-brand">
          <span className="lock-eyebrow">KAOYAN · FOCUS</span>
          <span className="lock-mark" aria-hidden="true">静</span>
        </div>
        <p className="lock-kicker">
          <ShieldCheck size={15} strokeWidth={1.9} aria-hidden="true" />
          本地账号
        </p>
        <h1 id="lock-title">输入密码，继续上岸</h1>
        <p className="lock-sub">
          {state.profile.nickname || '考研人'}，这里的学习记录只保存在这台设备上。
        </p>

        <form className="lock-form" onSubmit={handleSubmit}>
          <label className="lock-field">
            <span>本地密码</span>
            <span className="lock-input-wrap">
              <LockKeyhole size={17} strokeWidth={1.8} aria-hidden="true" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                autoFocus
                autoComplete="current-password"
                placeholder="输入你的本地密码"
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
              />
              <button
                type="button"
                className="lock-visibility"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? (
                  <EyeOff size={16} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </span>
          </label>

          {error ? <p className="lock-error" role="alert">{error}</p> : null}

          <button type="submit" className="button button-primary button-full lock-submit" disabled={busy}>
            {busy ? '正在验证…' : '进入学习'}
          </button>
        </form>

        <p className="lock-note">
          忘记密码后无法找回，也不会上传到云端。可以在「我的 → 设置」里关闭启动验证。
        </p>
      </section>
    </main>
  )
}
