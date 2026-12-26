import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronRight,
  Download,
  Info,
  LibraryBig,
  NotebookPen,
  Settings,
  Share,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { BottomSheet } from '../components/BottomSheet'
import { BUILTIN_PAPERS, SUBJECT_ORDER } from '../data/papers'
import { useApp } from '../store/AppContext'
import { promptPwaInstall, usePwaInstall } from '../pwaInstall'
import { countStudyDays, totalSeconds } from '../lib/date'

export function MinePage() {
  const { state, showToast } = useApp()
  const navigate = useNavigate()
  const install = usePwaInstall()
  const [installSheetOpen, setInstallSheetOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const profile = state.profile
  const initial = Array.from(profile.nickname.trim())[0] ?? '研'
  const schoolLine = [profile.school, profile.major].filter(Boolean).join(' · ') || '还未填写目标院校'
  const studySeconds = totalSeconds(state.sessions)
  const studyDays = countStudyDays(state.sessions)
  const paperCount = BUILTIN_PAPERS.length + state.uploads.length
  const wrongCount = Object.values(state.practiceSheets).reduce(
    (sum, sheet) => sum + Object.values(sheet.marks).filter((mark) => mark === 'wrong').length,
    0,
  )
  const focusStat =
    studySeconds < 3600 ? `${Math.floor(studySeconds / 60)} 分钟` : `${Math.floor(studySeconds / 3600)} 小时`

  const handleInstallClick = async () => {
    if (install.installed) {
      showToast('已经在手机桌面上了', 'info')
      return
    }
    if (install.ios) {
      setInstallSheetOpen(true)
      return
    }
    if (install.canPrompt) {
      const outcome = await promptPwaInstall()
      if (outcome === 'accepted') {
        showToast('已添加到桌面')
      } else if (outcome === 'dismissed') {
        showToast('可以稍后再从「我的」安装', 'info')
      } else {
        setInstallSheetOpen(true)
      }
      return
    }
    setInstallSheetOpen(true)
  }

  return (
    <div className="page mine-page">
      <header className="page-topbar mine-topbar">
        <div>
          <span className="eyebrow">MY SPACE</span>
          <h1>我的</h1>
        </div>
        <button type="button" className="icon-button settings-top-button" onClick={() => navigate('/settings')} aria-label="设置">
          <Settings size={21} strokeWidth={1.8} />
        </button>
      </header>

      <section className="profile-card" aria-label="个人信息">
        <div className="profile-avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="profile-copy">
          <span className="profile-kicker">
            本地账号
            <i aria-hidden="true" />
            {new Date(profile.createdAt).getFullYear()} 年加入
          </span>
          <h2>{profile.nickname || '考研人'}</h2>
          <p>{schoolLine}</p>
        </div>
        <button type="button" className="profile-edit" onClick={() => navigate('/settings')}>
          编辑
        </button>
      </section>

      <section className="mine-stats" aria-label="学习统计">
        <div className="mine-stat">
          <span>累计专注</span>
          <strong>{focusStat}</strong>
        </div>
        <div className="mine-stat">
          <span>学习天数</span>
          <strong>{studyDays}<small> 天</small></strong>
        </div>
        <div className="mine-stat">
          <span>学习资料</span>
          <strong>{paperCount}<small> 份</small></strong>
        </div>
      </section>

      <section className="mine-menu" aria-label="功能入口">
        <button type="button" className="menu-row menu-row-featured" onClick={() => navigate('/settings')}>
          <span className="menu-icon" aria-hidden="true">
            <Settings size={20} strokeWidth={1.8} />
          </span>
          <span className="menu-copy">
            <strong>设置</strong>
            <small>账号、个人信息与修改密码</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button type="button" className="menu-row" onClick={() => navigate('/calendar')}>
          <span className="menu-icon" aria-hidden="true">
            <CalendarDays size={20} strokeWidth={1.8} />
          </span>
          <span className="menu-copy">
            <strong>学习日历</strong>
            <small>每一天的学习时长</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button type="button" className="menu-row" onClick={() => navigate('/wrong-book')}>
          <span className="menu-icon" aria-hidden="true">
            <NotebookPen size={20} strokeWidth={1.8} />
          </span>
          <span className="menu-copy">
            <strong>错题本</strong>
            <small>{wrongCount > 0 ? `${wrongCount} 道错题待回看` : '答题卡里标错的题会自动收进来'}</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button type="button" className="menu-row" onClick={() => navigate('/papers')}>
          <span className="menu-icon" aria-hidden="true">
            <LibraryBig size={20} strokeWidth={1.8} />
          </span>
          <span className="menu-copy">
            <strong>我的上传</strong>
            <small>{state.uploads.length > 0 ? `已保存 ${state.uploads.length} 份资料` : '上传自己的讲义和试卷'}</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button type="button" className="menu-row" onClick={() => void handleInstallClick()}>
          <span className="menu-icon" aria-hidden="true">
            {install.installed ? <Smartphone size={20} strokeWidth={1.8} /> : <Download size={20} strokeWidth={1.8} />}
          </span>
          <span className="menu-copy">
            <strong>{install.installed ? '已安装到桌面' : '安装到桌面'}</strong>
            <small>{install.installed ? '从桌面图标直接打开' : '像 APP 一样使用，支持离线'}</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button type="button" className="menu-row" onClick={() => setAboutOpen(true)}>
          <span className="menu-icon" aria-hidden="true">
            <Info size={20} strokeWidth={1.8} />
          </span>
          <span className="menu-copy">
            <strong>关于与资料说明</strong>
            <small>题库来源、数据保存与版本信息</small>
          </span>
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </section>

      <p className="mine-footnote">
        <Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />
        一念既出，万山无阻。你只管往前走。
      </p>

      <BottomSheet
        open={installSheetOpen}
        onClose={() => setInstallSheetOpen(false)}
        title="安装到手机桌面"
        description="安装后可以像 APP 一样全屏打开，学习记录仍保存在这台设备上。"
        footer={
          <button type="button" className="button button-primary button-full" onClick={() => setInstallSheetOpen(false)}>
            知道了
          </button>
        }
      >
        {install.ios ? (
          <ol className="install-steps">
            <li>
              <span className="install-step-icon" aria-hidden="true"><Share size={18} /></span>
              在 Safari 底部点击「分享」按钮
            </li>
            <li>
              <span className="install-step-icon" aria-hidden="true"><Smartphone size={18} /></span>
              向下滑动，选择「添加到主屏幕」
            </li>
            <li>
              <span className="install-step-icon" aria-hidden="true"><Smartphone size={18} /></span>
              点击右上角「添加」，回到桌面就能看到它
            </li>
          </ol>
        ) : (
          <ol className="install-steps">
            <li>
              <span className="install-step-icon" aria-hidden="true"><Smartphone size={18} /></span>
              用 Chrome / Edge 打开本应用
            </li>
            <li>
              <span className="install-step-icon" aria-hidden="true"><Share size={18} /></span>
              点击浏览器右上角菜单
            </li>
            <li>
              <span className="install-step-icon" aria-hidden="true"><Download size={18} /></span>
              选择「安装应用」或「添加到主屏幕」
            </li>
          </ol>
        )}
        <p className="install-note">
          如果当前是用局域网 HTTP 地址打开，浏览器可能不会显示安装入口。使用 HTTPS 网址打开后即可安装。
        </p>
      </BottomSheet>

      <BottomSheet
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="关于一战上岸"
        description="考研打卡 · 本地优先的学习记录工具"
      >
        <div className="about-content">
          <div className="about-brand">
            <span className="about-seal" aria-hidden="true">岸</span>
            <div>
              <strong>一战上岸</strong>
              <span>版本 1.5.2 · 多专业题库版</span>
            </div>
          </div>
          <p>
            这个应用优先把学习记录保存在你的设备里，不需要注册云账号。考试日期、专注记录、科目、答题卡和上传资料都在本机；
            可以在设置里用完整备份 ZIP 迁移，或配置 GitHub Gist 手动同步学习记录。
          </p>
          <h3>内置真题收录</h3>
          <ul className="about-paper-list">
            {SUBJECT_ORDER.map((subject) => (
              <li key={subject}>
                <span>{subject}</span>
                <strong>{BUILTIN_PAPERS.filter((paper) => paper.subject === subject).length} 份</strong>
              </li>
            ))}
          </ul>
          <p className="about-muted">
            公共课已覆盖政治、英语一、英语二、数学一、数学二、数学三、日语203；专业课已覆盖计算机408、管理类199、
            经济类396、西医综合306、中医综合307、护理308、法硕（法学/非法学）、教育学311/333、心理学312、历史学313。
            新增 11 个分类的近 10 年真题，共 129 份 PDF；并补充了 2023 年333（试题册+解析上/下）、2025–2026 年政治、英语、经济类396、计算机408、
            护理308（5所院校汇编）和 2026 年 311/333/法硕回忆版、数学一/三原卷及数学二题目文字版。
            2026 年 312/313/307 和汉语硕士仍缺，部分 2025–2026 年试卷为回忆版。
            题库中的文字版来自公开网络整理，可能存在 OCR 或排版误差，请以官方原卷为准。
          </p>
          <p className="about-muted">
            账号与密码为本地验证；支持启动锁、含上传文件的完整备份、逐题答题卡和 GitHub Gist 手动同步。
            本地密码和启动锁不会进入 Gist；汉语硕士和 2026 年 312/313/307 仍需额外资料源。
          </p>
        </div>
      </BottomSheet>
    </div>
  )
}
