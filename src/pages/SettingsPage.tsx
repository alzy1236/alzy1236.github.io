import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Cloud, Copy, Download, KeyRound, LockKeyhole, Save, ShieldCheck, Upload, UserRound } from 'lucide-react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { SubPageHeader } from '../components/SubPageHeader'
import { useApp } from '../store/AppContext'
import type { StudyBackup } from '../lib/backup'
import { exportStudyBackup, readStudyBackupFile } from '../lib/backupZip'
import { formatDateDot } from '../lib/date'
import {
  downloadGistSync,
  loadGistConfig,
  saveGistConfig,
  uploadGistSync,
  type GistSyncConfig,
} from '../lib/gistSync'
import { hashPassword, validatePassword, verifyPassword } from '../lib/password'

export function SettingsPage() {
  const { state, updateProfile, setPasswordRecord, setLockOnOpen, lockNow, importStudyBackup, showToast } = useApp()
  const navigate = useNavigate()
  const profile = state.profile
  const backupInputRef = useRef<HTMLInputElement>(null)
  const [pendingBackup, setPendingBackup] = useState<{
    backup: StudyBackup
    files?: Record<string, Blob>
  } | null>(null)
  const [backupBusy, setBackupBusy] = useState(false)
  const [gistConfig, setGistConfig] = useState<GistSyncConfig>(() => loadGistConfig())
  const [syncBusy, setSyncBusy] = useState(false)
  const [pendingGistBackup, setPendingGistBackup] = useState<StudyBackup | null>(null)
  const [nickname, setNickname] = useState(profile.nickname)
  const [school, setSchool] = useState(profile.school)
  const [major, setMajor] = useState(profile.major)
  const [email, setEmail] = useState(profile.email)
  const [phone, setPhone] = useState(profile.phone)
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [profileBusy, setProfileBusy] = useState(false)

  const hasPassword = Boolean(state.password)

  const handleProfileSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmedNickname = nickname.trim()
    if (!trimmedNickname) {
      setProfileError('昵称不能为空')
      return
    }
    if (Array.from(trimmedNickname).length > 20) {
      setProfileError('昵称最多 20 个字')
      return
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileError('邮箱格式看起来不太对')
      return
    }
    setProfileError('')
    setProfileBusy(true)
    updateProfile({
      nickname: trimmedNickname,
      school: school.trim(),
      major: major.trim(),
      email: email.trim(),
      phone: phone.trim(),
    })
    setProfileBusy(false)
    showToast('个人信息已保存')
  }

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordError('')
    const lengthError = validatePassword(newPassword)
    if (lengthError) {
      setPasswordError(lengthError)
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致')
      return
    }
    if (hasPassword) {
      if (!currentPassword) {
        setPasswordError('请输入当前密码')
        return
      }
    }
    setPasswordBusy(true)
    try {
      if (state.password) {
        const valid = await verifyPassword(currentPassword, state.password)
        if (!valid) {
          setPasswordError('当前密码不正确')
          return
        }
      }
      const record = await hashPassword(newPassword)
      setPasswordRecord(record)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      showToast(hasPassword ? '密码已更新' : '本地密码已设置')
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : '密码保存失败，请稍后再试')
    } finally {
      setPasswordBusy(false)
    }
  }

  const copyAccountId = async () => {
    try {
      await navigator.clipboard.writeText(profile.accountId)
      showToast('账号已复制')
    } catch {
      showToast('复制失败，请长按账号手动复制', 'error')
    }
  }

  const handleExportBackup = async () => {
    if (backupBusy) return
    setBackupBusy(true)
    try {
      const result = await exportStudyBackup(state)
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = result.filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
      if (result.warnings.length > 0) {
        showToast(`已导出 ${result.includedUploads} 份资料，${result.warnings.length} 份文件缺失`, 'info')
      } else {
        showToast(
          result.includedUploads > 0
            ? `已导出完整备份，包含 ${result.includedUploads} 份上传资料`
            : '学习数据已导出',
        )
      }
    } catch {
      showToast('导出失败，请稍后再试', 'error')
    } finally {
      setBackupBusy(false)
    }
  }

  const handleBackupFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 512 * 1024 * 1024) {
      showToast('备份文件不能超过 512MB', 'error')
      return
    }
    const parsed = await readStudyBackupFile(file)
    if (!parsed.ok) {
      showToast(parsed.error, 'error')
      return
    }
    setPendingBackup({ backup: parsed.backup, files: parsed.files })
  }

  const handleConfirmImport = async () => {
    if (!pendingBackup || backupBusy) return
    setBackupBusy(true)
    try {
      await importStudyBackup(pendingBackup.backup, pendingBackup.files)
      setNickname(pendingBackup.backup.data.profile.nickname)
      setSchool(pendingBackup.backup.data.profile.school)
      setMajor(pendingBackup.backup.data.profile.major)
      setEmail(pendingBackup.backup.data.profile.email)
      setPhone(pendingBackup.backup.data.profile.phone)
      setPendingBackup(null)
      showToast('学习数据已恢复')
    } catch (error) {
      showToast(error instanceof Error ? error.message : '导入失败，请检查备份文件', 'error')
    } finally {
      setBackupBusy(false)
    }
  }

  const handleGistUpload = async () => {
    if (syncBusy) return
    if (!gistConfig.token.trim()) {
      showToast('请先填写 GitHub Token', 'error')
      return
    }
    const creating = !gistConfig.gistId.trim()
    setSyncBusy(true)
    try {
      const result = await uploadGistSync(state, gistConfig)
      setGistConfig(result.config)
      showToast(creating ? '已创建 Gist 并上传本机数据' : '已上传到 Gist')
    } catch (error) {
      showToast(error instanceof Error ? error.message : '上传到 Gist 失败', 'error')
    } finally {
      setSyncBusy(false)
    }
  }

  const handleGistPull = async () => {
    if (syncBusy) return
    if (!gistConfig.token.trim() || !gistConfig.gistId.trim()) {
      showToast('先填写 GitHub Token 和 Gist ID', 'error')
      return
    }
    setSyncBusy(true)
    try {
      const result = await downloadGistSync(gistConfig)
      setPendingGistBackup(result.backup)
    } catch (error) {
      showToast(error instanceof Error ? error.message : '从 Gist 拉取失败', 'error')
    } finally {
      setSyncBusy(false)
    }
  }

  const handleConfirmGistPull = async () => {
    if (!pendingGistBackup || syncBusy) return
    setSyncBusy(true)
    try {
      await importStudyBackup(pendingGistBackup)
      setNickname(pendingGistBackup.data.profile.nickname)
      setSchool(pendingGistBackup.data.profile.school)
      setMajor(pendingGistBackup.data.profile.major)
      setEmail(pendingGistBackup.data.profile.email)
      setPhone(pendingGistBackup.data.profile.phone)
      const nextConfig = { ...gistConfig, lastSyncAt: Date.now() }
      setGistConfig(nextConfig)
      saveGistConfig(nextConfig)
      setPendingGistBackup(null)
      showToast('已从 Gist 恢复学习数据')
    } catch (error) {
      showToast(error instanceof Error ? error.message : '拉取失败', 'error')
    } finally {
      setSyncBusy(false)
    }
  }

  return (
    <div className="page settings-page">
      <SubPageHeader
        title="设置"
        eyebrow="ACCOUNT & PROFILE"
        subtitle="账号信息只保存在这台设备上"
        onBack={() => navigate('/mine')}
      />

      <section className="settings-card account-card" aria-labelledby="account-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            <UserRound size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 id="account-heading">账号</h2>
            <p>本地账号 · {new Date(profile.createdAt).getFullYear()} 年加入</p>
          </div>
        </div>
        <div className="account-line">
          <span>账号 ID</span>
          <div>
            <code>{profile.accountId}</code>
            <button type="button" className="mini-copy" onClick={() => void copyAccountId()} aria-label="复制账号 ID">
              <Copy size={14} aria-hidden="true" />
              复制
            </button>
          </div>
        </div>
        <p className="settings-note">
          账号仍为本地账号；学习数据可通过下方 GitHub Gist 手动同步，上传文件请用完整备份。
        </p>
      </section>

      <section className="settings-card" aria-labelledby="sync-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            <Cloud size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 id="sync-heading">GitHub Gist 云同步</h2>
            <p>手动上传或拉取学习记录</p>
          </div>
        </div>
        <p className="settings-note">
          只同步学习记录、科目、考试日期、个人信息和答题卡；不会同步上传文件、本地密码和启动锁设置。
        </p>
        <label className="form-field">
          <span>GitHub Token</span>
          <input
            type="password"
            value={gistConfig.token}
            autoComplete="off"
            placeholder="需要 gist 权限的 Token"
            onChange={(event) => setGistConfig((current) => ({ ...current, token: event.target.value }))}
            onBlur={() => saveGistConfig(gistConfig)}
          />
        </label>
        <label className="form-field">
          <span>Gist ID</span>
          <input
            type="text"
            value={gistConfig.gistId}
            autoComplete="off"
            placeholder="首次上传会自动创建"
            onChange={(event) => setGistConfig((current) => ({ ...current, gistId: event.target.value }))}
            onBlur={() => saveGistConfig(gistConfig)}
          />
        </label>
        <div className="settings-data-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={syncBusy}
            onClick={() => void handleGistUpload()}
          >
            <Upload size={16} strokeWidth={1.9} aria-hidden="true" />
            {syncBusy ? '同步中…' : '上传本机'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={syncBusy}
            onClick={() => void handleGistPull()}
          >
            <Download size={16} strokeWidth={1.9} aria-hidden="true" />
            拉取云端
          </button>
        </div>
        <p className="settings-note">
          {gistConfig.lastSyncAt
            ? `上次成功同步：${new Date(gistConfig.lastSyncAt).toLocaleString('zh-CN', {
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : '还没有同步过。上传时如果 Gist ID 为空，会自动创建一个私密 Gist。'}
        </p>
        <p className="settings-note">
          Token 只保存在这台设备上。建议使用只开 gist 权限的 Token，并定期在 GitHub 撤销。{' '}
          <a href="https://github.com/settings/tokens/new?scopes=gist&description=Kaoyan%20Daka" target="_blank" rel="noreferrer">
            去创建 Token
          </a>
        </p>
      </section>

      <section className="settings-card" aria-labelledby="backup-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            <Download size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 id="backup-heading">学习数据备份</h2>
            <p>导出记录，换设备或清数据前可以恢复</p>
          </div>
        </div>
        <p className="settings-note">
          完整备份包含考试日期、科目、专注记录、个人信息和上传文件（ZIP）；不包含本地密码。导入会覆盖当前学习数据并替换上传资料。
        </p>
        <div className="settings-data-actions">
          <button type="button" className="button button-secondary" onClick={() => void handleExportBackup()} disabled={backupBusy}>
            <Download size={16} strokeWidth={1.9} aria-hidden="true" />
            {backupBusy ? '正在打包…' : '导出完整备份'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={backupBusy}
            onClick={() => backupInputRef.current?.click()}
          >
            <Upload size={16} strokeWidth={1.9} aria-hidden="true" />
            导入备份
          </button>
        </div>
        <input
          ref={backupInputRef}
          type="file"
          accept=".zip,.json,application/zip,application/json"
          hidden
          onChange={handleBackupFile}
        />
      </section>

      <section className="settings-card" aria-labelledby="profile-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            <ShieldCheck size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 id="profile-heading">个人信息</h2>
            <p>用于展示在「我的」页面</p>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleProfileSubmit}>
          <label className="form-field">
            <span>昵称</span>
            <input
              type="text"
              value={nickname}
              maxLength={20}
              onChange={(event) => {
                setNickname(event.target.value)
                setProfileError('')
              }}
            />
          </label>
          <div className="form-row">
            <label className="form-field">
              <span>目标院校</span>
              <input
                type="text"
                value={school}
                maxLength={40}
                placeholder="例如：XX大学"
                onChange={(event) => setSchool(event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>目标专业</span>
              <input
                type="text"
                value={major}
                maxLength={40}
                placeholder="例如：计算机"
                onChange={(event) => setMajor(event.target.value)}
              />
            </label>
          </div>
          <label className="form-field">
            <span>邮箱</span>
            <input
              type="email"
              inputMode="email"
              value={email}
              placeholder="选填"
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>手机号</span>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              placeholder="选填"
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          {profileError ? <p className="form-error" role="alert">{profileError}</p> : null}
          <button type="submit" className="button button-primary button-full" disabled={profileBusy}>
            <Save size={17} aria-hidden="true" />
            保存个人信息
          </button>
        </form>
      </section>

      <section className="settings-card" aria-labelledby="password-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            {hasPassword ? <LockKeyhole size={20} strokeWidth={1.8} /> : <KeyRound size={20} strokeWidth={1.8} />}
          </span>
          <div>
            <h2 id="password-heading">{hasPassword ? '修改密码' : '设置密码'}</h2>
            <p>
              {hasPassword
                ? `上次更新于 ${state.password ? formatDateDot(new Date(state.password.updatedAt)) : ''}`
                : '设置后，修改密码需要先验证原密码'}
            </p>
          </div>
        </div>

        {hasPassword ? (
          <div className="password-status">
            <span className="status-dot" aria-hidden="true" />
            已设置本地密码
            <Check size={14} aria-hidden="true" />
          </div>
        ) : null}

        <form className="settings-form" onSubmit={handlePasswordSubmit}>
          {hasPassword ? (
            <label className="form-field">
              <span>当前密码</span>
              <input
                type="password"
                value={currentPassword}
                autoComplete="current-password"
                placeholder="输入当前密码"
                onChange={(event) => {
                  setCurrentPassword(event.target.value)
                  setPasswordError('')
                }}
              />
            </label>
          ) : null}
          <label className="form-field">
            <span>{hasPassword ? '新密码' : '密码'}</span>
            <input
              type="password"
              value={newPassword}
              autoComplete="new-password"
              placeholder="6–32 位"
              onChange={(event) => {
                setNewPassword(event.target.value)
                setPasswordError('')
              }}
            />
          </label>
          <label className="form-field">
            <span>确认{hasPassword ? '新密码' : '密码'}</span>
            <input
              type="password"
              value={confirmPassword}
              autoComplete="new-password"
              placeholder="再输入一次"
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setPasswordError('')
              }}
            />
          </label>
          {passwordError ? <p className="form-error" role="alert">{passwordError}</p> : null}
          <button type="submit" className="button button-primary button-full" disabled={passwordBusy}>
            <LockKeyhole size={17} aria-hidden="true" />
            {passwordBusy ? '正在保存…' : hasPassword ? '更新密码' : '保存密码'}
          </button>
          <p className="settings-note">
            密码只在本机保存；开启「启动锁」后，下次打开应用需要输入密码。忘记后无法找回。
          </p>
        </form>
      </section>

      <section className="settings-card" aria-labelledby="lock-heading">
        <div className="settings-card-heading">
          <span className="settings-icon" aria-hidden="true">
            <ShieldCheck size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 id="lock-heading">启动锁</h2>
            <p>下次打开应用时先验证本地密码</p>
          </div>
        </div>
        <div className="settings-lock-row">
          <div>
            <strong>打开应用时需要密码</strong>
            <span>
              {!hasPassword ? '先设置本地密码后可用' : state.lockOnOpen ? '已开启' : '已关闭'}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.lockOnOpen}
            aria-label="打开应用时需要密码"
            className="settings-switch"
            disabled={!hasPassword}
            onClick={() => setLockOnOpen(!state.lockOnOpen)}
          >
            <span aria-hidden="true" />
          </button>
        </div>
        <div className="settings-lock-actions">
          <button
            type="button"
            className="button button-secondary button-full"
            disabled={!hasPassword}
            onClick={lockNow}
          >
            <LockKeyhole size={16} strokeWidth={1.9} aria-hidden="true" />
            立即锁定
          </button>
        </div>
        <p className="settings-note">
          忘记密码后无法找回；如果关闭了启动锁，下次打开不会再验证。
        </p>
      </section>

      <ConfirmDialog
        open={Boolean(pendingGistBackup)}
        title="从 Gist 拉取并覆盖本机记录？"
        description={
          pendingGistBackup
            ? `云端有 ${pendingGistBackup.data.subjects.length} 个科目、${pendingGistBackup.data.sessions.length} 条专注记录、${
                Object.keys(pendingGistBackup.data.practiceSheets ?? {}).length
              } 张答题卡。覆盖本机学习数据，但不会改动上传文件、本地密码和启动锁。`
            : ''
        }
        confirmLabel="拉取并覆盖"
        cancelLabel="取消"
        tone="danger"
        onConfirm={handleConfirmGistPull}
        onClose={() => setPendingGistBackup(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingBackup)}
        title="导入并覆盖当前学习数据？"
        description={
          pendingBackup
            ? `备份包含 ${pendingBackup.backup.data.subjects.length} 个科目、${pendingBackup.backup.data.sessions.length} 条专注记录${
                pendingBackup.files
                  ? `、${pendingBackup.backup.data.uploads?.length ?? 0} 份上传资料`
                  : ''
              }。导入后会覆盖当前的考试日期、科目、记录和个人信息${
                pendingBackup.files ? '并替换上传资料' : '，不会改动现有上传资料'
              }，且无法撤销。`
            : ''
        }
        confirmLabel="导入并覆盖"
        cancelLabel="取消"
        tone="danger"
        onConfirm={handleConfirmImport}
        onClose={() => setPendingBackup(null)}
      />
    </div>
  )
}
