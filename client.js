// ---------------------------------------------------------------------------
// dsh-liquid-glass · 浏览器半边（墨面：玻璃表面 + 衬线正文 + 界面组件定制）
// ---------------------------------------------------------------------------
//
// 版权 © 2025–2026 dongz · MIT 许可 · 保留署名 · AI-assisted by minimax-M4
// 版本指纹：b6691a4e9fe28e63b0cccb90（改头换面者指纹必然对不上）
//
// 实现原则：
//   1. 表面、描边、强调色走官方主题服务：ctx.theme.overrideTokens() 覆盖 --dsw-* 令牌；
//      字体走 ctx.theme.setFontFamily()。不替换任何宿主 UI 所有者，不改宿主 DOM 结构。
//   2. 组件级定制只挂在宿主已经发布的稳定钩子上（data-* 属性、全局 .md-code-block），
//      选择器一律重复属性抬高特异性，不写 !important 抢宿主规则（宿主自己用 !important 的除外）。
//   3. 文字颜色令牌不动，只改表面、描边与强调色，保证易读性。
//   4. 真模糊只落在输入卡与浮层上，消息滚动容器不加滤镜，长会话不掉帧。
//   5. 所有自有样式走 .dlg- 前缀，卸载插件即完全还原。

window.__ModuleLoader__.load({
  id: 'dsh-liquid-glass',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PLUGIN_NAME = '墨面'
    const PLUGIN_VERSION = '2.0.0'
    const COPYRIGHT_OWNER = 'dongz'
    const AI_GENERATOR = 'minimax-M4'
    const REPO_URL = 'https://github.com/songdongze/dsh-liquid-glass'
    const ISSUES_URL = 'https://github.com/songdongze/dsh-liquid-glass/issues'
    const AUTHOR_GITHUB = 'https://github.com/songdongze'
    // 反馈邮箱：注册好匿名转发邮箱后替换此行；置空则 About 卡片不显示邮箱行
    const AUTHOR_EMAIL = ''
    const COPYRIGHT_YEAR = '2025–2026'
    const COPYRIGHT_NOTICE = `© ${COPYRIGHT_YEAR} ${COPYRIGHT_OWNER} · MIT 许可 · 保留署名 · AI-assisted by ${AI_GENERATOR}`
    const FINGERPRINT = 'b6691a4e9fe28e63b0cccb90'

    // ------------------------------------------------------------------ 偏好
    const PREF_KEY = 'dlg:prefs'
    const BG_KEY = 'dlg:bg-image'
    const FONT_DB = 'dlg-fonts'
    const FONT_STORE = 'fonts'
    const FONT_KEY = 'custom'
    const FONT_FAMILY = 'DLG Custom'

    const DEFAULT_PREFS = {
      pack: 'mist',          // 主题包 id
      custom: false,         // 是否在主题包基础上改过单项
      glass: true,           // 外观总开关
      // 颜色
      accent: 'pack',        // 强调色：跟随主题包 | 色 id | custom
      accentColor: '#4A78D6', // 自定义主色
      bubbleColor: '',       // 我的气泡自定义色（空 = 跟随主色）
      bg: 'pack',            // 背景：主题包渐变 | 纯色 | 图片
      bgLight: '#EEF2F9',
      bgDark: '#0E1016',
      bgFit: 'cover',        // 填满 | 完整 | 平铺
      bgOpacity: 100,        // 背景图不透明度
      glow: 1,               // 背景光晕：0 没有 | 1 柔和 | 2 明显
      // 材质与背景
      material: 'glass',     // 磨砂玻璃 | 实心纸面 | 浮雕卡片 | 纯平
      level: 'standard',     // 玻璃强度：轻 | 标准 | 强
      line: 'hairline',      // 描边：无 | 细线 | 柔光 | 主色
      blur: true,            // 浮层与输入卡真模糊
      // 形状与间距
      radius: 'md',          // 硬朗 | 小 | 中 | 大 | 宿主默认
      density: 'normal',     // 紧凑 | 标准 | 宽松
      // 字体
      fontScope: 'content',  // 正文+标题 | 全界面 | 关闭
      fontMode: 'serif',     // 系统 | 衬线 | 等宽 | 自定义
      serifFont: 'noto',     // 衬线预设：思源宋体 | Cambria | 宋体系
      fontCustom: '',        // 自定义字体名列表（逗号分隔）
      fontFile: '',          // 上传字体文件名（仅显示用）
      weight: 'deep',        // 细 | 标准 | 加深 | 极深
      scale: 100,            // 字号倍率（百分比）
      leading: 'normal',     // 紧凑 | 标准 | 舒展
      // 界面组件
      sidebar: 'default',    // 侧栏：默认 | 浮岛
      winctlHover: false,   // 窗口按钮：鼠标移到右上角才显示
      scrollbar: 'default',  // 滚动条：默认 | 细胶囊 | 隐藏
      typo: 'default',       // 排版细节：默认 | 精致（链接 / 行内代码 / 引用 / 表格）
      header: 'glass',       // 顶栏：玻璃 | 透明无框 | 细线框 | 柔和实底
      inputStyle: 'glass',   // 输入框：玻璃 | 实心纸面 | 线框
      send: 'round',         // 发送键：主色 | 深墨反白 | 柔和渐变 | 线框 | 柔光 | 胶囊 | 流光
      sendFx: 'check',       // 发送键点击动画：无 | 勾号 | 涟漪 | 回弹 | 旋转 | 闪白
      bubble: 'soft',        // 我的消息：软气泡 | 细框 | 主色疏底 | 透新渐变
      bubbleRail: false,     // 我的消息右侧竖线
      reply: 'plain',        // 助手回复：直接排版 | 卡片 | 毛玻璃卡 | 左侧引线
      codeStyle: 'theme',    // 代码块：跟随主题 | 深色 | 线框 | 卡片
      heroLayout: 'center',  // 新对话页：居中 | 靠左 | 紧凑
      // 模型菜单与用量
      modelMenu: true,       // 自定义模型菜单（分类 / 排序子菜单 / 思考强度滑块 / 速率 / 悬停多维图）
      modelSort: 'host',     // 菜单默认排序：宿主顺序 | 名称 | 实测速率 | 累计消耗 | 上下文窗口 | 最近使用
      usageViz: true,        // 输入卡下方的当前模型用量实时可视化
      // 特效与性能
      silk: true,            // 任务完成后标题栏丝绸流光
      motion: true,          // 动效与过渡
      guard: true,           // 自定义背景下自动保证文字清晰
      perf: false,           // 性能模式
    }

    // 枚举白名单：偏好值会拼进 CSS，存的值被改坏时直接回落到默认。
    const ENUMS = {
      pack: ['native', 'mist', 'carbon', 'terracotta', 'dracula', 'neon', 'mocha', 'gruvbox', 'celadon', 'sakura', 'paper', 'custom'],
      accent: ['pack', 'custom', 'blue', 'teal', 'green', 'cinnabar', 'clay', 'rose', 'amber', 'violet', 'ink'],
      bg: ['pack', 'solid', 'image'],
      bgFit: ['cover', 'contain', 'tile'],
      material: ['glass', 'solid', 'emboss', 'paper'],
      level: ['soft', 'standard', 'strong'],
      line: ['none', 'hairline', 'glow', 'accent'],
      radius: ['hard', 'sm', 'md', 'lg', 'host'],
      density: ['compact', 'normal', 'relaxed'],
      fontScope: ['content', 'all', 'off'],
      fontMode: ['system', 'serif', 'mono', 'custom'],
      serifFont: ['noto', 'cambria', 'song'],
      weight: ['light', 'normal', 'deep', 'heavy'],
      leading: ['tight', 'normal', 'loose'],
      header: ['glass', 'clear', 'hairline', 'solid'],
      sidebar: ['default', 'island'],
      send: ['round', 'ink', 'gradient', 'outline', 'soft', 'pill', 'glow'],
      sendFx: ['none', 'check', 'ripple', 'pop', 'spin', 'flash'],
      scrollbar: ['default', 'thin', 'hidden'],
      typo: ['default', 'refined'],
      inputStyle: ['glass', 'solid', 'outline'],
      bubble: ['soft', 'outline', 'solid', 'gradient'],
      reply: ['plain', 'card', 'glass', 'quote'],
      codeStyle: ['theme', 'dark', 'outline', 'card'],
      heroLayout: ['center', 'left', 'compact'],
      modelSort: ['host', 'name', 'speed', 'spend', 'context', 'recent'],
    }

    const store = {
      prefs: { ...DEFAULT_PREFS },
      bgImage: '', bgName: '',
      status: '', scheme: 'light',
      // 窗口按钮这一项在当前宿主里的落地情况：off 关着 | dom 页面里有按钮、已改样式
      // | native 系统原生标题栏按钮、页面里没有可改的元素 | none 当前环境没有窗口按钮
      winctlState: 'off',
      // 自定义模型分类：list 是分类本身，map 是「供应商/模型 → 分类 id」
      cats: { list: [], map: {} },
    }
    const listeners = new Set()
    let applyAll = () => {}
    let refreshStyle = () => {}

    const emit = () => { for (const fn of [...listeners]) fn() }

    /** 旧版本偏好 → 新结构；未知键丢弃，类型或枚举不对的回落默认。 */
    function normalizePrefs(raw) {
      const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
      const merged = { ...DEFAULT_PREFS, ...src }
      if (src.fontScope === undefined && typeof src.serif === 'string') {
        merged.fontScope = src.serif === 'all' ? 'all' : src.serif === 'off' ? 'off' : 'content'
      }
      if (src.fontMode === undefined && typeof src.font === 'string') {
        merged.fontMode = src.font === 'custom' ? 'custom' : 'serif'
        if (src.font === 'cambria' || src.font === 'song') merged.serifFont = src.font
      }
      if (src.accentColor === undefined && typeof src.customColor === 'string') merged.accentColor = src.customColor
      const out = {}
      for (const [key, fallback] of Object.entries(DEFAULT_PREFS)) {
        const value = merged[key]
        if (typeof value !== typeof fallback) { out[key] = fallback; continue }
        if (ENUMS[key] && !ENUMS[key].includes(value)) { out[key] = fallback; continue }
        out[key] = value
      }
      out.scale = Math.min(140, Math.max(80, Number(out.scale) || 100))
      out.bgOpacity = Math.min(100, Math.max(0, Number(out.bgOpacity)))
      if (!Number.isFinite(out.bgOpacity)) out.bgOpacity = 100
      out.glow = [0, 1, 2].includes(out.glow) ? out.glow : 1
      if (!/^#[0-9a-fA-F]{3,8}$/u.test(out.accentColor)) out.accentColor = DEFAULT_PREFS.accentColor
      if (!/^#[0-9a-fA-F]{3,8}$/u.test(out.bgLight)) out.bgLight = DEFAULT_PREFS.bgLight
      if (!/^#[0-9a-fA-F]{3,8}$/u.test(out.bgDark)) out.bgDark = DEFAULT_PREFS.bgDark
      if (out.bubbleColor !== '' && !/^#[0-9a-fA-F]{3,8}$/u.test(out.bubbleColor)) out.bubbleColor = ''
      return out
    }

    try {
      store.prefs = normalizePrefs(JSON.parse(localStorage.getItem(PREF_KEY) || '{}'))
    } catch { /* 存储不可用时用默认值 */ }
    try { store.bgImage = localStorage.getItem(BG_KEY) || '' } catch { /* 忽略 */ }

    function savePrefs() {
      try { localStorage.setItem(PREF_KEY, JSON.stringify(store.prefs)) } catch { /* 忽略 */ }
    }

    function setPrefs(patch, live) {
      store.prefs = normalizePrefs({ ...store.prefs, ...patch })
      savePrefs()
      applyAll(live)
      emit()
    }

    /** 图片单独一个键：写偏好时不带上它，拖滑块不会反复写大字符串。 */
    function setBgImage(data) {
      store.bgImage = data
      try {
        if (data) localStorage.setItem(BG_KEY, data)
        else localStorage.removeItem(BG_KEY)
      } catch { store.status = '图片较大，未能保存，本次会话内有效' }
      applyAll()
      emit()
    }

    function useStore() {
      const [, bump] = React.useReducer((n) => n + 1, 0)
      React.useEffect(() => {
        listeners.add(bump)
        return () => { listeners.delete(bump) }
      }, [])
      return store
    }

    // ------------------------------------------------------------------ 颜色工具
    const clamp255 = (n) => Math.min(255, Math.max(0, Math.round(n)))
    const shift = (rgb, n) => [clamp255(rgb[0] + n), clamp255(rgb[1] + n), clamp255(rgb[2] + n)]
    const rgba = (rgb, a) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`
    const solid = (rgb) => `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
    const safeColor = (value, fallback) => (/^#[0-9a-fA-F]{3,8}$/u.test(String(value || '')) ? String(value) : fallback)

    const hexToRgb = (hex) => {
      const raw = String(hex || '').replace('#', '')
      const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
      if (!/^[0-9a-fA-F]{6}$/u.test(full)) return [74, 120, 214]
      return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
    }

    const rgbToHsl = ([r, g, b]) => {
      const rn = r / 255
      const gn = g / 255
      const bn = b / 255
      const max = Math.max(rn, gn, bn)
      const min = Math.min(rn, gn, bn)
      const l = (max + min) / 2
      if (max === min) return [0, 0, l]
      const d = max - min
      const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      const hue = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
      return [(hue / 6) * 360, s, l]
    }

    const hslToRgb = ([h, s, l]) => {
      const c = (1 - Math.abs(2 * l - 1)) * s
      const hp = (((h % 360) + 360) % 360) / 60
      const x = c * (1 - Math.abs((hp % 2) - 1))
      const m = l - c / 2
      const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]
      return [clamp255((r + m) * 255), clamp255((g + m) * 255), clamp255((b + m) * 255)]
    }

    const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

    /** 把所选颜色调成在浅色 / 深色表面上都够对比的强调色：太浅就压暗，太暗就提亮。 */
    function fitAccent(h, s, l0, against, step) {
      let l = l0
      for (let i = 0; i < 70 && contrast(hslToRgb([h, s, l]), against) < 4.7; i++) l += step * 0.01
      return hslToRgb([h, s, Math.min(0.92, Math.max(0.08, l))])
    }

    // ------------------------------------------------------------------ 字体
    const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace'])

    /** 把用户输入规范成安全的 CSS font-family 列表（与宿主 normalizeFontFamily 同规则）。 */
    function normalizeFamily(value) {
      return String(value || '')
        .split(',')
        .map((name) => name.replace(/["'\\<>\u0000-\u001f\u007f]/gu, '').replace(/\s+/gu, ' ').trim())
        .filter((name) => name !== '')
        .map((name) => (GENERIC.has(name.toLowerCase()) ? name : `"${name}"`))
        .join(', ')
    }

    // 思源宋体（Noto Serif SC）是可变字体，300–900 都有真实字重，中英文一致，
    // 所以默认把它放在最前面；Cambria 只有常规与粗体两档。
    const FONT_PRESETS = {
      noto: '"Noto Serif SC", "Source Han Serif SC", "思源宋体", "华文中宋", "宋体", serif',
      cambria: '"Cambria", "Noto Serif SC", "Source Han Serif SC", "思源宋体", "华文中宋", "宋体", serif',
      song: '"华文中宋", "宋体", "新宋体", "SimSun", serif',
    }
    const MONO_STACK = '"JetBrains Mono", "Cascadia Mono", "SF Mono", Consolas, "Sarasa Mono SC", "Microsoft YaHei", monospace'

    /** 当前字体族；「系统」返回空串，调用方据此不写任何字体令牌。 */
    function fontStack() {
      const prefs = store.prefs
      if (prefs.fontMode === 'system') return ''
      if (prefs.fontMode === 'mono') return MONO_STACK
      if (prefs.fontMode === 'custom') {
        const names = normalizeFamily(prefs.fontCustom)
        const head = [`"${FONT_FAMILY}"`, names].filter((part) => part !== '').join(', ')
        return head + ', ' + FONT_PRESETS[prefs.serifFont]
      }
      return FONT_PRESETS[prefs.serifFont]
    }

    // 字重阶梯：正文、强调、标题、表格、表头、小字各取一档，层次来自真实字重而不是合成粗体。
    const WEIGHTS = {
      light: { base: 400, strong: 600, head: 600, table: 400, thead: 600, small: 400, smallStrong: 600 },
      normal: { base: 500, strong: 700, head: 700, table: 500, thead: 700, small: 400, smallStrong: 700 },
      deep: { base: 600, strong: 800, head: 800, table: 600, thead: 800, small: 500, smallStrong: 800 },
      heavy: { base: 700, strong: 900, head: 900, table: 700, thead: 900, small: 600, smallStrong: 900 },
    }

    function weightFor(role, w) {
      if (role.startsWith('small')) return role.includes('strong') ? w.smallStrong : w.small
      if (role.includes('strong')) return w.strong
      if (role.startsWith('h')) return w.head
      if (role === 'table') return w.table
      if (role === 'table-head') return w.thead
      return w.base
    }

    const LEADING = { tight: 0.94, normal: 1.08, loose: 1.26 }

    // 正文与标题的字阶（宿主的 markdown 阶梯）。小字界面字阶（xs-13 / s-14 等）不动，
    // 所以「正文衬线、界面无衬线」不需要任何选择器。
    const MD_ROLES = [
      'base', 'base-italic', 'base-strong', 'base-strong-italic',
      'small', 'small-italic', 'small-strong', 'small-strong-italic',
      'h1', 'h2', 'h3', 'h4', 'table', 'table-head',
    ]
    const MD_PARTS = ['font-style', 'font-weight', 'font-size', 'line-height', 'font-family']

    /** 宿主是否提供这些分件令牌；缺任何一个就不覆盖，避免 shorthand 失效。 */
    function ladderInfo() {
      const info = { ok: true, scaleOk: true }
      if (typeof document === 'undefined' || !document.body) return { ok: false, scaleOk: false }
      const computed = getComputedStyle(document.body)
      for (const role of MD_ROLES) {
        for (const part of MD_PARTS) {
          const value = computed.getPropertyValue('--dsw-font-markdown-' + role + '-' + part).trim()
          if (value === '') info.ok = false
          // 字号倍率要用 calc() 乘在宿主的字号上，只有长度值才安全。
          if (part === 'font-size' && !/^-?[\d.]+(px|rem|em|pt|%)$/u.test(value)) info.scaleOk = false
        }
      }
      return info
    }

    function fontTokens(info) {
      const prefs = store.prefs
      const stack = fontStack()
      // 宿主没有这套分件令牌时 shorthand 会失效，整组都不写。
      if (stack === '' || !info.ok) return {}
      const weights = WEIGHTS[prefs.weight] || WEIGHTS.deep
      const scale = info.scaleOk ? Math.min(140, Math.max(80, Number(prefs.scale) || 100)) / 100 : 1
      const leading = LEADING[prefs.leading] || LEADING.normal
      const tokens = {}
      for (const role of MD_ROLES) {
        const p = '--dsw-font-markdown-' + role
        const weight = weightFor(role, weights)
        // 用宿主自己的分件令牌拼 shorthand：字号、字重、行高都跟着官方设置走，
        // 这里只换字体族，并按倍率放大字号与行高。
        const value = `var(${p}-font-style) ${weight} calc(var(${p}-font-size) * ${scale}) / calc(var(${p}-line-height) * ${leading}) ${stack}`
        tokens[p] = { light: value, dark: value }
        tokens[p + '-font-weight'] = { light: String(weight), dark: String(weight) }
        tokens[p + '-font-family'] = { light: stack, dark: stack }
      }
      return tokens
    }

    // ------------------------------------------------- 上传字体文件（FontFace + IndexedDB）
    function idb() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') { reject(new Error('no indexedDB')); return }
        const req = indexedDB.open(FONT_DB, 1)
        req.onupgradeneeded = () => { req.result.createObjectStore(FONT_STORE) }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
    }

    async function idbPut(value) {
      const db = await idb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FONT_STORE, 'readwrite')
        tx.objectStore(FONT_STORE).put(value, FONT_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    }

    async function idbGet() {
      const db = await idb()
      const value = await new Promise((resolve, reject) => {
        const tx = db.transaction(FONT_STORE, 'readonly')
        const req = tx.objectStore(FONT_STORE).get(FONT_KEY)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return value
    }

    async function idbDelete() {
      const db = await idb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FONT_STORE, 'readwrite')
        tx.objectStore(FONT_STORE).delete(FONT_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    }

    let fontFace = null

    /** 把字体数据注册成页面可用的 FontFace；成功后重算一次令牌。 */
    function mountFontFace(buffer) {
      if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return false
      try {
        const face = new FontFace(FONT_FAMILY, buffer)
        document.fonts.add(face)
        fontFace = face
        face.load().then(() => { applyAll(); emit() }, () => { store.status = '字体文件无法加载'; emit() })
        return true
      } catch {
        store.status = '字体文件格式不支持'
        return false
      }
    }

    async function loadStoredFont() {
      try {
        const buffer = await idbGet()
        if (buffer) mountFontFace(buffer)
      } catch { /* 没有存过字体或存储不可用 */ }
    }

    function pickFontFile() {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.ttf,.otf,.woff,.woff2,font/*'
      input.onchange = () => {
        const file = input.files && input.files[0]
        if (!file) return
        file.arrayBuffer().then(async (buffer) => {
          if (!mountFontFace(buffer)) { emit(); return }
          try { await idbPut(buffer) } catch { store.status = '字体未能保存，本次会话内有效' }
          setPrefs({ fontMode: 'custom', fontFile: file.name, custom: true })
        }, () => { store.status = '字体读取失败'; emit() })
      }
      input.click()
    }

    async function clearFontFile() {
      if (fontFace && typeof document !== 'undefined' && document.fonts) document.fonts.delete(fontFace)
      fontFace = null
      try { await idbDelete() } catch { /* 忽略 */ }
      setPrefs({ fontFile: '', fontMode: store.prefs.fontMode === 'custom' ? 'serif' : store.prefs.fontMode, custom: true })
    }

    // ------------------------------------------------------------------ 主题包
    // 强调色的亮度对齐宿主原色（浅色约 4.5:1 对白底，深色约 6:1 对深色表面），
    // 所以换色不会让按钮、链接、开关出现看不清的组合。
    const ACCENTS = {
      blue: { name: '黛蓝', light: [52, 104, 214], dark: [110, 160, 255], tintLight: [228, 237, 253], tintDark: [52, 65, 91] },
      teal: { name: '青瓷', light: [14, 124, 116], dark: [64, 180, 172], tintLight: [214, 240, 236], tintDark: [30, 62, 58] },
      green: { name: '竹青', light: [36, 128, 72], dark: [84, 186, 116], tintLight: [220, 242, 224], tintDark: [34, 64, 42] },
      cinnabar: { name: '朱砂', light: [196, 58, 44], dark: [255, 128, 112], tintLight: [252, 228, 224], tintDark: [72, 38, 34] },
      clay: { name: '陶土橙', light: [178, 84, 46], dark: [238, 146, 104], tintLight: [250, 232, 222], tintDark: [70, 44, 34] },
      rose: { name: '樱粉', light: [200, 62, 120], dark: [236, 120, 164], tintLight: [253, 228, 238], tintDark: [72, 38, 52] },
      amber: { name: '琥珀', light: [166, 98, 10], dark: [214, 150, 52], tintLight: [252, 238, 214], tintDark: [70, 52, 26] },
      violet: { name: '藤紫', light: [116, 76, 208], dark: [170, 140, 255], tintLight: [236, 228, 252], tintDark: [52, 42, 84] },
      ink: { name: '墨', light: [43, 47, 54], dark: [150, 156, 166], tintLight: [232, 234, 238], tintDark: [52, 56, 64] },
    }

    // 浅色表面刻意贴近白色：通透感来自不透明度而不是把底色调暗，文字对比度不被拉低。
    const PACKS = {
      mist: {
        name: '晨雾玻璃', desc: '半透明磨砂玻璃与柔和环境光晕',
        level: 'standard', radius: 'md', blur: true, accent: 'blue', serifFont: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [250, 251, 254], layer: [255, 255, 255], side: [244, 246, 251], input: [255, 255, 255], card: [255, 255, 255], overlay: [252, 253, 255], menu: [253, 254, 255], code: [248, 250, 253], float: [40, 42, 48] },
        dark: { base: [20, 22, 28], layer: [30, 32, 40], side: [14, 16, 22], input: [28, 30, 38], card: [34, 36, 44], overlay: [38, 40, 48], menu: [40, 42, 50], code: [18, 20, 26], float: [30, 32, 40] },
        backdrop: {
          light: 'radial-gradient(1200px 800px at 12% -10%, #CFE0FF 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, #E4D9FF 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #FFE6D8 0%, transparent 60%), #EEF2F9',
          dark: 'radial-gradient(1200px 800px at 12% -10%, rgba(58, 92, 176, 0.42) 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, rgba(96, 70, 168, 0.38) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(150, 84, 60, 0.28) 0%, transparent 60%), #0E1016',
        },
      },
      paper: {
        name: '纸墨书卷', desc: '宣纸底色、朱砂点缀，更不透明更耐读',
        level: 'soft', radius: 'sm', blur: false, accent: 'cinnabar', serifFont: 'song', weight: 'normal', leading: 'normal',
        light: { base: [252, 250, 245], layer: [255, 253, 248], side: [247, 244, 237], input: [255, 254, 250], card: [255, 254, 251], overlay: [253, 251, 246], menu: [254, 252, 247], code: [246, 243, 236], float: [52, 44, 38] },
        dark: { base: [26, 24, 21], layer: [34, 31, 27], side: [20, 18, 16], input: [32, 29, 25], card: [38, 35, 30], overlay: [42, 38, 33], menu: [44, 40, 35], code: [22, 20, 18], float: [36, 32, 28] },
        backdrop: {
          light: 'radial-gradient(1100px 700px at 10% -10%, #F3E3C8 0%, transparent 60%), radial-gradient(900px 650px at 90% 0%, #F0D9CF 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E7E0CF 0%, transparent 60%), #F6F1E7',
          dark: 'radial-gradient(1100px 700px at 10% -10%, rgba(150, 110, 60, 0.28) 0%, transparent 60%), radial-gradient(900px 650px at 90% 0%, rgba(120, 60, 50, 0.22) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(90, 80, 60, 0.2) 0%, transparent 60%), #12100E',
        },
      },
      celadon: {
        name: '竹韵青瓷', desc: '青瓷釉色与竹影，安静清爽',
        level: 'standard', radius: 'md', blur: true, accent: 'teal', serifFont: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [248, 251, 249], layer: [255, 255, 255], side: [241, 246, 243], input: [255, 255, 255], card: [255, 255, 255], overlay: [251, 253, 252], menu: [252, 254, 253], code: [244, 248, 246], float: [34, 48, 44] },
        dark: { base: [17, 23, 21], layer: [26, 34, 31], side: [13, 18, 16], input: [24, 31, 28], card: [30, 38, 35], overlay: [34, 43, 39], menu: [36, 45, 41], code: [15, 20, 18], float: [26, 34, 31] },
        backdrop: {
          light: 'radial-gradient(1200px 800px at 12% -10%, #CFEBDD 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, #D8F0E4 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E6F2D6 0%, transparent 60%), #EDF5F0',
          dark: 'radial-gradient(1200px 800px at 12% -10%, rgba(40, 120, 96, 0.36) 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, rgba(60, 110, 90, 0.3) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(90, 110, 60, 0.24) 0%, transparent 60%), #0C1110',
        },
      },
      sakura: {
        name: '落樱手账', desc: '樱粉柔光与手账质感，圆角更大',
        level: 'soft', radius: 'lg', blur: true, accent: 'rose', serifFont: 'noto', weight: 'normal', leading: 'loose',
        light: { base: [253, 249, 251], layer: [255, 255, 255], side: [249, 242, 245], input: [255, 255, 255], card: [255, 255, 255], overlay: [254, 251, 252], menu: [254, 252, 253], code: [249, 244, 247], float: [58, 40, 48] },
        dark: { base: [26, 20, 24], layer: [35, 27, 32], side: [20, 15, 19], input: [32, 25, 30], card: [40, 31, 37], overlay: [44, 34, 40], menu: [46, 36, 42], code: [22, 17, 20], float: [36, 28, 33] },
        backdrop: {
          light: 'radial-gradient(1100px 750px at 10% -10%, #FFD9E6 0%, transparent 58%), radial-gradient(950px 700px at 90% 0%, #FFE6D9 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E9DCFF 0%, transparent 60%), #F8F1F4',
          dark: 'radial-gradient(1100px 750px at 10% -10%, rgba(170, 70, 110, 0.34) 0%, transparent 58%), radial-gradient(950px 700px at 90% 0%, rgba(160, 90, 60, 0.26) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(100, 70, 160, 0.28) 0%, transparent 60%), #120E11',
        },
      },
      // 下面几套是社区里口碑最好的配色方向：底色、强调色、圆角与背景光晕整套换掉，
      // 一眼能认出是哪一套。强调色都预先校过对比度（浅色对白底、深色对深底 ≥ 4.5:1）。
      carbon: {
        name: '碳黑极夜', desc: '碳黑底配科技蓝，干净利落',
        level: 'standard', radius: 'md', blur: true, accentSpec: {
          name: '科技蓝', light: [1, 105, 204], dark: [51, 156, 255], tintLight: [224, 238, 252], tintDark: [22, 40, 62],
        },
        serifFont: 'noto', weight: 'normal', leading: 'normal',
        light: { base: [255, 255, 255], layer: [255, 255, 255], side: [247, 248, 250], input: [255, 255, 255], card: [255, 255, 255], overlay: [255, 255, 255], menu: [255, 255, 255], code: [246, 247, 249], float: [24, 24, 27] },
        dark: { base: [9, 9, 11], layer: [24, 24, 27], side: [14, 14, 17], input: [24, 24, 27], card: [28, 28, 32], overlay: [32, 32, 36], menu: [32, 32, 36], code: [18, 18, 21], float: [38, 38, 42] },
        backdrop: {
          light: 'radial-gradient(1100px 700px at 10% -10%, #DCE9FB 0%, transparent 58%), radial-gradient(900px 640px at 92% 0%, #E8EEF8 0%, transparent 55%), #F4F6FA',
          dark: 'radial-gradient(1100px 700px at 12% -10%, rgba(51, 156, 255, 0.22) 0%, transparent 58%), radial-gradient(900px 640px at 90% 0%, rgba(51, 156, 255, 0.1) 0%, transparent 55%), #09090B',
        },
      },
      terracotta: {
        name: '陶土暖调', desc: '暖纸底配陶土橙，像旧书页',
        level: 'soft', radius: 'md', blur: true, accentSpec: {
          name: '陶土橙', light: [181, 83, 47], dark: [224, 138, 106], tintLight: [250, 235, 228], tintDark: [62, 38, 30],
        },
        serifFont: 'song', weight: 'normal', leading: 'normal',
        light: { base: [250, 249, 245], layer: [255, 254, 251], side: [244, 241, 234], input: [255, 254, 251], card: [255, 254, 251], overlay: [252, 251, 248], menu: [253, 252, 249], code: [246, 243, 237], float: [31, 30, 29] },
        dark: { base: [20, 20, 20], layer: [32, 31, 30], side: [16, 16, 16], input: [32, 31, 30], card: [38, 37, 35], overlay: [42, 41, 39], menu: [42, 41, 39], code: [26, 25, 24], float: [48, 46, 44] },
        backdrop: {
          light: 'radial-gradient(1000px 680px at 12% -10%, #F6E3D6 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, #F3E7DA 0%, transparent 55%), #FAF9F5',
          dark: 'radial-gradient(1000px 680px at 12% -10%, rgba(217, 119, 87, 0.2) 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, rgba(217, 119, 87, 0.08) 0%, transparent 55%), #141414',
        },
      },
      dracula: {
        name: '德古拉', desc: '暗紫底配吸血鬼粉，夜间护眼',
        level: 'standard', radius: 'md', blur: true, accentSpec: {
          name: '吸血鬼粉', light: [194, 37, 92], dark: [255, 121, 198], tintLight: [252, 231, 243], tintDark: [68, 36, 58],
        },
        serifFont: 'noto', weight: 'normal', leading: 'normal',
        light: { base: [250, 248, 252], layer: [255, 255, 255], side: [243, 240, 248], input: [255, 255, 255], card: [255, 255, 255], overlay: [252, 251, 254], menu: [253, 252, 254], code: [245, 242, 249], float: [40, 42, 54] },
        dark: { base: [25, 26, 33], layer: [40, 42, 54], side: [20, 21, 28], input: [40, 42, 54], card: [44, 46, 60], overlay: [48, 50, 64], menu: [48, 50, 64], code: [30, 31, 40], float: [68, 71, 90] },
        backdrop: {
          light: 'radial-gradient(1000px 680px at 12% -10%, #F3DDF0 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, #E3E0FA 0%, transparent 55%), #F7F4FA',
          dark: 'radial-gradient(1000px 680px at 12% -10%, rgba(255, 121, 198, 0.2) 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, rgba(189, 147, 249, 0.18) 0%, transparent 55%), #191A21',
        },
      },
      neon: {
        name: '霓虹矩阵', desc: '黑底荧光绿，终端机质感',
        level: 'strong', radius: 'sm', blur: true, accentSpec: {
          name: '荧光绿', light: [10, 122, 44], dark: [0, 255, 65], tintLight: [222, 247, 228], tintDark: [10, 48, 20],
        },
        serifFont: 'noto', weight: 'normal', leading: 'normal',
        light: { base: [244, 252, 246], layer: [255, 255, 255], side: [236, 248, 239], input: [255, 255, 255], card: [255, 255, 255], overlay: [250, 255, 251], menu: [250, 255, 251], code: [238, 248, 240], float: [6, 26, 10] },
        dark: { base: [0, 10, 0], layer: [6, 22, 8], side: [0, 6, 0], input: [6, 22, 8], card: [8, 28, 10], overlay: [10, 32, 12], menu: [10, 32, 12], code: [4, 18, 6], float: [14, 44, 18] },
        backdrop: {
          light: 'radial-gradient(900px 620px at 12% -10%, #D8F5DE 0%, transparent 58%), radial-gradient(820px 560px at 90% 0%, #E6F7E4 0%, transparent 55%), #F2FBF4',
          dark: 'radial-gradient(900px 620px at 12% -10%, rgba(0, 255, 65, 0.16) 0%, transparent 58%), radial-gradient(820px 560px at 90% 0%, rgba(0, 255, 65, 0.08) 0%, transparent 55%), #000A00',
        },
      },
      mocha: {
        name: '摩卡奶咖', desc: '奶咖底配丁香紫，柔和耐看',
        level: 'standard', radius: 'lg', blur: true, accentSpec: {
          name: '丁香紫', light: [136, 57, 239], dark: [203, 166, 247], tintLight: [236, 224, 250], tintDark: [48, 38, 72],
        },
        serifFont: 'noto', weight: 'normal', leading: 'relaxed',
        light: { base: [243, 244, 248], layer: [255, 255, 255], side: [235, 237, 243], input: [255, 255, 255], card: [255, 255, 255], overlay: [249, 250, 252], menu: [250, 250, 253], code: [238, 240, 246], float: [76, 79, 105] },
        dark: { base: [17, 17, 27], layer: [30, 30, 46], side: [12, 12, 20], input: [30, 30, 46], card: [36, 39, 58], overlay: [42, 45, 66], menu: [42, 45, 66], code: [24, 24, 37], float: [88, 91, 112] },
        backdrop: {
          light: 'radial-gradient(1000px 680px at 12% -10%, #EDE5FA 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, #F7EAF2 0%, transparent 55%), #F3F4F8',
          dark: 'radial-gradient(1000px 680px at 12% -10%, rgba(203, 166, 247, 0.2) 0%, transparent 60%), radial-gradient(900px 620px at 90% 0%, rgba(245, 194, 231, 0.12) 0%, transparent 55%), #11111B',
        },
      },
      gruvbox: {
        name: '暖金复古', desc: '牛皮纸底配暖金，复古终端',
        level: 'soft', radius: 'sm', blur: false, accentSpec: {
          name: '暖金', light: [143, 90, 10], dark: [250, 189, 47], tintLight: [248, 236, 208], tintDark: [70, 56, 24],
        },
        serifFont: 'song', weight: 'normal', leading: 'normal',
        light: { base: [253, 246, 220], layer: [254, 249, 230], side: [248, 240, 210], input: [254, 249, 230], card: [254, 249, 230], overlay: [252, 245, 218], menu: [253, 246, 222], code: [247, 239, 212], float: [60, 56, 54] },
        dark: { base: [40, 40, 40], layer: [60, 56, 54], side: [32, 32, 32], input: [60, 56, 54], card: [66, 62, 60], overlay: [72, 68, 66], menu: [72, 68, 66], code: [48, 46, 44], float: [80, 73, 69] },
        backdrop: {
          light: 'radial-gradient(900px 620px at 12% -10%, #F8EBCB 0%, transparent 58%), radial-gradient(820px 560px at 90% 0%, #F7E6CE 0%, transparent 55%), #FCF5DC',
          dark: 'radial-gradient(900px 620px at 12% -10%, rgba(250, 189, 47, 0.14) 0%, transparent 58%), radial-gradient(820px 560px at 90% 0%, rgba(250, 189, 47, 0.07) 0%, transparent 55%), #282828',
        },
      },
      native: {
        name: '原生界面', desc: '不改表面与背景，只保留字体',
        native: true,
        level: 'soft', radius: 'host', blur: false, accent: 'blue', serifFont: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [255, 255, 255], layer: [255, 255, 255], side: [249, 250, 251], input: [255, 255, 255], card: [255, 255, 255], overlay: [255, 255, 255], menu: [255, 255, 255], code: [245, 246, 247], float: [40, 42, 48] },
        dark: { base: [21, 21, 23], layer: [44, 44, 46], side: [21, 21, 23], input: [44, 44, 46], card: [44, 44, 46], overlay: [53, 54, 56], menu: [53, 54, 56], code: [27, 27, 28], float: [30, 32, 40] },
        backdrop: { light: '#FFFFFF', dark: '#151517' },
      },
    }

    const PACK_ORDER = ['native', 'mist', 'carbon', 'terracotta', 'dracula', 'neon', 'mocha', 'gruvbox', 'celadon', 'sakura', 'paper', 'custom']

    // ------------------------------------------------------------------ 自定义颜色
    let accentCache = { key: '', spec: null }

    /** 一个颜色 → 浅 / 深两版强调色与浅色底，亮度自动拟合到可读区间。 */
    function customAccent(hex) {
      const key = safeColor(hex, '#4A78D6')
      if (accentCache.key === key) return accentCache.spec
      const [h, s0, l0] = rgbToHsl(hexToRgb(key))
      const tint = (l, k = 1) => hslToRgb([h, Math.min(0.62, Math.max(0.1, s0)) * k, l])
      const spec = {
        name: '自定义',
        light: fitAccent(h, Math.min(0.75, s0), l0, [255, 255, 255], -1),
        dark: fitAccent(h, Math.min(0.75, s0), l0, [20, 22, 28], 1),
        tintLight: tint(0.93, 0.5),
        tintDark: tint(0.26, 0.45),
      }
      accentCache = { key, spec }
      return spec
    }

    let customCache = { key: '', pack: null }

    /** 用一个颜色生成整套外观：表面只取色相、亮度锁在安全区间，所以任何颜色都不会把文字对比度拉低。 */
    function customPack(hex) {
      const key = safeColor(hex, '#4A78D6')
      if (customCache.key === key) return customCache.pack
      const [h, s0] = rgbToHsl(hexToRgb(key))
      const s = Math.min(0.62, Math.max(0.1, s0))
      const tint = (l, k = 1) => hslToRgb([h, s * k, l])
      const pack = {
        name: '自定义颜色', desc: '按所选颜色生成表面、背景与强调色',
        level: 'standard', radius: 'md', blur: true, accent: 'blue', serifFont: 'noto', weight: 'deep', leading: 'normal',
        accentSpec: customAccent(key),
        light: { base: tint(0.98, 0.5), layer: tint(0.995, 0.3), side: tint(0.965, 0.55), input: tint(0.995, 0.3), card: tint(0.995, 0.3), overlay: tint(0.985, 0.4), menu: tint(0.99, 0.35), code: tint(0.97, 0.5), float: hslToRgb([h, Math.min(0.3, s), 0.2]) },
        dark: { base: tint(0.085, 0.5), layer: tint(0.125, 0.5), side: tint(0.065, 0.5), input: tint(0.115, 0.5), card: tint(0.14, 0.5), overlay: tint(0.16, 0.5), menu: tint(0.17, 0.5), code: tint(0.075, 0.5), float: tint(0.15, 0.5) },
        backdrop: {
          light: `radial-gradient(1200px 800px at 12% -10%, ${solid(tint(0.9, 0.55))} 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, ${solid(tint(0.91, 0.5))} 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, ${solid(tint(0.91, 0.45))} 0%, transparent 60%), ${solid(tint(0.96, 0.35))}`,
          dark: `radial-gradient(1200px 800px at 12% -10%, ${rgba(tint(0.42), 0.34)} 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, ${rgba(tint(0.45, 0.9), 0.3)} 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, ${rgba(tint(0.42, 0.8), 0.24)} 0%, transparent 60%), ${solid(tint(0.06, 0.4))}`,
        },
      }
      customCache = { key, pack }
      return pack
    }

    const packOf = (id) => (id === 'custom' ? customPack(store.prefs.accentColor) : PACKS[id]) || PACKS.mist
    const currentPack = () => packOf(store.prefs.pack)
    const packAccent = (p) => p.accentSpec || ACCENTS[p.accent] || ACCENTS.blue

    function currentAccent() {
      const id = store.prefs.accent
      if (id === 'custom') return customAccent(store.prefs.accentColor)
      return ACCENTS[id] || packAccent(currentPack())
    }

    /** 我的气泡自定义色：浅色用淡色相、深色用暗色相，文字仍走宿主标签色。 */
    function bubbleSpec() {
      const hex = store.prefs.bubbleColor
      if (hex === '') return null
      const [h, s0] = rgbToHsl(hexToRgb(hex))
      const s = Math.min(0.62, Math.max(0.14, s0))
      return {
        light: { fill: hslToRgb([h, s * 0.5, 0.92]), wash: hslToRgb([h, s * 0.62, 0.84]), line: hslToRgb([h, Math.min(0.7, s0), 0.6]) },
        dark: { fill: hslToRgb([h, s * 0.45, 0.25]), wash: hslToRgb([h, s * 0.55, 0.32]), line: hslToRgb([h, Math.min(0.7, s0), 0.62]) },
      }
    }

    // ------------------------------------------------------------------ 材质与令牌
    // 各档位的不透明度。代码块与深色浮层始终接近不透明，优先保易读性。
    const LEVEL_ALPHA = {
      soft: { base: 0.88, layer: 0.86, side: 0.82, input: 0.92, card: 0.88, overlay: 0.95, code: 0.97 },
      standard: { base: 0.76, layer: 0.7, side: 0.66, input: 0.84, card: 0.74, overlay: 0.92, code: 0.95 },
      strong: { base: 0.62, layer: 0.56, side: 0.52, input: 0.74, card: 0.6, overlay: 0.86, code: 0.93 },
    }

    // 非玻璃材质：实心纸面 / 浮雕卡片 / 纯平都不靠透明度出效果。
    const MATERIAL_ALPHA = {
      solid: { base: 1, layer: 1, side: 1, input: 1, card: 1, overlay: 1, code: 1 },
      emboss: { base: 0.97, layer: 1, side: 0.95, input: 1, card: 1, overlay: 1, code: 1 },
      paper: { base: 1, layer: 1, side: 1, input: 1, card: 1, overlay: 1, code: 1 },
    }

    const RADIUS = {
      host: null, // 保持宿主默认圆角
      hard: { '--dsw-radius-xs': '0px', '--dsw-radius-sm': '2px', '--dsw-radius-md': '4px', '--dsw-radius-lg': '8px', '--dsw-radius-xl': '10px', '--dsw-radius-panel': '14px' },
      sm: { '--dsw-radius-xs': '4px', '--dsw-radius-sm': '6px', '--dsw-radius-md': '10px', '--dsw-radius-lg': '14px', '--dsw-radius-xl': '18px', '--dsw-radius-panel': '24px' },
      md: { '--dsw-radius-xs': '6px', '--dsw-radius-sm': '10px', '--dsw-radius-md': '14px', '--dsw-radius-lg': '20px', '--dsw-radius-xl': '24px', '--dsw-radius-panel': '32px' },
      lg: { '--dsw-radius-xs': '8px', '--dsw-radius-sm': '12px', '--dsw-radius-md': '18px', '--dsw-radius-lg': '24px', '--dsw-radius-xl': '30px', '--dsw-radius-panel': '40px' },
    }

    /** 自定义背景（纯色 / 图片）下才需要保护：主题包渐变本身已校验过对比度。 */
    const guardOn = () => store.prefs.guard && store.prefs.bg !== 'pack'

    function alphaTable(calm) {
      const prefs = store.prefs
      if (prefs.material !== 'glass') return MATERIAL_ALPHA[prefs.material] || MATERIAL_ALPHA.solid
      return calm ? LEVEL_ALPHA.soft : (LEVEL_ALPHA[prefs.level] || LEVEL_ALPHA.standard)
    }

    function surfaceTokens(calm) {
      const pack = currentPack()
      const table = alphaTable(calm)
      const guard = guardOn()
      const floor = guard ? 0.92 : 0
      const codeFloor = guard ? 0.96 : 0
      const alpha = (key) => Math.max(table[key], key === 'code' ? codeFloor : floor)
      const l = pack.light
      const d = pack.dark
      const tokens = {}
      const put = (name, light, dark, key) => {
        tokens[name] = { light: rgba(light, alpha(key)), dark: rgba(dark, alpha(key)) }
      }
      put('--dsw-alias-bg-base', l.base, d.base, 'base')
      put('--dsw-alias-bg-layer-1', l.layer, d.layer, 'layer')
      put('--dsw-alias-bg-layer-2', l.layer, shift(d.layer, 5), 'layer')
      put('--dsw-alias-bg-layer-3', l.layer, shift(d.layer, 10), 'layer')
      put('--dsw-specific-sidebar-fill', l.side, d.side, 'side')
      put('--dsw-specific-input-major', l.input, d.input, 'input')
      put('--dsw-alias-card-fill', l.card, d.card, 'card')
      put('--dsw-alias-card-fill-hover', l.card, shift(d.card, 6), 'card')
      put('--dsw-alias-bg-overlay', l.overlay, d.overlay, 'overlay')
      put('--dsw-menu-surface-fill', l.menu, d.menu, 'overlay')
      put('--dsw-alias-markdown-code-block', l.code, d.code, 'code')
      put('--dsw-alias-markdown-code-block-banner', shift(l.code, -6), shift(d.code, 8), 'code')
      put('--dsw-alias-tooltip-bg', l.float, d.float, 'code')
      put('--dsw-alias-toast-bg', l.float, d.float, 'code')
      put('--dsw-alias-hovercard-bg', l.float, d.float, 'code')
      return tokens
    }

    function accentTokens() {
      const a = currentAccent()
      return {
        '--dsw-alias-state-business-primary': { light: solid(a.light), dark: solid(a.dark) },
        '--dsw-alias-state-business-tertiary': { light: solid(a.tintLight), dark: solid(a.tintDark) },
        '--dsw-alias-brand-primary-new-colorprimary-new-color': { light: solid(a.light), dark: solid(a.dark) },
        '--dsw-specific-sidebar-nav-item-active-accent': { light: solid(a.tintLight), dark: solid(a.tintDark) },
      }
    }

    /** 排版细节：链接色与行内代码底色跟随主色，用的是宿主已有的语义令牌。 */
    function typoTokens() {
      const a = currentAccent()
      return {
        '--dsw-alias-link': { light: solid(a.light), dark: solid(a.dark) },
        '--dsw-alias-markdown-inline-code': { light: rgba(a.light, 0.1), dark: rgba(a.dark, 0.16) },
      }
    }

    /** 描边：玻璃边缘的高光、柔光或主色线。宿主把它用在所有浮起表面上。 */
    function strokeTokens() {
      const a = currentAccent()
      switch (store.prefs.line) {
        case 'none': return { light: 'transparent', dark: 'transparent' }
        case 'accent': return { light: rgba(a.light, 0.55), dark: rgba(a.dark, 0.6) }
        case 'glow': return { light: rgba(a.light, 0.42), dark: rgba(a.dark, 0.5) }
        // 细线在浅色模式下用深色墨线：白色高光线在白底上完全看不见
        default: return { light: 'rgba(15, 18, 24, 0.12)', dark: 'rgba(255, 255, 255, 0.24)' }
      }
    }

    function glassTokens(calm) {
      const prefs = store.prefs
      const tokens = surfaceTokens(calm)
      tokens['--dsw-elevation-stroke-color'] = strokeTokens()
      const radius = RADIUS[prefs.radius]
      if (radius) {
        for (const [name, value] of Object.entries(radius)) {
          tokens[name] = { light: value, dark: value }
        }
      }
      // 真模糊只落在宿主已有的浮层与遮罩令牌上。
      const blur = prefs.blur && !calm
      tokens['--dsw-menu-backdrop-filter'] = {
        light: blur ? 'blur(24px) saturate(140%)' : 'none',
        dark: blur ? 'blur(24px) saturate(140%)' : 'none',
      }
      tokens['--dsw-mask-blur'] = {
        light: blur ? 'blur(8px)' : 'none',
        dark: blur ? 'blur(8px)' : 'none',
      }
      return tokens
    }

    // ------------------------------------------------------------------ 背景
    // Windows 桌面端没有系统级毛玻璃，所以在 html 上铺一层静态背景，
    // 面板与卡片用半透明令牌透出它。不加动画，不加滤镜。
    const SCRIM = { light: 'rgba(255, 255, 255, 0.42)', dark: 'rgba(8, 10, 14, 0.48)' }
    const PLAIN = { light: '#EEF1F6', dark: '#101217' }

    /** 渐变串末尾的纯色兜底，图片加载前或 contain 留边时用它。 */
    function tailColor(css) {
      const m = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s*$/u.exec(css)
      return m ? m[0].trim() : PLAIN.dark
    }

    /** 把 #hex / rgb() / rgba() 统一成 [r, g, b]。 */
    function toRgb(css) {
      const m = /rgba?\(([^)]+)\)/u.exec(css)
      if (m) return m[1].split(',').slice(0, 3).map((part) => clamp255(Number(part.trim())))
      return hexToRgb(css)
    }

    function backdropFor(scheme, calm) {
      const prefs = store.prefs
      const pack = currentPack()
      if (calm) return PLAIN[scheme]
      const layers = []
      if (prefs.bg === 'solid') {
        layers.push(safeColor(scheme === 'light' ? prefs.bgLight : prefs.bgDark, PLAIN[scheme]))
        return layers.join(', ')
      }
      if (prefs.bg === 'image' && store.bgImage) {
        const tail = tailColor(pack.backdrop[scheme])
        const opacity = Math.min(100, Math.max(0, Number(prefs.bgOpacity))) / 100
        if (opacity < 1) {
          const rgb = toRgb(tail)
          layers.push(`linear-gradient(${rgba(rgb, 1 - opacity)}, ${rgba(rgb, 1 - opacity)})`)
        }
        const fit = prefs.bgFit === 'contain' ? 'contain' : prefs.bgFit === 'tile' ? 'auto' : 'cover'
        const repeat = prefs.bgFit === 'tile' ? 'repeat' : 'no-repeat'
        layers.push(`url("${store.bgImage}") center / ${fit} ${repeat}`)
        layers.push(tail)
        return layers.join(', ')
      }
      // 主题包渐变：光晕「没有」只留底色，「明显」再叠一层主色光晕。
      if (prefs.glow === 0) {
        layers.push(tailColor(pack.backdrop[scheme]))
        return layers.join(', ')
      }
      if (prefs.glow === 2) {
        const a = currentAccent()
        const rgb = scheme === 'light' ? a.light : a.dark
        const alpha = scheme === 'light' ? 0.26 : 0.34
        layers.push(`radial-gradient(900px 620px at 18% 8%, ${rgba(rgb, alpha)} 0%, transparent 62%)`)
        layers.push(`radial-gradient(820px 560px at 86% 96%, ${rgba(rgb, alpha * 0.8)} 0%, transparent 60%)`)
        layers.push(`radial-gradient(700px 480px at 52% 46%, ${rgba(rgb, alpha * 0.45)} 0%, transparent 66%)`)
      }
      layers.push(pack.backdrop[scheme])
      return layers.join(', ')
    }

    // ------------------------------------------------------------------ 组件样式
    // 只挂宿主已经发布的稳定钩子：data-* 属性与全局 .md-code-block。
    // 选择器统一用「html body + 重复属性」抬高特异性，压过宿主的单类规则，
    // 又不写 !important（宿主自己用 !important 的代码块背景走同名自定义属性）。
    const SEL = {
      header: 'html body header:has(> [data-conversation-header-leading])',
      // 输入卡；排除「选择工作区」触发态（宿主在那里改用虚线框，描边应保持透明）
      card: 'html body [data-composer-card][data-composer-card]:not([class*="_cardWorkspaceTrigger"])',
      // 发送键：只认带 data-dlg-send 的按钮（宿主主按钮由脚本按位置补上这个标记），
      // 不再按 aria-busy 匹配——输入卡里别的按钮也会带 aria-busy，会被误当成发送键。
      send: 'html body [data-dlg-send][data-dlg-send][data-dlg-send]',
      sendHover: 'html body [data-dlg-send][data-dlg-send][data-dlg-send]:hover:not(:disabled)',
      bubble: 'html body [data-message-bubble][data-message-bubble]',
      reply: 'html body [data-chat-group-part="response"][data-chat-group-part="response"]',
      code: 'html body .md-code-block.md-code-block',
      flow: 'html body [data-slot="conversation.chat.flow"][data-slot="conversation.chat.flow"]',
      hero: 'html body [data-phase="hero"][data-phase="hero"]',
      seat: 'html body [data-composer-seat][data-composer-seat]',
    }
    const DARK = 'html:has(body[data-ds-dark-theme])'

    const mix = (x, y, k) => [0, 1, 2].map((i) => clamp255(x[i] * k + y[i] * (1 - k)))

    // 深色代码块：把 shiki 的深色语法色板局部挂到代码块上，浅色模式下也成立。
    const CODE_DARK = '--dsl-code-block-background:#16181D;--dsl-code-block-banner-background-color:#1E2128;'
      + '--shiki-background:#16181D;--shiki-foreground:#E6E8EC;--shiki-token-constant:#4dabf7;--shiki-token-string:#69db7c;'
      + '--shiki-token-comment:#adb5bd;--shiki-token-keyword:#faa2c1;--shiki-token-parameter:#ffa94d;'
      + '--shiki-token-function:#b197fc;--shiki-token-string-expression:#8ce99a;--shiki-token-punctuation:#ced4da;--shiki-token-link:#74c0fc'

    const DENSITY = {
      compact: { base: 2, response: 8, process: 12, pad: '8px 14px' },
      relaxed: { base: 8, response: 20, process: 28, pad: '12px 18px' },
    }

    function componentCss(calm) {
      const prefs = store.prefs
      const pack = currentPack()
      const a = currentAccent()
      const spec = bubbleSpec()
      const out = []
      const pair = (selector, light, dark) => {
        // 选择器列表要逐条处理；暗色前缀挂在 html 上，所以先去掉选择器自带的 html body。
        const list = selector.split(',').map((part) => part.trim())
        const darkList = list.map((part) => `${DARK} ${part.startsWith('html body ') ? part.slice(10) : part}`)
        if (light) out.push(`${list.join(',')}{${light}}`)
        if (dark && dark !== light) out.push(`${darkList.join(',')}{${dark}}`)
      }
      const blurOn = prefs.blur && !calm && prefs.material === 'glass'

      // 系统窗口按钮接管：改探针上那两个变量的取值，外壳会把它们同步给系统按钮
      // 图标颜色跟随主色；开了「鼠标移入才显示」且指针还没进右上角热区时，由脚本打上 data-dlg-win-hide，图标变全透明
      {
        const probe = 'html[data-dlg-wco] body>span[style*="--dsw-specific-sidebar-fill"]'
        out.push(`${probe}{--dsw-specific-sidebar-fill:rgba(0,0,0,0);--dsw-alias-label-primary:${rgba(a.light, 1)}}`)
        out.push(`${DARK}[data-dlg-wco] body>span[style*="--dsw-specific-sidebar-fill"]{--dsw-alias-label-primary:${rgba(a.dark, 1)}}`)
        out.push(`html[data-dlg-wco][data-dlg-win-hide] body>span[style*="--dsw-specific-sidebar-fill"]{--dsw-alias-label-primary:rgba(0,0,0,0)}`)
      }

      // 标题栏靠近窗口控制键处逐渐透明：只有按钮真的画在页面里时才做（系统原生标题栏按钮不在页面里，渐隐会留出一段空白）
      if (store.winctlState === 'dom') {
        const keep = 'linear-gradient(90deg,#000 calc(100% - 340px),transparent calc(100% - 210px),transparent calc(100% - 200px),#000 calc(100% - 190px))'
        out.push(`${SEL.header}{-webkit-mask-image:${keep};mask-image:${keep}}`)
      }

      // 材质层：每种材质给出自己的一层投影，卡片 / 气泡 / 聚焦环 / 柔光描边共用，叠在最底下。
      // 玻璃 = 顶边高光 + 柔投影；实心 = 1px 实边、无投影；浮雕 = 内高光 + 内暗边 + 深投影；纯平 = 细边、无阴影。
      const soft = 'var(--dsw-elevation-soft)'
      const mat = (() => {
        switch (prefs.material) {
          case 'solid':
            return { light: `0 0 0 1px ${rgba(shift(pack.light.input, -34), 0.9)}`, dark: `0 0 0 1px ${rgba(shift(pack.dark.input, 22), 0.9)}` }
          case 'emboss':
            return {
              light: 'inset 0 1px 0 rgba(255,255,255,.88),inset 0 -1px 0 rgba(15,18,24,.12),0 12px 26px -12px rgba(15,18,24,.45)',
              dark: 'inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.6),0 14px 30px -12px rgba(0,0,0,.85)',
            }
          case 'paper':
            return { light: `0 0 0 1px ${rgba(shift(pack.light.input, -22), 0.75)}`, dark: `0 0 0 1px ${rgba(shift(pack.dark.input, 14), 0.75)}` }
          default: {
            const sheen = prefs.level === 'strong' ? ['.8', '.2'] : prefs.level === 'soft' ? ['.55', '.09'] : ['.66', '.12']
            return { light: `inset 0 1px 0 rgba(255,255,255,${sheen[0]}),${soft}`, dark: `inset 0 1px 0 rgba(255,255,255,${sheen[1]}),${soft}` }
          }
        }
      })()
      out.push(`html body{--dlg-mat-shadow:${mat.light}}`)
      out.push(`${DARK} body{--dlg-mat-shadow:${mat.dark}}`)
      pair(SEL.card, 'box-shadow:var(--dlg-mat-shadow)')
      pair(SEL.bubble, 'box-shadow:var(--dlg-mat-shadow)')

      // 主题识别度：顶栏下沿一道主色渐变细线
      out.push(`${SEL.header}{position:relative}`)
      out.push(`${SEL.header}::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;pointer-events:none;`
        + `background:linear-gradient(90deg,transparent,${rgba(a.light, 0.5)} 22%,${rgba(a.light, 0.5)} 78%,transparent)}`)
      out.push(`${DARK} ${SEL.header.replace('html body ', '')}::after{`
        + `background:linear-gradient(90deg,transparent,${rgba(a.dark, 0.55)} 22%,${rgba(a.dark, 0.55)} 78%,transparent)}`)

      // 浮岛：侧栏收成一张带圆角与投影的卡片；详情栏贴齐窗口右缘与底边，只把左上角收圆。
      // 两边顶边、底边对齐，中间留同宽的缝。详情栏不内缩——表格与宽内容不会被挤窄或切掉。
      // 外框与标题栏条透明，页面背景从卡片四周透出来；抽屉 / 窄屏布局下不套用。
      if (prefs.sidebar === 'island') {
        const frame = 'html body [class*="_frame"][class*="_frame"]:has(> [class*="_sidebarCol"])'
        const live = `${frame}:not([data-sidebar-drawer]):not([data-mobile-layout])`
        const col = `${live} > [class*="_sidebarCol"][class*="_sidebarCol"]`
        const center = `${live} > [class*="_centerCol"][class*="_centerCol"]`
        const radius = 'calc(var(--dsw-radius-lg) + 4px)'
        const shadow = 'var(--dsw-elevation-soft)'
        const curve = 'cubic-bezier(.2,.8,.2,1)'
        const ease = calm ? '' : `;transition:margin .28s ${curve},border-radius .28s ${curve},box-shadow .28s ease`
        out.push(`${frame}{background:transparent}`)
        out.push(`${frame}::before{background:transparent}`)
        // 侧栏：列本身当卡片；列里若已经有一张卡片（modern-ui 这类），让它并入浮岛，不再自带内缩与投影。
        // 列内子节点带着宿主写的内联宽度（等于轨道宽，比留缝后的卡片宽 16px），
        // 内联样式压过普通 width，所以用 max-width:100% 把它钳回卡片宽度——
        // 行内高亮、右缘按钮随内容一起收进来，不再被 overflow:hidden 裁掉。
        out.push(`${col}{margin:0 8px 0 8px;padding:0;background:var(--dsw-specific-sidebar-fill);`
          + `border-right:none;border-radius:${radius};box-shadow:${shadow};overflow:hidden${ease}}`)
        out.push(`${col}>*{margin:0;width:100%;max-width:100%;min-width:0;height:100%;background:transparent;`
          + 'border-radius:inherit;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}')
        // 真正带内联宽度的是侧栏根节点，而插槽出口外面还包着一层 display:contents 的
        // [data-slot="sidebar"] 锚点：上面那条「列 > *」只够得着锚点，锚点不生成盒子，
        // 钳宽与并卡都不会落到根节点上——内容仍按轨道宽排版，比卡片宽 16px，
        // 行高亮胶囊与右缘按钮会被卡片的 overflow 裁掉半截。
        // 所以再按「包着侧栏滚动口的祖先」把整条链钳回卡片宽度（只钳宽度，不动 margin / 高度，
        // 免得改掉滚动区自己的间距）；宿主没有锚点包裹时用「列 > * > *」兜底。
        const sideRoot = `${col} :has([data-sidebar-scrollport]),${col}>*>*`
        out.push(`${sideRoot}{max-width:100%;min-width:0}`)
        // 侧栏收起时轨道宽度为 0：把卡片的底色与投影一并收掉，免得留一条细线
        out.push(`${frame}[data-sidebar-collapsed] > [class*="_sidebarCol"][class*="_sidebarCol"]{background:transparent;box-shadow:none}`)
        // 详情：与侧栏卡片同高、同投影，只收圆左上角
        out.push(`${center}{margin:0;border-radius:${radius} 0 0 0;box-shadow:${shadow}${ease}}`)
        // 浮岛里宽表不破出正文列：留在正文列里，超宽时在自己的容器里横向滚动，不会顶到卡片边缘
        out.push(`${SEL.reply} .md-table-wide{width:100%;max-width:100%;margin-left:0;padding-left:0}`)
      }

      // 窗口按钮（页面里本来就有按钮的宿主）：只改图标颜色与透明度，不画圆键、不动命中区
      {
        const box = 'html body [data-dlg-winctl][data-dlg-winctl]'
        const btn = 'html body [data-dlg-winbtn][data-dlg-winbtn]'
        out.push(`${btn}{color:${rgba(a.light, 1)};transition:opacity .24s ease,color .2s ease}`)
        out.push(`${DARK} [data-dlg-winbtn][data-dlg-winbtn]{color:${rgba(a.dark, 1)}}`)
        if (prefs.winctlHover) {
          out.push(`${btn}{opacity:0}`)
          out.push(`${box}[data-dlg-win-show] [data-dlg-winbtn][data-dlg-winbtn],`
            + `${box}:focus-within [data-dlg-winbtn][data-dlg-winbtn]{opacity:1}`)
        }
      }

      // 选中文字跟随主色
      out.push('html body ::selection{background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent)}')

      // 滚动条：只管对话区与侧栏，不动别的面板
      if (prefs.scrollbar !== 'default') {
        const conv = 'html body [data-conversation-scroll][data-conversation-scroll]'
        const side = 'html body [class*="_sidebarCol"][class*="_sidebarCol"] *'
        if (prefs.scrollbar === 'thin') {
          out.push(`${conv}::-webkit-scrollbar,${side}::-webkit-scrollbar{width:8px;height:8px}`)
          out.push(`${conv}::-webkit-scrollbar-track,${side}::-webkit-scrollbar-track{background:transparent}`)
          out.push(`${conv}::-webkit-scrollbar-thumb,${side}::-webkit-scrollbar-thumb{`
            + 'border:2px solid transparent;border-radius:999px;background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 40%, var(--dsw-alias-border-l4));background-clip:content-box}')
        } else {
          out.push(`${conv},${side}{scrollbar-width:none}`)
          out.push(`${conv}::-webkit-scrollbar,${side}::-webkit-scrollbar{width:0;height:0}`)
        }
      }

      // 输入卡聚焦：主色细环 + 柔光，跟输入卡自己的描边与投影叠在一起
      pair(`${SEL.card}:focus-within`,
        `box-shadow:var(--dlg-mat-shadow),0 0 0 1px ${rgba(a.light, 0.42)},0 0 30px -12px ${rgba(a.light, 0.62)}`,
        `box-shadow:var(--dlg-mat-shadow),0 0 0 1px ${rgba(a.dark, 0.48)},0 0 32px -12px ${rgba(a.dark, 0.66)}`)

      // 排版细节：链接、引用块与表格跟随主色（行内代码与链接色走令牌）
      if (prefs.typo === 'refined') {
        pair(`${SEL.reply} a:not(:has(code))`,
          `text-decoration:underline;text-decoration-color:${rgba(a.light, 0.42)};text-underline-offset:3px`,
          `text-decoration:underline;text-decoration-color:${rgba(a.dark, 0.46)};text-underline-offset:3px`)
        pair(`${SEL.reply} :not(pre)>code`,
          `box-shadow:inset 0 0 0 1px ${rgba(a.light, 0.28)}`,
          `box-shadow:inset 0 0 0 1px ${rgba(a.dark, 0.32)}`)
        pair(`${SEL.reply} blockquote`,
          `border-left-color:${solid(a.light)};background:${rgba(a.light, 0.1)};border-radius:0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;padding:8px 14px`,
          `border-left-color:${solid(a.dark)};background:${rgba(a.dark, 0.14)};border-radius:0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;padding:8px 14px`)
        pair(`${SEL.reply} th`, `border-bottom-color:${rgba(a.light, 0.4)};background:${rgba(a.light, 0.08)}`, `border-bottom-color:${rgba(a.dark, 0.45)};background:${rgba(a.dark, 0.12)}`)
        pair(`${SEL.reply} tbody tr:nth-child(even) td`, `background:${rgba(a.light, 0.06)}`, `background:${rgba(a.dark, 0.09)}`)
      }

      // 顶栏
      if (prefs.header === 'glass') {
        pair(SEL.header, `background:color-mix(in srgb, var(--dsw-alias-bg-base) 72%, transparent)${blurOn ? ';backdrop-filter:blur(18px) saturate(140%)' : ''}`)
      } else if (prefs.header === 'clear') {
        pair(SEL.header, 'background:transparent;border-bottom-color:transparent')
      } else if (prefs.header === 'hairline') {
        pair(SEL.header, 'background:transparent;border-bottom-color:var(--dsw-alias-border-l2)')
      } else {
        pair(SEL.header, 'background:var(--dsw-alias-bg-layer-1);border-bottom-color:transparent')
      }

      // 输入框（宿主在卡片上本地覆盖了描边色，这里按所选描边再覆盖一次）
      const stroke = strokeTokens()
      pair(SEL.card, `--dsw-elevation-stroke-color:${stroke.light}`, `--dsw-elevation-stroke-color:${stroke.dark}`)
      if (prefs.inputStyle === 'solid') {
        pair(SEL.card, `background:${solid(pack.light.input)}`, `background:${solid(pack.dark.input)}`)
      } else if (prefs.inputStyle === 'outline') {
        pair(SEL.card, 'background:transparent;box-shadow:none;border:1px solid var(--dsw-alias-border-l2)')
      } else if (blurOn) {
        pair(SEL.card, 'backdrop-filter:blur(20px) saturate(140%)')
      }

      // 材质层已经挂在 body 上（--dlg-mat-shadow），这里只管输入卡自己的表面
      // 柔光描边：给输入卡与我的消息加一圈主色柔光，叠在材质层之上
      if (prefs.line === 'glow') {
        const light = `box-shadow:var(--dlg-mat-shadow),0 0 26px -10px ${rgba(a.light, 0.55)}`
        const dark = `box-shadow:var(--dlg-mat-shadow),0 0 28px -10px ${rgba(a.dark, 0.6)}`
        pair(SEL.card, light, dark)
        pair(SEL.bubble, `box-shadow:var(--dlg-mat-shadow),0 0 20px -10px ${rgba(a.light, 0.5)}`, `box-shadow:var(--dlg-mat-shadow),0 0 22px -10px ${rgba(a.dark, 0.55)}`)
      }

      // 发送键
      const sendHover = SEL.sendHover
      if (prefs.send === 'ink') {
        pair(SEL.send, 'background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)')
        pair(sendHover, 'background:var(--dsw-alias-label-secondary)')
      } else if (prefs.send === 'gradient') {
        pair(SEL.send, `background:linear-gradient(135deg,${solid(a.light)} 0%,${solid(shift(a.light, 46))} 100%);color:#fff`,
          `background:linear-gradient(135deg,${solid(a.dark)} 0%,${solid(shift(a.dark, -46))} 100%);color:#101216`)
        pair(sendHover, 'filter:brightness(1.06)')
      } else if (prefs.send === 'outline') {
        pair(SEL.send, `background:transparent;color:${solid(a.light)};box-shadow:inset 0 0 0 1px ${rgba(a.light, 0.55)}`,
          `background:transparent;color:${solid(a.dark)};box-shadow:inset 0 0 0 1px ${rgba(a.dark, 0.62)}`)
        pair(sendHover, `background:${rgba(a.light, 0.1)}`, `background:${rgba(a.dark, 0.14)}`)
      } else if (prefs.send === 'soft') {
        pair(SEL.send, `background:${rgba(a.light, 0.18)};color:${solid(a.light)};box-shadow:inset 0 0 0 1px ${rgba(a.light, 0.34)}`,
          `background:${rgba(a.dark, 0.22)};color:${solid(a.dark)};box-shadow:inset 0 0 0 1px ${rgba(a.dark, 0.4)}`)
        pair(sendHover, `background:${rgba(a.light, 0.28)}`, `background:${rgba(a.dark, 0.32)}`)
      } else if (prefs.send === 'pill') {
        pair(SEL.send, `background:${solid(a.light)};color:#fff;border-radius:999px;box-shadow:0 0 0 3px ${rgba(a.light, 0.16)}`,
          `background:${solid(a.dark)};color:#101216;border-radius:999px;box-shadow:0 0 0 3px ${rgba(a.dark, 0.2)}`)
        pair(sendHover, `box-shadow:0 0 0 5px ${rgba(a.light, 0.22)}`, `box-shadow:0 0 0 5px ${rgba(a.dark, 0.26)}`)
      } else if (prefs.send === 'glow') {
        pair(SEL.send, `background:${solid(a.light)};color:#fff;box-shadow:0 0 0 1px ${rgba(a.light, 0.5)},0 0 20px -4px ${rgba(a.light, 0.85)}`,
          `background:${solid(a.dark)};color:#101216;box-shadow:0 0 0 1px ${rgba(a.dark, 0.55)},0 0 22px -4px ${rgba(a.dark, 0.9)}`)
        pair(sendHover, `box-shadow:0 0 0 1px ${rgba(a.light, 0.6)},0 0 26px -2px ${rgba(a.light, 0.95)}`,
          `box-shadow:0 0 0 1px ${rgba(a.dark, 0.65)},0 0 28px -2px ${rgba(a.dark, 1)}`)
      } else {
        pair(SEL.send, `background:${solid(a.light)};color:#fff`, `background:${solid(a.dark)};color:#101216`)
        pair(sendHover, `background:${solid(shift(a.light, -18))}`, `background:${solid(shift(a.dark, 18))}`)
      }

      // 我的消息
      const fill = { light: spec ? spec.light.fill : a.tintLight, dark: spec ? spec.dark.fill : a.tintDark }
      const wash = {
        light: spec ? spec.light.wash : mix(a.light, pack.light.layer, 0.24),
        dark: spec ? spec.dark.wash : mix(a.dark, pack.dark.layer, 0.26),
      }
      const line = { light: spec ? spec.light.line : a.light, dark: spec ? spec.dark.line : a.dark }
      if (prefs.bubble === 'outline') {
        pair(SEL.bubble, `background:transparent;box-shadow:inset 0 0 0 1px ${rgba(line.light, 0.45)},var(--dlg-mat-shadow)`,
          `background:transparent;box-shadow:inset 0 0 0 1px ${rgba(line.dark, 0.5)},var(--dlg-mat-shadow)`)
      } else if (prefs.bubble === 'solid') {
        pair(SEL.bubble, `background:${solid(wash.light)}`, `background:${solid(wash.dark)}`)
      } else if (prefs.bubble === 'gradient') {
        pair(SEL.bubble, `background:linear-gradient(135deg,${solid(fill.light)} 0%,${solid(wash.light)} 100%)`,
          `background:linear-gradient(135deg,${solid(fill.dark)} 0%,${solid(wash.dark)} 100%)`)
      } else {
        pair(SEL.bubble, `background:${solid(fill.light)}`, `background:${solid(fill.dark)}`)
      }
      if (prefs.bubbleRail) {
        pair(SEL.bubble, `border-right:2px solid ${solid(a.light)}`, `border-right:2px solid ${solid(a.dark)}`)
      }

      // 助手回复
      if (prefs.reply === 'card') {
        pair(SEL.reply, 'background:var(--dsw-alias-card-fill);border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);padding:14px 18px')
      } else if (prefs.reply === 'glass') {
        pair(SEL.reply, 'background:color-mix(in srgb, var(--dsw-alias-card-fill) 72%, transparent);border:.5px solid var(--dsw-elevation-stroke-color);border-radius:var(--dsw-radius-lg);padding:14px 18px')
      } else if (prefs.reply === 'quote') {
        pair(SEL.reply, `border-left:2px solid ${solid(a.light)};padding-left:16px`, `border-left:2px solid ${solid(a.dark)};padding-left:16px`)
      }

      // 代码块
      if (prefs.codeStyle === 'dark') {
        out.push(`${SEL.code}{${CODE_DARK}}`)
        out.push(`${SEL.code}>div:first-child{background-color:#1E2128}`)
        out.push(`${SEL.code} pre{color:#E6E8EC}`)
      } else if (prefs.codeStyle === 'outline') {
        out.push(`${SEL.code}{--dsl-code-block-background:transparent;--dsl-code-block-banner-background-color:transparent;border:1px solid var(--dsw-alias-border-l2)}`)
      } else if (prefs.codeStyle === 'card') {
        out.push(`${SEL.code}{border:.5px solid var(--dsw-alias-border-l3);box-shadow:0 12px 30px -20px rgba(15,18,24,.4)}`)
      }

      // 疏密
      const gap = DENSITY[prefs.density]
      if (gap) {
        out.push(`${SEL.flow}{--dsh-chat-flow-gap:${gap.base}px}`)
        out.push(`${SEL.reply}{--dsh-chat-flow-gap:${gap.response}px}`)
        out.push(`html body [data-chat-flow-kind="turn-process"][data-chat-flow-kind="turn-process"]{--dsh-chat-flow-gap:${gap.process}px}`)
        out.push(`${SEL.bubble}{padding:${gap.pad}}`)
      }

      // 新对话页版式
      if (prefs.heroLayout !== 'center') {
        const left = prefs.heroLayout === 'left'
        // SEL.hero 自带 html body 前缀，这里不能再拼一次。
        const seat = SEL.seat.replace('html body ', '')
        out.push(`${SEL.hero} [data-conversation-scroll][data-conversation-scroll]{justify-content:flex-start;padding-top:${left ? '12vh' : '7vh'}}`)
        out.push(`${SEL.hero} ${seat}>div{align-self:${left ? 'flex-start' : 'center'};${left ? 'margin-left:clamp(16px,7vw,120px);' : ''}width:min(calc(var(--dsh-composer-card-max-width) * ${left ? '1' : '0.74'}),100%)}`)
        out.push(`${SEL.hero} ${seat} [class*="_headline"][class*="_headline"]{justify-content:${left ? 'flex-start' : 'center'}${left ? '' : ';font-size:21px;line-height:27px'}}`)
      }

      // 动效与过渡：只挂在宿主已经发布的钩子上，不碰别的插件自己的按钮与面板
      // 发送键点击动画：只在按下时播放，悬停与空闲都不动尺寸
      if (prefs.sendFx !== 'none' && !calm) {
        if (prefs.sendFx === 'ripple') {
          out.push(`${SEL.send}{position:relative;overflow:hidden}`)
          out.push(`${SEL.send}::after{content:'';position:absolute;inset:0;margin:auto;width:10px;height:10px;border-radius:50%;`
            + 'background:currentColor;opacity:0;pointer-events:none}')
          out.push(`${SEL.send}:active::after{animation:dlg-ripple .5s ease-out}`)
          out.push('@keyframes dlg-ripple{from{transform:scale(0);opacity:.45}to{transform:scale(4.2);opacity:0}}')
        } else if (prefs.sendFx === 'pop') {
          out.push(`${SEL.send}:active{animation:dlg-pop .34s ease}`)
          out.push('@keyframes dlg-pop{0%{transform:scale(1)}40%{transform:scale(.86)}75%{transform:scale(1.08)}100%{transform:scale(1)}}')
        } else if (prefs.sendFx === 'spin') {
          out.push(`${SEL.send}:active{animation:dlg-spin-send .5s ease}`)
          out.push('@keyframes dlg-spin-send{to{transform:rotate(360deg)}}')
        } else if (prefs.sendFx === 'flash') {
          out.push(`${SEL.send}:active{animation:dlg-flash .4s ease}`)
          out.push('@keyframes dlg-flash{0%{filter:brightness(1)}30%{filter:brightness(1.6)}100%{filter:brightness(1)}}')
        }
      }

      // 发送键点击反馈：图标缩小消失，变成一个主色勾号（约 0.7 秒后恢复）
      if (prefs.sendFx === 'check' && !calm) {
        const ack = 'html body [data-dlg-send][data-dlg-send][data-dlg-ack][data-dlg-ack]'
        out.push(`${ack}{position:relative;background:transparent;box-shadow:inset 0 0 0 1.5px ${rgba(a.light, 0.9)}}`)
        out.push(`${DARK} [data-dlg-send][data-dlg-send][data-dlg-ack][data-dlg-ack]{background:transparent;box-shadow:inset 0 0 0 1.5px ${rgba(a.dark, 0.9)}}`)
        out.push(`${ack}>*{opacity:0;transform:scale(.25);transition:opacity .12s ease,transform .2s ease}`)
        out.push(`${ack}::after{content:'✓';position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:700;line-height:1;`
          + `color:${solid(a.light)};animation:dlg-ack .42s cubic-bezier(.34,1.36,.64,1) both}`)
        out.push(`${DARK} [data-dlg-send][data-dlg-send][data-dlg-ack][data-dlg-ack]::after{color:${solid(a.dark)}}`)
        out.push('@keyframes dlg-ack{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}')
      }

      if (prefs.motion && !calm) {
        const curve = 'cubic-bezier(.2,.8,.2,1)'
        const spring = 'cubic-bezier(.34,1.36,.64,1)'
        const press = `transform .22s ${spring},background-color .16s ease,color .16s ease,box-shadow .16s ease,opacity .16s ease`
        const btn = 'html body [data-composer-card][data-composer-card] button:not([data-dlg-send]):not([aria-busy]),'
          + 'html body header:has(> [data-conversation-header-leading]) button'
        // 输入卡：聚焦环、描边与底色一起缓动
        out.push(`${SEL.card}{transition:box-shadow .26s ${curve},border-color .2s ease,background-color .2s ease}`)
        // 输入卡与顶栏里的按钮：悬停弹簧上浮，按下微缩
        out.push(`${btn}{transition:${press}}`)
        out.push(`${btn}:hover:not(:disabled){transform:translateY(-1px) scale(1.03)}`)
        out.push(`${btn}:active:not(:disabled){transform:scale(.94)}`)
        // 我的消息：悬停轻微上浮
        out.push(`${SEL.bubble}{transition:transform .22s ${spring},box-shadow .2s ease,background-color .2s ease}`)
        out.push(`${SEL.bubble}:hover{transform:translateY(-1px)}`)
        // 回复里的链接、引用块、表格行：颜色与底色缓动，表格行悬停高亮
        out.push(`${SEL.reply} a{transition:color .14s ease,text-decoration-color .14s ease}`)
        out.push(`${SEL.reply} blockquote{transition:background-color .2s ease,border-color .2s ease}`)
        out.push(`${SEL.reply} tbody tr{transition:background-color .14s ease}`)
        out.push(`${SEL.reply} tbody tr:hover td{background:var(--dsw-alias-interactive-bg-hover)}`)
        // 代码块：悬停投影加深
        out.push(`${SEL.code}{transition:box-shadow .22s ease,border-color .2s ease}`)
        out.push(`${SEL.code}:hover{box-shadow:var(--dsw-elevation-soft)}`)
        // 新对话页：输入区入场，标题模糊上浮
        out.push(`${SEL.hero} ${SEL.seat.replace('html body ', '')}{animation:dlg-rise .44s ${curve} both}`)
        out.push(`${SEL.hero} [class*="_headline"][class*="_headline"]{animation:dlg-blur-up .52s ${curve} both}`)
        // 新消息入场：标记由脚本打在贴着底部时追加的节点上
        out.push('html body [data-dlg-new][data-dlg-new]{animation:dlg-in .32s cubic-bezier(.2,.8,.2,1) both}')
        out.push('@keyframes dlg-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}')
        out.push('@keyframes dlg-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}')
        out.push('@keyframes dlg-blur-up{from{opacity:0;filter:blur(6px);transform:translateY(10px)}to{opacity:1;filter:blur(0);transform:none}}')
        // 输入卡外框：聚焦时沿边框走一道主色流光，柔光缓慢呼吸；悬停时描边微亮
        out.push(`${SEL.card}{position:relative}`)
        out.push(`${SEL.card}::after{content:'';position:absolute;inset:-1px;border-radius:inherit;padding:1.5px;pointer-events:none;`
          + `background:conic-gradient(from var(--dlg-angle,0deg),transparent 0deg,transparent 250deg,${rgba(a.light, 0.95)} 320deg,transparent 360deg);`
          + '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;'
          + 'opacity:0;transition:opacity .3s ease}')
        out.push(`${DARK} [data-composer-card][data-composer-card]::after{`
          + `background:conic-gradient(from var(--dlg-angle,0deg),transparent 0deg,transparent 250deg,${rgba(a.dark, 0.95)} 320deg,transparent 360deg)}`)
        out.push(`${SEL.card}:hover::after{opacity:.45}`)
        out.push(`${SEL.card}:focus-within::after{opacity:1;animation:dlg-spin 2.6s linear infinite}`)
        out.push(`${SEL.card}:focus-within{animation:dlg-breathe 3.2s ease-in-out infinite}`)
        out.push('@property --dlg-angle{syntax:"<angle>";inherits:false;initial-value:0deg}')
        out.push('@keyframes dlg-spin{to{--dlg-angle:360deg}}')
        out.push('@keyframes dlg-breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.03)}}')
        // 发送键：只过渡颜色与光晕，不做悬停缩放；发送中转圈
        out.push(`${SEL.send}{transition:box-shadow .2s ease,background-color .2s ease,color .2s ease,filter .2s ease}`)
        out.push('html body [data-dlg-send][data-dlg-send][aria-busy][aria-busy]{animation:dlg-busy .9s linear infinite}')
        out.push('@keyframes dlg-busy{to{transform:rotate(360deg)}}')
      }

      return out.join('\n')
    }

    /** 任务完成后的标题栏丝绸流光：固定在窗口顶部的一束丝线，带一道横向流过的高光。 */
    function silkCss() {
      return `
.dlg-silk{position:fixed;top:0;left:0;right:0;height:var(--dlg-silk-h,34px);z-index:1200;pointer-events:none;opacity:0;overflow:hidden;contain:layout paint}
.dlg-silk svg{display:block;width:100%;height:100%;overflow:visible}
.dlg-silk path{fill:none;stroke-linecap:round;vector-effect:non-scaling-stroke}
.dlg-silk .ln{stroke:url(#dlg-silk-grad);opacity:.75}
.dlg-silk .g{filter:blur(5px)}
.dlg-silk .g path{stroke:url(#dlg-silk-grad);opacity:.6}
.dlg-silk .hi path{stroke:#fff;stroke-dasharray:240 2400;stroke-dashoffset:2400;opacity:.95}
.dlg-silk .t0{stop-color:transparent}
.dlg-silk .s1{stop-color:var(--dlg-silk-a)}
.dlg-silk .s2{stop-color:var(--dlg-silk-c)}
.dlg-silk .s3{stop-color:var(--dlg-silk-b)}
.dlg-silk.on{animation:dlg-silk-fade 3.2s ease both}
.dlg-silk.on .b1{animation:dlg-silk-wave 3.2s ease-in-out both}
.dlg-silk.on .b2{animation:dlg-silk-wave 3.6s ease-in-out both}
.dlg-silk.on .b3{animation:dlg-silk-wave 2.8s ease-in-out both}
.dlg-silk.on .b4{animation:dlg-silk-wave 3.9s ease-in-out both}
.dlg-silk.on .h1{animation:dlg-silk-flow 3.2s cubic-bezier(.4,0,.2,1) both,dlg-silk-wave 3.2s ease-in-out both}
.dlg-silk.on .h2{animation:dlg-silk-flow 3.6s cubic-bezier(.4,0,.2,1) both,dlg-silk-wave 3.6s ease-in-out both}
.dlg-silk.on .h3{animation:dlg-silk-flow 2.8s cubic-bezier(.4,0,.2,1) both,dlg-silk-wave 2.8s ease-in-out both}
@keyframes dlg-silk-fade{0%{opacity:0}12%{opacity:1}74%{opacity:1}100%{opacity:0}}
@keyframes dlg-silk-wave{0%{transform:translateY(-2px)}50%{transform:translateY(3px)}100%{transform:translateY(-2px)}}
@keyframes dlg-silk-flow{from{stroke-dashoffset:2400}to{stroke-dashoffset:-240}}
@media (prefers-reduced-motion:reduce){
.dlg-silk.on{animation:dlg-silk-fade 2.4s ease both}
.dlg-silk.on .ln,.dlg-silk.on .hi path{animation:none}
.dlg-silk.on .hi path{stroke-dasharray:none;stroke-dashoffset:0;opacity:.35}
}`
    }

    // ------------------------------------------------------------------ 面板样式
    // 选择器都带 .dlg-set 前缀，避免宿主样式表里的 button / input 规则压过这里的设置。
    const PANEL_CSS = `
.dlg-set{container-type:inline-size;padding:4px 0 16px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55}
.dlg-set .dlg-main{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:1180px}
.dlg-set .dlg-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dlg-set .dlg-head>.t{font-size:16px;font-weight:600}
.dlg-set .dlg-sub{color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-set .dlg-head>.sp{flex:1}
.dlg-set .dlg-badge{padding:2px 10px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary);font-size:12px}
.dlg-set .dlg-card{border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2);padding:14px 16px}
.dlg-set .dlg-card-h{display:flex;align-items:center;gap:8px;margin:0 0 10px}
.dlg-set .dlg-card-h>h4{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-card-h>.sp{flex:1}
.dlg-set .dlg-card-d{margin:-4px 0 8px;color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-set .dlg-field{display:flex;flex-direction:column;gap:10px;padding:12px 0}
.dlg-set .dlg-field+.dlg-field{border-top:.5px solid var(--dsw-alias-border-l4)}
.dlg-set .dlg-field>.hd{display:flex;flex-direction:column;gap:2px}
.dlg-set .dlg-field>.hd>.k{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}
.dlg-set .dlg-field>.hd>.d{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.5}
.dlg-set .dlg-field>.bd{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,320px);gap:16px;align-items:start}
@container (max-width:820px){
.dlg-set .dlg-field>.bd{grid-template-columns:minmax(0,1fr)}
}
.dlg-set .dlg-field>.bd>.v{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.dlg-set .dlg-seg{display:inline-flex;flex-wrap:wrap;gap:6px}
.dlg-set .dlg-seg-btn{padding:5px 13px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;cursor:pointer;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);user-select:none;white-space:nowrap;transition:background-color .12s ease,color .12s ease}
.dlg-set .dlg-seg-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-seg-btn.on{background:var(--dsw-alias-label-primary);border-color:transparent;color:var(--dsw-alias-bg-base);font-weight:500}
.dlg-set .dlg-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px}
.dlg-set .dlg-tab{flex:none;padding:6px 14px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap;user-select:none}
.dlg-set .dlg-tab:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-tab.on{background:var(--dsw-alias-label-primary);border-color:transparent;color:var(--dsw-alias-bg-base);font-weight:500}
.dlg-set .dlg-sw{position:relative;flex:none;width:38px;height:22px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-layer-3);cursor:pointer;transition:background-color .15s ease}
.dlg-set .dlg-sw::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:left .15s ease,background-color .15s ease}
.dlg-set .dlg-sw.on{background:var(--dsw-alias-state-business-primary);border-color:transparent}
.dlg-set .dlg-sw.on::after{left:18px;background:#fff}
.dlg-set .dlg-range{flex:1;min-width:140px;accent-color:var(--dsw-alias-state-business-primary)}
.dlg-set .dlg-range-val{flex:0 0 48px;text-align:right;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dlg-set .dlg-dots{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dlg-set .dlg-dot{width:22px;height:22px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:50%;cursor:pointer}
.dlg-set .dlg-dot.on{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.dlg-set .dlg-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}
.dlg-set .dlg-tile{display:flex;flex-direction:column;gap:8px;padding:8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);cursor:pointer;text-align:left}
.dlg-set .dlg-tile:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-tile.on{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px var(--dsw-alias-state-business-primary) inset}
.dlg-set .dlg-thumb{position:relative;display:block;height:58px;border-radius:8px;overflow:hidden;border:.5px solid var(--dsw-alias-border-l3)}
.dlg-set .dlg-thumb>.side{position:absolute;left:6px;top:6px;bottom:6px;width:28%;border-radius:5px}
.dlg-set .dlg-thumb>.bar{position:absolute;left:calc(28% + 12px);right:6px;top:6px;height:38%;border-radius:5px}
.dlg-set .dlg-thumb>.dot{position:absolute;left:calc(28% + 12px);bottom:6px;width:12px;height:12px;border-radius:50%}
.dlg-set .dlg-thumb>.dark{position:absolute;right:0;bottom:0;width:44%;height:46%;border-radius:8px 0 0 0;display:grid;place-items:center}
.dlg-set .dlg-thumb>.dark>i{width:12px;height:12px;border-radius:50%}
.dlg-set .dlg-tile>.tx{min-width:0}
.dlg-set .dlg-tile>.tx>.n{color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlg-set .dlg-tile>.tx>.d{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlg-set .dlg-input{flex:1;min-width:160px;padding:5px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;outline:none}
.dlg-set .dlg-input:focus,.dlg-set .dlg-area:focus{border-color:var(--dsw-alias-state-business-primary)}
.dlg-set .dlg-btn{padding:5px 13px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;font-size:13px}
.dlg-set .dlg-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-btn.ink{background:var(--dsw-alias-label-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.dlg-set .dlg-color{position:relative;display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 11px 0 4px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease}
.dlg-set .dlg-color:hover{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 3px 12px -5px color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,transparent)}
.dlg-set .dlg-color:focus-within{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent)}
.dlg-set .dlg-color>input{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;opacity:0;cursor:pointer}
.dlg-set .dlg-color>.chip{flex:none;width:24px;height:24px;border-radius:50%;corner-shape:round;box-shadow:inset 0 0 0 1px rgba(15,18,24,.14),0 1px 2px rgba(0,0,0,.22)}
.dlg-set .dlg-color>.hex{font-size:11.5px;font-variant-numeric:tabular-nums;letter-spacing:.03em;color:var(--dsw-alias-label-secondary)}
.dlg-set .dlg-area{width:100%;box-sizing:border-box;min-height:64px;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;font-family:var(--ds-font-family-code,monospace);resize:vertical}
.dlg-set .dlg-tip{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.6}
.dlg-set .dlg-status{color:var(--dsw-alias-state-business-primary);font-size:12px}
/* 关于原作者 */
.dlg-set .dlg-about{display:flex;flex-direction:column;gap:12px}
.dlg-set .dlg-about-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dlg-set .dlg-about-row>.k{flex:none;width:76px;color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-set .dlg-about-row>.v{color:var(--dsw-alias-label-primary);font-size:13px}
.dlg-set .dlg-about-row>.v>a{color:var(--dsw-alias-state-business-primary);text-decoration:none;border-bottom:.5px dashed currentColor;transition:color .15s ease}
.dlg-set .dlg-about-row>.v>a:hover{color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-about-row>.v>.copy{margin-left:6px;padding:2px 8px;font-size:11px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);cursor:pointer}
.dlg-set .dlg-about-row>.v>.copy:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-state-business-primary)}
.dlg-set .dlg-about-fb{padding:10px 12px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65}
.dlg-set .dlg-about-fb b{color:var(--dsw-alias-label-primary);font-weight:500}
.dlg-set .dlg-about-fb a{color:var(--dsw-alias-state-business-primary);text-decoration:none;border-bottom:.5px dashed currentColor}
.dlg-set .dlg-about-fb a:hover{color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-about-contrib{display:flex;flex-wrap:wrap;gap:8px;min-height:32px;padding:6px 8px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px dashed var(--dsw-alias-border-l3);align-items:center}
.dlg-set .dlg-about-contrib>.ph{color:var(--dsw-alias-label-tertiary);font-size:12px;font-style:italic}
.dlg-set .dlg-about-contrib>.c{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary);font-size:12px}
.dlg-set .dlg-about-badge{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:11px;color:var(--dsw-alias-label-on-color);background:linear-gradient(135deg,#6a5acd,#4a90e2);letter-spacing:.02em}
.dlg-set .dlg-about-copy{margin-top:4px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l4);color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:1.6}
.dlg-set .dlg-fp{color:var(--dsw-alias-label-caption);font-family:var(--ds-font-family-code,monospace);font-size:10.5px;letter-spacing:.04em}
.dlg-set.dlg-motion .dlg-card{animation:dlg-fade .26s ease both}
.dlg-set.dlg-motion .dlg-pv *{transition:background-color .22s ease,border-color .22s ease,border-radius .22s ease,box-shadow .22s ease,color .22s ease}
@keyframes dlg-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.dlg-set .dlg-file{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);cursor:pointer;max-width:100%}
.dlg-set .dlg-file>.n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg-pv{position:relative;display:block;border-radius:var(--dsw-radius-lg,16px);border:.5px solid var(--dsw-alias-border-l3);overflow:hidden;background:var(--dsw-alias-bg-base)}
.dlg-pv .dlg-pv-me{display:flex;justify-content:flex-end}
.dlg-pv .dlg-pv-chip{padding:1px 8px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary);font-size:11px}
.dlg-pv .dlg-pv-bar{display:flex;align-items:center;gap:8px;min-height:38px;padding:6px 12px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base)}
.dlg-pv .dlg-pv-bar>.dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-business-primary)}
.dlg-pv .dlg-pv-bar>.t{font-size:13px;font-weight:500}
.dlg-pv .dlg-pv-bar>.sp{flex:1}
.dlg-pv [data-message-bubble]{max-width:78%;background:var(--dsw-specific-bubble);border-radius:var(--dsw-radius-xl);padding:10px 16px;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}
.dlg-pv [data-chat-group-part="response"]{min-width:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}
.dlg-pv .dlg-pv-md>p{margin:0 0 8px}
.dlg-pv .dlg-pv-md>ul{margin:0 0 8px;padding-left:18px}
.dlg-pv .dlg-pv-md>blockquote{margin:0 0 8px;padding-left:10px;border-left:2px solid var(--dsw-alias-label-caption);color:var(--dsw-alias-label-secondary);font-size:13px}
.dlg-pv .dlg-pv-md :not(pre)>code{font-family:var(--ds-font-family-code,monospace);font-size:.875em;background:var(--dsw-alias-markdown-inline-code);border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);padding:0 4px}
.dlg-pv .dlg-pv-md a{color:var(--dsw-alias-link)}
.dlg-pv .dlg-pv-md table{border-collapse:collapse;width:100%;margin:0 0 8px;font-size:12px}
.dlg-pv .dlg-pv-md th,.dlg-pv .dlg-pv-md td{padding:4px 8px;border-bottom:.5px solid var(--dsw-alias-border-l2);text-align:start}
.dlg-pv .md-code-block{--dsl-code-block-background:var(--dsw-alias-markdown-code-block);--dsl-code-block-banner-background-color:var(--dsw-alias-markdown-code-block-banner);--dsl-code-block-border-radius:var(--dsw-radius-lg);position:relative;margin:10px 0;color:var(--dsw-alias-label-primary);background:var(--dsl-code-block-background);border-radius:var(--dsl-code-block-border-radius);overflow:hidden}
.dlg-pv .md-code-block>div:first-child{display:flex;justify-content:space-between;align-items:center;padding:7px 12px;background:var(--dsl-code-block-banner-background-color);font-size:11px}
.dlg-pv .md-code-block pre{margin:0;padding:12px;font:12px/18px var(--ds-font-family-code,monospace);background:var(--dsl-code-block-background);color:var(--dsw-alias-label-primary);overflow:auto;white-space:pre-wrap}
.dlg-pv [data-composer-card]{display:flex;flex-direction:column;gap:10px;margin:0 12px;padding:10px 8px 6px;border-radius:var(--dsw-radius-panel);background:var(--dsw-specific-input-major);box-shadow:var(--dsw-elevation-soft);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2)}
.dlg-pv .dlg-pv-input{min-height:22px;padding:0 8px;color:var(--dsw-alias-label-caption);font-size:14px}
.dlg-pv .dlg-pv-row{display:flex;align-items:center;gap:8px;padding:0 2px}
.dlg-pv .dlg-pv-row>.sp{flex:1}
.dlg-pv .dlg-pv-plus{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:15px}
.dlg-pv [data-dlg-send]{display:grid;place-items:center;width:32px;height:32px;border:none;border-radius:999px;background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-on-color);font-size:14px;transform:none}
.dlg-show .dlg-pv-headline{display:flex;align-items:center;justify-content:center;gap:10px;font-size:18px;font-weight:500}
/* 字体样张：正文跟随宿主 markdown 字阶，小字界面保持无衬线 */
.dlg-pv .dlg-pv-md{font:var(--dsw-font-markdown-base,inherit)}
.dlg-show .dlg-mini-scope .dlg-mini-ui{display:block;margin-top:6px;color:var(--dsw-alias-label-tertiary);font-size:12px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.dlg-show .dlg-mini-weight p,.dlg-show .dlg-mini-weight h3,.dlg-show .dlg-mini-size h3,.dlg-show .dlg-mini-leading p{margin:2px 0}
.dlg-show .dlg-mini-leading p{margin-bottom:6px}
.dlg-show .dlg-mini-hint{color:var(--dsw-alias-label-tertiary);font-size:11px}
.dlg-show .dlg-mini-density{display:flex;flex-direction:column}
/* 分栏预览：一幅完整的迷你界面，规则与真实界面同一套 */
.dlg-pv.dlg-scene{min-height:260px}
.dlg-scene .dlg-scene-bg{position:absolute;inset:0;pointer-events:none}
.dlg-scene>*:not(.dlg-scene-bg){position:relative}
.dlg-scene .dlg-scene-side{flex:none;width:104px;box-sizing:border-box;padding:10px 8px;border-right:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-specific-sidebar-fill);display:flex;flex-direction:column;gap:5px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dlg-scene .dlg-scene-side>.t{color:var(--dsw-alias-label-tertiary);font-size:10px;margin-top:2px}
.dlg-scene .dlg-scene-side>.i{padding:3px 6px;border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background-color .14s ease,transform .18s cubic-bezier(.34,1.36,.64,1)}
.dlg-scene .dlg-scene-side>.i:hover{background:var(--dsw-alias-interactive-bg-hover);transform:translateX(2px)}
.dlg-scene .dlg-scene-side>.i.on{background:var(--dsw-specific-sidebar-nav-item-active-accent);color:var(--dsw-alias-label-primary)}
.dlg-scene.island .dlg-scene-side{margin:8px 0 8px 8px;border-right:none;border-radius:calc(var(--dsw-radius-lg) + 2px);box-shadow:var(--dsw-elevation-soft)}
.dlg-scene .dlg-scene-main{flex:1;min-width:0;display:flex;flex-direction:column;padding-bottom:12px}
.dlg-scene .dlg-scene-bar{display:flex;align-items:center;gap:8px;min-height:36px;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l3);position:relative;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 340px),transparent calc(100% - 210px),transparent calc(100% - 200px),#000 calc(100% - 190px));mask-image:linear-gradient(90deg,#000 calc(100% - 340px),transparent calc(100% - 210px),transparent calc(100% - 200px),#000 calc(100% - 190px))}
html body .dlg-scene [data-dlg-winbtn][data-dlg-winbtn]{opacity:1;pointer-events:auto}
.dlg-scene .dlg-scene-silk{position:absolute;left:0;right:0;top:0;height:2px;pointer-events:none;background:linear-gradient(90deg,transparent,var(--dsw-alias-state-business-primary),transparent)}
.dlg-set.dlg-motion .dlg-scene .dlg-scene-silk{animation:dlg-scene-silk 2.6s ease-in-out infinite}
@keyframes dlg-scene-silk{0%{opacity:0;transform:translateX(-30%)}50%{opacity:1}100%{opacity:0;transform:translateX(30%)}}
.dlg-scene .dlg-scene-lead{display:flex;align-items:center;gap:8px;min-width:0}
.dlg-scene .dlg-scene-lead>.dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-business-primary)}
.dlg-scene .dlg-scene-lead>.t{font-size:13px;font-weight:500;white-space:nowrap}
.dlg-scene .dlg-scene-bar>.sp{flex:1}
.dlg-scene .dlg-scene-bar .dlg-mini-win{height:30px;background:transparent;padding:0}
.dlg-scene .dlg-scene-hero{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 16px 2px}
.dlg-scene .dlg-scene_headline{display:flex;align-items:center;justify-content:center;gap:10px;font-size:17px;font-weight:500}
.dlg-scene .dlg-scene-hero [data-composer-card]{align-self:stretch}
.dlg-scene .dlg-scene-flow{display:flex;flex-direction:column;gap:10px;padding:10px 16px}
/* 预览里的正文跟着宿主的 markdown 字阶走，字体、字重、字号与行高改了立刻能看出来 */
.dlg-pv .dlg-pv-md p{font:var(--dsw-font-markdown-base,inherit)}
.dlg-pv .dlg-pv-md h3{font:var(--dsw-font-markdown-h3,inherit);margin:0 0 6px}
.dlg-pv .dlg-pv-md strong{font:var(--dsw-font-markdown-base-strong,inherit)}
.dlg-pv .dlg-pv-md blockquote{font:var(--dsw-font-markdown-base,inherit)}
/* 效果展示：每个操作栏下面的实时样张 */
.dlg-pv.dlg-show{display:block;max-width:none;border:0;border-radius:0;background:transparent;overflow:visible}
.dlg-pv.dlg-show [data-composer-card]{margin:0}
.dlg-pv.dlg-show .dlg-pv-md>p:last-child{margin-bottom:0}
.dlg-show .dlg-mini-row{display:flex;align-items:flex-end;gap:12px}
.dlg-show .dlg-mini-row>[data-composer-card]{flex:1;min-width:0}
.dlg-show .dlg-mini-font{display:flex;flex-wrap:wrap;align-items:baseline;gap:14px;min-height:34px}
.dlg-show .dlg-mini-font p,.dlg-show .dlg-mini-font h3{margin:0}
/* 样张里不做真模糊：设置页里有十几张小卡，模糊会拖慢滚动 */
html body .dlg-show [data-composer-card][data-composer-card]{-webkit-backdrop-filter:none;backdrop-filter:none}
.dlg-show .dlg-mini-scroll{height:62px;overflow:auto;padding:6px 10px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3)}
.dlg-show .dlg-mini-scroll>p{margin:0 0 6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dlg-show .dlg-x_frame{display:grid;grid-template-columns:36% minmax(0,1fr);gap:6px;height:92px;padding:6px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-3)}
.dlg-show .dlg-x_sidebarCol{display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:8px;background:var(--dsw-specific-sidebar-fill);min-width:0}
.dlg-show .dlg-x_sidebarCol>i{display:block;height:8px;border-radius:4px;background:var(--dsw-alias-border-l4)}
.dlg-show .dlg-x_centerCol{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:8px;background:var(--dsw-alias-bg-base);min-width:0}
.dlg-show .dlg-x_centerCol>b{display:block;height:8px;border-radius:4px;background:var(--dsw-alias-border-l3)}
.dlg-show .dlg-x_centerCol>b:first-child{width:58%;background:var(--dsw-alias-state-business-primary)}
.dlg-show .dlg-mini-surf{display:flex;align-items:stretch;gap:10px}
.dlg-show .dlg-mini-surf>[data-composer-card]{flex:1;min-width:0}
.dlg-show .dlg-mini-side-s{flex:none;width:62px;padding:6px;gap:5px}
.dlg-show .dlg-mini-surf .dlg-pv-me{flex:none;align-items:flex-end}
.dlg-show .dlg-mini-sw{position:relative;flex:none;width:34px;height:20px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.dlg-show .dlg-mini-sw::after{content:'';position:absolute;top:2px;left:16px;width:14px;height:14px;border-radius:50%;background:#fff}
.dlg-show .dlg-mini-sel{padding:2px 8px;border-radius:6px;font-size:12px;background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent)}
.dlg-show .dlg-mini-win{display:flex;gap:6px;align-items:center;justify-content:flex-end;height:44px;padding:0 10px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-3)}
.dlg-show .dlg-mini-win>button{width:28px;height:28px;padding:0;border:0;border-radius:50%;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1;transition:background-color .16s ease,color .16s ease,transform .16s ease}
.dlg-show .dlg-mini-win>button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary);transform:translateY(-1px)}
.dlg-show .dlg-mini-win>.hint{margin-right:auto;color:var(--dsw-alias-label-tertiary);font-size:12px}
/* 样张里的窗口按钮始终可见：自动隐藏只作用于真实窗口右上角那一排 */
html body .dlg-show [data-dlg-winbtn][data-dlg-winbtn]{opacity:1;pointer-events:auto}
.dlg-show .dlg-mini-heroScroll{display:flex;flex-direction:column;min-height:118px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3)}
.dlg-show .dlg-mini-seat{display:flex;flex-direction:column;gap:8px;padding:8px}
.dlg-show .dlg-mini-bg{display:grid;place-items:center;height:62px;border-radius:var(--dsw-radius-md,12px);border:.5px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary);font-size:12px}
.dlg-show .dlg-mini-accent{display:flex;align-items:center;gap:14px;min-height:40px}
.dlg-show .dlg-mini-btn{padding:5px 14px;border:0;border-radius:999px;background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-on-color);font-size:12px}
.dlg-show .dlg-mini-accent a{color:var(--dsw-alias-link)}
.dlg-show .dlg-mini-silk{position:relative;display:flex;align-items:center;justify-content:center;height:40px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3);overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-show .dlg-mini-silk>i{position:absolute;left:-10%;right:-10%;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--dsw-alias-state-business-primary),transparent)}
.dlg-show .dlg-mini-silk>i:first-child{top:12px}
.dlg-show .dlg-mini-silk>i:nth-child(2){bottom:12px;opacity:.55}
.dlg-show .dlg-mini-motion{display:flex;align-items:center;gap:12px;min-height:40px}
.dlg-show .dlg-mini-rise{padding:6px 12px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3);font-size:12px}
html body .dlg-show [data-phase="hero"] [data-conversation-scroll]{padding-top:8px;justify-content:center}
html body .dlg-show [data-phase="hero"] [data-composer-seat][data-composer-seat]>div{margin-left:10px}
`

    /** 别的插件直接给 body 铺了背景图或渐变时，本插件不抢页面背景。 */
    function foreignPageBackground() {
      if (typeof document === 'undefined' || !document.body) return false
      return Boolean(document.body.style.backgroundImage)
    }

    // 静态层：设置面板、模型菜单、用量条与流光的样式不随偏好变，算一次就够。
    let fixedCss = ''
    const fixedText = () => fixedCss || (fixedCss = PANEL_CSS + modelCss() + silkCss())

    /** 动态层：只有页面背景与组件样式随偏好变，单独一个 <style>，改设置时不必重写整张样式表。 */
    function styleText(calm) {
      const prefs = store.prefs
      const native = currentPack().native
      // 外观关闭或「原生界面」：不写任何组件样式，只保留设置面板自己的样式。
      if (!prefs.glass || native) return ''
      const comp = componentCss(calm)
      if (foreignPageBackground()) return comp
      const scrim = guardOn() && !calm
      const withScrim = (css, color) => (scrim ? `linear-gradient(${color}, ${color}), ${css}` : css)
      // body 自己不再铺色：否则 body + 外框 + 中栏三层半透明叠加后几乎不透明，玻璃感就没了。
      // 画布底色由 html 的背景提供，面板各自只算一层。
      return `html{background:${withScrim(backdropFor('light', calm), SCRIM.light)};background-attachment:fixed}
html:has(body[data-ds-dark-theme]){background:${withScrim(backdropFor('dark', calm), SCRIM.dark)}}
body{background-color:transparent !important}
${comp}`
    }

    // ------------------------------------------------------------------ 丝绸流光
    /** 标题栏高度：先读宿主变量，再退到 frame 的顶部内边距。 */
    function titlebarHeight() {
      const computed = getComputedStyle(document.documentElement)
      for (const name of ['--dsh-windows-titlebar-height', '--dsh-frame-chrome-top', '--dsh-frame-top-clearance']) {
        const value = parseFloat(computed.getPropertyValue(name))
        if (Number.isFinite(value) && value > 0 && value < 96) return value
      }
      let node = document.querySelector('[data-conversation-content]') || document.querySelector('[data-composer-card]')
      while (node && node !== document.body) {
        const pad = parseFloat(getComputedStyle(node).paddingTop)
        if (Number.isFinite(pad) && pad > 0 && pad < 96) return pad
        node = node.parentElement
      }
      return 34
    }

    /**
     * 整个插件只用一个 body 监听：宿主每变一次 DOM 只产生一份记录，再分发给各子系统。
     * （流光、发送键、窗口按钮、动效以前各挂一个，聊天流式输出时同样的变动要记四遍。）
     */
    function createBodyWatch() {
      const subs = new Set()
      let observer = null
      const available = () => typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && !!document.body
      const ensure = () => {
        if (observer || !available()) return
        observer = new MutationObserver((records) => { for (const fn of [...subs]) fn(records) })
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-busy', 'disabled', 'data-holding'] })
      }
      return {
        available,
        /** 订阅变动，返回退订函数；没有订阅者时监听自动断开 */
        subscribe(fn) {
          subs.add(fn)
          ensure()
          return () => {
            subs.delete(fn)
            if (!subs.size && observer) { observer.disconnect(); observer = null }
          }
        },
      }
    }

    // 监听聊天区的运行状态：running → idle 即一次任务完成，在标题栏放一条流动的丝绸光带。
    function createSilk(watch) {
      let root = null
      let off = null
      let raf = 0
      let wasRunning = false
      let since = 0

      const supported = () => typeof document !== 'undefined' && !!document.body
        && document.documentElement.hasAttribute('data-windows-titlebar')

      const paint = (el) => {
        const a = currentAccent()
        const dark = store.scheme === 'dark'
        const base = dark ? a.dark : a.light
        const [hue] = rgbToHsl(base)
        el.style.setProperty('--dlg-silk-h', titlebarHeight() + 'px')
        el.style.setProperty('--dlg-silk-a', solid(base))
        el.style.setProperty('--dlg-silk-b', solid(hslToRgb([(hue + 42) % 360, 0.72, dark ? 0.74 : 0.56])))
        el.style.setProperty('--dlg-silk-c', '#FFFFFF')
      }

      const build = () => {
        const el = document.createElement('div')
        el.className = 'dlg-silk'
        el.setAttribute('aria-hidden', 'true')
        // 静态标记，不含任何用户输入；颜色走样式表里的 class，不写内联 style 属性。
        const p1 = 'M-40 22C140 6 360 36 600 20S1020 6 1240 20'
        const p2 = 'M-40 12C180 30 400 4 640 16S1000 32 1240 10'
        const p3 = 'M-40 31C160 20 420 38 700 28S1060 16 1240 30'
        const p4 = 'M-40 17C220 8 460 26 720 14S1080 24 1240 14'
        el.innerHTML = '<svg viewBox="0 0 1200 40" preserveAspectRatio="none">'
          + '<defs><linearGradient id="dlg-silk-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1200" y2="0">'
          + '<stop offset="0" class="t0"/><stop offset="0.14" class="s1"/><stop offset="0.5" class="s2"/>'
          + '<stop offset="0.82" class="s3"/><stop offset="1" class="t0"/>'
          + '</linearGradient></defs>'
          + `<g class="g"><path stroke-width="6" d="${p1}"/><path stroke-width="5" d="${p2}"/></g>`
          + `<path class="ln b1" stroke-width="2.6" d="${p1}"/>`
          + `<path class="ln b2" stroke-width="1.7" d="${p2}"/>`
          + `<path class="ln b3" stroke-width="1.2" d="${p3}"/>`
          + `<path class="ln b4" stroke-width="1" d="${p4}"/>`
          + `<g class="hi"><path class="h1" stroke-width="3.2" d="${p1}"/>`
          + `<path class="h2" stroke-width="2.4" d="${p2}"/><path class="h3" stroke-width="1.8" d="${p3}"/></g>`
          + '</svg>'
        el.addEventListener('animationend', (event) => {
          if (event.target === el) el.classList.remove('on')
        })
        paint(el)
        return el
      }

      const fire = () => {
        if (!root) return
        root.classList.remove('on')
        void root.offsetWidth // 强制回流以重启动画
        root.classList.add('on')
      }

      const check = () => {
        raf = 0
        const running = Boolean(document.querySelector('[data-chat-running]:not([data-holding])'))
        if (running) {
          if (!wasRunning) since = Date.now()
        } else if (wasRunning) {
          // 至少跑过一小会儿、且会话视图仍在，才算「任务完成」而不是切走会话。
          const long = Date.now() - since > 1200
          if (long && document.querySelector('[data-slot="conversation.chat.flow"]')) fire()
        }
        wasRunning = running
      }

      const onMutate = () => {
        if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(check)
      }

      const teardown = () => {
        if (off) { off(); off = null }
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
        raf = 0
        wasRunning = false
        if (root) root.remove()
        root = null
      }

      const sync = () => {
        if (!store.prefs.silk || !supported() || !watch.available()) { teardown(); return }
        if (!root) {
          root = build()
          document.body.appendChild(root)
        } else paint(root)
        if (!off) off = watch.subscribe(onMutate)
      }

      return { sync, dispose: teardown }
    }

    // ------------------------------------------------------------------ 窗口按钮
    // 宿主桌面外壳的最小化 / 最大化 / 关闭不在任何源码包里，只能运行时认：
    // 标题栏条内、窗口右侧、同一容器里紧挨着的一排三四个小按钮。
    // 认出来只打标记，样式全在样式表里；认不出就什么都不做。
    /**
     * 标记真实的发送键。宿主在输入卡里用 aria-busy 标主按钮，但别的按钮（翻译、模型等）也可能带它，
     * 所以每张输入卡只取最后一个按钮作为发送键并打上 data-dlg-send，样式与动画只认这个标记。
     */
    function createSendMark(watch) {
      let raf = 0
      let off = null
      const marked = new Set()

      const scan = () => {
        raf = 0
        if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return
        const keep = new Set()
        for (const card of document.querySelectorAll('[data-composer-card]')) {
          const buttons = [...card.querySelectorAll('button')]
          if (!buttons.length) continue
          let target = null
          for (const b of buttons) if (b.hasAttribute('aria-busy')) target = b
          if (!target) target = buttons[buttons.length - 1]
          if (!target.hasAttribute('data-dlg-send')) target.setAttribute('data-dlg-send', '')
          keep.add(target)
          marked.add(target)
        }
        for (const el of [...marked]) {
          if (keep.has(el)) continue
          if (typeof el.removeAttribute === 'function') el.removeAttribute('data-dlg-send')
          marked.delete(el)
        }
      }
      // 只有输入卡里外发生变动才重扫：聊天流式输出时每帧都有 DOM 变动，全页重扫会一直占着主线程
      const touchesCard = (records) => {
        for (const rec of records) {
          const target = rec.target
          if (target && typeof target.closest === 'function' && target.closest('[data-composer-card]')) return true
          for (const list of [rec.addedNodes, rec.removedNodes]) {
            if (!list) continue
            for (const node of list) {
              if (!node || node.nodeType !== 1) continue
              if (node.matches && node.matches('[data-composer-card]')) return true
              if (node.querySelector && node.querySelector('[data-composer-card]')) return true
            }
          }
        }
        return false
      }
      const schedule = (records) => {
        if (!touchesCard(records || [])) return
        if (raf || typeof requestAnimationFrame !== 'function') return
        raf = requestAnimationFrame(scan)
      }

      return {
        sync() {
          if (!watch.available()) { scan(); return }
          // 订阅时扫一遍就够，之后输入卡的变化由监听自己触发重扫
          if (!off) { off = watch.subscribe(schedule); scan() }
        },
        dispose() {
          if (off) { off(); off = null }
          if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
          raf = 0
          for (const el of [...marked]) {
            if (typeof el.removeAttribute === 'function') el.removeAttribute('data-dlg-send')
            marked.delete(el)
          }
        },
      }
    }

    /** 发送键点击反馈：点下后在按钮上打 data-dlg-ack（图标缩小、变成主色勾号），约 0.7 秒后摘掉。 */
    function createSendAck() {
      let timer = 0
      let listening = false

      const onClick = (event) => {
        const target = event.target
        if (!target || typeof target.closest !== 'function') return
        const send = target.closest('[data-dlg-send]')
        if (!send || typeof send.setAttribute !== 'function') return
        send.setAttribute('data-dlg-ack', '')
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          timer = 0
          try { send.removeAttribute('data-dlg-ack') } catch { /* 按钮可能已被卸载 */ }
        }, 700)
      }

      return {
        sync() {
          const on = store.prefs.sendFx === 'check'
          if (on === listening || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return
          if (on) document.addEventListener('click', onClick, true)
          else document.removeEventListener('click', onClick, true)
          listening = on
        },
        dispose() {
          if (listening && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            document.removeEventListener('click', onClick, true)
          }
          listening = false
          if (timer) { clearTimeout(timer); timer = 0 }
        },
      }
    }

    function createWinCtl(watch) {
      const SEL = 'button,[role="button"],[role="menuitem"],[data-window-control],[aria-label]'
      let off = null
      let raf = 0
      let timer = 0
      let box = null
      let buttons = []
      let lastTry = 0
      let shown = false
      let point = null
      let moveRaf = 0
      let listening = false

      const supported = () => typeof document !== 'undefined' && !!document.body
        && document.documentElement.hasAttribute('data-windows-titlebar')

      /** 落地情况写回 store，变了才通知设置面板重绘；样式里依赖这个状态，变了要重写一次。 */
      const setState = (next) => {
        if (store.winctlState === next) return
        // 系统窗口按钮接管生效时页面里本来就找不到按钮，别把状态改回去
        if (store.winctlState === 'wco' && (next === 'native' || next === 'none')) return
        store.winctlState = next
        refreshStyle()
        emit()
      }

      const clear = () => {
        for (const el of buttons) el.removeAttribute('data-dlg-winbtn')
        if (box) { box.removeAttribute('data-dlg-winctl'); box.removeAttribute('data-dlg-win-show') }
        box = null
        buttons = []
        shown = false
      }

      const alive = () => Boolean(box) && box.isConnected && buttons.length > 0
        && buttons.every((el) => el.isConnected)

      /** 把一个根节点里落在标题栏条右侧的候选按钮按父容器分组。 */
      const collect = (root, groups, bar, minX) => {
        let nodes = []
        try { nodes = root.querySelectorAll(SEL) } catch { return }
        for (const el of nodes) {
          if (typeof el.getBoundingClientRect !== 'function') continue
          const r = el.getBoundingClientRect()
          if (r.width <= 0 || r.height <= 0 || r.width > 72 || r.height > 72) continue
          const cy = r.top + r.height / 2
          if (cy < 0 || cy > bar + 2) continue
          if (r.left + r.width / 2 < minX) continue
          const parent = el.parentElement
          if (!parent) continue
          const list = groups.get(parent)
          if (list) list.push({ el, r })
          else groups.set(parent, [{ el, r }])
        }
      }

      /** 一组候选里挑出真正像窗口按钮的那一排：同尺寸、紧挨着、贴着窗口右缘。 */
      const pick = (groups, width) => {
        for (const [parent, list] of groups) {
          if (list.length < 3 || list.length > 4 || parent.children.length > 12) continue
          const sorted = list.slice().sort((x, y) => x.r.left - y.r.left)
          let tight = true
          for (let i = 1; i < sorted.length; i++) {
            if (sorted[i].r.left - sorted[i - 1].r.right > 24) tight = false
          }
          if (!tight) continue
          const ws = sorted.map((x) => x.r.width)
          const hs = sorted.map((x) => x.r.height)
          if (Math.max(...ws) - Math.min(...ws) > 8 || Math.max(...hs) - Math.min(...hs) > 8) continue
          if (parent.getBoundingClientRect().right < width - 120) continue
          return { parent, els: sorted.map((x) => x.el) }
        }
        return null
      }

      const find = () => {
        const width = typeof window !== 'undefined' && typeof window.innerWidth === 'number'
          ? window.innerWidth
          : (document.documentElement.clientWidth || 0)
        const bar = titlebarHeight()
        if (!(width > 0) || !(bar >= 20 && bar <= 96)) return null
        const minX = width * 0.7
        const groups = new Map()
        collect(document.body, groups, bar, minX)
        const found = pick(groups, width)
        if (found) return found
        // 外壳可能把按钮放在开放阴影根里
        let hosts = []
        try { hosts = document.body.querySelectorAll('*') } catch { return null }
        for (const host of hosts) {
          if (host.shadowRoot) collect(host.shadowRoot, groups, bar, minX)
        }
        return pick(groups, width)
      }

      const mark = (found) => {
        if (box === found.parent && buttons.length === found.els.length
          && buttons.every((el, i) => el === found.els[i])) return
        clear()
        box = found.parent
        buttons = found.els
        box.setAttribute('data-dlg-winctl', '')
        for (const el of buttons) el.setAttribute('data-dlg-winbtn', '')
      }

      // 鼠标移入右上角热区才显现：热区按指针位置算，不用隐形元素铺热区（那会吞掉标题栏上别的点击）
      const applyShow = (next) => {
        if (!box || shown === next) return
        shown = next
        if (next) box.setAttribute('data-dlg-win-show', '')
        else box.removeAttribute('data-dlg-win-show')
      }

      const onMove = (event) => {
        point = { x: event.clientX, y: event.clientY }
        if (moveRaf || typeof requestAnimationFrame !== 'function') return
        moveRaf = requestAnimationFrame(() => {
          moveRaf = 0
          if (!box || !box.isConnected || !point) return
          const r = box.getBoundingClientRect()
          applyShow(point.x >= r.left - 64 && point.x <= r.right + 24
            && point.y >= r.top - 12 && point.y <= r.bottom + 24)
        })
      }

      const scan = () => {
        timer = 0
        lastTry = Date.now()
        if (!supported()) { clear(); setState('none'); return }
        let found = null
        try { found = find() } catch { found = null }
        if (found) { mark(found); setState('dom'); return }
        clear()
        // Windows 桌面外壳把最小化 / 最大化 / 关闭画在标题栏覆盖层里（Electron
        // titleBarStyle:'hidden' + titlebarOverlay），那排按钮不是 DOM 节点，页面里根本认不到。
        // 认不到时如实记成 native，设置面板据此说明「这一项在真实窗口上不生效」。
        setState('native')
      }

      const onMutate = () => {
        if (store.winctlState === 'wco') return
        if (raf || typeof requestAnimationFrame !== 'function') return
        raf = requestAnimationFrame(() => {
          raf = 0
          if (alive()) return
          // 没认出来时不跟着每次 DOM 变动重扫，最多一秒一次
          const wait = 1500 - (Date.now() - lastTry)
          if (wait <= 0) scan()
          else if (!timer && typeof setTimeout === 'function') timer = setTimeout(scan, wait)
        })
      }

      const onResize = () => {
        if (alive() || raf || typeof requestAnimationFrame !== 'function') return
        raf = requestAnimationFrame(() => { raf = 0; if (!alive()) scan() })
      }

      const teardown = () => {
        if (off) { off(); off = null }
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
        raf = 0
        if (moveRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(moveRaf)
        moveRaf = 0
        if (timer) clearTimeout(timer)
        timer = 0
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('resize', onResize)
          if (listening) window.removeEventListener('mousemove', onMove)
        }
        listening = false
        clear()
      }

      const sync = () => {
        // 系统覆盖层接管时页面里没有可认的按钮：每认一次都要读一遍全页布局，直接停掉
        if (!supported() || store.winctlState === 'wco') {
          teardown()
          if (store.winctlState !== 'wco') setState('none')
          return
        }
        const hover = Boolean(store.prefs.winctlHover)
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && hover !== listening) {
          if (hover) window.addEventListener('mousemove', onMove, { passive: true })
          else window.removeEventListener('mousemove', onMove)
          listening = hover
          if (!hover) applyShow(false)
        }
        if (alive()) { setState('dom'); return }
        // 监听只是为了让宿主换壳 / 重排后能重新认一次：装上监听时认一遍，之后交给监听按需重认；
        // 没有 MutationObserver 的环境每次都认。
        const fresh = !off
        if (fresh && watch.available()) {
          off = watch.subscribe(onMutate)
          if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('resize', onResize)
          }
        }
        if (fresh) scan()
      }

      return { sync, dispose: () => { teardown(); setState('off') } }
    }

    // ------------------------------------------------------------------ 动效
    // 新消息入场：只给「贴着底部时追加的节点」打标记，往上翻、整批加载都不触发，
    // 所以滚动不会一遍遍重播动画。
    function createMotion(watch) {
      let off = null
      let raf = 0
      let pending = []

      const allowed = () => store.prefs.motion
        && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)

      const mark = (records) => {
        if (!allowed() || !document.querySelector('[data-chat-following-tail]')) return
        for (const rec of records) {
          const parent = rec.target
          if (!parent || typeof parent.childElementCount !== 'number') continue
          let count = 0
          for (const node of rec.addedNodes) if (node.nodeType === 1) count++
          if (count === 0 || count > 4 || parent.childElementCount <= count) continue
          for (const node of rec.addedNodes) {
            if (node.nodeType !== 1 || typeof node.matches !== 'function') continue
            const item = node.matches('[data-chat-flow-kind]') ? node : node.querySelector('[data-chat-flow-kind]')
            if (item) item.setAttribute('data-dlg-new', '')
          }
        }
      }

      const onMutate = (records) => {
        if (pending.length < 64) pending.push(...records)
        if (raf || typeof requestAnimationFrame !== 'function') return
        raf = requestAnimationFrame(() => {
          raf = 0
          const batch = pending
          pending = []
          mark(batch)
        })
      }

      const teardown = () => {
        if (off) { off(); off = null }
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
        raf = 0
        pending = []
        if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
          for (const el of document.querySelectorAll('[data-dlg-new]')) el.removeAttribute('data-dlg-new')
        }
      }

      const sync = () => {
        if (!allowed() || !watch.available()) { teardown(); return }
        if (!off) off = watch.subscribe(onMutate)
      }

      return { sync, dispose: teardown }
    }

    // ------------------------------------------------------------------ 模型菜单与用量
    // 自定义模型菜单：在捕获阶段拦下输入卡里模型键的点击（宿主菜单不打开），自己画一个带筛选的面板；
    // 选择仍然走宿主自己的目录 / 远程接口，所以宿主状态、报错与切换逻辑都不受影响。
    // 维度只认真实数据：目录（名称 / 推理档位）、settings.describe（上下文窗口 / 输出上限 / 输入模态）、
    // 本地账本（实测速度 / 累计消耗 / 缓存命中）；没有数据的轴画虚线并标「—」。
    const LEDGER_KEY = 'dlg:model-ledger'
    const CATS_KEY = 'dlg:model-cats'
    const SORTS = [
      ['host', '宿主顺序'], ['name', '名称'], ['speed', '实测速率'],
      ['spend', '累计消耗'], ['context', '上下文窗口'], ['recent', '最近使用'],
    ]

    const esc = (value) => String(value == null ? '' : value)
      .replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;')
    const clamp01 = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)

    /** token 数写成 12.3K / 4.5M。 */
    function fmtTokens(value) {
      const n = Number(value) || 0
      if (n < 1000) return String(Math.round(n))
      if (n < 1e6) return (n / 1e3).toFixed(n < 1e4 ? 1 : 0) + 'K'
      return (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + 'M'
    }

    // 每个模型的实测账本：输入 / 缓存读 / 缓存写 / 输出 token 与解码耗时，用来算速率与累计消耗。
    const ledger = { rows: {}, saved: 0 }
    try {
      const raw = JSON.parse(localStorage.getItem(LEDGER_KEY) || '{}')
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        for (const [key, row] of Object.entries(raw)) {
          if (!row || typeof row !== 'object') continue
          const num = (k) => { const v = Number(row[k]); return Number.isFinite(v) && v > 0 ? v : 0 }
          ledger.rows[key] = { in: num('in'), cr: num('cr'), cw: num('cw'), out: num('out'), dt: num('dt'), dm: num('dm'), last: num('last') }
        }
      }
    } catch { /* 存储不可用时从空账本开始 */ }

    function saveLedger(force) {
      const now = Date.now()
      if (!force && now - ledger.saved < 2000) return
      ledger.saved = now
      try { localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger.rows)) } catch { /* 忽略 */ }
    }

    function loadCats() {
      try {
        const raw = JSON.parse(localStorage.getItem(CATS_KEY) || '{}')
        const list = raw && Array.isArray(raw.list)
          ? raw.list.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
            .map((c) => ({ id: c.id, name: c.name.slice(0, 24) }))
          : []
        const ids = new Set(list.map((c) => c.id))
        const map = {}
        if (raw && raw.map && typeof raw.map === 'object') {
          for (const [key, id] of Object.entries(raw.map)) if (ids.has(id)) map[key] = id
        }
        store.cats = { list, map }
      } catch { store.cats = { list: [], map: {} } }
    }

    function saveCats() {
      try { localStorage.setItem(CATS_KEY, JSON.stringify(store.cats)) } catch { /* 忽略 */ }
      emit()
    }

    function addCat(name) {
      const text = String(name == null ? '' : name).trim().slice(0, 24)
      if (!text) return ''
      const exists = store.cats.list.find((c) => c.name === text)
      if (exists) return exists.id
      const id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36)
      store.cats.list.push({ id, name: text })
      saveCats()
      return id
    }

    function removeCat(id) {
      store.cats.list = store.cats.list.filter((c) => c.id !== id)
      for (const [key, value] of Object.entries(store.cats.map)) if (value === id) delete store.cats.map[key]
      saveCats()
    }

    function assignCat(key, id) {
      if (!id) delete store.cats.map[key]
      else store.cats.map[key] = id
      saveCats()
    }

    loadCats()

    const models = {
      ctx: null,
      sessionId: '',
      groups: [],
      status: 'idle',
      error: '',
      dims: new Map(),      // 「供应商/模型」→ 真实维度
      byId: new Map(),      // 模型 id → 维度（供应商对不上时的兜底）
      baseline: null,       // 当前会话的累计快照，用来算增量
      speed: [],            // 最近的实测速率样本（tok/s）
      current: null,        // 当前选择 { provider, model, effort }
      listeners: new Set(),
    }
    let dimsLoaded = false
    let closeMenu = () => {}

    // AI 查到的维度：宿主没配置时补全，只存本机
    const AI_KEY = 'dlg:model-ai'
    const aiDims = { rows: {}, status: 'idle', message: '' }
    try {
      const raw = JSON.parse(localStorage.getItem(AI_KEY) || '{}')
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        for (const [key, row] of Object.entries(raw)) {
          if (!row || typeof row !== 'object') continue
          aiDims.rows[key] = {
            contextWindow: Number(row.contextWindow) || 0,
            maxTokens: Number(row.maxTokens) || 0,
            input: Array.isArray(row.input) ? row.input.map(String) : [],
            at: Number(row.at) || 0,
          }
        }
      }
    } catch { /* 存储不可用时不补全 */ }

    function saveAiDims() {
      try { localStorage.setItem(AI_KEY, JSON.stringify(aiDims.rows)) } catch { /* 忽略 */ }
    }

    /** 宿主配置优先，缺的字段用 AI 查到的补；用到 AI 时打标记。 */
    function mergeDims(base, ai) {
      if (!base && !ai) return null
      const out = {
        contextWindow: (base && base.contextWindow) || (ai && ai.contextWindow) || 0,
        maxTokens: (base && base.maxTokens) || (ai && ai.maxTokens) || 0,
        input: base && base.input && base.input.length ? base.input : (ai && ai.input) || [],
        efforts: base ? base.efforts : 0,
        ai: false,
      }
      out.ai = Boolean(ai && (!(base && base.contextWindow) || !(base && base.maxTokens) || !(base && base.input && base.input.length)))
      return out
    }

    /** 把一页历史里所有像正文的字符串按顺序捞出来（事件结构随宿主版本变，这里不做结构假设）。 */
    function collectText(node, out, depth) {
      if (node == null || depth > 14) return
      if (typeof node === 'string') return
      if (Array.isArray(node)) { for (const item of node) collectText(item, out, depth + 1); return }
      if (typeof node !== 'object') return
      for (const [key, value] of Object.entries(node)) {
        if (typeof value === 'string') {
          if (key === 'text' || key === 'content' || key === 'markdown' || key === 'delta') out.push(value)
          continue
        }
        collectText(value, out, depth + 1)
      }
    }

    function parseDimsJson(text) {
      const start = text.lastIndexOf('{')
      const end = text.lastIndexOf('}')
      if (start < 0 || end <= start) return null
      const slice = text.slice(start, end + 1)
      try { return JSON.parse(slice) } catch { /* 再试一次：从第一个 { 开始 */ }
      const first = text.indexOf('{')
      if (first < 0 || first === start) return null
      try { return JSON.parse(text.slice(first, end + 1)) } catch { return null }
    }

    /**
     * AI 一键更新：把缺维度的模型列成一批，用宿主自己的模型在一条临时会话里问一次，
     * 等回答稳定后取 JSON 存到本机。宿主没有会话接口时直接报错，不做任何猜测。
     */
    async function queryDimsWithAi() {
      const remote = remoteOf()
      if (!remote || !remote.session || typeof remote.session.create !== 'function' || typeof remote.session.prompt !== 'function') {
        throw new Error('当前环境读不到宿主会话接口，无法发起 AI 查询')
      }
      if (!models.groups.length) await refreshModels()
      const missing = buildRows().filter((row) => !row.dims || !row.dims.contextWindow || !row.dims.maxTokens || !row.dims.input.length)
      if (!missing.length) return { updated: 0, message: '所有模型都已有维度数据，不用查' }
      const list = missing.map((row) => `- ${row.provider}/${row.id}（${row.name}）`).join('\n')
      const prompt = [
        '你是模型规格查询助手。请给出下面每个模型的公开规格，只输出一个 JSON 对象，不要任何解释或代码块。',
        '键是「供应商/模型 id」，值是 {"contextWindow": 上下文窗口 token 数, "maxTokens": 单次输出上限 token 数, "input": ["text","image" 之类的输入模态]}。',
        '不确定的字段填 0 或空数组，不要编造。',
        '模型列表：',
        list,
      ].join('\n')
      const created = await remote.session.create({})
      if (!created || !created.ok || !created.value || !created.value.sessionId) {
        throw new Error(created && created.error ? created.error.message : '创建临时会话失败')
      }
      const sessionId = created.value.sessionId
      const sent = await remote.session.prompt({
        requestId: 'dlg-ai-' + Date.now().toString(36),
        sessionId,
        mode: 'queue',
        content: [{ type: 'text', text: prompt }],
      })
      if (sent && sent.ok === false) throw new Error(sent.error ? sent.error.message : '提问没有被接受')
      let last = ''
      let stable = 0
      let parsed = null
      const deadline = Date.now() + 150000
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 2000))
        let page = null
        try {
          const res = await remote.session.page({ address: { sessionId } })
          page = res && res.ok ? res.value : null
        } catch { page = null }
        if (!page) continue
        const chunks = []
        collectText(page, chunks, 0)
        const text = chunks.join('\n')
        const found = parseDimsJson(text)
        if (text === last) stable += 1
        else { stable = 0; last = text }
        if (found && stable >= 2) { parsed = found; break }
      }
      if (!parsed) throw new Error('等待回答超时，或回答里没有可解析的 JSON')
      let updated = 0
      for (const [key, value] of Object.entries(parsed)) {
        if (!value || typeof value !== 'object') continue
        const row = {
          contextWindow: Number(value.contextWindow) || 0,
          maxTokens: Number(value.maxTokens) || 0,
          input: Array.isArray(value.input) ? value.input.map(String) : [],
          at: Date.now(),
        }
        if (!row.contextWindow && !row.maxTokens && !row.input.length) continue
        aiDims.rows[key] = row
        updated += 1
      }
      saveAiDims()
      for (const fn of [...models.listeners]) fn()
      return { updated, message: `已更新 ${updated} 个模型；宿主接口没有删除会话的入口，会话列表里会留下一条临时会话，可以手动删除` }
    }

    function remoteOf() {
      const ctx = models.ctx
      if (!ctx || typeof ctx.get !== 'function') return null
      try { return ctx.get('remote') || null } catch { return null }
    }

    function directoryFor() {
      const ctx = models.ctx
      if (!ctx || typeof ctx.get !== 'function' || !models.sessionId) return null
      try {
        const svc = ctx.get('modelDirectories')
        return svc && typeof svc.directoryFor === 'function' ? svc.directoryFor(models.sessionId) : null
      } catch { return null }
    }

    function currentFromDom() {
      if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null
      const el = document.querySelector('[data-composer-card] button[aria-haspopup="menu"] span[data-provider-id]')
      if (!el || typeof el.getAttribute !== 'function') return null
      return { provider: el.getAttribute('data-provider-id'), model: el.getAttribute('data-model-id'), effort: undefined }
    }

    function syncCurrent() {
      let next = null
      const directory = directoryFor()
      if (directory) {
        try {
          const state = directory.store.getSnapshot()
          next = state.current
            ? { provider: state.current.provider, model: state.current.model, effort: state.current.reasoningEffort }
            : null
        } catch { /* 目录读不到就退到 DOM */ }
      }
      if (!next) next = currentFromDom()
      const prev = models.current
      const same = Boolean(prev && next && prev.provider === next.provider && prev.model === next.model && prev.effort === next.effort)
      if (same || (!prev && !next)) return
      models.current = next
      for (const fn of [...models.listeners]) fn()
    }

    function currentModelName() {
      const cur = models.current
      if (!cur) return ''
      const group = models.groups.find((g) => g.id === cur.provider)
      const model = group ? group.models.find((m) => m.id === cur.model) : null
      return model ? model.name : cur.model
    }

    async function refreshDims() {
      if (dimsLoaded) return
      const remote = remoteOf()
      if (!remote || !remote.settings || typeof remote.settings.describe !== 'function') return
      try {
        const res = await remote.settings.describe()
        if (!res || !res.ok || !res.value || !Array.isArray(res.value.namespaces)) return
        for (const ns of res.value.namespaces) {
          const value = ns && ns.value
          if (!value || typeof value !== 'object') continue
          const routes = value.providers && typeof value.providers === 'object'
            ? Object.entries(value.providers)
            : Array.isArray(value.models) ? [[ns.ns, value]] : []
          for (const [route, profile] of routes) {
            const list = profile && Array.isArray(profile.models) ? profile.models : []
            for (const m of list) {
              if (!m || typeof m.id !== 'string') continue
              const dims = {
                contextWindow: Number(m.contextWindow) || 0,
                maxTokens: Number(m.maxTokens) || 0,
                input: Array.isArray(m.input) ? m.input.map(String) : [],
                efforts: m.reasoningEfforts && typeof m.reasoningEfforts === 'object' ? Object.keys(m.reasoningEfforts).length : 0,
              }
              models.dims.set(route + '/' + m.id, dims)
              if (!models.byId.has(m.id)) models.byId.set(m.id, dims)
            }
          }
        }
        dimsLoaded = true
      } catch { /* 没有维度就只画已知项 */ }
    }

    async function refreshModels() {
      models.status = 'loading'
      const directory = directoryFor()
      try {
        if (directory) {
          const state = await directory.load()
          models.groups = Array.isArray(state.groups) ? state.groups : []
          models.status = state.status === 'error' ? 'error' : 'ready'
          models.error = state.error || ''
        } else {
          const remote = remoteOf()
          if (!remote || !remote.session || typeof remote.session.modelCatalog !== 'function') throw new Error('当前环境读不到模型目录')
          const res = await remote.session.modelCatalog()
          if (!res || !res.ok) throw new Error(res && res.error ? res.error.message : '模型目录读取失败')
          models.groups = Array.isArray(res.value.groups) ? res.value.groups : []
          models.status = 'ready'
          models.error = ''
        }
      } catch (error) {
        models.status = 'error'
        models.error = error instanceof Error ? error.message : String(error)
      }
      syncCurrent()
      await refreshDims()
      for (const fn of [...models.listeners]) fn()
    }

    function badgeText(badge) {
      const text = badge && badge.text
      if (typeof text === 'string') return text
      if (text && typeof text === 'object') {
        for (const key of ['zh', 'en']) if (typeof text[key] === 'string') return text[key]
        const first = Object.values(text).find((v) => typeof v === 'string')
        return first || ''
      }
      return ''
    }

    function buildRows() {
      const rows = []
      for (const group of models.groups) {
        for (const model of group.models) {
          const key = group.id + '/' + model.id
          const base = models.dims.get(key) || models.byId.get(model.id) || null
          const dims = mergeDims(base, aiDims.rows[key] || aiDims.rows[model.id] || null)
          const stat = ledger.rows[key]
          const billed = stat ? stat.in + stat.cr + stat.cw : 0
          rows.push({
            key,
            provider: group.id,
            providerName: group.id === 'deepseek-account' ? '账号' : String(group.name || group.id),
            id: model.id,
            name: String(model.name || model.id),
            badge: badgeText(model.badge),
            efforts: model.reasoning && Array.isArray(model.reasoning.efforts)
              ? model.reasoning.efforts.length
              : (dims ? dims.efforts : 0),
            dims,
            speed: stat && stat.dm > 0 ? stat.dt / stat.dm * 1000 : 0,
            spend: stat ? billed + stat.out : 0,
            hit: stat && billed > 0 ? stat.cr / billed : null,
            last: stat ? stat.last : 0,
            cat: store.cats.map[key] || '',
          })
        }
      }
      return rows
    }

    function peaksOf(rows) {
      return {
        speed: Math.max(60, ...rows.map((r) => r.speed)),
        spend: Math.max(1e6, ...rows.map((r) => r.spend)),
      }
    }

    const MODALITY_NAME = { text: '文本', image: '图像', audio: '音频', video: '视频', file: '文件' }

    /** 七个维度：值域归一到 0–1，v 为 null 表示这一维没有真实数据。 */
    function dimensionsOf(row, peak) {
      const d = row.dims || {}
      const log = (v, lo, hi) => (v > 0 ? clamp01(Math.log(v / lo) / Math.log(hi / lo)) : null)
      const input = Array.isArray(d.input) ? d.input : []
      return [
        { label: '上下文', text: d.contextWindow ? fmtTokens(d.contextWindow) : '—', v: log(d.contextWindow, 32e3, 4e6) },
        { label: '输出上限', text: d.maxTokens ? fmtTokens(d.maxTokens) : '—', v: log(d.maxTokens, 4e3, 256e3) },
        { label: '推理档位', text: row.efforts ? row.efforts + ' 档' : '—', v: row.efforts ? clamp01(row.efforts / 6) : null },
        { label: '输入模态', text: input.length ? input.map((m) => MODALITY_NAME[m] || m).join(' + ') : '—', v: input.length ? clamp01(input.length / 4) : null },
        { label: '实测速度', text: row.speed ? row.speed.toFixed(1) + ' tok/s' : '—', v: row.speed ? clamp01(row.speed / peak.speed) : null },
        { label: '累计消耗', text: row.spend ? fmtTokens(row.spend) : '—', v: row.spend ? log(Math.max(row.spend, 1e3), 1e3, peak.spend) : null },
        { label: '缓存命中', text: row.hit == null ? '—' : Math.round(row.hit * 100) + '%', v: row.hit },
      ]
    }

    /** 多维展开图：从中心展开的雷达；没有数据的轴画虚线、顶点落在中心。 */
    function radarSvg(dims) {
      const n = dims.length
      const cx = 130
      const cy = 110
      const r = 78
      const at = (i, k) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
        return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]
      }
      const pt = (i, k) => at(i, k).map((v) => v.toFixed(1)).join(',')
      const rings = [0.34, 0.67, 1].map((k) => `<polygon class="ring" points="${dims.map((_, i) => pt(i, k)).join(' ')}"/>`).join('')
      const axes = dims.map((d, i) => {
        const [x, y] = at(i, 1)
        const [lx, ly] = at(i, 1.16)
        const anchor = Math.abs(lx - cx) < 6 ? 'middle' : (lx > cx ? 'start' : 'end')
        // 标签按字数估算宽度后夹在画布里，免得伸到右边的维度条上
        const width = d.label.length * 13
        const tx = anchor === 'start' ? Math.min(lx, 260 - 6 - width)
          : anchor === 'end' ? Math.max(lx, 6 + width)
            : lx
        return `<line class="ax${d.v == null ? ' na' : ''}" style="--i:${i}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`
          + `<text class="lb" x="${tx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}">${esc(d.label)}</text>`
      }).join('')
      const poly = dims.map((d, i) => pt(i, d.v == null ? 0 : Math.max(0.06, d.v))).join(' ')
      const dots = dims.map((d, i) => {
        if (d.v == null) return ''
        const [x, y] = at(i, Math.max(0.06, d.v))
        return `<circle class="dot" style="--i:${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`
      }).join('')
      return `<svg class="dlg-mm-radar" viewBox="0 0 260 220" aria-hidden="true">${rings}${axes}`
        + `<polygon class="poly" points="${poly}"/><line class="sweep" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r}"/>${dots}</svg>`
    }

    function dimsHtml(dims) {
      return dims.map((d, i) => `<div class="dlg-mm-dim${d.v == null ? ' na' : ''}" style="--i:${i}">`
        + `<span class="k">${esc(d.label)}</span>`
        + `<span class="bar"><i style="--w:${d.v == null ? 0 : Math.round(d.v * 100)}%"></i></span>`
        + `<span class="v">${esc(d.text)}</span></div>`).join('')
    }

    function sparkSvg(samples, w = 64, h = 18) {
      if (!Array.isArray(samples) || samples.length < 2) return ''
      const max = Math.max(...samples, 1)
      const pts = samples.map((v, i) => `${(i / (samples.length - 1) * w).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(' ')
      return `<svg class="dlg-usage-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}"/></svg>`
    }

    /** 把当前会话的累计用量按增量记到「当前模型」头上（切会话或累计值回退时重新对齐）。 */
    function absorb(usage, stats) {
      // 两项都关掉就不再记账
      if (!store.prefs.usageViz && !store.prefs.modelMenu) return
      const snap = {
        in: Number(usage && usage.uncachedInputTokens) || 0,
        cr: Number(usage && usage.cacheReadTokens) || 0,
        cw: Number(usage && usage.cacheWriteTokens) || 0,
        out: Number(usage && usage.outputTokens) || 0,
        dt: Number(stats && stats.decodeTokens) || 0,
        dm: Number(stats && stats.decodeMs) || 0,
      }
      const base = models.baseline
      if (!base || base.session !== models.sessionId
        || snap.in < base.in || snap.cr < base.cr || snap.cw < base.cw
        || snap.out < base.out || snap.dt < base.dt || snap.dm < base.dm) {
        models.baseline = { session: models.sessionId, ...snap }
        return
      }
      const delta = {
        in: snap.in - base.in, cr: snap.cr - base.cr, cw: snap.cw - base.cw,
        out: snap.out - base.out, dt: snap.dt - base.dt, dm: snap.dm - base.dm,
      }
      models.baseline = { session: models.sessionId, ...snap }
      if (delta.in + delta.cr + delta.cw + delta.out + delta.dt === 0) return
      syncCurrent()
      const cur = models.current
      if (!cur) return
      const key = cur.provider + '/' + cur.model
      const row = ledger.rows[key] || (ledger.rows[key] = { in: 0, cr: 0, cw: 0, out: 0, dt: 0, dm: 0, last: 0 })
      row.in += delta.in
      row.cr += delta.cr
      row.cw += delta.cw
      row.out += delta.out
      row.dt += delta.dt
      row.dm += delta.dm
      row.last = Date.now()
      if (delta.dm > 0 && delta.dt > 0) {
        models.speed.push(delta.dt / delta.dm * 1000)
        if (models.speed.length > 48) models.speed.shift()
      }
      saveLedger(false)
    }

    const stillMotion = () => !store.prefs.motion
      || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)

    function createModelMenu() {
      let panel = null
      let refs = null
      let anchor = null
      let listening = false
      let query = ''
      let sort = 'host'
      let cat = 'all'
      let openMenu = ''       // 当前展开的子菜单：'' | 'cat' | 'sort'
      let tagging = ''
      let creating = false
      let lastRows = []
      let lastPeak = { speed: 60, spend: 1e6 }
      let effortAt = 0        // 滑块当前停在第几档
      let effortFrom = 0      // 这趟拖动开始时的档位（松手时判断有没有变）
      let dragging = false
      let effortPick = null   // 刚提交、宿主还没读回来的档位 id

      // 分类与排序都是默认收起的子菜单，和标题并排在同一行
      const SHELL = '<div class="dlg-mm-head"><span class="t">选择模型</span><span class="dlg-mm-count"></span>'
        + '<div class="dlg-mm-cats"></div><div class="dlg-mm-sort"></div><span class="sp"></span>'
        + '<input class="dlg-mm-search" data-act="search" type="text" placeholder="搜索模型 / 供应商" />'
        + '<button class="dlg-mm-x" data-act="close" title="关闭">×</button></div>'
        + '<div class="dlg-mm-body"><div class="dlg-mm-effort"></div>'
        + '<div class="dlg-mm-err" hidden></div><div class="dlg-mm-list"></div></div>'

      const enabled = () => Boolean(store.prefs.modelMenu && models.sessionId && (directoryFor() || remoteOf()))

      const setErr = (text) => {
        if (!refs || !refs.err) return
        refs.err.textContent = text
        if (text) refs.err.removeAttribute('hidden')
        else refs.err.setAttribute('hidden', '')
      }

      const close = () => {
        if (panel && typeof panel.remove === 'function') panel.remove()
        panel = null
        refs = null
        anchor = null
        tagging = ''
        creating = false
        openMenu = ''
        dragging = false
        stopDragFrame()
        dragRect = null
        effortPick = null
        hoverKey = ''
        resetMore()
      }

      const place = (trigger) => {
        if (!panel || !trigger || typeof trigger.getBoundingClientRect !== 'function') return
        const rect = trigger.getBoundingClientRect()
        const vw = (typeof window !== 'undefined' && window.innerWidth) || document.documentElement.clientWidth || 1280
        const vh = (typeof window !== 'undefined' && window.innerHeight) || 800
        const width = Math.min(560, vw - 24)
        panel.style.width = width + 'px'
        panel.style.left = Math.max(12, Math.min(rect.left, vw - width - 12)) + 'px'
        const above = rect.top - 16
        const below = vh - rect.bottom - 16
        if (above >= 260 || below < 220) {
          panel.style.top = 'auto'
          panel.style.bottom = Math.max(8, vh - rect.top + 8) + 'px'
          panel.style.maxHeight = Math.max(200, Math.min(460, above)) + 'px'
        } else {
          panel.style.bottom = 'auto'
          panel.style.top = (rect.bottom + 8) + 'px'
          panel.style.maxHeight = Math.max(200, Math.min(460, below)) + 'px'
        }
      }

      const match = (row) => {
        if (cat === 'none' && row.cat) return false
        if (cat !== 'all' && cat !== 'none' && row.cat !== cat) return false
        const q = query.trim().toLowerCase()
        if (!q) return true
        return row.name.toLowerCase().includes(q)
          || row.id.toLowerCase().includes(q)
          || row.providerName.toLowerCase().includes(q)
      }

      const sortRows = (rows) => {
        const by = {
          name: (a, b) => a.name.localeCompare(b.name, 'zh'),
          speed: (a, b) => b.speed - a.speed,
          spend: (a, b) => b.spend - a.spend,
          context: (a, b) => ((b.dims && b.dims.contextWindow) || 0) - ((a.dims && a.dims.contextWindow) || 0),
          recent: (a, b) => b.last - a.last,
        }[sort]
        if (by) rows.sort(by)
        return rows
      }

      // 多维图只在鼠标移入 / 聚焦那一行时才生成（每行一个雷达 + 七条维度条，全量渲染会拖慢列表帧率）
      const moreHtml = (row, peak) => {
        const dims = dimensionsOf(row, peak)
        return `<div class="dlg-mm-radarbox">${radarSvg(dims)}</div><div class="dlg-mm-dims">${dimsHtml(dims)}</div>`
      }

      const paintList = (all) => {
        if (!refs || !refs.list) return
        const rows = sortRows(all.filter(match))
        const peak = peaksOf(all)
        lastRows = all
        lastPeak = peak
        resetMore()
        if (refs.count) refs.count.textContent = all.length ? `共 ${all.length} 个` : ''
        if (!all.length) {
          refs.list.innerHTML = models.status === 'loading'
            ? '<div class="dlg-mm-empty">正在读取模型目录…</div>'
            : `<div class="dlg-mm-empty">${esc(models.error || '当前环境读不到模型目录')}</div>`
          return
        }
        if (!rows.length) {
          refs.list.innerHTML = '<div class="dlg-mm-empty">没有匹配的模型</div>'
          return
        }
        const cur = models.current
        refs.list.innerHTML = rows.map((row) => {
          const current = Boolean(cur && cur.provider === row.provider && cur.model === row.id)
          const rate = row.speed
            ? `实测 ${row.speed.toFixed(1)} tok/s · 累计 ${fmtTokens(row.spend)}` + (row.hit == null ? '' : ` · 缓存 ${Math.round(row.hit * 100)}%`)
            : '尚无实测数据'
          const catName = row.cat ? (store.cats.list.find((c) => c.id === row.cat) || {}).name : ''
          const tagRow = tagging === row.key
            ? '<div class="dlg-mm-tagrow"><button data-act="assign" data-key="' + esc(row.key) + '" data-cat="">未分类</button>'
              + store.cats.list.map((c) => `<button class="${row.cat === c.id ? 'on' : ''}" data-act="assign" data-key="${esc(row.key)}" data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join('')
              + '</div>'
            : ''
          return `<div class="dlg-mm-row${current ? ' on' : ''}">`
            + '<div class="dlg-mm-main">'
            + `<button class="dlg-mm-pick" data-act="pick" data-key="${esc(row.key)}">`
            + `<span class="nm">${esc(row.name)}</span>`
            + (row.badge ? `<span class="bd">${esc(row.badge)}</span>` : '')
            + (row.dims && row.dims.ai ? '<span class="ai" title="部分维度由 AI 查询补全">AI</span>' : '')
            + (catName ? `<span class="ct">${esc(catName)}</span>` : '')
            + `<span class="pv">${esc(row.providerName)}</span>`
            + `<span class="rt">${esc(rate)}</span>`
            + '</button>'
            + `<button class="dlg-mm-tagbtn" data-act="tag" data-key="${esc(row.key)}" title="归到分类">分类</button>`
            + (current ? '<span class="ck">✓</span>' : '')
            + '</div>'
            + tagRow
            + `<div class="dlg-mm-more" data-key="${esc(row.key)}"><div></div></div>`
            + '</div>'
        }).join('')
        // 重画之后把指针 / 焦点所在的那一行补回来，免得停在上面却收起了
        if (hoverKey) fillMore(findMore(refs.list, hoverKey))
      }

      // ------------------------------------------------ 多维图的懒渲染
      let hoverKey = ''
      const moreTimers = new Map()

      const findMore = (root, key) => {
        if (!root || typeof root.querySelectorAll !== 'function') return null
        for (const el of root.querySelectorAll('.dlg-mm-more')) {
          if (el.getAttribute('data-key') === key) return el
        }
        return null
      }

      const fillMore = (el) => {
        if (!el || el.getAttribute('data-on') === '1') return
        const row = lastRows.find((r) => r.key === el.getAttribute('data-key'))
        const box = el.firstElementChild
        if (!row || !box) return
        el.setAttribute('data-on', '1')
        box.innerHTML = moreHtml(row, lastPeak)
      }

      const clearMore = (el) => {
        if (!el || el.getAttribute('data-on') !== '1') return
        el.removeAttribute('data-on')
        const box = el.firstElementChild
        if (box) box.innerHTML = ''
      }

      const resetMore = () => {
        for (const timer of moreTimers.values()) clearTimeout(timer)
        moreTimers.clear()
      }

      const holdMore = (el) => {
        if (!el) return
        const timer = moreTimers.get(el)
        if (timer) { clearTimeout(timer); moreTimers.delete(el) }
        fillMore(el)
      }

      /** 移开 420ms 后再清空：收起动画（0.34s）播完之前内容还在，才不会闪一下。 */
      const dropMore = (el) => {
        if (!el) return
        const timer = moreTimers.get(el)
        if (timer) clearTimeout(timer)
        moreTimers.set(el, setTimeout(() => { moreTimers.delete(el); clearMore(el) }, 420))
      }

      const rowMore = (node) => {
        if (!node || typeof node.closest !== 'function') return null
        const rowEl = node.closest('.dlg-mm-row')
        return rowEl && typeof rowEl.querySelector === 'function' ? rowEl.querySelector('.dlg-mm-more') : null
      }

      const onListOver = (event) => {
        const el = rowMore(event.target)
        if (!el) return
        hoverKey = el.getAttribute('data-key') || ''
        holdMore(el)
      }

      const onListOut = (event) => {
        const el = rowMore(event.target)
        if (!el || el === rowMore(event.relatedTarget)) return
        if (hoverKey === el.getAttribute('data-key')) hoverKey = ''
        dropMore(el)
      }

      // 思考强度的档位：第一档是「默认」（不传 reasoningEffort，交给宿主自己的默认值）
      const effortSteps = () => {
        const cur = models.current
        const group = cur ? models.groups.find((g) => g.id === cur.provider) : null
        const model = group && cur ? group.models.find((m) => m.id === cur.model) : null
        const efforts = model && model.reasoning && Array.isArray(model.reasoning.efforts) ? model.reasoning.efforts : []
        return [{ id: '', name: '默认' }].concat(efforts.map((e) => ({ id: e.id, name: e.name })))
      }

      const effortIndex = (steps) => {
        const cur = models.current
        const id = effortPick != null ? effortPick : (cur && cur.effort ? cur.effort : '')
        const at = steps.findIndex((s) => s.id === id)
        return at < 0 ? 0 : at
      }

      const effortSlider = () => (refs && refs.effort ? refs.effort.querySelector('.dlg-mm-slider') : null)

      // 最高档（High / Max 这类）给动态效果：圆形流光 + 圆形星点 + 滑块光晕与扩散环
      const livelyStep = (step, idx, total) => idx === total - 1 || /high|max|高|极/iu.test(String(step.id) + ' ' + String(step.name))

      // 刻度点：滑块还没到的才显示，滑块经过后就淡出隐藏
      const paintTicks = (ratio) => {
        const ticks = refs.effort.querySelectorAll('.ticks i')
        const last = ticks.length - 1
        for (let i = 0; i < ticks.length; i++) ticks[i].classList.toggle('past', last > 0 && i / last <= ratio + 0.001)
      }

      // 把滑块摆到 ratio（0..1 的连续位置），标签、刻度与无障碍读数按最近的档位 at 走。
      // 拖动时只改这几个节点、不重画整块：滑块要跟手，重画会闪。
      const placeEffort = (ratio, at, steps) => {
        const pct = (ratio * 100).toFixed(2) + '%'
        const box = refs.effort
        const label = box.querySelector('.hd .v')
        if (label) label.textContent = steps[at].name
        const knob = box.querySelector('.knob')
        if (knob) knob.style.left = pct
        const fill = box.querySelector('.fill')
        if (fill) fill.style.width = pct
        paintTicks(ratio)
        const slider = effortSlider()
        if (slider) {
          slider.setAttribute('aria-valuenow', String(at))
          slider.setAttribute('aria-valuetext', steps[at].name)
          slider.classList.toggle('top', livelyStep(steps[at], at, steps.length))
        }
      }

      // 吸附到某一档（点轨道、方向键、松手后都走这里，交给 CSS 过渡滑过去）
      const moveEffort = (idx) => {
        const steps = effortSteps()
        if (!refs || !refs.effort || steps.length < 2) return
        const at = Math.min(steps.length - 1, Math.max(0, idx))
        effortAt = at
        placeEffort(at / (steps.length - 1), at, steps)
      }

      // 拖动中：滑块连续跟手，档位取最近的。位置与刻度每帧都写，标签与读数只在档位变了时才写
      const dragTo = (ratio) => {
        const steps = effortSteps()
        if (!refs || !refs.effort || steps.length < 2) return
        const at = Math.round(ratio * (steps.length - 1))
        const pct = (ratio * 100).toFixed(2) + '%'
        const box = refs.effort
        const knob = box.querySelector('.knob')
        if (knob) knob.style.left = pct
        const fill = box.querySelector('.fill')
        if (fill) fill.style.width = pct
        paintTicks(ratio)
        if (at === effortAt) return
        effortAt = at
        const label = box.querySelector('.hd .v')
        if (label) label.textContent = steps[at].name
        const slider = effortSlider()
        if (slider) {
          slider.setAttribute('aria-valuenow', String(at))
          slider.setAttribute('aria-valuetext', steps[at].name)
          slider.classList.toggle('top', livelyStep(steps[at], at, steps.length))
        }
      }

      // 换档时滑块轻轻弹一下（系统减少动态效果或性能模式下不弹）
      const popKnob = () => {
        const knob = refs && refs.effort ? refs.effort.querySelector('.knob') : null
        if (!knob || typeof knob.animate !== 'function' || stillMotion()) return
        try {
          knob.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.26)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.34,1.36,.64,1)' })
        } catch { /* 动画不可用时忽略 */ }
      }

      // 最高档：丝绸流线 + 星屑一起快速向右流动。每层都是首尾相接的平铺图案（周期 --p），
      // 整条平移一个周期就是无缝循环；星屑再叠一层错峰明暗。
      const silkUrl = (width, y, amp, stroke, alpha) => {
        const third = width / 6
        const d = `M0 ${y}C${third} ${y - amp} ${third * 2} ${y - amp} ${width / 2} ${y}S${width - third} ${y + amp} ${width} ${y}`
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="12"><path d="${d}" fill="none" stroke="#fff" stroke-opacity="${alpha}" stroke-width="${stroke}" stroke-linecap="round"/></svg>`
        return "url('data:image/svg+xml," + encodeURIComponent(svg) + "')"
      }
      const SILK = [
        [120, 6, 4, 1, 0.7, 0.85],
        [180, 5, 3, 0.8, 0.5, 1.2],
        [240, 7, 2.5, 0.6, 0.36, 1.6],
      ].map(([p, y, amp, stroke, alpha, d]) => `<b class="silk" style="--p:${p}px;--d:${d}s;background-image:${silkUrl(p, y, amp, stroke, alpha)}"></b>`).join('')
      const STAR_LAYERS = [
        { p: 240, d: 1.3, t: 1.15, tl: 0, stars: [[18, 7.6, 1.5, 0.95], [64, 4.2, 1.1, 0.8], [112, 7.9, 1.6, 0.95], [166, 4.6, 1.2, 0.85], [216, 7.4, 1.4, 0.9]] },
        { p: 300, d: 1.8, t: 1.7, tl: -0.6, stars: [[45, 4.6, 1.2, 0.85], [105, 7.7, 1.5, 0.95], [171, 4.3, 1.0, 0.75], [234, 7.9, 1.5, 0.9], [285, 5.0, 1.1, 0.8]] },
        { p: 360, d: 2.4, t: 2.2, tl: -1.3, stars: [[18, 5.3, 1.0, 0.75], [79, 7.9, 1.3, 0.85], [148, 4.8, 1.5, 0.9], [227, 7.7, 1.1, 0.8], [302, 4.6, 1.6, 0.95]] },
        { p: 200, d: 1.0, t: 1.45, tl: -0.9, stars: [[22, 7.0, 1.3, 0.85], [62, 5.5, 1.0, 0.7], [102, 7.2, 1.2, 0.8], [146, 6.2, 1.4, 0.9], [186, 7.9, 1.0, 0.75]] },
      ]
      const STARS = STAR_LAYERS.map((layer) => {
        const image = layer.stars.map(([x, y, r, a]) => `radial-gradient(circle at ${x}px ${y}px,rgba(255,255,255,${a}) 0 ${r}px,rgba(255,255,255,0) ${(r * 2.3).toFixed(1)}px)`).join(',')
        return `<b class="stars" style="--p:${layer.p}px;--d:${layer.d}s;--t:${layer.t}s;--tl:${layer.tl}s;background-image:${image}"></b>`
      }).join('')

      const paintEffort = () => {
        if (!refs || !refs.effort) return
        const steps = effortSteps()
        if (steps.length < 2) { refs.effort.innerHTML = ''; effortAt = 0; effortFrom = 0; return }
        const at = effortIndex(steps)
        effortAt = at
        effortFrom = at
        const pct = (at / (steps.length - 1) * 100).toFixed(2) + '%'
        const ticks = steps.map((_, i) => `<i style="left:${(i / (steps.length - 1) * 100).toFixed(2)}%"></i>`).join('')
        refs.effort.innerHTML = '<div class="hd"><span class="k">思考强度</span><span class="v">' + esc(steps[at].name) + '</span></div>'
          + '<div class="dlg-mm-slider" role="slider" tabindex="0" aria-label="思考强度"'
          + ` aria-valuemin="0" aria-valuemax="${steps.length - 1}" aria-valuenow="${at}" aria-valuetext="${esc(steps[at].name)}">`
          + `<span class="rail"><i class="fill" style="width:${pct}">${SILK}${STARS}</i></span>`
          + `<span class="ticks">${ticks}</span>`
          + `<span class="knob" style="left:${pct}"></span></div>`
        moveEffort(at)
      }

      const paintSort = () => {
        if (!refs || !refs.sort) return
        const open = openMenu === 'sort'
        const cur = SORTS.find(([id]) => id === sort) || SORTS[0]
        const menu = open
          ? '<div class="dlg-mm-menu">'
            + SORTS.map(([id, name]) => `<button class="${sort === id ? 'on' : ''}" data-act="sort" data-sort="${id}"><span>${name}</span></button>`).join('')
            + '</div>'
          : ''
        refs.sort.innerHTML = `<button class="dlg-mm-drop${open ? ' on' : ''}${sort !== 'host' ? ' filt' : ''}" data-act="sortmenu" aria-expanded="${open ? 'true' : 'false'}" title="排序">`
          + `<span class="k">排序</span><span class="v">${esc(cur[1])}</span><b class="caret">▾</b></button>` + menu
      }

      const paintCats = (rows) => {
        if (!refs || !refs.cats) return
        const counts = { all: rows.length, none: 0 }
        for (const c of store.cats.list) counts[c.id] = 0
        for (const row of rows) {
          if (row.cat && counts[row.cat] !== undefined) counts[row.cat] += 1
          else if (!row.cat) counts.none += 1
        }
        // 分类收成一个子菜单：平时只占一个按钮，点开再选，条目多也不会把列表挤下去
        const list = [['all', '全部'], ['none', '未分类']].concat(store.cats.list.map((c) => [c.id, c.name]))
        const curCat = list.find(([id]) => id === cat) || list[0]
        const open = openMenu === 'cat'
        const creator = creating
          ? '<span class="dlg-mm-new"><input class="dlg-mm-input" data-act="catname" type="text" maxlength="24" placeholder="分类名" /><button data-act="addcat">添加</button></span>'
          : '<button class="dlg-mm-newcat" data-act="newcat">＋ 新建分类</button>'
        const menu = open
          ? '<div class="dlg-mm-menu">'
            + list.map(([id, name]) => `<button class="${cat === id ? 'on' : ''}" data-act="cat" data-cat="${esc(id)}"><span>${esc(name)}</span><i>${counts[id] || 0}</i></button>`).join('')
            + creator
            + '</div>'
          : ''
        refs.cats.innerHTML = `<button class="dlg-mm-drop${open ? ' on' : ''}${cat !== 'all' ? ' filt' : ''}" data-act="catmenu" aria-expanded="${open ? 'true' : 'false'}" title="分类">`
          + `<span class="k">分类</span><span class="v">${esc(curCat[1])}</span><i>${counts[curCat[0]] || 0}</i><b class="caret">▾</b></button>` + menu
      }

      const paintBars = (rows) => {
        paintEffort()
        paintSort()
        paintCats(rows)
      }

      const paintAll = () => {
        const rows = buildRows()
        paintBars(rows)
        paintList(rows)
      }

      const select = async (selection, keepOpen, effortId) => {
        setErr('')
        const directory = directoryFor()
        try {
          if (directory) {
            const result = await directory.select(selection)
            if (result && result.ok === false) throw new Error(result.error ? result.error.message : '选择失败')
          } else {
            const remote = remoteOf()
            const res = await remote.session.selectModel({
              sessionId: models.sessionId,
              provider: selection.provider,
              model: selection.model,
              ...selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {},
            })
            if (!res || !res.ok) throw new Error(res && res.error ? res.error.message : '选择失败')
          }
          syncCurrent()
          if (keepOpen) {
            // 拖滑块只改强度、模型没变：面板留着。滑块已经停在刚提交的档位上，
            // 宿主读回来的值一致就不重画，免得打断松手后的吸附动画
            const cur = models.current
            const real = cur && cur.effort != null ? cur.effort : null
            if (real === null) { effortPick = effortId; return }
            effortPick = null
            if (real !== effortId) paintEffort()
            return
          }
          close()
        } catch (error) {
          effortPick = null
          setErr(error instanceof Error ? error.message : String(error))
          if (keepOpen) paintEffort()
        }
      }

      const commitEffort = (idx) => {
        const cur = models.current
        const step = effortSteps()[idx]
        if (!cur || !step) return
        void select({ provider: cur.provider, model: cur.model, ...step.id ? { reasoningEffort: step.id } : {} }, true, step.id)
      }

      const onPanelClick = (event) => {
        const target = event.target
        if (!target || typeof target.closest !== 'function') return
        const el = target.closest('[data-act]')
        const act = el && typeof el.getAttribute === 'function' ? el.getAttribute('data-act') : ''
        const key = el ? el.getAttribute('data-key') || '' : ''
        // 子菜单开着时点到别处就先收起（子菜单内部的点击不动，免得输入框被重画掉）
        const inMenu = Boolean(target.closest('.dlg-mm-menu'))
        if (openMenu && !inMenu && act !== 'catmenu' && act !== 'sortmenu') { openMenu = ''; creating = false; paintBars(buildRows()) }
        if (act === 'catmenu') { openMenu = openMenu === 'cat' ? '' : 'cat'; creating = false; paintBars(buildRows()); return }
        if (act === 'sortmenu') { openMenu = openMenu === 'sort' ? '' : 'sort'; creating = false; paintBars(buildRows()); return }
        if (act === 'pick') {
          const row = buildRows().find((r) => r.key === key)
          if (row) void select({ provider: row.provider, model: row.id })
          return
        }
        if (act === 'tag') { tagging = tagging === key ? '' : key; paintList(buildRows()); return }
        if (act === 'assign') { assignCat(key, el.getAttribute('data-cat') || ''); tagging = ''; paintAll(); return }
        if (act === 'sort') { sort = el.getAttribute('data-sort') || 'host'; openMenu = ''; setPrefs({ modelSort: sort }); paintAll(); return }
        if (act === 'cat') { cat = el.getAttribute('data-cat') || 'all'; openMenu = ''; paintAll(); return }
        if (act === 'newcat') {
          creating = true
          paintCats(buildRows())
          const input = refs && refs.cats ? refs.cats.querySelector('[data-act="catname"]') : null
          if (input && typeof input.focus === 'function') input.focus()
          return
        }
        if (act === 'addcat') {
          const input = refs && refs.cats ? refs.cats.querySelector('[data-act="catname"]') : null
          addCat(input && typeof input.value === 'string' ? input.value : '')
          creating = false
          paintAll()
          return
        }
        if (act === 'close') close()
      }

      const onPanelInput = (event) => {
        const target = event.target
        if (!target || typeof target.getAttribute !== 'function') return
        if (target.getAttribute('data-act') !== 'search') return
        query = String(target.value || '')
        paintList(buildRows())
      }

      const onPanelKey = (event) => {
        const target = event.target
        if (!target || typeof target.getAttribute !== 'function') return
        if (target.getAttribute('data-act') === 'catname') {
          if (event.key !== 'Enter') return
          event.preventDefault()
          addCat(target.value)
          creating = false
          paintAll()
          return
        }
        // 滑块：左右 / 上下方向键与 Home / End 换档，换完直接提交
        if (!target.classList || !target.classList.contains('dlg-mm-slider')) return
        const steps = effortSteps()
        if (steps.length < 2) return
        const last = steps.length - 1
        let next = effortAt
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(0, effortAt - 1)
        else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(last, effortAt + 1)
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = last
        else return
        event.preventDefault()
        if (next === effortAt) return
        effortFrom = effortAt
        moveEffort(next)
        popKnob()
        commitEffort(next)
      }

      // 拖动时只在按下那一刻量一次轨道位置，之后只写不读；指针事件可能比帧还多（高回报率鼠标），
      // 移动事件合并到一帧里更新一次，滑块就跟着屏幕刷新率走
      let dragRect = null
      let dragX = 0
      let dragFrame = 0
      const stopDragFrame = () => {
        if (dragFrame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(dragFrame)
        dragFrame = 0
      }
      const dragToX = (clientX) => {
        const rect = dragRect
        if (!rect || !(rect.width > 0)) return
        dragTo(clamp01((clientX - rect.left) / rect.width))
      }

      const onPanelDown = (event) => {
        const target = event.target
        const slider = target && typeof target.closest === 'function' ? target.closest('.dlg-mm-slider') : null
        if (!slider || typeof slider.getBoundingClientRect !== 'function') return
        const rect = slider.getBoundingClientRect()
        if (!(rect.width > 0)) return
        event.preventDefault()
        dragging = true
        dragRect = rect
        effortFrom = effortAt
        slider.classList.add('drag')
        if (typeof slider.focus === 'function') slider.focus()
        try { slider.setPointerCapture(event.pointerId) } catch { /* 老环境没有指针捕获，拖出滑块范围会断 */ }
        dragToX(event.clientX)
      }

      const onPanelMove = (event) => {
        if (!dragging) return
        dragX = event.clientX
        if (dragFrame) return
        if (typeof requestAnimationFrame !== 'function') { dragToX(dragX); return }
        dragFrame = requestAnimationFrame(() => {
          dragFrame = 0
          if (dragging) dragToX(dragX)
        })
      }

      const onPanelUp = (event) => {
        if (!dragging) return
        dragging = false
        stopDragFrame()
        // 松手位置先落到滑块上（最后一帧可能还没来得及处理），再缓动吸附到最近的档位；换了档才提交
        if (event && typeof event.clientX === 'number') dragToX(event.clientX)
        dragRect = null
        const slider = effortSlider()
        if (slider && slider.classList) slider.classList.remove('drag')
        const changed = effortAt !== effortFrom
        moveEffort(effortAt)
        if (!changed) return
        popKnob()
        commitEffort(effortAt)
      }

      const onPanelCancel = () => {
        if (!dragging) return
        dragging = false
        stopDragFrame()
        dragRect = null
        const slider = effortSlider()
        if (slider && slider.classList) slider.classList.remove('drag')
        moveEffort(effortFrom)
      }

      const open = (trigger) => {
        anchor = trigger
        query = ''
        tagging = ''
        creating = false
        openMenu = ''
        dragging = false
        effortPick = null
        hoverKey = ''
        cat = 'all'
        sort = store.prefs.modelSort
        if (!panel) {
          panel = document.createElement('div')
          panel.setAttribute('data-dlg-mmenu', '')
          panel.addEventListener('click', onPanelClick)
          panel.addEventListener('input', onPanelInput)
          panel.addEventListener('keydown', onPanelKey)
          panel.addEventListener('pointerdown', onPanelDown)
          panel.addEventListener('pointermove', onPanelMove, { passive: true })
          panel.addEventListener('pointerup', onPanelUp)
          panel.addEventListener('pointercancel', onPanelCancel)
          document.body.appendChild(panel)
          panel.innerHTML = SHELL
          refs = {
            count: panel.querySelector('.dlg-mm-count'),
            effort: panel.querySelector('.dlg-mm-effort'),
            sort: panel.querySelector('.dlg-mm-sort'),
            cats: panel.querySelector('.dlg-mm-cats'),
            list: panel.querySelector('.dlg-mm-list'),
            err: panel.querySelector('.dlg-mm-err'),
          }
          refs.list.addEventListener('mouseover', onListOver)
          refs.list.addEventListener('mouseout', onListOut)
          refs.list.addEventListener('focusin', onListOver)
          refs.list.addEventListener('focusout', onListOut)
        }
        panel.className = 'dlg-mm' + (stillMotion() ? ' still' : '')
        place(trigger)
        setErr('')
        paintAll()
        // 目录刷新回来再画一遍；正在拖滑块时不动，滑块不能被重画打断
        void refreshModels().then(() => { if (panel && !dragging) paintAll() })
      }

      const onDocClick = (event) => {
        if (!store.prefs.modelMenu) return
        const target = event.target
        if (!target || typeof target.closest !== 'function') return
        const trigger = target.closest('button[aria-haspopup="menu"]')
        if (!trigger || typeof trigger.querySelector !== 'function') return
        if (!trigger.querySelector('span[data-provider-id]')) return
        if (typeof trigger.closest === 'function' && !trigger.closest('[data-composer-card]')) return
        if (!enabled()) return
        // 拦在捕获阶段：宿主的菜单不会打开，焦点与选择都交给自己的面板
        event.preventDefault()
        event.stopPropagation()
        if (panel && anchor === trigger) { close(); return }
        open(trigger)
      }

      const onDocDown = (event) => {
        if (!panel) return
        const target = event.target
        if (panel.contains && panel.contains(target)) return
        if (anchor && anchor.contains && anchor.contains(target)) return
        close()
      }

      const onDocKey = (event) => {
        if (!panel || event.key !== 'Escape') return
        event.preventDefault()
        // 子菜单开着时 Esc 只收子菜单，再按一次才关面板
        if (openMenu) { openMenu = ''; creating = false; paintBars(buildRows()); return }
        close()
      }

      const bind = (on) => {
        if (on) {
          document.addEventListener('click', onDocClick, true)
          document.addEventListener('mousedown', onDocDown, true)
          document.addEventListener('keydown', onDocKey, true)
        } else {
          document.removeEventListener('click', onDocClick, true)
          document.removeEventListener('mousedown', onDocDown, true)
          document.removeEventListener('keydown', onDocKey, true)
        }
      }

      closeMenu = close

      return {
        sync() {
          const on = Boolean(store.prefs.modelMenu)
          if (!on && panel) close()
          if (on === listening || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return
          bind(on)
          listening = on
        },
        dispose() {
          if (listening) bind(false)
          listening = false
          close()
          closeMenu = () => {}
        },
      }
    }

    /** 输入卡下方的用量条：当前模型 + 上下文占用 + token 分桶 + 实测速度 + 缓存命中，鼠标移上去浮出明细窗。 */
    // 用量悬浮窗：挂在 body 上（输入卡会裁掉绝对定位的浮层），鼠标移到药丸上就浮出来，点一下钉住
    const usagePop = { el: null, anchor: null, showTimer: 0, hideTimer: 0, listening: false, view: null, pinned: false, html: '' }

    function usagePopHtml(v) {
      if (!v) return ''
      const seg = (value) => (v.total > 0 ? (value / v.total * 100).toFixed(2) + '%' : '0%')
      const bSeg = (value) => (v.bTotal > 0 ? (value / v.bTotal * 100).toFixed(2) + '%' : '0%')
      const row = (label, value) => '<div class="dlg-usage-row"><span class="k">' + label + '</span>'
        + `<span class="bar"><i style="width:${seg(value)}"></i></span><span class="v">${fmtTokens(value)}</span></div>`
      const ctx = v.pct == null ? '' : '<div class="dlg-usage-ctx"><div class="hd"><span class="k">上下文占用</span>'
        + `<span class="v">${v.pct}% · ~${fmtTokens(v.used)} / ${fmtTokens(v.win)}</span></div>`
        + (v.bTotal > 0
          ? `<div class="bar"><i class="s1" style="width:${bSeg(v.sys)}"></i><i class="s3" style="width:${bSeg(v.tools)}"></i><i class="s4" style="width:${bSeg(v.msg)}"></i></div>`
            + `<div class="lg"><span>系统 ${fmtTokens(v.sys)}</span><span>工具 ${fmtTokens(v.tools)}</span><span>消息 ${fmtTokens(v.msg)}</span></div>`
          : `<div class="bar"><i class="s1" style="width:${v.pct}%"></i></div>`)
        + '</div>'
      const foot = [`${v.turns} 轮 · ${v.steps} 步`]
      if (v.speed > 0) foot.push('实测 ' + v.speed.toFixed(1) + ' tok/s')
      if (v.ttft > 0) foot.push('首字 ' + (v.ttft / 1000).toFixed(1) + 's')
      if (v.llmMs > 0) foot.push('模型 ' + (v.llmMs / 1000).toFixed(1) + 's')
      if (v.toolMs > 0) foot.push('工具 ' + (v.toolMs / 1000).toFixed(1) + 's')
      const trend = v.samples && v.samples.length > 1
        ? '<div class="dlg-usage-trend"><span class="k">速度趋势</span><span class="spark big">' + sparkSvg(v.samples, 240, 40) + '</span></div>'
        : ''
      return `<div class="dlg-usage-hd"><span class="m">${esc(v.name)}</span><span class="v">${fmtTokens(v.total)} tok${v.hit == null ? '' : ' · 缓存 ' + v.hit + '%'}</span></div>`
        + ctx
        + '<div class="dlg-usage-rows">' + row('未缓存输入', v.inTok) + row('缓存读', v.cr) + row('缓存写', v.cw) + row('输出', v.out) + '</div>'
        + '<div class="dlg-usage-ft">' + foot.map((t) => `<span>${esc(t)}</span>`).join('') + '</div>'
        + trend
    }

    function placeUsagePop() {
      const el = usagePop.el
      const anchor = usagePop.anchor
      if (!el || !anchor || typeof anchor.getBoundingClientRect !== 'function') return
      const rect = anchor.getBoundingClientRect()
      const vw = (typeof window !== 'undefined' && window.innerWidth) || 1280
      const vh = (typeof window !== 'undefined' && window.innerHeight) || 800
      const width = Math.min(280, vw - 24)
      el.style.width = width + 'px'
      el.style.left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2, vw - width - 12)) + 'px'
      const above = rect.top - 12
      if (above > 200) {
        el.style.top = 'auto'
        el.style.bottom = (vh - rect.top + 8) + 'px'
        el.style.maxHeight = Math.min(360, above) + 'px'
      } else {
        el.style.bottom = 'auto'
        el.style.top = (rect.bottom + 8) + 'px'
        el.style.maxHeight = Math.max(160, Math.min(360, vh - rect.bottom - 20)) + 'px'
      }
    }

    function renderUsagePop() {
      if (!usagePop.el) return
      const html = usagePopHtml(usagePop.view)
      // 读数没变就不重写 DOM：流式输出时这条会跟着每一帧跑
      if (html === usagePop.html) return
      usagePop.html = html
      usagePop.el.innerHTML = html
      placeUsagePop()
    }

    /** 钉住时在药丸上打个标记，样式里给一点「按住了」的反馈。 */
    function markPin(anchor, on) {
      if (!anchor || typeof anchor.setAttribute !== 'function') return
      if (on) anchor.setAttribute('data-dlg-pin', '')
      else if (typeof anchor.removeAttribute === 'function') anchor.removeAttribute('data-dlg-pin')
    }

    /** 打开时挂全局监听：点外面、Esc 收起；滚动与改窗口大小时，没钉住的收起、钉住的跟着锚点重新摆位。 */
    function bindUsagePop(on) {
      if (on === usagePop.listening || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return
      usagePop.listening = on
      if (on) {
        document.addEventListener('pointerdown', onUsagePointerDown, true)
        document.addEventListener('keydown', onUsageKeyDown, true)
        window.addEventListener('resize', onUsageResize)
        window.addEventListener('scroll', onUsageScroll, true)
      } else {
        document.removeEventListener('pointerdown', onUsagePointerDown, true)
        document.removeEventListener('keydown', onUsageKeyDown, true)
        window.removeEventListener('resize', onUsageResize)
        window.removeEventListener('scroll', onUsageScroll, true)
      }
    }

    function onUsagePointerDown(event) {
      const target = event.target
      const isNode = Boolean(target) && typeof target.nodeType === 'number'
      if (usagePop.el && isNode && usagePop.el.contains && usagePop.el.contains(target)) return
      if (usagePop.anchor && isNode && usagePop.anchor.contains && usagePop.anchor.contains(target)) return
      hideUsagePop()
    }

    function onUsageKeyDown(event) {
      if (event.key === 'Escape') hideUsagePop()
    }

    /** 页面滚动：没钉住就收起（悬浮窗自己的内部滚动不算），钉住的常驻、只跟着锚点挪位置。 */
    function onUsageScroll(event) {
      const target = event.target
      const isNode = Boolean(target) && typeof target.nodeType === 'number'
      if (usagePop.el && isNode && usagePop.el.contains && usagePop.el.contains(target)) return
      if (usagePop.pinned) { placeUsagePop(); return }
      hideUsagePop()
    }

    function onUsageResize() {
      if (usagePop.pinned) placeUsagePop()
      else hideUsagePop()
    }

    function showUsagePop(anchor, pinned) {
      if (!usagePop.view) return
      if (usagePop.anchor && usagePop.anchor !== anchor) markPin(usagePop.anchor, false)
      usagePop.anchor = anchor
      usagePop.pinned = Boolean(pinned)
      markPin(anchor, usagePop.pinned)
      if (!usagePop.el) {
        const el = document.createElement('div')
        el.className = 'dlg-usage-pop'
        el.setAttribute('data-dlg-usage-pop', '')
        el.addEventListener('mouseenter', () => { clearTimeout(usagePop.hideTimer) })
        el.addEventListener('mouseleave', () => scheduleHideUsagePop())
        document.body.appendChild(el)
        usagePop.el = el
      }
      bindUsagePop(true)
      renderUsagePop()
      placeUsagePop()
    }

    function scheduleHideUsagePop() {
      // 钉住之后移开鼠标不收起，只有点外面 / Esc / 再点一次药丸才收
      if (usagePop.pinned) return
      clearTimeout(usagePop.hideTimer)
      usagePop.hideTimer = setTimeout(hideUsagePop, 180)
    }

    function hideUsagePop() {
      clearTimeout(usagePop.showTimer)
      clearTimeout(usagePop.hideTimer)
      markPin(usagePop.anchor, false)
      usagePop.anchor = null
      usagePop.pinned = false
      usagePop.html = ''
      if (usagePop.el && typeof usagePop.el.remove === 'function') usagePop.el.remove()
      usagePop.el = null
      bindUsagePop(false)
    }

    /** 鼠标移上去临时浮出、移开就收；点一下钉住常驻，点其他地方（或再点一次药丸）才收起。 */
    function openUsagePop(anchor, byClick) {
      clearTimeout(usagePop.hideTimer)
      clearTimeout(usagePop.showTimer)
      if (byClick) {
        if (usagePop.pinned && usagePop.el) { hideUsagePop(); return }
        showUsagePop(anchor, true)
        return
      }
      if (usagePop.el) { showUsagePop(anchor, usagePop.pinned); return }
      usagePop.showTimer = setTimeout(() => showUsagePop(anchor, false), 140)
    }

    /** 输入卡下方的用量条：鼠标移上去浮出明细窗，点一下钉住，移开（未钉住时）或点外面自动收起。 */
    function UsageDock(props) {
      const useProjection = props ? props.useProjection : undefined
      const sessionId = props ? props.sessionId : undefined
      const [, bump] = React.useReducer((n) => n + 1, 0)
      const read = (key) => {
        try { return typeof useProjection === 'function' ? useProjection(key) : undefined } catch { return undefined }
      }
      const usage = read('tokenUsage')
      const stats = read('sessionStats')
      const pressure = read('contextPressure')
      const breakdown = read('contextBreakdown')

      React.useEffect(() => {
        models.listeners.add(bump)
        return () => { models.listeners.delete(bump) }
      }, [])
      React.useEffect(() => {
        if (!sessionId || sessionId === models.sessionId) return
        models.sessionId = sessionId
        models.baseline = null
        syncCurrent()
        closeMenu()
        hideUsagePop()
        // 目录提前读好：用量条显示的是模型显示名，菜单一打开就有维度
        void refreshModels()
      }, [sessionId])
      React.useEffect(() => { absorb(usage, stats) })
      React.useEffect(() => { if (usagePop.el) renderUsagePop() })
      React.useEffect(() => () => hideUsagePop(), [])

      if (!store.prefs.usageViz) return null
      const inTok = Number(usage && usage.uncachedInputTokens) || 0
      const cr = Number(usage && usage.cacheReadTokens) || 0
      const cw = Number(usage && usage.cacheWriteTokens) || 0
      const out = Number(usage && usage.outputTokens) || 0
      const billed = inTok + cr + cw
      const total = billed + out
      const steps = Number(stats && stats.steps) || 0
      const turns = Number(stats && stats.turns) || 0
      const decodeMs = Number(stats && stats.decodeMs) || 0
      const speed = decodeMs > 0 ? (Number(stats && stats.decodeTokens) || 0) / decodeMs * 1000 : 0
      const used = pressure ? (pressure.projectedTokens != null ? pressure.projectedTokens : pressure.pressureTokens) : undefined
      const win = pressure ? pressure.contextWindow : undefined
      const pct = used != null && win ? Math.min(100, Math.round(used / win * 100)) : null
      if (!total && !steps && pct == null) return null
      const hit = billed > 0 ? Math.round(cr / billed * 100) : null
      const seg = (v) => (total > 0 ? (v / total * 100).toFixed(2) + '%' : '0%')
      const sys = Number(breakdown && breakdown.systemTokens) || 0
      const tools = Number(breakdown && breakdown.toolsTokens) || 0
      const msg = Number(breakdown && breakdown.messageTokens) || 0
      usagePop.view = {
        name: currentModelName() || '当前模型',
        pct, used, win, inTok, cr, cw, out, total, hit, speed, turns, steps,
        sys, tools, msg, bTotal: sys + tools + msg,
        ttft: stats && Number(stats.ttftSteps) > 0 ? Number(stats.ttftMs) / Number(stats.ttftSteps) : 0,
        llmMs: Number(stats && stats.llmMs) || 0,
        toolMs: Number(stats && stats.toolMs) || 0,
        samples: models.speed,
      }

      return h('div', { className: 'dlg-usage' },
        h('button', {
          type: 'button', className: 'dlg-usage-strip', 'aria-haspopup': 'dialog',
          onMouseEnter: (event) => openUsagePop(event.currentTarget, false),
          onMouseLeave: () => scheduleHideUsagePop(),
          onFocus: (event) => openUsagePop(event.currentTarget, false),
          onBlur: () => scheduleHideUsagePop(),
          onClick: (event) => openUsagePop(event.currentTarget, true),
        },
        h('span', { className: 'm' }, usagePop.view.name),
        pct != null ? h('span', { className: 'ctx' }, '上下文 ' + pct + '%') : null,
        h('span', { className: 'stack' },
          h('i', { className: 's1', style: { width: seg(inTok) } }),
          h('i', { className: 's2', style: { width: seg(cr) } }),
          h('i', { className: 's3', style: { width: seg(cw) } }),
          h('i', { className: 's4', style: { width: seg(out) } })),
        h('span', { className: 'tot' }, fmtTokens(total)),
        speed > 0 ? h('span', { className: 'spd' }, speed.toFixed(1) + ' tok/s') : null,
        hit != null ? h('span', { className: 'hit' }, '缓存 ' + hit + '%') : null,
        models.speed.length > 1
          ? h('span', { className: 'spark', dangerouslySetInnerHTML: { __html: sparkSvg(models.speed) } })
          : null))
    }

    /** 设置页里的静态样张：一行模型 + 展开的多维图（数据是示例，样式与真实菜单同一套规则）。 */
    function ModelPreview() {
      const dims = dimensionsOf({
        dims: { contextWindow: 1e6, maxTokens: 32000, input: ['text', 'image'] },
        efforts: 3, speed: 86, spend: 1.2e6, hit: 0.72,
      }, { speed: 120, spend: 2e6 })
      return h('div', { className: 'dlg-mm-prev' + (stillMotion() ? ' still' : '') },
        h('div', { className: 'dlg-mm-row open' },
          h('div', { className: 'dlg-mm-main' },
            h('button', { type: 'button', className: 'dlg-mm-pick' },
              h('span', { className: 'nm' }, '示例模型'),
              h('span', { className: 'bd' }, '推荐'),
              h('span', { className: 'pv' }, '供应商'),
              h('span', { className: 'rt' }, '实测 86.0 tok/s · 累计 1.2M · 缓存 72%')),
            h('span', { className: 'ck' }, '✓')),
          h('div', { className: 'dlg-mm-more' },
            h('div', null,
              h('div', { className: 'dlg-mm-radarbox', dangerouslySetInnerHTML: { __html: radarSvg(dims) } }),
              h('div', { className: 'dlg-mm-dims', dangerouslySetInnerHTML: { __html: dimsHtml(dims) } })))))
    }

    /** 设置页里的用量条样张：药丸 + 悬浮窗的静态样子。 */
    function UsagePreview() {
      const view = {
        name: '示例模型', pct: 37, used: 148000, win: 400000,
        inTok: 252000, cr: 644000, cw: 112000, out: 392000, total: 1400000, hit: 72,
        speed: 86, turns: 6, steps: 41, sys: 22000, tools: 18000, msg: 108000, bTotal: 148000,
        ttft: 4100, llmMs: 22600, toolMs: 0, samples: [60, 72, 68, 81, 86],
      }
      return h('div', { className: 'dlg-usage' },
        h('button', { type: 'button', className: 'dlg-usage-strip' },
          h('span', { className: 'm' }, view.name),
          h('span', { className: 'ctx' }, '上下文 37%'),
          h('span', { className: 'stack' },
            h('i', { className: 's1', style: { width: '18%' } }),
            h('i', { className: 's2', style: { width: '46%' } }),
            h('i', { className: 's3', style: { width: '8%' } }),
            h('i', { className: 's4', style: { width: '28%' } })),
          h('span', { className: 'tot' }, '1.40M'),
          h('span', { className: 'spd' }, '86.0 tok/s'),
          h('span', { className: 'hit' }, '缓存 72%')),
        h('div', {
          className: 'dlg-usage-pop dlg-usage-pop-static',
          dangerouslySetInnerHTML: { __html: usagePopHtml(view) },
        }))
    }

    function modelCss() {
      // 面板不做真模糊：它盖在会滚动的列表上，backdrop-filter 每帧都要重算背景，菜单里的悬停展开会明显掉帧
      return `
.dlg-mm{--dlg-mm-fill:var(--dsw-menu-surface-fill,var(--dsw-alias-bg-layer-2));position:fixed;z-index:2147483000;display:flex;flex-direction:column;gap:6px;box-sizing:border-box;padding:10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,16px);background:var(--dlg-mm-fill);background-image:linear-gradient(var(--dlg-mm-fill),var(--dlg-mm-fill));box-shadow:0 18px 48px -18px rgba(0,0,0,.45);color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1.45;overflow:hidden}
.dlg-mm-head{position:relative;display:flex;align-items:center;gap:6px}
.dlg-mm-head>.t{font-size:13px;font-weight:600;white-space:nowrap}
.dlg-mm-count{color:var(--dsw-alias-label-tertiary);font-size:11px;white-space:nowrap}
.dlg-mm-head>.sp{flex:1;min-width:4px}
.dlg-mm-search{flex:0 1 170px;min-width:92px;padding:3px 9px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:inherit;font:inherit;font-size:12px;outline:none}
.dlg-mm-search:focus{border-color:var(--dsw-alias-state-business-primary)}
.dlg-mm-x{flex:none;width:22px;height:22px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-tertiary);font-size:15px;line-height:1;cursor:pointer}
.dlg-mm-x:hover{background:var(--dsw-alias-interactive-bg-hover)}
/* 分类与排序：标题旁边两个默认收起的子菜单按钮 */
.dlg-mm-cats,.dlg-mm-sort{position:relative;flex:none}
.dlg-mm-drop{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.5;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease,border-color .14s ease}
.dlg-mm-drop:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-mm-drop>.k{color:var(--dsw-alias-label-tertiary)}
.dlg-mm-drop>.v{color:var(--dsw-alias-label-primary)}
.dlg-mm-drop>i{font-style:normal;font-size:11px;opacity:.6;font-variant-numeric:tabular-nums}
.dlg-mm-drop.filt{border-color:var(--dsw-alias-state-business-primary)}
.dlg-mm-drop.on{background:var(--dsw-alias-label-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.dlg-mm-drop.on>.k,.dlg-mm-drop.on>.v{color:inherit}
.dlg-mm-drop.on>i{opacity:.8}
.dlg-mm-drop>.caret{font-style:normal;font-weight:400;font-size:9px;line-height:1;opacity:.6;transition:transform .16s ease}
.dlg-mm-drop.on>.caret{transform:rotate(180deg)}
.dlg-mm-menu{position:absolute;top:calc(100% + 5px);left:0;z-index:3;box-sizing:border-box;min-width:168px;max-width:260px;max-height:min(216px,40vh);overflow:auto;display:flex;flex-direction:column;gap:1px;padding:4px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dlg-mm-fill);background-image:linear-gradient(var(--dlg-mm-fill),var(--dlg-mm-fill));box-shadow:0 12px 32px -14px rgba(0,0,0,.45)}
.dlg-mm-menu button{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 8px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;text-align:left;white-space:nowrap;cursor:pointer}
.dlg-mm-menu button>span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.dlg-mm-menu button>i{flex:none;font-style:normal;font-size:11px;opacity:.6;font-variant-numeric:tabular-nums}
.dlg-mm-menu button:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-mm-menu button.on{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-weight:600}
.dlg-mm-menu .dlg-mm-newcat{margin-top:2px;border-top:.5px solid var(--dsw-alias-border-l3);border-radius:0 0 7px 7px;color:var(--dsw-alias-label-tertiary)}
.dlg-mm-new{display:flex;align-items:center;gap:5px;margin-top:2px;padding:3px 4px}
.dlg-mm-new button,.dlg-mm-tagrow button{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.4;cursor:pointer;white-space:nowrap}
.dlg-mm-new button:hover,.dlg-mm-tagrow button:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-mm-tagrow button.on{background:var(--dsw-alias-label-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.dlg-mm-input{flex:1;min-width:0;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:inherit;font:inherit;font-size:11.5px;outline:none}
.dlg-mm-input:focus{border-color:var(--dsw-alias-state-business-primary)}
.dlg-mm-body{display:flex;flex-direction:column;gap:6px;min-height:0;flex:1}
/* 思考强度：左边标签、右边当前档位，下面一条可拖动的渐变轨道 + 圆形白色滑块 */
.dlg-mm-effort{display:flex;flex-direction:column;gap:5px;padding:6px 10px 9px;border:.5px solid var(--dsw-alias-border-l3);border-radius:12px;background:var(--dsw-alias-bg-base)}
.dlg-mm-effort:empty{display:none}
.dlg-mm-effort>.hd{display:flex;align-items:baseline;gap:6px}
.dlg-mm-effort>.hd>.k{color:var(--dsw-alias-label-tertiary);font-size:11.5px;white-space:nowrap}
.dlg-mm-effort>.hd>.v{margin-left:auto;color:var(--dsw-alias-state-business-primary);font-size:12px;font-weight:600;white-space:nowrap}
.dlg-mm-slider{position:relative;height:34px;margin:-4px 11px;cursor:pointer;touch-action:none;outline:none;-webkit-tap-highlight-color:transparent;contain:layout style}
/* 宿主可能把圆角设成「超椭圆」，这里一律写回正圆（corner-shape: round）；形状用矢量圆角画，边缘才锐利 */
.dlg-mm-slider>.rail{position:absolute;left:0;right:0;top:50%;height:12px;margin-top:-6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l4);box-shadow:inset 0 1px 2px rgba(0,0,0,.16);overflow:hidden;transition:box-shadow .2s ease}
.dlg-mm-slider.drag>.rail{box-shadow:inset 0 1px 2px rgba(0,0,0,.16),0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-business-primary) 13%,transparent)}
.dlg-mm-slider>.rail>.fill{position:relative;display:block;height:100%;border-radius:999px;corner-shape:round;overflow:hidden;background:linear-gradient(90deg,color-mix(in srgb,var(--dsw-alias-state-business-primary) 34%,var(--dsw-alias-bg-base)),var(--dsw-alias-state-business-primary));transition:width .32s cubic-bezier(.22,1,.36,1)}
.dlg-mm-slider.drag>.rail>.fill{transition:none}
.dlg-mm-slider>.rail>.fill::before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 60%)}
/* 最高档：丝绸流线 + 星屑一起快速向右流动——每层都是首尾相接的平铺图案，整条平移一个周期就无缝循环；只动 transform 与 opacity */
.dlg-mm-slider>.rail>.fill>.silk,.dlg-mm-slider>.rail>.fill>.stars{position:absolute;top:0;bottom:0;left:calc(var(--p) * -1);right:calc(var(--p) * -1);background-repeat:repeat-x;opacity:0;will-change:transform,opacity}
.dlg-mm-slider>.rail>.fill>.silk{background-size:var(--p) 12px;background-position:0 50%}
.dlg-mm-slider>.rail>.fill>.stars{background-size:var(--p) 100%}
.dlg-mm-slider.top>.rail>.fill>.silk{opacity:1;animation:dlg-mm-flow var(--d,1s) linear infinite}
.dlg-mm-slider.top>.rail>.fill>.stars{opacity:1;animation:dlg-mm-flow var(--d,1s) linear infinite,dlg-mm-twinkle var(--t,1.4s) ease-in-out var(--tl,0s) infinite alternate}
@keyframes dlg-mm-flow{from{transform:translateX(0)}to{transform:translateX(var(--p))}}
@keyframes dlg-mm-twinkle{from{opacity:.15}to{opacity:1}}
.dlg-mm-slider>.ticks{position:absolute;left:0;right:0;top:50%;height:12px;margin-top:-6px;pointer-events:none}
.dlg-mm-slider>.ticks>i{position:absolute;top:50%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-tertiary);box-shadow:0 0 0 1.5px color-mix(in srgb,var(--dsw-alias-bg-base) 72%,transparent);transition:opacity .2s ease,transform .2s ease}
.dlg-mm-slider>.ticks>i.past{opacity:0;transform:scale(.3)}
.dlg-mm-slider>.knob{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;corner-shape:round;background:#fff;box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 1px 3px rgba(0,0,0,.3),0 5px 12px -4px rgba(0,0,0,.26);transition:left .32s cubic-bezier(.22,1,.36,1),box-shadow .18s ease,transform .18s ease}
.dlg-mm-slider:hover>.knob{box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 1px 3px rgba(0,0,0,.3),0 5px 12px -4px rgba(0,0,0,.26),0 0 0 5px color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent)}
.dlg-mm-slider:focus-visible>.knob{box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 1px 3px rgba(0,0,0,.3),0 5px 12px -4px rgba(0,0,0,.26),0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,transparent)}
.dlg-mm-slider.drag>.knob{transition:none;transform:scale(1.14);box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 2px 8px rgba(0,0,0,.34),0 0 0 6px color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent)}
.dlg-mm-slider.top>.knob{box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 1px 3px rgba(0,0,0,.3),0 5px 12px -4px rgba(0,0,0,.26),0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 36%,transparent)}
.dlg-mm-slider.top:hover>.knob{box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 1px 3px rgba(0,0,0,.3),0 5px 12px -4px rgba(0,0,0,.26),0 0 0 5px color-mix(in srgb,var(--dsw-alias-state-business-primary) 16%,transparent)}
.dlg-mm-slider.top.drag>.knob{box-shadow:0 0 0 .5px rgba(15,18,24,.18),0 2px 8px rgba(0,0,0,.34),0 0 0 6px color-mix(in srgb,var(--dsw-alias-state-business-primary) 24%,transparent)}
.dlg-mm-slider.top>.knob::before{content:"";position:absolute;inset:-7px;border-radius:50%;corner-shape:round;background:radial-gradient(circle,color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,transparent) 0,transparent 68%);opacity:0;animation:dlg-mm-aura 2.2s ease-in-out infinite alternate}
@keyframes dlg-mm-aura{from{opacity:.15;transform:scale(.82)}to{opacity:.7;transform:scale(1.1)}}
.dlg-mm.still .dlg-mm-slider>.knob,.dlg-mm.still .dlg-mm-slider>.rail>.fill{transition:none}
.dlg-mm.still .dlg-mm-slider.top>.rail>.fill>.silk,.dlg-mm.still .dlg-mm-slider.top>.rail>.fill>.stars{animation:none}
.dlg-mm.still .dlg-mm-slider.top>.knob::before{animation:none}
.dlg-mm-err{padding:5px 9px;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-size:11.5px}
.dlg-mm-list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:2px;padding:6px 2px 0 0;border-top:.5px solid var(--dsw-alias-border-l3)}
.dlg-mm-empty{padding:14px 8px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-mm-pick>.ai{flex:none;padding:0 5px;border-radius:999px;border:.5px solid var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);font-size:10px;line-height:1.5;white-space:nowrap}
.dlg-mm-row{border:.5px solid transparent;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);contain:layout paint style;transition:border-color .16s ease,background-color .16s ease}
.dlg-mm-row:hover,.dlg-mm-row:focus-within{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover)}
.dlg-mm-row.on{border-color:var(--dsw-alias-state-business-primary)}
.dlg-mm-main{display:flex;align-items:center;gap:6px;padding:4px 8px}
.dlg-mm-pick{flex:1;min-width:0;display:flex;align-items:baseline;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.dlg-mm-pick>.nm{flex:0 1 auto;min-width:0;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg-mm-pick>.bd,.dlg-mm-pick>.ct{flex:none;padding:0 5px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary);font-size:10.5px;white-space:nowrap}
.dlg-mm-pick>.pv{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11px;white-space:nowrap}
.dlg-mm-pick>.rt{flex:1 1 auto;min-width:0;margin-left:auto;color:var(--dsw-alias-label-secondary);font-size:11px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.dlg-mm-tagbtn{flex:none;padding:1px 7px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10.5px;cursor:pointer;opacity:0;transition:opacity .16s ease}
.dlg-mm-row:hover .dlg-mm-tagbtn,.dlg-mm-row:focus-within .dlg-mm-tagbtn,.dlg-mm-row.on .dlg-mm-tagbtn{opacity:1}
.dlg-mm-row>.dlg-mm-main>.ck{flex:none;color:var(--dsw-alias-state-business-primary)}
.dlg-mm-tagrow{display:flex;flex-wrap:wrap;gap:5px;padding:0 8px 6px}
.dlg-mm-more{display:grid;grid-template-rows:0fr;transition:grid-template-rows .34s cubic-bezier(.2,.8,.2,1)}
.dlg-mm-row:hover .dlg-mm-more,.dlg-mm-row:focus-within .dlg-mm-more,.dlg-mm-row.open .dlg-mm-more{grid-template-rows:1fr}
.dlg-mm-more>div{overflow:hidden;min-height:0;display:grid;grid-template-columns:184px minmax(0,1fr);gap:12px;align-items:center;padding:2px 8px 8px}
.dlg-mm-radarbox{display:grid;place-items:center}
.dlg-mm-radar{width:184px;height:156px;display:block;overflow:hidden}
.dlg-mm-radar .ring{fill:none;stroke:var(--dsw-alias-border-l3);stroke-width:.6}
.dlg-mm-radar .ax{stroke:var(--dsw-alias-border-l3);stroke-width:.8;stroke-dasharray:100;stroke-dashoffset:0}
.dlg-mm-radar .ax.na{stroke-dasharray:2 3;opacity:.6}
.dlg-mm-radar .lb{fill:var(--dsw-alias-label-tertiary);font-size:13px}
.dlg-mm-radar .poly{fill:color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent);stroke:var(--dsw-alias-state-business-primary);stroke-width:1.4;stroke-linejoin:round;transform-origin:130px 110px}
.dlg-mm-radar .dot{fill:var(--dsw-alias-state-business-primary)}
.dlg-mm-radar .sweep{stroke:var(--dsw-alias-state-business-primary);stroke-width:1;opacity:0;transform-origin:130px 110px}
.dlg-mm-row .dlg-mm-radar .poly{transform:scale(.05);opacity:0}
.dlg-mm-row .dlg-mm-radar .ax{stroke-dashoffset:100}
.dlg-mm-row .dlg-mm-radar .dot{opacity:0}
.dlg-mm-row:hover .dlg-mm-radar .poly,.dlg-mm-row:focus-within .dlg-mm-radar .poly,.dlg-mm-row.open .dlg-mm-radar .poly{animation:dlg-mm-poly .62s cubic-bezier(.34,1.36,.64,1) .12s both}
.dlg-mm-row:hover .dlg-mm-radar .ax,.dlg-mm-row:focus-within .dlg-mm-radar .ax,.dlg-mm-row.open .dlg-mm-radar .ax{animation:dlg-mm-ax .5s ease both;animation-delay:calc(var(--i,0)*45ms)}
.dlg-mm-row:hover .dlg-mm-radar .dot,.dlg-mm-row:focus-within .dlg-mm-radar .dot,.dlg-mm-row.open .dlg-mm-radar .dot{animation:dlg-mm-dot .3s ease both;animation-delay:calc(.3s + var(--i,0)*45ms)}
.dlg-mm-row:hover .dlg-mm-radar .sweep,.dlg-mm-row:focus-within .dlg-mm-radar .sweep{animation:dlg-mm-sweep 2.4s linear infinite}
@keyframes dlg-mm-poly{from{transform:scale(.05);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes dlg-mm-ax{to{stroke-dashoffset:0}}
@keyframes dlg-mm-dot{to{opacity:1}}
@keyframes dlg-mm-sweep{from{opacity:.5;transform:rotate(0deg)}to{opacity:.5;transform:rotate(360deg)}}
.dlg-mm-dims{display:flex;flex-direction:column;gap:4px}
.dlg-mm-dim{display:grid;grid-template-columns:52px minmax(0,1fr) 84px;align-items:center;gap:6px;font-size:11px}
.dlg-mm-dim>.k{color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dlg-mm-dim>.bar{height:5px;border-radius:999px;background:var(--dsw-alias-border-l4);overflow:hidden}
.dlg-mm-dim>.bar>i{display:block;height:100%;width:0;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.dlg-mm-dim>.v{text-align:right;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg-mm-dim.na>.v{color:var(--dsw-alias-label-caption)}
.dlg-mm-row:hover .dlg-mm-dim>.bar>i,.dlg-mm-row:focus-within .dlg-mm-dim>.bar>i,.dlg-mm-row.open .dlg-mm-dim>.bar>i{width:var(--w,0%);transition:width .55s cubic-bezier(.2,.8,.2,1);transition-delay:calc(var(--i,0)*45ms)}
.dlg-mm.still .dlg-mm-more,.dlg-mm-prev.still .dlg-mm-more{transition:none}
.dlg-mm.still .dlg-mm-radar .poly,.dlg-mm-prev.still .dlg-mm-radar .poly{transform:none;opacity:1;animation:none}
.dlg-mm.still .dlg-mm-radar .ax,.dlg-mm-prev.still .dlg-mm-radar .ax{stroke-dashoffset:0;animation:none}
.dlg-mm.still .dlg-mm-radar .dot,.dlg-mm-prev.still .dlg-mm-radar .dot{opacity:1;animation:none}
.dlg-mm.still .dlg-mm-radar .sweep,.dlg-mm-prev.still .dlg-mm-radar .sweep{display:none}
.dlg-mm.still .dlg-mm-dim>.bar>i,.dlg-mm-prev.still .dlg-mm-dim>.bar>i{width:var(--w,0%);transition:none}
.dlg-mm-prev{width:min(560px,100%);box-sizing:border-box}
.dlg-mm-prev .dlg-mm-row{pointer-events:none}
.dlg-mm-prevwrap{display:flex;justify-content:center;padding:2px 0 8px}
.dlg-usage{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;max-width:100%;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dlg-usage-strip{display:inline-flex;align-items:center;gap:10px;max-width:100%;padding:3px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:inherit;font:inherit;cursor:pointer}
.dlg-usage-strip:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-usage-strip[data-dlg-pin]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}
.dlg-usage-strip>.m{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-weight:500}
.dlg-usage-strip>.stack{display:inline-flex;flex:none;width:96px;height:6px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-border-l4)}
.dlg-usage .s1{background:var(--dsw-alias-state-business-primary)}
.dlg-usage .s2{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,var(--dsw-alias-bg-base))}
.dlg-usage .s3{background:var(--dsw-alias-label-tertiary)}
.dlg-usage .s4{background:var(--dsw-alias-label-primary)}
.dlg-usage-strip>.stack>i{display:block;height:100%}
.dlg-usage-strip>.tot,.dlg-usage-strip>.spd,.dlg-usage-strip>.hit,.dlg-usage-strip>.ctx{white-space:nowrap;font-variant-numeric:tabular-nums}
.dlg-usage-spark{display:block;width:64px;height:18px}
.dlg-usage-spark polyline{fill:none;stroke:var(--dsw-alias-state-business-primary);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.dlg-usage-pop{position:fixed;z-index:2147483000;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-menu-surface-fill,var(--dsw-alias-bg-layer-2));box-shadow:0 12px 32px -14px rgba(0,0,0,.4);color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.5;overflow:auto;animation:dlg-usage-in .14s ease both}
.dlg-usage-pop-static{position:static;z-index:auto;box-shadow:none;width:min(280px,100%);animation:none}
@keyframes dlg-usage-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.dlg-usage-hd{display:flex;align-items:baseline;gap:6px}
.dlg-usage-hd>.m{font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg-usage-hd>.v{margin-left:auto;color:var(--dsw-alias-label-secondary);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dlg-usage-ctx{display:flex;flex-direction:column;gap:3px}
.dlg-usage-ctx>.hd{display:flex;align-items:baseline;gap:6px}
.dlg-usage-ctx>.hd>.k{color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dlg-usage-ctx>.hd>.v{margin-left:auto;font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dlg-usage-ctx>.bar{display:flex;height:4px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-border-l4)}
.dlg-usage-ctx>.bar>i{display:block;height:100%}
.dlg-usage-ctx>.lg{display:flex;flex-wrap:wrap;gap:6px;color:var(--dsw-alias-label-tertiary);font-size:11px}
.dlg-usage-rows{display:flex;flex-direction:column;gap:4px}
.dlg-usage-row{display:grid;grid-template-columns:64px minmax(0,1fr) 44px;align-items:center;gap:6px;font-size:12px}
.dlg-usage-row>.k{color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlg-usage-row>.bar{height:4px;border-radius:999px;background:var(--dsw-alias-border-l4);overflow:hidden}
.dlg-usage-row>.bar>i{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-state-business-primary);transition:width .4s ease}
.dlg-usage-row>.v{text-align:right;font-variant-numeric:tabular-nums}
.dlg-usage-ft{display:flex;flex-wrap:wrap;gap:4px 8px;color:var(--dsw-alias-label-tertiary);font-size:11px}
.dlg-usage-trend{display:flex;align-items:center;gap:6px}
.dlg-usage-trend>.k{color:var(--dsw-alias-label-tertiary);font-size:11px;white-space:nowrap}
.dlg-usage-trend>.spark.big{flex:1;min-width:0}
.dlg-usage-trend>.spark.big .dlg-usage-spark{width:100%;height:24px}
`
    }

    // ------------------------------------------------------------------ 面板组件
    /** 把节点数组摊平成多个子节点，顺便补 key，避免 React 的列表警告。 */
    const spread = (nodes) => nodes.filter(Boolean).map((node, i) => (node.key == null ? React.cloneElement(node, { key: 'k' + i }) : node))
    const kids = (children) => (Array.isArray(children) ? spread(children) : (children == null ? [] : [children]))

    function Seg({ options, value, onChange }) {
      return h('div', { className: 'dlg-seg' }, options.map(([key, text]) => h('div', {
        key: String(key),
        className: 'dlg-seg-btn' + (value === key ? ' on' : ''),
        onClick: () => onChange(key),
      }, text)))
    }

    function Switch({ checked, onChange, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: 'dlg-sw' + (checked ? ' on' : ''),
        onClick: () => onChange(!checked),
      })
    }

    /** 一行操作：标题 + 说明 + 控件 + 效果展示（控件在左、样张在右，窄面板自动上下堆叠）。 */
    function Field({ label, desc, show, children }) {
      return h('div', { className: 'dlg-field' },
        h('div', { key: 'hd', className: 'hd' },
          h('span', { key: 'k', className: 'k' }, label),
          desc ? h('span', { key: 'd', className: 'd' }, desc) : null),
        h('div', { key: 'bd', className: 'bd' },
          h('div', { key: 'v', className: 'v' }, ...kids(children)),
          show ? h('div', { key: 's', className: 'dlg-pv dlg-show' }, show) : null))
    }
    const Tip = ({ children }) => h('div', { className: 'dlg-tip', style: { marginTop: 8 } }, children)

    /** 「窗口按钮」这一项在当前宿主里的真实落地情况（见 createWinCtl 的 setState）。 */
    const WINCTL_NOTE = {
      off: '当前：保持宿主原生样式。',
      dom: '当前：已应用到窗口右上角那一排按钮。',
      wco: '当前：已接管系统窗口按钮——图标跟随主色，圆形键面由页面自绘，点击仍由系统按钮响应。',
      native: '当前：桌面端把三个键画在系统标题栏里，页面里没有可改的按钮，这一项在真实窗口上不生效（右侧只是样张）。',
      none: '当前：环境里没有窗口按钮，这一项不生效。',
    }

    /**
     * 系统窗口按钮接管（Windows）。
     * 桌面端的三个键由系统画在标题栏覆盖层里，页面里没有 DOM。DSH 外壳会在页面里放一个隐藏探针，
     * 把它的背景色与文字色（取自 --dsw-specific-sidebar-fill / --dsw-alias-label-primary）同步给系统按钮，
     * 所以换色与隐藏只需要改这两个变量的取值；页面不画任何键面，点击与命中区仍由系统按钮负责。
     */
    function createWco() {
      let raf = 0
      let point = null
      let listening = false
      let last = null

      const api = () => (typeof navigator !== 'undefined' && navigator.windowControlsOverlay) || null
      const root = () => (typeof document !== 'undefined' ? document.documentElement : null)
      const supported = () => {
        const a = api()
        const html = root()
        return Boolean(a && typeof a.getTitlebarAreaRect === 'function' && html && html.hasAttribute('data-windows-titlebar'))
      }
      // 让外壳重新读取探针颜色：它监听着 body 的 style 属性
      const kick = () => {
        try { document.body.style.setProperty('--dlg-wco-sync', String(Date.now())) } catch { /* 忽略 */ }
      }
      const area = () => {
        const a = api()
        const r = a ? a.getTitlebarAreaRect() : null
        return r && r.width > 0 ? r : { x: Math.max(0, window.innerWidth - 138), y: 0, width: 138, height: 40 }
      }

      // 图标是否隐藏：「鼠标移入才显示」按指针是否在右上角热区内判断
      const apply = () => {
        const html = root()
        if (!html || typeof html.setAttribute !== 'function' || typeof html.removeAttribute !== 'function') return
        if (html.getAttribute('data-dlg-wco') === null) html.setAttribute('data-dlg-wco', '')
        let hidden = false
        if (store.prefs.winctlHover) {
          const r = area()
          hidden = !(point && point.x >= r.x - 64 && point.x <= r.x + r.width + 24
            && point.y >= r.y - 12 && point.y <= r.y + r.height + 24)
        }
        if (hidden === last) return
        last = hidden
        if (hidden) html.setAttribute('data-dlg-win-hide', '')
        else html.removeAttribute('data-dlg-win-hide')
        kick()
      }

      const onMove = (event) => {
        point = { x: event.clientX, y: event.clientY }
        if (raf || typeof requestAnimationFrame !== 'function') return
        raf = requestAnimationFrame(() => { raf = 0; apply() })
      }

      const teardown = () => {
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
        raf = 0
        if (listening && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('mousemove', onMove)
        }
        listening = false
        last = null
        const html = root()
        if (html && typeof html.removeAttribute === 'function') { html.removeAttribute('data-dlg-wco'); html.removeAttribute('data-dlg-win-hide') }
        if (store.winctlState === 'wco') { store.winctlState = 'native'; refreshStyle(); emit() }
      }

      const sync = () => {
        if (!supported()) { teardown(); return }
        const hover = Boolean(store.prefs.winctlHover)
        if (hover !== listening && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          if (hover) window.addEventListener('mousemove', onMove, { passive: true })
          else window.removeEventListener('mousemove', onMove)
          listening = hover
        }
        if (store.winctlState !== 'wco') { store.winctlState = 'wco'; refreshStyle() }
        apply()
      }

      return { sync, dispose: teardown }
    }

    function Card({ title, desc, children, tip }) {
      return h('div', { className: 'dlg-card' },
        h('div', { className: 'dlg-card-h' }, h('h4', null, title), h('span', { className: 'sp' })),
        desc ? h('div', { key: 'd', className: 'dlg-card-d' }, desc) : null,
        ...kids(children),
        tip ? h(Tip, { key: 'tip' }, tip) : null)
    }

    /** 关于与反馈（设置页最底部） */
    function AboutCard() {
      const aiBadge = h('span', { className: 'dlg-about-badge' }, `AI · ${AI_GENERATOR}`)
      const emailRow = AUTHOR_EMAIL ? h('div', { key: 'email', className: 'dlg-about-row' },
        h('span', { className: 'k' }, '匿名反馈邮箱'),
        h('span', { className: 'v' },
          h('a', { href: `mailto:${AUTHOR_EMAIL}`, title: AUTHOR_EMAIL }, AUTHOR_EMAIL),
          h('button', { type: 'button', className: 'copy', onClick: () => {
            try { if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(AUTHOR_EMAIL) } catch {}
          }, title: '复制邮箱' }, '复制'))) : null
      return h(Card, { title: '关于与反馈', desc: `当前版本 v${PLUGIN_VERSION}` },
        h('div', { className: 'dlg-about' },
          h('div', { className: 'dlg-about-row' },
            h('span', { className: 'k' }, '原制作者'),
            h('span', { className: 'v' },
              h('a', { href: AUTHOR_GITHUB, target: '_blank', rel: 'noopener noreferrer', title: AUTHOR_GITHUB }, COPYRIGHT_OWNER),
              ' · GitHub 主页')),
          h('div', { className: 'dlg-about-row' },
            h('span', { className: 'k' }, '项目地址'),
            h('span', { className: 'v' },
              h('a', { href: REPO_URL, target: '_blank', rel: 'noopener noreferrer', title: REPO_URL }, REPO_URL))),
          h('div', { className: 'dlg-about-row' },
            h('span', { className: 'k' }, '反馈入口'),
            h('span', { className: 'v' },
              h('a', { href: ISSUES_URL, target: '_blank', rel: 'noopener noreferrer', title: ISSUES_URL }, 'GitHub Issues'),
              AUTHOR_EMAIL ? ' · 匿名邮箱（可发可匿名）' : ' · 邮箱待配置')),
          emailRow,
          h('div', { className: 'dlg-about-fb' },
            '遇到问题、有改进建议或想一起完善，欢迎提 Issue 或发邮件；附上宿主版本号和简单的复现步骤会更高效。'),
          h('div', { className: 'dlg-about-row' },
            h('span', { className: 'k' }, '共同参与者'),
            h('div', { className: 'dlg-about-contrib' },
              h('span', { className: 'ph' }, '暂无，欢迎加入 ✨'))),
          h('div', { className: 'dlg-about-row' },
            h('span', { className: 'k' }, '生成方式'),
            h('span', { className: 'v' }, aiBadge, ' · 提示词工程 + 人工精修')),
          h('div', { className: 'dlg-about-copy' },
            COPYRIGHT_NOTICE,
            ' ',
            h('span', { className: 'dlg-fp', title: '版本指纹，抄袭必然对不上' }, `指纹 ${FINGERPRINT}`))))
    }

    function Slider({ min, max, step, value, onChange, format }) {
      return h(React.Fragment, null,
        h('input', {
          key: 'r', type: 'range', className: 'dlg-range', min, max, step, value,
          onChange: (e) => onChange(Number(e.target.value)),
        }),
        h('span', { key: 'v', className: 'dlg-range-val' }, format ? format(value) : String(value)))
    }

    function Swatches({ value, onChange }) {
      return h('div', { className: 'dlg-dots' }, Object.keys(ACCENTS).map((id) => h('button', {
        key: id,
        type: 'button',
        title: ACCENTS[id].name,
        className: 'dlg-dot' + (value === id ? ' on' : ''),
        style: { background: `linear-gradient(90deg, ${solid(ACCENTS[id].light)} 50%, ${solid(ACCENTS[id].dark)} 50%)` },
        onClick: () => onChange(id),
      })))
    }

    /** 自定义颜色：圆形色片 + 色值，点一下开系统取色器（原生 input 铺满整个控件、不可见，只负责取色）。 */
    function ColorPicker({ value, fallback, title, onChange }) {
      // 取色器只认 #rrggbb：空值、rgb() 与三位简写都先规整成六位十六进制
      const toHex = (input) => {
        const text = String(input || '').trim()
        const rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/u.exec(text)
        if (rgb) return '#' + [rgb[1], rgb[2], rgb[3]].map((n) => clamp255(Number(n)).toString(16).padStart(2, '0')).join('').toUpperCase()
        const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/iu.exec(text)
        if (short) return '#' + short.slice(1).map((c) => c + c).join('').toUpperCase()
        return /^#[0-9a-f]{6}$/iu.test(text) ? text.toUpperCase() : '#4A78D6'
      }
      const color = toHex(safeColor(value, fallback || '#4A78D6'))
      return h('label', { className: 'dlg-color', title: title || '自定义颜色' },
        h('input', { key: 'i', type: 'color', value: color, onChange: (e) => onChange(e.target.value) }),
        h('i', { key: 'c', className: 'chip', style: { background: color } }),
        h('span', { key: 'h', className: 'hex' }, color))
    }

    function FileChip({ name, onPick, onClear }) {
      return h('span', { className: 'dlg-file' },
        h('span', { className: 'n' }, name || '选择字体文件'),
        h('button', { type: 'button', className: 'dlg-btn', onClick: onPick }, name ? '更换' : '选择'),
        name ? h('button', { type: 'button', className: 'dlg-btn', onClick: onClear }, '清除') : null)
    }

    /** 动效样张：点一下重播一次入场动画。 */
    function MotionDemo() {
      const [n, setN] = React.useState(0)
      return h('div', { className: 'dlg-mini-motion' },
        h('div', { key: n, className: 'dlg-mini-rise', 'data-dlg-new': '' }, '新消息入场'),
        h('button', { type: 'button', className: 'dlg-btn', onClick: () => setN(n + 1) }, '再演一次'))
    }

    /**
     * 分栏预览：一幅完整的迷你界面（侧栏 + 顶栏 + 窗口按钮 + 新对话标题与输入卡 + 我的气泡 + 助手回复）。
     * DOM 复用宿主已经发布的钩子，所以本栏下面每一项改动都会立刻反映在这里。
     */
    function Scene() {
      const { prefs, scheme } = useStore()
      const composer = h('div', { key: 'card', 'data-composer-card': '' },
        h('div', { key: 'in', className: 'dlg-pv-input' }, '落笔…'),
        h('div', { key: 'row', className: 'dlg-pv-row' },
          h('span', { key: 'plus', className: 'dlg-pv-plus' }, '+'),
          h('span', { key: 'sp', className: 'sp' }),
          h('button', { key: 'send', type: 'button', 'data-dlg-send': '', 'aria-label': '发送' }, '↑')))
      const bar = h('header', { key: 'bar', className: 'dlg-scene-bar' },
        prefs.silk ? h('span', { key: 'silk', className: 'dlg-scene-silk' }) : null,
        h('div', { key: 'lead', className: 'dlg-scene-lead', 'data-conversation-header-leading': '' },
          h('span', { key: 'd', className: 'dot' }),
          h('span', { key: 't', className: 't' }, '会话标题')),
        h('span', { key: 'sp', className: 'sp' }),
        h('div', { key: 'win', className: 'dlg-mini-win', 'data-dlg-winctl': '' },
          ['—', '□', '✕'].map((t, i) => h('button', { key: i, type: 'button', 'data-dlg-winbtn': '', 'aria-label': '窗口按钮' }, t))))
      const hero = h('div', { key: 'hero', className: 'dlg-scene-hero', 'data-phase': 'hero' },
        h('div', { key: 'hl', className: 'dlg-scene_headline' }, '有什么可以帮你？'),
        h('div', { key: 'seat', 'data-composer-seat': '' }, composer))
      const flow = h('div', { key: 'flow', className: 'dlg-scene-flow', 'data-conversation-scroll': '' },
        h('div', { key: 'me', className: 'dlg-pv-me' },
          h('div', { 'data-message-bubble': '' }, '帮我把主题调成玻璃质感')),
        h('div', { key: 're', 'data-chat-group-part': 'response', 'data-chat-flow-kind': 'assistant-step' },
          h('div', { key: 'md', className: 'dlg-pv-md' },
            h('p', { key: 'p1' }, '调好了。'),
            h('p', { key: 'p2' }, '带行内代码 ', h('code', { key: 'ic' }, 'Theme.load'), ' 和一个', h('a', { key: 'a', href: '#', onClick: (e) => e.preventDefault() }, '链接'), '。'),
            h('ul', { key: 'ul' }, h('li', { key: 'l1' }, '圆角和间距'), h('li', { key: 'l2' }, '颜色和材质')),
            h('blockquote', { key: 'bq' }, '引用：预览与真实界面共用同一组令牌。'),
            h('table', { key: 'tb' },
              h('thead', { key: 'hd' }, h('tr', { key: 'r0' }, h('th', { key: 'h1' }, '项'), h('th', { key: 'h2' }, '值'))),
              h('tbody', { key: 'bd' },
                h('tr', { key: 'r1' }, h('td', { key: 'a1' }, '圆角'), h('td', { key: 'b1' }, '20px')),
                h('tr', { key: 'r2' }, h('td', { key: 'a2' }, '材质'), h('td', { key: 'b2' }, '玻璃')))),
            h('div', { key: 'code', className: 'md-code-block' },
              h('div', { key: 'banner' }, h('span', { key: 'lang' }, 'dart'), h('span', { key: 'copy' }, '复制')),
              h('pre', { key: 'pre' }, h('code', null, '// 套用主题\nTheme.load(String id) {\n  return Theme("$id.json", size: 16);\n}'))))))
      const side = h('aside', { key: 'side', className: 'dlg-scene-side' },
        h('div', { key: 't1', className: 't' }, '会话'),
        h('div', { key: 'i1', className: 'i on' }, '旧笔记集中…'),
        h('div', { key: 'i2', className: 'i' }, '给我的模型…'),
        h('div', { key: 't2', className: 't' }, '工具'),
        h('div', { key: 'i3', className: 'i' }, '运行 · 80 次调用'))
      return h('div', { className: 'dlg-pv dlg-scene' + (prefs.sidebar === 'island' ? ' island' : '') },
        prefs.glass && !currentPack().native
          ? h('div', { key: 'bg', className: 'dlg-scene-bg', style: { background: backdropFor(scheme, false) } })
          : null,
        side,
        h('div', { key: 'main', className: 'dlg-scene-main' }, bar, hero, flow))
    }

    /**
     * 效果展示：每个操作栏下面的一小块实时样张。DOM 复用宿主已经发布的钩子，
     * 所以样式与真实界面是同一套规则——选了哪个样式，样张就立刻变成哪个样子。
     */
    function Show({ kind }) {
      const { prefs, scheme } = useStore()
      const card = (key, text) => h('div', { key, 'data-composer-card': '' },
        h('div', { key: 'in', className: 'dlg-pv-input' }, text || '落笔…'),
        h('div', { key: 'row', className: 'dlg-pv-row' },
          h('span', { key: 'plus', className: 'dlg-pv-plus' }, '+'),
          h('span', { key: 'sp', className: 'sp' }),
          h('button', { key: 'send', type: 'button', 'data-dlg-send': '', 'aria-label': '发送' }, '↑')))
      const reply = (key) => h('div', { key, 'data-chat-group-part': 'response' },
        h('div', { key: 'md', className: 'dlg-pv-md' },
          h('p', { key: 'p1' }, '助手回复正文，带', h('a', { key: 'a', href: '#', onClick: (e) => e.preventDefault() }, '链接'), '、', h('code', { key: 'c' }, '行内代码'), '。'),
          h('blockquote', { key: 'q' }, '引用块：跟随主色。')))
      switch (kind) {
        case 'surface':
          return h('div', { className: 'dlg-mini-surf' },
            h('div', { key: 's', className: 'dlg-x_sidebarCol dlg-mini-side-s' }, h('i', { key: 'a' }), h('i', { key: 'b' }), h('i', { key: 'c' })),
            card('card'),
            h('div', { key: 'me', className: 'dlg-pv-me' }, h('div', { 'data-message-bubble': '' }, '我的消息')))
        case 'input': return card('card')
        case 'send':
          return h('div', { className: 'dlg-pv-row' },
            h('span', { key: 'plus', className: 'dlg-pv-plus' }, '+'),
            h('span', { key: 'sp', className: 'sp' }),
            h('button', { key: 'send', type: 'button', 'data-dlg-send': '', 'aria-label': '发送' }, '↑'),
            h('span', { key: 'hint', className: 'dlg-mini-hint' }, '点一下发送键看点击动画'))
        case 'density':
          return h('div', { className: 'dlg-mini-density' },
            h('div', { key: 'me1', className: 'dlg-pv-me' }, h('div', { 'data-message-bubble': '' }, '第一条消息')),
            h('div', { key: 'me2', className: 'dlg-pv-me' }, h('div', { 'data-message-bubble': '' }, '第二条消息')),
            reply('re'))
        case 'typo':
          return h('div', { 'data-chat-group-part': 'response' },
            h('div', { key: 'md', className: 'dlg-pv-md' },
              h('p', { key: 'p' }, '带', h('a', { key: 'a', href: '#', onClick: (e) => e.preventDefault() }, '链接'), '与', h('code', { key: 'c' }, '行内代码'), '。'),
              h('blockquote', { key: 'q' }, '引用块'),
              h('table', { key: 't' },
                h('thead', { key: 'h' }, h('tr', { key: 'r0' }, h('th', { key: 'a' }, '项'), h('th', { key: 'b' }, '值'))),
                h('tbody', { key: 'b' }, h('tr', { key: 'r1' }, h('td', { key: 'c' }, '圆角'), h('td', { key: 'd' }, '20px'))))))
        case 'bubble':
          return h('div', { className: 'dlg-pv-me' }, h('div', { 'data-message-bubble': '' }, '我的消息'))
        case 'reply': return reply('re')
        case 'code':
          return h('div', { className: 'md-code-block' },
            h('div', { key: 'b' }, h('span', { key: 'l' }, 'dart'), h('span', { key: 'c' }, '复制')),
            h('pre', { key: 'p' }, h('code', null, 'Theme.load(String id) {\n  return Theme("$id.json");\n}')))
        case 'header':
          return h('header', { className: 'dlg-pv-bar' },
            h('div', { key: 'l', 'data-conversation-header-leading': '', style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
              h('span', { key: 'd', className: 'dot' }), h('span', { key: 't', className: 't' }, '会话标题')),
            h('span', { key: 'sp', className: 'sp' }),
            h('span', { key: 'c', className: 'dlg-pv-chip' }, '预览'))
        case 'scrollbar':
          return h('div', { className: 'dlg-mini-scroll', 'data-conversation-scroll': '' },
            [1, 2, 3, 4, 5, 6].map((i) => h('p', { key: i }, '滚动内容 ' + i + '：往下滚能看到滚动条的样子')))
        case 'layout':
          return h('div', { className: 'dlg-x_frame' },
            h('div', { key: 's', className: 'dlg-x_sidebarCol' }, h('i', { key: 'a' }), h('i', { key: 'b' }), h('i', { key: 'c' })),
            h('div', { key: 'c', className: 'dlg-x_centerCol' }, h('b', { key: 't' }), h('b', { key: 'u' }), h('b', { key: 'v' })))
        case 'winctl':
          return h('div', { className: 'dlg-mini-win', 'data-dlg-winctl': '' },
            h('span', { key: 'h', className: 'hint' },
              prefs.winctlHover ? '当前：鼠标移到右上角才显示' : '当前：图标跟随主色'),
            ['—', '□', '✕'].map((t, i) => h('button', {
              key: i, type: 'button', 'data-dlg-winbtn': '', 'aria-label': '窗口按钮',
              style: { opacity: prefs.winctlHover ? 0.25 : 1 },
            }, t)))
        case 'hero':
          return h('div', { className: 'dlg-mini-hero', 'data-phase': 'hero' },
            h('div', { key: 's', className: 'dlg-mini-heroScroll', 'data-conversation-scroll': '' },
              h('div', { key: 'seat', className: 'dlg-mini-seat', 'data-composer-seat': '' },
                h('div', { key: 'h', className: 'dlg-pv-headline' },
                  h('span', { key: 't' }, '有什么可以帮你？')),
                card('card'))))
        case 'font':
          return h('div', { className: 'dlg-pv-md dlg-mini-font' },
            h('p', { key: 'p' }, '正文示例 Aa 0123'),
            h('h3', { key: 'h' }, '标题示例'),
            h('p', { key: 's' }, h('strong', { key: 'b' }, '强调'), ' · ', h('code', { key: 'c' }, '行内代码')))
        case 'scope':
          return h('div', { className: 'dlg-pv-md dlg-mini-scope' },
            h('p', { key: 'p' }, '聊天正文与标题用所选字体'),
            h('span', { key: 'ui', className: 'dlg-mini-ui' }, '按钮 · 徽标 · 小字界面保持无衬线'))
        case 'weight':
          return h('div', { className: 'dlg-pv-md dlg-mini-weight' },
            h('p', { key: 'p' }, '正文'),
            h('p', { key: 'b' }, h('strong', { key: 's' }, '强调')),
            h('h3', { key: 'h' }, '标题'),
            h('p', { key: 't' }, h('code', { key: 'c' }, '表格与小字')))
        case 'size':
          return h('div', { className: 'dlg-pv-md dlg-mini-size' },
            h('h3', { key: 'h' }, '标题字号'),
            h('p', { key: 'p' }, '正文字号随倍率一起变'))
        case 'leading':
          return h('div', { className: 'dlg-pv-md dlg-mini-leading' },
            h('p', { key: 'p1' }, '第一段：行距跟着字号一起变，'),
            h('p', { key: 'p2' }, '第二段：换行后能看出松紧差别。'))
        case 'bg':
          return h('div', {
            className: 'dlg-mini-bg',
            style: { background: prefs.glass && !currentPack().native ? backdropFor(scheme, false) : 'var(--dsw-alias-bg-base)' },
          }, h('span', { key: 't' }, '页面背景'))
        case 'accent':
          return h('div', { className: 'dlg-mini-accent' },
            h('button', { key: 'b', type: 'button', className: 'dlg-mini-btn' }, '主按钮'),
            h('a', { key: 'a', href: '#', onClick: (e) => e.preventDefault() }, '链接'),
            h('span', { key: 'c', className: 'dlg-pv-chip' }, '标签'),
            h('span', { key: 's', className: 'dlg-mini-sw' }),
            h('span', { key: 't', className: 'dlg-mini-sel' }, '选中文字'))
        case 'silk':
          return h('div', { className: 'dlg-mini-silk' }, h('i', { key: 'a' }), h('i', { key: 'b' }), h('span', { key: 't' }, '任务完成时流过标题栏'))
        case 'motion': return h(MotionDemo)
        default: return null
      }
    }

    // ------------------------------------------------------------------ 主题包与备份
    function applyPack(id) {
      if (id !== 'custom' && !PACKS[id]) return
      const p = packOf(id)
      setPrefs({
        pack: id, custom: false, material: p.native ? 'glass' : (p.blur ? 'glass' : 'solid'),
        level: p.level, radius: p.radius, blur: p.blur, accent: 'pack',
        bg: 'pack', fontScope: 'content', fontMode: 'serif', serifFont: p.serifFont,
        weight: p.weight, leading: p.leading,
      })
    }

    function exportText() {
      const out = { ...store.prefs }
      if (store.bgImage) out.bgImage = store.bgImage
      return JSON.stringify(out, null, 2)
    }

    function importText(text) {
      let raw
      try { raw = JSON.parse(text) } catch { return '配置不是合法的 JSON' }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return '配置格式不对'
      if (typeof raw.bgImage === 'string' && raw.bgImage.startsWith('data:image/')) setBgImage(raw.bgImage)
      setPrefs(normalizePrefs(raw))
      return ''
    }

    /** 背景图先缩到 1920px 以内再转 JPEG，只存一份压缩版。 */
    function readImage(file) {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const limit = 1920
        const k = Math.min(1, limit / Math.max(img.width, img.height))
        const width = Math.max(1, Math.round(img.width * k))
        const height = Math.max(1, Math.round(img.height * k))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(img, 0, 0, width, height)
        let data = canvas.toDataURL('image/jpeg', 0.82)
        if (data.length > 1200000) data = canvas.toDataURL('image/jpeg', 0.6)
        URL.revokeObjectURL(url)
        setBgImage(data)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        store.status = '图片读取失败，请换一张试试'
        emit()
      }
      img.src = url
    }

    function pickImage() {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.onchange = () => {
        const file = input.files && input.files[0]
        if (!file) return
        store.bgName = file.name
        readImage(file)
      }
      input.click()
    }

    // ------------------------------------------------------------------ 设置面板
    const TABS = [
      ['theme', '主题'], ['look', '外观'], ['font', '字体'], ['model', '模型'], ['fx', '特效'],
    ]

    function SectionIcon({ className }) {
      return h('svg', { className, viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { key: 'a', d: 'M4 16c3-5 6-5 8-2s5 3 8-2' }),
        h('path', { key: 'b', d: 'M4 10c3-4 6-4 8-1.5S17 11 20 8', opacity: 0.7 }))
    }

    function SettingsPanel() {
      const { prefs, bgImage, status, winctlState } = useStore()
      const [tab, setTab] = React.useState('theme')
      const [text, setText] = React.useState('')
      const [catName, setCatName] = React.useState('')
      // 点一下立刻落地；只有拖滑块才合并到下一帧
      const own = (patch, live) => setPrefs({ ...patch, custom: true }, live)
      const accent = currentAccent()
      // 材质与玻璃强度合成一档：选「清透 / 标准 / 磨砂」就是玻璃的三档通透度
      const material = prefs.material === 'glass' ? prefs.level : prefs.material
      const setMaterial = (v) => (v === 'soft' || v === 'standard' || v === 'strong'
        ? own({ material: 'glass', level: v })
        : own({ material: v }))

      const themeTab = () => [
        h(Card, { key: 'pack', title: '主题包', desc: '一次换掉表面、背景、强调色、圆角与字体。每张卡片是实时的迷你样张：左边是浅色、右下角是深色。' },
          h('div', { className: 'dlg-tiles' }, PACK_ORDER.map((id) => {
            const p = packOf(id)
            const a = packAccent(p)
            return h('button', { key: id, type: 'button', className: 'dlg-tile' + (prefs.pack === id ? ' on' : ''), onClick: () => applyPack(id) },
              h('span', { className: 'dlg-thumb', style: { background: p.backdrop.light } },
                h('span', { key: 'side', className: 'side', style: { background: rgba(p.light.side, 0.94) } }),
                h('span', { key: 'bar', className: 'bar', style: { background: rgba(p.light.card, 0.96) } }),
                h('span', { key: 'dot', className: 'dot', style: { background: solid(a.light) } }),
                h('span', { key: 'dark', className: 'dark', style: { background: p.backdrop.dark } },
                  h('i', { style: { background: solid(a.dark) } }))),
              h('span', { className: 'tx' },
                h('div', { key: 'n', className: 'n' }, p.name),
                h('div', { key: 'd', className: 'd' }, p.desc)))
          })),
          h(Field, { key: 'custom', label: '自定义颜色主题包', desc: '选一个颜色生成整套表面、背景与强调色；太浅或太暗会自动校正到可读区间。' },
            h(ColorPicker, { key: 'c', value: prefs.accentColor, onChange: (v) => own({ accentColor: v, pack: 'custom' }) }))),
        h(Card, { key: 'color', title: '颜色', desc: '强调色决定按钮、链接、开关与聚焦环；我的气泡可以单独换色。' },
          h(Field, { label: '强调色', desc: '按钮、链接、开关、选中高亮与聚焦环都跟着它走；「跟随主题包」用主题包自带的那一套。', show: h(Show, { kind: 'accent' }) },
            h('button', { key: 'f', type: 'button', className: 'dlg-seg-btn' + (prefs.accent === 'pack' ? ' on' : ''), onClick: () => own({ accent: 'pack' }) }, '跟随主题包'),
            h(Swatches, { key: 's', value: prefs.accent, onChange: (id) => own({ accent: id }) }),
            h(ColorPicker, { key: 'c', value: prefs.accentColor, title: '自定义主色', onChange: (v) => own({ accent: 'custom', accentColor: v }) })),
          h(Field, { key: 'bubble', label: '我的气泡色', desc: '只改我发出的消息气泡；「跟随主色」就回到强调色的浅底。', show: h(Show, { kind: 'bubble' }) },
            h(ColorPicker, { key: 'c', value: prefs.bubbleColor, fallback: solid(accent.light), onChange: (v) => own({ bubbleColor: v }) }),
            h('button', { key: 'r', type: 'button', className: 'dlg-btn', onClick: () => own({ bubbleColor: '' }) }, '跟随主色'))),
        h(Card, { key: 'bg', title: '背景', desc: '页面最底下那一层：主题包渐变、纯色或本地图片，可再叠主色光晕。' },
          h(Field, { label: '背景', desc: '主题包渐变 / 纯色 / 本地图片；下面这块就是当前页面背景的真实样子。', show: h(Show, { kind: 'bg' }) },
            h(Seg, { key: 'seg', options: [['pack', '主题包渐变'], ['solid', '纯色'], ['image', '图片']], value: prefs.bg, onChange: (v) => own({ bg: v }) }),
            prefs.bg === 'solid' ? h('span', { key: 'l', className: 'dlg-tip' }, '浅色') : null,
            prefs.bg === 'solid' ? h(ColorPicker, { key: 'cl', value: prefs.bgLight, fallback: '#EEF2F9', onChange: (v) => own({ bgLight: v }) }) : null,
            prefs.bg === 'solid' ? h('span', { key: 'd', className: 'dlg-tip' }, '深色') : null,
            prefs.bg === 'solid' ? h(ColorPicker, { key: 'cd', value: prefs.bgDark, fallback: '#0E1016', onChange: (v) => own({ bgDark: v }) }) : null,
            prefs.bg === 'image' ? h(FileChip, { key: 'file', name: bgImage ? (store.bgName || '背景图') : '', onPick: () => pickImage(), onClear: () => { store.bgName = ''; setBgImage('') } }) : null),
          prefs.bg === 'image' ? h(Field, { key: 'fit', label: '图片适配', desc: '填满会裁掉边缘；完整会留边；平铺会重复铺满。' },
            h(Seg, { options: [['cover', '填满'], ['contain', '完整'], ['tile', '平铺']], value: prefs.bgFit, onChange: (v) => own({ bgFit: v }) })) : null,
          prefs.bg === 'image' ? h(Field, { key: 'op', label: '图片不透明度', desc: '调低让图片退到后面，文字更清楚。' },
            h(Slider, { min: 0, max: 100, step: 1, value: prefs.bgOpacity, onChange: (v) => own({ bgOpacity: v }, true), format: (v) => v + '%' })) : null,
          h(Field, { key: 'glow', label: '背景光晕', desc: '主题包渐变上再叠一层主色光晕：没有 / 柔和 / 明显；效果见上方背景样张与顶部综合预览。' },
            h(Seg, { options: [[0, '没有'], [1, '柔和'], [2, '明显']], value: prefs.glow, onChange: (v) => own({ glow: v }) })),
          h(Field, { key: 'guard', label: '文字清晰保护', desc: '自定义背景下自动加一层轻遮罩并抬高不透明度，再花的壁纸也看得清字。' },
            h(Switch, { checked: prefs.guard, onChange: (v) => own({ guard: v }), label: '文字清晰保护' }))),
      ]

      const surfaceTab = () => [
        h(Card, { key: 'mat', title: '材质', desc: '所有浮起表面（卡片、输入框、浮层）用同一套材质。' },
          h(Field, { label: '材质', desc: '清透 / 标准 / 磨砂是玻璃的三档通透度；实心纸面不透明；浮雕加内高光与投影；纯平去掉阴影。', show: h(Show, { kind: 'surface' }) },
            h(Seg, { options: [['strong', '清透'], ['standard', '标准'], ['soft', '磨砂'], ['solid', '实心纸面'], ['emboss', '浮雕卡片'], ['paper', '纯平']], value: material, onChange: setMaterial })),
          h(Field, { key: 'line', label: '描边', desc: '浮起表面的边缘：无 / 细线 / 柔光 / 主色；效果见上方材质样张。' },
            h(Seg, { options: [['none', '无'], ['hairline', '细线'], ['glow', '柔光'], ['accent', '主色']], value: prefs.line, onChange: (v) => own({ line: v }) })),
          h(Field, { key: 'blur', label: '浮层与输入卡真模糊', desc: '菜单、遮罩与输入卡后面的内容做真模糊；关掉能省一些显卡开销。' },
            h(Switch, { checked: prefs.blur, onChange: (v) => own({ blur: v }), label: '真模糊' }))),
        h(Card, { key: 'shape', title: '形状与间距', desc: '圆角与疏密一起决定界面的松紧观感。' },
          h(Field, { label: '圆角', desc: '从硬朗到圆润整套换掉；「宿主默认」不动宿主的圆角。效果见上方材质样张与顶部综合预览。' },
            h(Seg, { options: [['hard', '硬朗'], ['sm', '倒圆'], ['md', '标准'], ['lg', '圆润'], ['host', '宿主默认']], value: prefs.radius, onChange: (v) => own({ radius: v }) })),
          h(Field, { key: 'density', label: '疏密', desc: '气泡内边距与对话流间距一起变：紧凑 / 标准 / 宽松。', show: h(Show, { kind: 'density' }) },
            h(Seg, { options: [['compact', '紧凑'], ['normal', '标准'], ['relaxed', '宽松']], value: prefs.density, onChange: (v) => own({ density: v }) }))),
      ]

      const fontTab = () => h(Card, { title: '字体', desc: '聊天正文与标题换字体；按钮、徽标等小字界面保持无衬线。每一项下面的样张就是当前设置的真实效果。' },
        h(Field, { label: '生效范围', desc: '「全界面」连 DSH 外观里的正文字体一起改；「关闭」不写任何字体设置。', show: h(Show, { kind: 'scope' }) },
          h(Seg, { options: [['content', '正文+标题'], ['all', '全界面'], ['off', '关闭']], value: prefs.fontScope, onChange: (v) => own({ fontScope: v }) })),
        prefs.fontScope !== 'off' ? h(Field, { key: 'mode', label: '正文字体', desc: '系统 / 衬线 / 等宽 / 自定义；衬线再选一款，自定义可上传或填本机字体名。', show: h(Show, { kind: 'font' }) },
          h(Seg, { key: 'm', options: [['system', '系统'], ['serif', '衬线'], ['mono', '等宽'], ['custom', '自定义']], value: prefs.fontMode, onChange: (v) => own({ fontMode: v }) }),
          prefs.fontMode === 'serif' ? h(Seg, { key: 's', options: [['noto', '思源宋体'], ['cambria', 'Cambria'], ['song', '宋体系']], value: prefs.serifFont, onChange: (v) => own({ serifFont: v }) }) : null,
          prefs.fontMode === 'custom' ? h('input', { key: 'names', className: 'dlg-input', value: prefs.fontCustom, placeholder: '字体名，逗号分隔', onChange: (e) => own({ fontCustom: e.target.value }) }) : null,
          prefs.fontMode === 'custom' ? h(FileChip, { key: 'file', name: prefs.fontFile, onPick: pickFontFile, onClear: () => { void clearFontFile() } }) : null) : null,
        prefs.fontScope !== 'off' ? h(Field, { key: 'w', label: '字重', desc: '正文、强调、标题、表格与小字各取一档。', show: h(Show, { kind: 'weight' }) },
          h(Seg, { options: [['light', '细'], ['normal', '标准'], ['deep', '加深'], ['heavy', '极深']], value: prefs.weight, onChange: (v) => own({ weight: v }) })) : null,
        prefs.fontScope !== 'off' ? h(Field, { key: 'sc', label: '字号倍率', desc: '在宿主字号基础上整体放大或缩小（80%–140%）。', show: h(Show, { kind: 'size' }) },
          h(Slider, { min: 80, max: 140, step: 5, value: prefs.scale, onChange: (v) => own({ scale: v }, true), format: (v) => v + '%' })) : null,
        prefs.fontScope !== 'off' ? h(Field, { key: 'ld', label: '行高', desc: '行距跟着字号一起变。', show: h(Show, { kind: 'leading' }) },
          h(Seg, { options: [['tight', '紧凑'], ['normal', '标准'], ['loose', '舒展']], value: prefs.leading, onChange: (v) => own({ leading: v }) })) : null,
        h(Field, { key: 'typo', label: '排版细节', desc: '「精致」让链接、行内代码、引用块与表格跟随主色。', show: h(Show, { kind: 'typo' }) },
          h(Seg, { options: [['default', '默认'], ['refined', '精致']], value: prefs.typo, onChange: (v) => own({ typo: v }) })))

      const uiTab = () => [
        h(Card, { key: 'layout', title: '布局', desc: '只改宿主外框与侧栏列的内外边距、圆角与投影，不动 DOM 结构，也不抢别的界面插件自己的样式。' },
          h(Field, { label: '侧栏', desc: '浮岛把侧栏收成一张带圆角与投影的卡片，详情栏贴齐窗口、只收圆左上角，两边同高；侧栏内容与卡片同宽，选中高亮和右缘按钮不会被裁掉；宽表不再破出正文列。', show: h(Show, { kind: 'layout' }) },
            h(Seg, { options: [['default', '原生平铺'], ['island', '浮岛']], value: prefs.sidebar, onChange: (v) => own({ sidebar: v }) })),
          h(Field, { key: 'winctl', label: '窗口按钮', desc: '接管右上角最小化 / 最大化 / 关闭的图标颜色（跟随主色）；打开「鼠标移入才显示」后平时隐藏，指针移到右上角才显现。', show: h(Show, { kind: 'winctl' }) },
            h(Switch, { checked: prefs.winctlHover, onChange: (v) => own({ winctlHover: v }), label: '鼠标移入才显示' }),
            h('div', { key: 'note', className: 'dlg-tip', style: { flexBasis: '100%', marginTop: 2 } }, WINCTL_NOTE[winctlState] || '')),
          h(Field, { key: 'scrollbar', label: '滚动条', desc: '对话区与侧栏的滚动条：默认 / 细胶囊 / 隐藏。', show: h(Show, { kind: 'scrollbar' }) },
            h(Seg, { options: [['default', '默认'], ['thin', '细胶囊'], ['hidden', '隐藏']], value: prefs.scrollbar, onChange: (v) => own({ scrollbar: v }) }))),
        h(Card, { key: 'chat', title: '对话', desc: '会话界面里的每一块都能单独换样式；样张与真实界面共用同一套规则。' },
          h(Field, { label: '顶栏', desc: '会话标题那一行的底：玻璃 / 透明无框 / 细线框 / 柔和实底。', show: h(Show, { kind: 'header' }) },
            h(Seg, { options: [['glass', '玻璃'], ['clear', '透明无框'], ['hairline', '细线框'], ['solid', '柔和实底']], value: prefs.header, onChange: (v) => own({ header: v }) })),
          h(Field, { key: 'input', label: '输入框', desc: '输入卡的表面：玻璃 / 实心纸面 / 线框；聚焦时有主色细环与柔光，并沿边框走一道主色流光。', show: h(Show, { kind: 'input' }) },
            h(Seg, { options: [['glass', '玻璃'], ['solid', '实心纸面'], ['outline', '线框']], value: prefs.inputStyle, onChange: (v) => own({ inputStyle: v }) })),
          h(Field, { key: 'send', label: '发送键', desc: '七种款式；点击反馈默认是图标缩小成一个主色勾号，悬停与空闲都不缩放。点一下样张里的发送键就能看到当前效果。', show: h(Show, { kind: 'send' }) },
            h(Seg, { key: 'style', options: [['round', '主色'], ['ink', '深墨反白'], ['gradient', '柔和渐变'], ['outline', '线框'], ['soft', '柔光'], ['pill', '胶囊'], ['glow', '流光']], value: prefs.send, onChange: (v) => own({ send: v }) }),
            h('span', { key: 'lbl', className: 'dlg-tip' }, '点击反馈'),
            h(Seg, { key: 'fx', options: [['none', '无'], ['check', '勾号'], ['ripple', '涟漪'], ['pop', '回弹'], ['spin', '旋转'], ['flash', '闪白']], value: prefs.sendFx, onChange: (v) => own({ sendFx: v }) })),
          h(Field, { key: 'bubble', label: '我的消息', desc: '软气泡 / 细框 / 主色疏底 / 透新渐变。', show: h(Show, { kind: 'bubble' }) },
            h(Seg, { options: [['soft', '软气泡'], ['outline', '细框'], ['solid', '主色疏底'], ['gradient', '透新渐变']], value: prefs.bubble, onChange: (v) => own({ bubble: v }) })),
          h(Field, { key: 'rail', label: '我的消息右侧竖线', desc: '在气泡右缘加一道主色竖线；效果见上方我的消息样张。' },
            h(Switch, { checked: prefs.bubbleRail, onChange: (v) => own({ bubbleRail: v }), label: '右侧竖线' })),
          h(Field, { key: 'reply', label: '助手回复', desc: '直接排版 / 卡片 / 毛玻璃卡 / 左侧引线。', show: h(Show, { kind: 'reply' }) },
            h(Seg, { options: [['plain', '直接排版'], ['card', '卡片'], ['glass', '毛玻璃卡'], ['quote', '左侧引线']], value: prefs.reply, onChange: (v) => own({ reply: v }) })),
          h(Field, { key: 'code', label: '代码块', desc: '跟随主题 / 深色 / 线框 / 卡片。', show: h(Show, { kind: 'code' }) },
            h(Seg, { options: [['theme', '跟随主题'], ['dark', '深色'], ['outline', '线框'], ['card', '卡片']], value: prefs.codeStyle, onChange: (v) => own({ codeStyle: v }) }))),
        h(Card, { key: 'hero', title: '新对话页', desc: '打开新会话时那一屏的排布：标题与输入卡的摆放位置。' },
          h(Field, { label: '版式', desc: '居中 / 靠左 / 紧凑（标题与输入卡都收窄）。', show: h(Show, { kind: 'hero' }) },
            h(Seg, { options: [['center', '居中'], ['left', '靠左'], ['compact', '紧凑']], value: prefs.heroLayout, onChange: (v) => own({ heroLayout: v }) }))),
      ]

      const fxTab = () => [
        h(Card, { key: 'fx', title: '特效', desc: '任务完成流光、动效与性能模式；系统开启「减少动态效果」时整层不写。' },
          h(Field, { label: '任务完成后标题栏丝绸流光', desc: '聊天区从「运行中」回到「空闲」的那一刻，标题栏流过约 3 秒的丝绸光带；系统开启「减少动态效果」时只做淡入淡出。', show: h(Show, { kind: 'silk' }) },
            h(Switch, { checked: prefs.silk, onChange: (v) => own({ silk: v }), label: '丝绸流光' })),
          h(Field, { key: 'motion', label: '动效与过渡', desc: '浮岛缓动、输入卡聚焦环、按钮按下、新对话页与新消息入场。往上翻或整批加载不触发，滚动不会重播。', show: h(Show, { kind: 'motion' }) },
            h(Switch, { checked: prefs.motion, onChange: (v) => own({ motion: v }), label: '动效与过渡' })),
          h(Field, { key: 'perf', label: '性能模式', desc: '关闭模糊与渐变背景、关掉动效；机器吃力时打开。' },
            h(Switch, { checked: prefs.perf, onChange: (v) => own({ perf: v }), label: '性能模式' }))),
        h(Card, { key: 'backup', title: '备份与迁移', desc: '把当前配置导出成 JSON，换设备或备份时再导入。' },
          h('div', { key: 'row', className: 'dlg-field' },
            h('div', { key: 'v', className: 'v' },
              h('button', { key: 'gen', type: 'button', className: 'dlg-btn', onClick: () => { setText(exportText()); store.status = '已生成配置，复制下方文本即可'; emit() } }, '生成配置'),
              h('button', { key: 'imp', type: 'button', className: 'dlg-btn', onClick: () => { store.status = importText(text); setText(''); emit() } }, '导入配置'))),
          h('textarea', { key: 'area', className: 'dlg-area', value: text, placeholder: '点「生成配置」得到 JSON；粘贴别人的配置后点「导入配置」', onChange: (e) => setText(e.target.value) })),
      ]

      const runAi = () => {
        if (aiDims.status === 'running') return
        aiDims.status = 'running'
        aiDims.message = '正在用宿主自己的模型查询…'
        emit()
        queryDimsWithAi().then((res) => {
          aiDims.status = 'done'
          aiDims.message = res.message
          emit()
        }).catch((error) => {
          aiDims.status = 'error'
          aiDims.message = error instanceof Error ? error.message : String(error)
          emit()
        })
      }

      const clearAi = () => {
        aiDims.rows = {}
        saveAiDims()
        aiDims.status = 'idle'
        aiDims.message = '已清空 AI 补全的维度'
        for (const fn of [...models.listeners]) fn()
        emit()
      }

      const modelTab = () => [
        h(Card, { key: 'menu', title: '模型菜单', desc: '把输入卡里的模型键换成一个带筛选的菜单：分类与排序收成标题旁边的两个子菜单，思考强度是一条可拖动的滑块，列表里直接看消耗速率，鼠标移到模型上自动展开多维图。选择仍然走宿主自己的目录，关掉这一项就回到宿主原生菜单。' },
          h(Field, { label: '自定义模型菜单', desc: '开启后点模型键不再弹宿主的小菜单，而是打开这个面板；下面是它的样子（数据是示例）。' },
            h(Switch, { checked: prefs.modelMenu, onChange: (v) => own({ modelMenu: v }), label: '自定义模型菜单' })),
          h('div', { key: 'prev', className: 'dlg-mm-prevwrap' }, h(ModelPreview)),
          h(Field, { key: 'sort', label: '默认排序', desc: '打开菜单时的排序，面板里也能随时换（在标题旁点「排序」）。实测速率、累计消耗与最近使用来自本机账本，没用过的模型排在后面。' },
            h(Seg, { options: SORTS, value: prefs.modelSort, onChange: (v) => own({ modelSort: v }) })),
          h(Field, { key: 'cats', label: '自定义分类', desc: '在菜单里点模型右侧的「分类」就能归类；这里可以先建好分类。分类只存在本机。' },
            h('input', { key: 'n', className: 'dlg-input', value: catName, maxLength: 24, placeholder: '新分类名', onChange: (e) => setCatName(e.target.value) }),
            h('button', { key: 'a', type: 'button', className: 'dlg-btn', onClick: () => { if (addCat(catName)) setCatName('') } }, '添加分类'),
            ...store.cats.list.map((c) => h('span', { key: c.id, className: 'dlg-tip' },
              h('span', { key: 'n' }, c.name),
              h('button', { key: 'x', type: 'button', className: 'dlg-btn', onClick: () => removeCat(c.id) }, '删除'))))),
        h(Card, { key: 'usage', title: '用量可视化', desc: '在输入卡下方加一条当前模型的实时用量：上下文占用、token 分桶、实测速度与缓存命中；鼠标移上去浮出明细窗，移开就收，点一下则钉住常驻、点其他地方才收起。' },
          h(Field, { label: '当前模型用量实时统计', desc: '读数来自宿主自己的用量投影；消耗速率按增量记到当前模型头上，所以换模型后账本不会串。' },
            h(Switch, { checked: prefs.usageViz, onChange: (v) => own({ usageViz: v }), label: '用量可视化' })),
          h('div', { key: 'prev', className: 'dlg-mm-prevwrap' }, h(UsagePreview))),
        h(Card, { key: 'ai', title: '维度 AI 查询', desc: '宿主没配置的维度（上下文窗口 / 输出上限 / 输入模态）可以用 AI 查一次，结果存在本机；补全过的模型在菜单里会带 AI 标记。' },
          h(Field, { label: 'AI 一键更新', desc: '把缺维度的模型列成一批，用宿主自己的模型在一条临时会话里问一次。宿主接口没有删除会话的入口，会话列表里会留下一条临时会话，可以手动删除。' },
            h('button', { key: 'run', type: 'button', className: 'dlg-btn', onClick: runAi }, aiDims.status === 'running' ? '正在查询…' : 'AI 一键更新'),
            h('button', { key: 'clear', type: 'button', className: 'dlg-btn', onClick: clearAi }, '清空 AI 数据'),
            h('span', { key: 'msg', className: 'dlg-tip' }, aiDims.message || `已补全 ${Object.keys(aiDims.rows).length} 个模型`))),
      ]

      const body = tab === 'theme' ? themeTab()
        : tab === 'look' ? [...surfaceTab(), ...uiTab()]
          : tab === 'font' ? fontTab()
            : tab === 'model' ? modelTab()
              : fxTab()

      return h('div', { className: 'dlg-set' + (prefs.motion ? ' dlg-motion' : '') },
        h('div', { key: 'main', className: 'dlg-main' },
          h('div', { key: 'head', className: 'dlg-head' },
            h('span', { key: 't', className: 't' }, PLUGIN_NAME),
            h('span', { key: 'b', className: 'dlg-badge' }, prefs.custom ? '已自定义' : currentPack().name),
            h('span', { key: 'sp', className: 'sp' }),
            h('button', { key: 'r1', type: 'button', className: 'dlg-btn', onClick: () => applyPack(prefs.pack) }, '还原主题包'),
            h('button', { key: 'r2', type: 'button', className: 'dlg-btn', onClick: () => setPrefs({ ...DEFAULT_PREFS, glass: prefs.glass }) }, '恢复默认')),
          h(Card, { key: 'scene', title: '综合预览', desc: '主题、外观、字体、特效四个分栏里的任何一项改动，都会立刻反映在这幅迷你界面里；它与下方分栏的选项互不干扰。' },
            h(Scene, null)),
          h(Field, { key: 'on', label: '外观总开关', desc: '关掉后只保留字体设置，配置仍然保留；随时可以再打开。' },
            h(Switch, { checked: prefs.glass, onChange: (v) => setPrefs({ glass: v }), label: '外观总开关' })),
          !prefs.glass ? h('div', { key: 'off', className: 'dlg-tip' }, '外观已关闭：只保留字体设置，配置仍然保留。') : null,
          h('div', { key: 'tabs', className: 'dlg-tabs' }, TABS.map(([id, name]) => h('div', {
            key: id, className: 'dlg-tab' + (tab === id ? ' on' : ''), onClick: () => setTab(id),
          }, name))),
          ...kids(body),
          h(AboutCard, { key: 'about' }),
          status ? h('div', { key: 'st', className: 'dlg-status' }, status) : null))
    }

    // ------------------------------------------------------------------ 挂载
    function apply(ctx) {
      const watch = createBodyWatch()
      const silk = createSilk(watch)
      const winctl = createWinCtl(watch)
      const sendMark = createSendMark(watch)
      const sendAck = createSendAck()
      const wco = createWco()
      const motion = createMotion(watch)
      const modelMenu = createModelMenu()
      models.ctx = ctx
      let disposeTheme = null
      let disposeScheme = null
      let fontTheme = null
      let fontPrev = null
      let fontWritten = ''
      let lastCss = ''
      let lastTokens = ''
      let ladderCache = null
      let pending = 0
      let disposed = false

      const calm = () => store.prefs.perf
        || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches)

      // 宿主的 markdown 字阶不会变，探测一次就够（探测本身要强制样式计算）。
      const ladder = () => {
        if (ladderCache) return ladderCache
        const info = ladderInfo()
        if (info.ok) ladderCache = info
        return info
      }

      // 两层样式：静态层（设置面板 / 模型菜单 / 用量条 / 流光）写一次就不动，
      // 动态层（页面背景 + 组件样式）只在偏好变了才重写——改设置时浏览器只需重新解析这一小张表。
      // 文本没变就不动 <style>；变了只换文本、不换节点（换节点会让整页重新计算样式）。
      let styleEl = null
      let dynEl = null
      let lastFixed = ''
      const writeStyle = () => {
        const fixed = fixedText()
        const text = styleText(calm())
        if (styleEl && dynEl && fixed === lastFixed && text === lastCss) return
        // 动态层在前、静态层在后：与原先写在一张表里的先后一致，层叠结果不变
        if (!dynEl) {
          dynEl = document.createElement('style')
          dynEl.setAttribute('data-dlg', 'style-dyn')
          document.head.appendChild(dynEl)
        }
        if (text !== lastCss) { lastCss = text; dynEl.textContent = text }
        if (!styleEl) {
          styleEl = document.createElement('style')
          styleEl.setAttribute('data-dlg', 'style')
          document.head.appendChild(styleEl)
        }
        if (fixed !== lastFixed) { lastFixed = fixed; styleEl.textContent = fixed }
      }

      // 令牌没变就不重写令牌层（每次重写都会让宿主在 body 上重设上百个变量）。
      const writeTheme = () => {
        const prefs = store.prefs
        const surface = prefs.glass && !currentPack().native
        const fonts = prefs.fontScope !== 'off' && fontStack() !== ''
        const tokens = {}
        if (surface) Object.assign(tokens, glassTokens(calm()), accentTokens())
        if (surface && prefs.typo === 'refined') Object.assign(tokens, typoTokens())
        if (fonts) Object.assign(tokens, fontTokens(ladder()))
        const key = JSON.stringify(tokens)
        if (key !== lastTokens) {
          lastTokens = key
          if (disposeTheme) { disposeTheme(); disposeTheme = null }
          if (Object.keys(tokens).length > 0) {
            disposeTheme = ctx.inject(['theme'], (scope) => {
              const off = scope.theme.overrideTokens('dsh-liquid-glass', tokens)
              return () => off()
            })
          }
        }
        syncHostFont()
      }

      // 「全界面」要写宿主的字体设置（会持久化到 DSH 配置），所以只在值变化时写一次，卸载时还原原值。
      const syncHostFont = () => {
        if (!fontTheme) return
        const want = store.prefs.fontScope === 'all' ? fontStack() : ''
        if (want === fontWritten) return
        try {
          if (want !== '') {
            if (fontPrev === null) fontPrev = fontTheme.getTheme().fontFamilies.text
            fontTheme.setFontFamily('text', want)
          } else if (fontPrev !== null) {
            fontTheme.setFontFamily('text', fontPrev)
            fontPrev = null
          }
          fontWritten = want
        } catch { /* 主题服务不可用时跳过 */ }
      }

      const flush = () => {
        if (disposed) return
        // 系统覆盖层先同步：接管生效后，页面里那套「找窗口按钮」的扫描就不必再跑
        wco.sync()
        winctl.sync()
        sendMark.sync()
        sendAck.sync()
        modelMenu.sync()
        writeStyle()
        writeTheme()
        silk.sync()
        motion.sync()
      }
      refreshStyle = writeStyle

      // 点一下立刻落地（样式与令牌当场写完，预览同一帧就变）；只有连续拖滑块才合并到下一帧。
      applyAll = (live) => {
        if (disposed) return
        if (pending) {
          if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(pending)
          pending = 0
        }
        if (!live) { flush(); return }
        const run = () => { pending = 0; flush() }
        pending = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : setTimeout(run, 0)
      }

      // 主题明暗只用于预览与流光配色；外观偏好本身仍由宿主主题服务持有。
      disposeScheme = ctx.inject(['theme'], (scope) => {
        fontTheme = scope.theme
        const read = (snapshot) => {
          store.scheme = snapshot.active.colorScheme
          emit()
        }
        read(scope.theme.getTheme())
        scope.on('theme/change', read)
        return () => {}
      })

      flush()
      void loadStoredFont()

      const disposeIcon = ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon', id: 'dsh-liquid-glass',
      }, SectionIcon))
      const disposePanel = ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section', id: 'dsh-liquid-glass', order: 60, label: PLUGIN_NAME,
      }, SettingsPanel))
      // 输入卡下方的用量条：挂在宿主自己的 dock 槽里，拿它的用量投影
      const disposeDock = ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock', id: 'dlg-usage', order: 10,
      }, UsageDock))

      ctx.effect(() => () => {
        disposed = true
        applyAll = () => {}
        refreshStyle = () => {}
        // 先还原宿主字体设置，再断开主题服务。
        if (fontPrev !== null && fontTheme) {
          try { fontTheme.setFontFamily('text', fontPrev) } catch { /* 主题服务已卸载 */ }
        }
        fontPrev = null
        fontWritten = ''
        if (styleEl) { styleEl.remove(); styleEl = null }
        if (dynEl) { dynEl.remove(); dynEl = null }
        if (disposeTheme) disposeTheme()
        if (disposeScheme) disposeScheme()
        if (disposeIcon) disposeIcon()
        if (disposePanel) disposePanel()
        if (disposeDock) disposeDock()
        modelMenu.dispose()
        silk.dispose()
        winctl.dispose()
        sendMark.dispose()
        sendAck.dispose()
        wco.dispose()
        motion.dispose()
        if (fontFace && typeof document !== 'undefined' && document.fonts) document.fonts.delete(fontFace)
        fontFace = null
      }, 'dsh-liquid-glass: teardown')
    }

    return { inject: ['slots'], apply }
  },
})
