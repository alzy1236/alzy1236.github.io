# 一战上岸 · 考研打卡

面向手机桌面的考研学习 PWA，当前为 **1.5.2 多专业题库版**。界面采用靛蓝 / 雾紫 + 珊瑚橙配色；各科真题默认折叠，搜索按钮支持关键词、科目和年份组合筛选，并覆盖「我的上传」。应用本地优先、可离线打开；支持本地启动锁、含上传文件的 ZIP 备份、GitHub Gist 手动云同步、通用答题卡、文字题库逐题练习与错题本。

## 已实现的功能

- **首页**
  - 左上角是考研倒计时卡片，日期可选，按本地日期逐日更新；未确认前显示「预计」。
  - 右侧显示今日专注时长；下方是新版横向毛笔字「一战上岸」主视觉，配珊瑚日轮、远山、小舟与印章。
  - 「继续上次做题」：记住上次打开的试卷与位置；PDF 续到页码，文字版续到阅读比例，点击直接返回。
- **打卡**
  - 右上角「添加科目」；科目以两列卡片展示，每张卡片都有「打卡」按钮。
  - 支持正向计时和倒计时（5–240 分钟，快捷 25/45/60/90 分钟）。
  - 开始后进入全屏专注页，不能操作其它页面，只能「退出」；倒计时到点自动结束并计入；支持的浏览器会在专注期间保持屏幕常亮。
  - 学习满 2 分钟才计入；不足 2 分钟退出，本次不记录。
  - 计时状态会保存在本机，刷新/重新打开后可继续；倒计时在关闭期间到点，会在下次打开时结算。
  - 学习日历：按月查看每天的学习时长，点选日期查看当天的每一段专注记录；误记的记录可以删除，统计会同步更新。
- **历年真题**
  - 内置 **242 份**真题资料（文字版 49 份、PDF 193 份），覆盖政治、英语一、英语二、数学一、数学二、数学三、日语203、计算机408、管理类199、经济类396、西医综合306、中医综合307、护理308、法硕（法学/非法学）、教育学311/333、心理学312、历史学313。
  - 真题页先按 6 个大类折叠，点大类显示科目，再点科目显示对应年份的试卷；顶部「搜索真题」按钮可按关键词、科目、年份组合筛选，搜索后自动展开匹配分类和科目并定位到结果。
  - 结果按「公共课 / 经管类 / 医学类 / 法学类 / 教育·心理·历史 / 计算机类」分组，两列年份卡片展示；支持查看来源。
  - 内置 PDF 阅读器：翻页、缩放、续读页码；文字版数学、政治、管理类199、西医综合306 使用统一的 Markdown 阅读。
  - 支持自己上传 PDF、图片、TXT、Markdown，单文件不超过 80MB；上传后可以随时打开、删除，也可以修改显示名称、科目和年份。
  - 搜索会同时检索内置题库和「我的上传」，上传资料也参与关键词、科目、年份筛选。
  - **通用答题卡**：每份内置资料或上传资料都可以打开答题卡，设置题数、逐题标记正确/错误，自动统计并生成错题本。
  - **文字题库逐题**：管理类199、西医综合306 可以直接逐题作答（306 的 X 型题支持多选），提交后显示答案与解析，错误自动进入错题本。
- **我的 / 设置**
  - 账号、昵称、目标院校/专业、邮箱、手机号；账号 ID 可复制。
  - 设置本地密码，输入当前密码后可修改；密码使用 Web Crypto（PBKDF2-SHA256）保存，不存明文。
  - **启动锁**：可选开启；下次打开应用先输入本地密码。忘记后无法找回。
  - **完整备份**：导出 ZIP，包含考试日期、科目、专注记录、个人信息、答题卡和上传文件；导入会恢复上传文件与答题卡。旧版 JSON 备份仍可导入。
  - **GitHub Gist 云同步**：设置中填写 GitHub Token（需要 gist 权限）和 Gist ID，手动上传本机或拉取云端；首次上传可自动创建私密 Gist。只同步学习记录、科目、考试日期、个人信息和答题卡，不同步上传文件、本地密码与启动锁。
  - 安装到桌面入口（提供 Chrome/Edge 与 iOS Safari 的操作指引）。
  - 学习统计、题库收录说明。
- **PWA**
  - Manifest + 自定义 Service Worker：应用壳可离线打开，已访问过的 PDF 与文字题库会进入运行时缓存。
  - 图标、maskable 图标、Apple Touch Icon 已按新配色重新生成。

> 说明：「继续上次做题」保留试卷页码 / 阅读比例；逐题模式目前只覆盖有文字题库的管理类199 和西医综合306，其余 PDF 使用通用答题卡记录对错。

## 截图

| 首页 | 打卡 |
| --- | --- |
| ![首页](docs/screenshots/01-home.png) | ![打卡](docs/screenshots/02-checkin.png) |

| 专注计时 | 历年真题 |
| --- | --- |
| ![专注计时](docs/screenshots/03-focus.png) | ![历年真题](docs/screenshots/04-papers.png) |

| 文字版数学 | 管理类199 |
| --- | --- |
| ![数学真题阅读](docs/screenshots/05-math-reader.png) | ![管理类199阅读](docs/screenshots/06-199-reader.png) |

| 西医综合306 | 搜索与筛选 |
| --- | --- |
| ![西医综合306阅读](docs/screenshots/07-306-reader.png) | ![搜索与筛选](docs/screenshots/08-search-sheet.png) |

| GitHub Gist 同步 | 逐题作答反馈 |
| --- | --- |
| ![GitHub Gist 同步](docs/screenshots/09-gist-sync.png) | ![逐题作答反馈](docs/screenshots/10-practice-feedback.png) |

## 本地运行

要求：Node.js 20+（开发时使用 Node 24）、npm。

```bash
npm install
npm run dev
```

生产构建与本地预览：

```bash
npm run build
npm run preview
# http://127.0.0.1:4173
```

`npm run preview` 已固定为本机 4173 端口。预览服务运行时，Service Worker 在 localhost 下生效，可以直接在桌面浏览器里验证离线与安装。

## 安装到手机桌面

PWA 安装需要 **HTTPS**（`localhost` 例外），所以手机安装前请先部署：

1. 按下面的 GitHub Pages 步骤部署（或把 `dist/` 部署到任意 HTTPS 静态托管）。
2. Android Chrome / Edge：打开网址 → 右上角菜单 →「安装应用」或「添加到主屏幕」。
3. iPhone Safari：打开网址 → 底部「分享」→「添加到主屏幕」→「添加」。
4. 之后从桌面图标打开；应用壳和已访问过的内容可离线使用。

> 直接用电脑局域网 IP 的 HTTP 地址在手机上打开时，浏览器通常不会显示安装入口，这是浏览器的安全限制。

### GitHub Pages 部署

仓库已附带 `.github/workflows/deploy.yml`。因为应用使用根路径资源和 Service Worker，请把它部署为 **用户主页站点**（仓库名 `<你的 GitHub 用户名>.github.io`），这样站点地址是 `https://<用户名>.github.io/`。当前仓库已发布为 [alzy1236.github.io](https://alzy1236.github.io/)：

1. 在 GitHub 创建名为 `<用户名>.github.io` 的仓库，把本仓库内容推送到 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；工作流也会在构建前尝试通过 API 切换该来源。
3. 推送后等待 Actions 完成；首次部署会构建并上传约 617MB 的静态资源到 Pages。
4. 手机打开 `https://<用户名>.github.io/` 安装。
5. 部署前确认仓库中没有超过 100MB 的单个文件（当前压缩后最大 PDF 约 94MB）。

如果要用普通项目仓库（`https://<用户名>.github.io/<仓库名>/`），需要先把应用内所有 `/papers`、`/content`、`/data`、`/sw.js` 路径改成带 base 的形式；当前版本没有做这一步。

### Netlify / Vercel 提示

- Netlify：构建命令 `npm run build`，发布目录 `dist`。
- Vercel：直接导入仓库，框架选 Vite，输出目录 `dist`。
- 不要把 `dist` 当成源码提交；每次更新后重新部署即可。

## 账号与数据

- 账号本身仍是**本地账号**；没有自建后端/云端登录，也没有密码找回。跨设备有两种方式：完整 ZIP 备份，或配置 GitHub Gist 手动同步。
- 学习记录保存在 `localStorage`：键名 `kaoyan-daka.state.v1`。
- 上传文件保存在 IndexedDB：`kaoyan-daka-files` → `files`；完整备份会把这些文件写入 ZIP。
- 清除浏览器站点数据会同时删除记录、密码、上传内容；卸载前请先导出完整备份。
- 本地密码使用 PBKDF2-SHA256；可以开启启动锁。密码和启动锁设置**不会**同步到 Gist，也不会写入备份。
- GitHub Token 只保存在本机 `localStorage` 的 `kaoyan-daka.gist.v1`，不上传；建议使用仅 `gist` 权限的 Token。

## 内置真题覆盖与来源

当前内置 **242 份**：公开仓库及合集拆分 89 份，夸克网盘分享「2027 考研资料合集【持续更新】」153 份。**不是官方发布，存在 OCR/排版误差，请以官方原卷为准**。仅用于个人学习。

| 科目 | 份数 | 覆盖 | 来源 |
| --- | ---: | --- | --- |
| 政治 | 6 | 2021–2026（2022、2025、2026 为夸克补充版） | [Kaoyan-Politics-Papers](https://github.com/TsekaLuk/Kaoyan-Politics-Papers)、[夸克网盘](https://pan.quark.cn/s/52693608446a) |
| 英语一 | 17 | 2010–2026（2025、2026 为夸克补充版） | [KaoYanZhenTi-PDF](https://github.com/youngflysky/KaoYanZhenTi-PDF)、[Kaoyan-English1-Papers](https://github.com/TsekaLuk/Kaoyan-English1-Papers)、[夸克网盘](https://pan.quark.cn/s/52693608446a) |
| 数学一 | 16 | 2011–2026（2026 仅参考答案合卷） | [Kaoyan-Math1-Papers](https://github.com/TsekaLuk/Kaoyan-Math1-Papers)、[夸克网盘](https://pan.quark.cn/s/52693608446a) |
| 数学二 | 13 | 2015–2026（2015–2019 由合集拆分；2021、2024、2025 为夸克整理版；2026 有答案合卷与题目文字版） | [Kaoyan-Math2-Papers](https://github.com/TsekaLuk/Kaoyan-Math2-Papers)、[夸克网盘](https://pan.quark.cn/s/52693608446a)、[c2215/math2-quiz](https://github.com/c2215/math2-quiz) |
| 计算机408 | 16 | 2011–2026 | [408-exam-paper](https://github.com/neville-studio/408-exam-paper) |
| 管理类199 | 15 | 2012–2026（含答案解析） | [kaoyan-199-guanzong-real-exams](https://github.com/dollarser/kaoyan-199-guanzong-real-exams) |
| 西医综合306 | 15 | 2012–2026（文字题库，含答案解析） | [kaoyan-306-medical-quiz](https://github.com/cstao6898/kaoyan-306-medical-quiz) |

扩充的 12 个分类来自夸克网盘分享（原 11 个来自 [52693608446a](https://pan.quark.cn/s/52693608446a)，护理 308 和 2023/2026 年补充来自 [c1a32dcee224](https://pan.quark.cn/s/c1a32dcee224)）：

| 科目 | 份数 | 覆盖 | 备注 |
| --- | ---: | --- | --- |
| 英语二 | 11 | 2016–2026 | 2023 为试题卷，其余含答案解析 |
| 数学三 | 12 | 2016–2026 | 2026 有原卷 PDF 和答案合卷 |
| 日语203 | 10 | 2015–2024 | 含答案与作文资料 |
| 经济类396 | 11 | 2016–2026 | 含答案解析 |
| 法硕（法学） | 20 | 2016–2025 | 每年专业基础、专业综合各一份 |
| 法硕（非法学） | 21 | 2016–2026 | 2026 仅有专业基础回忆版（民法、刑法），缺专业综合 |
| 教育学311 | 11 | 2016–2026 | 2024 仅有试题卷；2026 为新增 |
| 教育学333 | 13 | 2016–2026 | 2023 为各校试题册+解析上/下册；2026 为统考真题及答案 |
| 心理学312 | 10 | 2016–2025 | 2025 为回忆版图片；2026 未收 |
| 历史学313 | 10 | 2016–2025 | 2025 为回忆版图片；2026 未收 |
| 中医综合307 | 10 | 2016–2025 | 含答案；2026 未收 |
| 护理308 | 5 | 5所院校历年汇编 | 复旦、河北大学、湖南师大、杭州师大、吉林大学；年份卡片统一标为 2025，资料本身非单一年份 |

- 管理类199保留了原整理版中的内联 SVG 图形，题目原卷切片图片为控制体积已省略。
- 西医综合306是按题号整理的文字题库，部分涉及图形/影像的题目未附原图；每道题后附答案与解析。
- 本次在「各科历年真题到25（版本二）」基础上，从「26考研真题及答案」补了 2026 政治、英语一/二、经济类396、计算机408、311/333、法硕回忆版和数学一真题；2025 政治、英语一也一并补入。
- 2026 数学一有真题和参考答案；数学三有原卷 PDF 和答案合卷；数学二有 22 题文字版题目（GitHub c2215/math2-quiz，无图）和答案合卷。2026 心理学312、历史学313、中医综合307 未找到可用的完整原卷，仍缺。
- 2023 年333已补「各院校试题汇编」，并补了配套「解析册上/下」（上 411 页、下 392 页，已拆成两个文件以避开 GitHub 单文件 100MB 限制）；护理 308 已补 5 所院校的历年真题汇编（年份标签统一为 2025，资料本身非单一年份）；法硕（非法学）2026 仅有专业基础回忆版（民法、刑法），缺专业综合。
- 「汉语硕士」在新分享中仍为空文件夹；`英语二 2023` 只有试题卷，`教育学311 2024` 只有试题卷。
- **缺口**：汉语硕士、2026 心理学312、2026 历史学313、2026 中医综合307、2026 法硕法学/非法学完整专业综合。
- 完整构建的 `public/` 约 **617 MB**（PDF 经 144 DPI 图像压缩；原文件保存在本机 `../KaoYanDaKa-pdf-originals/`）。手机端按需缓存，不会首次全部下载；GitHub 仓库仍建议注意单文件大小和总容量。

内容生成脚本：

```bash
# 先准备本地稀疏克隆：Kaoyan-Math1-Papers / Kaoyan-Math2-Papers / Kaoyan-Politics-Papers
python scripts/build_papers.py

# 下载并整理管理类199、西医综合306（GitHub 镜像，仅构建时使用）
python scripts/build_other_papers.py

# 下载英语一、408、数学二的 PDF（GitHub 镜像，仅构建时使用）
python scripts/fetch_pdf_papers.py

# 本次从夸克网盘导入 129 份 PDF（manifest 在 scripts/quark_import_manifest.json）
# 依赖 Pillow 与 pypdf；本次文件 token 对应原分享会话
python scripts/import_quark_papers.py --workers 3

# 补充分享 c1a32dcee224：333 2023、2026 311/333/数学一/法硕回忆版、护理 308 五校汇编
python scripts/import_supplement_papers.py

# 由 c2215/math2-quiz 的 2026 题源生成数学二题目 Markdown
python scripts/build_math2_2026.py

# 生成管理类199、西医综合306 的逐题 JSON
python scripts/build_practice_data.py

# 压缩大 PDF 为 144 DPI 图像 PDF；原文件备份到 ../KaoYanDaKa-pdf-originals/
# 依赖 pypdfium2、Pillow
python scripts/compress_pdfs.py --workers 3

# 生成 PWA 图标
python scripts/build_pwa_assets.py
```

`scripts/data/med306_questions.json` 是从公开 306 题库中裁出的 2012–2026 年源数据，便于重复生成；`build_other_papers.py` 也会重新抓取 199 的 Markdown 与答案。生成脚本依赖公开仓库；如果原仓库后续变更或下架，脚本可能失败，但已下载进 `public/papers`、`public/content` 的试卷会保留。数学二 2015–2019 单年卷已从原 1987–2019 合集中拆出（2019 年卷末尾为第 174 页），合集文件与合集入口不再进入题库。夸克导入脚本在分享会话变化后需要重新生成 manifest 中的文件 token，或通过 `QUARK_STOKEN` 传入生成 manifest 时的同名会话 token。

## 技术栈

- React 19 + TypeScript + Vite 8
- React Router（HashRouter，静态托管免配置）
- KaTeX + react-markdown（数学、政治、管理类199、西医综合306 文字版）
- PDF.js（内置 PDF 阅读）
- idb（上传文件 IndexedDB）
- fflate（完整备份 ZIP、上传文件打包/解包）
- GitHub Gist REST API（手动云同步）
- 自研 CSS 设计系统、自定义 Service Worker
- 不依赖后端，无追踪脚本；GitHub Pages 静态部署配置已附带

## 目录结构

```text
src/
  components/    通用弹层、倒计时/计时器、底部导航、启动锁、答题卡编辑等
  data/          科目、内置真题元数据、逐题题库映射
  hooks/         当前时间 hook
  lib/           日期、密码、上传工具、备份 ZIP、GitHub Gist 同步
  pages/         首页、打卡、日历、真题、阅读器、我的、设置、答题卡、逐题、错题本
  store/         本地状态、IndexedDB
  styles/        分页面 CSS
public/
  content/       静态 Markdown 试卷（数学、政治、199、306）
  data/questions 逐题 JSON（199、306）
  icons/         PWA 图标
  papers/        内置 PDF 与数学题图（部分已压缩）
  manifest.webmanifest
  sw.js
.github/workflows/deploy.yml  GitHub Pages 部署
scripts/         内容生成、逐题数据、PDF 压缩、图标生成、QA；data/ 存源数据
docs/screenshots 产品截图
```

## QA 与验证

已在 Edge（Chromium）移动端视口 390×844 和窄屏 360×800 下跑通：

```bash
# 先运行 npm run preview
npm run qa         # 首页/倒计时/打卡/2 分钟规则/计时恢复/日历/文字版与 PDF/续读/上传/设置/密码/Service Worker
npm run qa:extra   # 日期修改/搜索/上传阅读/关于/倒计时自动结束/完整备份导出导入/删除记录/离线/窄屏溢出
npm run qa:majors  # 分类菜单、科目折叠、分类+年份筛选、法硕双卷、数学二拆卷、新 PDF 阅读、199 内联 SVG、306 题库、离线读取
npm run qa:practice # 启动锁/上传搜索编辑/通用答题卡/逐题刷题/错题本/GitHub Gist 模拟同步
```

- 计时核心状态由 `startedAt` 和当前时间计算，不依赖 `setInterval` 累加，所以切后台或重新打开不会丢时间。
- 文字版试卷改为运行时从 `/content/*.md` 读取并进入 Service Worker 缓存，不再把大段题库打进首屏 JS。
- 自动化脚本固定使用本机 Edge 路径（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）；换机器时改脚本中的可执行路径即可。
- 由于浏览器原生安装弹窗无法在 headless 中完整自动化，安装提示本身是手动页面指引；Service Worker 与离线壳已在实际 Edge 中验证。

## 已知限制

- 云同步是**手动** GitHub Gist；还不是自动同步/完整账号体系，需要自备 Token 和 gist 权限。上传文件、本地密码、启动锁不会进入 Gist。
- 启动锁忘记后无法找回；本地密码和启动锁不会随备份或 Gist 恢复。Gist Token 保存在本机 `localStorage`。
- 逐题刷题只覆盖管理类199、西医综合306；其余 PDF 用通用答题卡记录对错。错题本按答题卡标记自动生成，不保存用户填写的具体选项。
- 上传文件、图片、文字阅读器支持 PDF/图片/TXT/Markdown；Word/PPT 不支持。完整备份 ZIP 最大 512MB，超大上传需要自行拆分文件。
- PDF 已按 144 DPI 重新压缩，部分文件失去可选中文字层（应用本身只做 canvas 阅读，不提供全文检索）；原始高分辨率文件保存在本机 `../KaoYanDaKa-pdf-originals/`。
- 题库当前约 617MB，GitHub Pages 首次部署仍较慢；压缩后单文件最大约 94MB（333 2023 解析上册 93.9MB、下册 84.3MB；护理杭州汇编 34.6MB）。
- 2026 数学一、三有原卷和答案，数学二有 22 题文字版题目和答案合卷；2026 心理学312、历史学313、中医综合307 未找到完整原卷；2026 法硕非法学只有专业基础回忆版（民法、刑法），缺专业综合；2026 法学无新增。
- 汉语硕士在新分享中仍是空文件夹；2023 年333和护理 308（5所院校汇编）已补；护理 / 333 的年份卡片为展示用，部分汇编并非单一年份。
- 专注时屏幕常亮依赖浏览器 Wake Lock 支持；不支持的环境仍可能自动熄屏。
- 应用使用根路径资源，GitHub Pages 必须部署为 `<用户名>.github.io` 用户站点；普通项目仓库需要另做 base 适配。

## 下一版可以继续做

1. 补齐汉语硕士、2026 心理学312/历史学313/中医综合307和 2026 法硕完整卷。
2. 接入真正的云端账号/自动同步；当前是 GitHub Gist 手动同步。
3. 把逐题模式扩展到数学一、政治和更多 PDF（需要 OCR/题库源）。
4. 从 PDF 提取题干、标签与全文搜索索引。
5. 计时白噪音、番茄钟循环、系统通知与后台同步。
6. 持续维护 GitHub Pages 部署与内容更新。
