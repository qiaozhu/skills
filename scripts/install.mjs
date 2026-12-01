// 一站式交互安装脚本：以键盘多选 TUI 选取具体 skills 与 coding-practices，固定安装到项目 .agents/skills。
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import readline from 'node:readline'

const DEFAULT_CODING_URL = 'https://raw.githubusercontent.com/qiaozhu/skills/main/CODING_PRACTICES.md'
const CODING_REF_LINE = '@CODING_PRACTICES.md'
const AGENTS_REF_LINE = '@AGENTS.md'
const IS_WIN = process.platform === 'win32'
const RE_BOM = /^\uFEFF/
const RE_FIRST_LINE = /\r?\n/

const REPO_ORDER = [
  'qiaozhu/skills',
  'vueuse/skills',
  'vuejs-ai/skills',
  'awesome-skills/code-review-skill',
]

/** 全部可选项清单：依次为规范与团队/审查、纯前端、元框架、测试与 antfu 系列。 */
const ITEMS = [
  { id: 'coding', type: 'coding', name: 'coding-practices', hint: '编码规范，推荐必选', selected: true },
  { id: 'yxzn-lib', type: 'skill', repo: 'qiaozhu/skills', name: 'yxzn-lib', hint: 'qiaozhu/skills · 团队组件与工具库', selected: false },
  { id: 'code-review-skill', type: 'skill', repo: 'awesome-skills/code-review-skill', name: 'code-review-skill', hint: 'awesome-skills/code-review-skill · 代码审查与审计', selected: false },
  { id: 'vue', type: 'skill', repo: 'qiaozhu/skills', name: 'vue', hint: 'qiaozhu/skills · Vue 3 核心', selected: false },
  { id: 'pinia', type: 'skill', repo: 'qiaozhu/skills', name: 'pinia', hint: 'qiaozhu/skills · Pinia 状态管理', selected: false },
  { id: 'vite', type: 'skill', repo: 'qiaozhu/skills', name: 'vite', hint: 'qiaozhu/skills · Vite 构建工具', selected: false },
  { id: 'unocss', type: 'skill', repo: 'qiaozhu/skills', name: 'unocss', hint: 'qiaozhu/skills · UnoCSS 原子化 CSS', selected: false },
  { id: 'pnpm', type: 'skill', repo: 'qiaozhu/skills', name: 'pnpm', hint: 'qiaozhu/skills · pnpm 包管理', selected: false },
  { id: 'vueuse-functions', type: 'skill', repo: 'vueuse/skills', name: 'vueuse-functions', hint: 'vueuse/skills · VueUse 组合式函数', selected: false },
  { id: 'vue-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-best-practices', hint: 'vuejs-ai/skills · Vue 3 + TS 最佳实践', selected: false },
  { id: 'vue-router-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-router-best-practices', hint: 'vuejs-ai/skills · Vue Router 4 最佳实践', selected: false },
  { id: 'vue-pinia-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-pinia-best-practices', hint: 'vuejs-ai/skills · Pinia 最佳实践', selected: false },
  { id: 'vue-debug-guides', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-debug-guides', hint: 'vuejs-ai/skills · Vue 3 调试与排错', selected: false },
  { id: 'create-adaptable-composable', type: 'skill', repo: 'vuejs-ai/skills', name: 'create-adaptable-composable', hint: 'vuejs-ai/skills · 可复用 Composable 编写', selected: false },
  { id: 'vue-jsx-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-jsx-best-practices', hint: 'vuejs-ai/skills · Vue JSX 最佳实践', selected: false },
  { id: 'vue-options-api-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-options-api-best-practices', hint: 'vuejs-ai/skills · Vue Options API 最佳实践', selected: false },
  { id: 'nuxt', type: 'skill', repo: 'qiaozhu/skills', name: 'nuxt', hint: 'qiaozhu/skills · Nuxt 框架', selected: false },
  { id: 'vitepress', type: 'skill', repo: 'qiaozhu/skills', name: 'vitepress', hint: 'qiaozhu/skills · VitePress 文档站', selected: false },
  { id: 'nitro', type: 'skill', repo: 'qiaozhu/skills', name: 'nitro', hint: 'qiaozhu/skills · Nitro 服务端引擎', selected: false },
  { id: 'vitest', type: 'skill', repo: 'qiaozhu/skills', name: 'vitest', hint: 'qiaozhu/skills · Vitest 单元测试', selected: false },
  { id: 'vue-testing-best-practices', type: 'skill', repo: 'vuejs-ai/skills', name: 'vue-testing-best-practices', hint: 'vuejs-ai/skills · Vue 测试最佳实践', selected: false },
  { id: 'antfu', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu', hint: 'qiaozhu/skills · Anthony Fu 工程偏好', selected: false },
  { id: 'antfu-create-pr', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu-create-pr', hint: 'qiaozhu/skills · 创建规范 PR', selected: false },
  { id: 'antfu-issue-triage', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu-issue-triage', hint: 'qiaozhu/skills · Issue / PR 整理', selected: false },
  { id: 'antfu-query', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu-query', hint: 'qiaozhu/skills · 交互式需求追问', selected: false },
  { id: 'antfu-simplify', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu-simplify', hint: 'qiaozhu/skills · Diff 消融精简', selected: false },
  { id: 'antfu-upgrade-deps', type: 'skill', repo: 'qiaozhu/skills', name: 'antfu-upgrade-deps', hint: 'qiaozhu/skills · 依赖升级迁移', selected: false },
]

const ANSI = {
  reset: '\x1B[0m',
  dim: '\x1B[2m',
  underline: '\x1B[4m',
  cyan: '\x1B[36m',
  green: '\x1B[32m',
  red: '\x1B[31m',
  hideCursor: '\x1B[?25l',
  showCursor: '\x1B[?25h',
}

/** 打印命令行帮助信息。 */
function printHelp() {
  console.log(`用法：
  node scripts/install.mjs                键盘多选 TUI（↑↓/Space/Ctrl+A/搜索/Enter）
  node scripts/install.mjs --all          非交互安装全部 skills 与 CODING_PRACTICES.md
  node scripts/install.mjs --coding-only  仅更新 CODING_PRACTICES.md 并配置首行引用
  node scripts/install.mjs --help         显示帮助`)
}

/** 计算单个字符的终端显示列宽，避免窄屏折行破坏重绘。 */
function charWidth(codePoint) {
  return codePoint >= 0x1100 ? 2 : 1
}

/** 按终端最大显示列宽截断纯文本，保证单行不折行。 */
function truncateText(text, maxCols) {
  if (maxCols <= 3)
    return ''
  let width = 0
  let out = ''
  for (const ch of text) {
    const w = charWidth(ch.codePointAt(0) ?? 0)
    if (width + w > maxCols - 1)
      return `${out}…`
    out += ch
    width += w
  }
  return out
}

/** 探测可用的包执行器（优先 pnpx，其次 npx）。 */
function detectRunner() {
  for (const cmd of ['pnpx', 'npx']) {
    // Windows 下 .cmd 包装脚本在较新 Node 版本需经 shell 调用。
    const probe = spawnSync(cmd, ['--version'], { stdio: 'ignore', shell: IS_WIN })
    if (probe.status === 0)
      return cmd
  }
  throw new Error('未检测到 pnpx 或 npx，请先安装 Node.js / pnpm。')
}

/** 下载文本内容，同时支持 file:// 本地路径与 HTTP(S)。 */
async function fetchText(url) {
  if (url.startsWith('file://'))
    return readFileSync(new URL(url), 'utf8')

  const response = await fetch(url)
  if (!response.ok)
    throw new Error(`下载失败（HTTP ${response.status}）：${url}`)
  return await response.text()
}

/** 原子覆盖目标文件，避免中途失败损坏原内容。 */
function writeFileAtomic(filePath, content) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    writeFileSync(tmpPath, content, 'utf8')
    renameSync(tmpPath, filePath)
  }
  catch (error) {
    rmSync(tmpPath, { force: true })
    throw error
  }
}

/** 维护规范引用首行：文件不存在时写入 fallbackLine；已存在且首行不在 skipLines 中时插入 insertLine。 */
function ensureReferenceHeader(fileName, insertLine, fallbackLine, skipLines = [insertLine]) {
  const target = join(process.cwd(), fileName)
  if (!existsSync(target)) {
    writeFileAtomic(target, `${fallbackLine}\n`)
    return
  }

  const raw = readFileSync(target, 'utf8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const hasBom = RE_BOM.test(raw)
  const content = hasBom ? raw.slice(1) : raw
  const firstLine = content.split(RE_FIRST_LINE, 1)[0]
  if (skipLines.includes(firstLine))
    return

  const next = `${hasBom ? '\uFEFF' : ''}${insertLine}${eol}${content}`
  writeFileAtomic(target, next)
}

/** 下载覆盖 CODING_PRACTICES.md，并按约定更新 AGENTS.md 与 CLAUDE.md 首行引用。 */
async function installCodingPractices() {
  const url = process.env.CODING_PRACTICES_URL || DEFAULT_CODING_URL
  console.log('\n正在更新 CODING_PRACTICES.md...')
  const text = await fetchText(url)
  writeFileAtomic(join(process.cwd(), 'CODING_PRACTICES.md'), text)
  ensureReferenceHeader('AGENTS.md', CODING_REF_LINE, CODING_REF_LINE)
  // CLAUDE.md 已存在时在顶部引入 @CODING_PRACTICES.md；不存在时新建并仅写入 @AGENTS.md，重复执行保持幂等。
  ensureReferenceHeader('CLAUDE.md', CODING_REF_LINE, AGENTS_REF_LINE, [CODING_REF_LINE, AGENTS_REF_LINE])
  console.log('已完成 CODING_PRACTICES.md 与 AGENTS.md / CLAUDE.md 引用更新。')
}

/** 调用 skills CLI 直接安装指定仓库内选中的 skills 到项目 .agents/skills。 */
function installSkillRepo(runner, repo, skillArgs) {
  const args = ['skills', 'add', repo, '--agent', 'universal', '--skill', ...skillArgs, '-y']
  console.log(`\n> ${runner} ${args.join(' ')}`)
  const result = spawnSync(runner, args, { stdio: 'inherit', shell: IS_WIN })
  if (result.error)
    throw result.error
  if (result.status !== 0)
    throw new Error(`安装 ${repo} 失败（退出码 ${result.status ?? 1}）。`)
}

/** 渲染交互式键盘多选 TUI，返回用户最终确认的条目列表；取消返回 null。 */
async function selectItemsTui() {
  if (!process.stdin.isTTY) {
    throw new Error('交互式多选需要终端 TTY；非交互环境请使用 --all 或 --coding-only。')
  }

  let query = ''
  let cursor = 0
  let scroll = 0
  let renderedLines = 0

  const getFiltered = () => {
    const q = query.trim().toLowerCase()
    if (!q)
      return ITEMS
    return ITEMS.filter(item =>
      item.name.toLowerCase().includes(q)
      || (item.repo && item.repo.toLowerCase().includes(q))
      || item.hint.toLowerCase().includes(q),
    )
  }

  const clearRendered = () => {
    if (renderedLines > 0) {
      process.stdout.write(`\r\x1B[${renderedLines}A\x1B[J`)
      renderedLines = 0
    }
  }

  const render = () => {
    const cols = Math.max(40, process.stdout.columns || 80)
    const rows = process.stdout.rows || 24
    const maxVisible = Math.min(12, Math.max(5, rows - 8))
    const filtered = getFiltered()

    if (filtered.length === 0) {
      cursor = 0
      scroll = 0
    }
    else {
      if (cursor >= filtered.length)
        cursor = filtered.length - 1
      if (cursor < 0)
        cursor = 0
      if (cursor < scroll)
        scroll = cursor
      if (cursor >= scroll + maxVisible)
        scroll = cursor - maxVisible + 1
      const maxScroll = Math.max(0, filtered.length - maxVisible)
      if (scroll > maxScroll)
        scroll = maxScroll
    }

    const lines = []
    lines.push(truncateText(`Search: ${query}█`, cols - 1))
    lines.push(`${ANSI.dim}${truncateText('↑↓ move, space select, ctrl+a select all, enter confirm, esc cancel', cols - 1)}${ANSI.reset}`)
    lines.push('')

    if (filtered.length === 0) {
      lines.push(`${ANSI.dim}  (no matching skills)${ANSI.reset}`)
    }
    else {
      if (scroll > 0)
        lines.push(`${ANSI.dim}  ↑ ${scroll} more${ANSI.reset}`)

      const visibleEnd = Math.min(filtered.length, scroll + maxVisible)
      for (let i = scroll; i < visibleEnd; i++) {
        const item = filtered[i]
        const active = i === cursor
        const prefix = active ? `${ANSI.cyan}>${ANSI.reset} ` : '  '
        const bullet = item.selected ? `${ANSI.green}●${ANSI.reset}` : `${ANSI.dim}○${ANSI.reset}`
        const plainSuffix = ` (${item.hint})`
        // 为前缀与圆点预留 4 列宽度，再按剩余列宽截断名称与提示。
        const bodyBudget = Math.max(16, cols - 5)
        const nameText = truncateText(item.name, bodyBudget)
        const hintBudget = Math.max(0, bodyBudget - [...nameText].reduce((w, ch) => w + charWidth(ch.codePointAt(0) ?? 0), 0))
        const hintText = hintBudget > 4 ? truncateText(plainSuffix, hintBudget) : ''
        const styledName = active ? `${ANSI.underline}${nameText}${ANSI.reset}` : nameText
        lines.push(`${prefix}${bullet} ${styledName}${ANSI.dim}${hintText}${ANSI.reset}`)
      }

      const remaining = filtered.length - visibleEnd
      if (remaining > 0)
        lines.push(`${ANSI.dim}  ↓ ${remaining} more${ANSI.reset}`)
    }

    lines.push('')
    const selectedItems = ITEMS.filter(item => item.selected)
    let summary = '(none)'
    if (selectedItems.length > 0) {
      const preview = selectedItems.slice(0, 3).map(item => item.name).join(', ')
      const extra = selectedItems.length > 3 ? ` +${selectedItems.length - 3} more` : ''
      summary = `${preview}${extra}`
    }
    lines.push(`${ANSI.green}Selected:${ANSI.reset} ${truncateText(summary, Math.max(20, cols - 11))}`)

    clearRendered()
    process.stdout.write(`${lines.join('\n')}\n`)
    renderedLines = lines.length
  }

  return await new Promise((resolve) => {
    readline.emitKeypressEvents(process.stdin)
    process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdout.write(ANSI.hideCursor)

    const cleanupTui = (onKeypress) => {
      process.stdin.removeListener('keypress', onKeypress)
      if (process.stdin.isTTY)
        process.stdin.setRawMode(false)
      process.stdin.pause()
      clearRendered()
      process.stdout.write(ANSI.showCursor)
    }

    function onKeypress(str, key = {}) {
      if (key.ctrl && key.name === 'c') {
        cleanupTui(onKeypress)
        console.log('已取消安装。')
        process.exitCode = 130
        resolve(null)
        return
      }

      if (key.name === 'escape') {
        if (query) {
          query = ''
          cursor = 0
          scroll = 0
          render()
          return
        }
        cleanupTui(onKeypress)
        console.log('已取消安装。')
        resolve(null)
        return
      }

      if (key.name === 'return' || key.name === 'enter') {
        const picked = ITEMS.filter(item => item.selected)
        cleanupTui(onKeypress)
        resolve(picked)
        return
      }

      const filtered = getFiltered()

      if (key.name === 'up') {
        if (filtered.length > 0)
          cursor = cursor > 0 ? cursor - 1 : filtered.length - 1
        render()
        return
      }

      if (key.name === 'down') {
        if (filtered.length > 0)
          cursor = cursor < filtered.length - 1 ? cursor + 1 : 0
        render()
        return
      }

      if (key.name === 'space') {
        if (filtered[cursor])
          filtered[cursor].selected = !filtered[cursor].selected
        render()
        return
      }

      if (key.ctrl && key.name === 'a') {
        if (filtered.length > 0) {
          const allSelected = filtered.every(item => item.selected)
          for (const item of filtered)
            item.selected = !allSelected
        }
        render()
        return
      }

      if (key.name === 'backspace') {
        if (query.length > 0) {
          query = query.slice(0, -1)
          cursor = 0
          scroll = 0
          render()
        }
        return
      }

      if (str && !key.ctrl && !key.meta && str >= ' ' && str !== '\x7F') {
        query += str
        cursor = 0
        scroll = 0
        render()
      }
    }

    process.stdin.on('keypress', onKeypress)
    render()
  })
}

/** 打印全部选中项的安装结果汇总（按菜单选中顺序）。 */
function printSummary(results) {
  console.log('\n安装结果汇总：')
  for (const entry of results) {
    const detail = entry.item.type === 'coding' ? 'CODING_PRACTICES.md' : entry.item.repo
    if (entry.ok) {
      console.log(`  ${ANSI.green}✓${ANSI.reset} ${entry.item.name} ${ANSI.dim}(${detail})${ANSI.reset}`)
    }
    else {
      console.log(`  ${ANSI.red}✗${ANSI.reset} ${entry.item.name} ${ANSI.dim}(${detail})${ANSI.reset} - ${entry.error}`)
    }
  }
}

async function main() {
  const flags = new Set(process.argv.slice(2))

  if (flags.has('--help') || flags.has('-h')) {
    printHelp()
    return
  }

  let selectedItems
  let isAllMode = false

  if (flags.has('--coding-only')) {
    selectedItems = ITEMS.filter(item => item.type === 'coding')
  }
  else if (flags.has('--all') || flags.has('-y')) {
    selectedItems = [...ITEMS]
    isAllMode = true
  }
  else {
    selectedItems = await selectItemsTui()
    if (!selectedItems)
      return
  }

  if (selectedItems.length === 0) {
    console.log('未选择任何安装项。')
    return
  }

  console.log(`已选择 ${selectedItems.length} 项：${selectedItems.map(item => item.name).join(', ')}`)

  const selectedSkills = selectedItems.filter(item => item.type === 'skill')
  const codingItem = selectedItems.find(item => item.type === 'coding')
  const results = new Map()

  if (selectedSkills.length > 0) {
    let runner = null
    try {
      runner = detectRunner()
    }
    catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      for (const item of selectedSkills)
        results.set(item.id, { item, ok: false, error: message })
    }

    if (runner) {
      for (const repo of REPO_ORDER) {
        const repoItems = selectedSkills.filter(item => item.repo === repo)
        if (repoItems.length === 0)
          continue
        const totalInRepo = ITEMS.filter(item => item.repo === repo).length
        const skillArgs = isAllMode || repoItems.length === totalInRepo
          ? ['*']
          : repoItems.map(item => item.name)
        try {
          installSkillRepo(runner, repo, skillArgs)
          for (const item of repoItems)
            results.set(item.id, { item, ok: true })
        }
        catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          for (const item of repoItems)
            results.set(item.id, { item, ok: false, error: message })
        }
      }
    }
  }

  if (codingItem) {
    try {
      await installCodingPractices()
      results.set(codingItem.id, { item: codingItem, ok: true })
    }
    catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      results.set(codingItem.id, { item: codingItem, ok: false, error: message })
    }
  }

  const orderedResults = selectedItems.map(item => results.get(item.id))
  printSummary(orderedResults)

  const failCount = orderedResults.filter(entry => !entry.ok).length
  if (failCount > 0) {
    const okCount = orderedResults.length - failCount
    console.log(`\n部分安装任务失败（成功 ${okCount} / 失败 ${failCount}）。`)
    process.exitCode = 1
    return
  }

  console.log('\n全部安装任务已完成。')
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
