// ---------------------------------------------------------------------------
// dsh-liquid-glass · 浏览器半边（墨面：玻璃表面 + 衬线正文）
// ---------------------------------------------------------------------------
//
// 实现原则：
//   1. 只用官方主题服务：ctx.theme.overrideTokens() 覆盖 --dsw-* 令牌，
//      ctx.theme.setFontFamily() 写官方字体设置。不替换任何宿主 UI 所有者，
//      不写宿主样式表，不改宿主 DOM 结构。
//   2. 文字颜色令牌一律不动，只改表面、描边与强调色，保证易读性。
//   3. 真模糊（backdrop-filter）只落在宿主已有的浮层令牌上，消息滚动容器
//      不加任何滤镜，长会话不掉帧。
//   4. 零常驻开销：无定时器、无 MutationObserver；只在偏好变化时重算一次令牌。
//   5. 所有自有样式走 .dlg- 前缀，卸载插件即完全还原。

window.__ModuleLoader__.load({
  id: 'dsh-liquid-glass',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PLUGIN_NAME = '墨面'

    // ------------------------------------------------------------------ 偏好
    const PREF_KEY = 'dlg:prefs'
    const BG_KEY = 'dlg:bg-image'

    const DEFAULT_PREFS = {
      pack: 'mist',        // 主题包 id
      custom: false,       // 是否在主题包基础上改过单项
      glass: true,         // 外观总开关
      level: 'standard',   // 轻 | 标准 | 强
      radius: 'md',        // 宿主默认 | 小 | 中 | 大
      blur: true,          // 浮层真模糊
      accent: 'pack',      // 强调色：跟随主题包 | 具体色 id
      bg: 'pack',          // 背景：主题包渐变 | 纯色 | 图片
      bgLight: '#EEF2F9',
      bgDark: '#0E1016',
      bgFit: 'cover',      // 填满 | 完整
      guard: true,         // 自定义背景下自动保证文字清晰
      serif: 'content',    // 正文+标题 | 全界面 | 关闭
      font: 'noto',        // noto | cambria | song | custom
      fontCustom: '',      // 自定义字体列表（逗号分隔）
      customColor: '#4A78D6', // 「自定义颜色」主题包所用的颜色
      weight: 'deep',      // 细 | 标准 | 加深 | 极深
      scale: 100,          // 字号倍率（百分比）
      leading: 'normal',   // 紧凑 | 标准 | 舒展
      perf: false,         // 性能模式
    }

    const store = { prefs: { ...DEFAULT_PREFS }, bgImage: '', status: '' }
    try {
      const raw = JSON.parse(localStorage.getItem(PREF_KEY) || '{}')
      if (raw && typeof raw === 'object') store.prefs = { ...DEFAULT_PREFS, ...raw }
    } catch { /* 存储不可用时用默认值 */ }
    try { store.bgImage = localStorage.getItem(BG_KEY) || '' } catch { /* 忽略 */ }

    const listeners = new Set()
    let applyAll = () => {}

    const emit = () => { for (const fn of [...listeners]) fn() }

    function savePrefs() {
      try { localStorage.setItem(PREF_KEY, JSON.stringify(store.prefs)) } catch { /* 忽略 */ }
    }

    function setPrefs(patch) {
      store.prefs = { ...store.prefs, ...patch }
      savePrefs()
      applyAll()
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

    function serifStack() {
      const prefs = store.prefs
      if (prefs.font === 'custom') {
        const custom = normalizeFamily(prefs.fontCustom)
        if (custom !== '') return custom + ', ' + FONT_PRESETS.noto
      }
      return FONT_PRESETS[prefs.font] || FONT_PRESETS.noto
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

    function serifTokens(scaleOk) {
      const prefs = store.prefs
      const stack = serifStack()
      const weights = WEIGHTS[prefs.weight] || WEIGHTS.deep
      const raw = Number(prefs.scale)
      const scale = scaleOk ? Math.min(140, Math.max(80, Number.isFinite(raw) ? raw : 100)) / 100 : 1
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
        level: 'standard', radius: 'md', blur: true, accent: 'blue', font: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [250, 251, 254], layer: [255, 255, 255], side: [244, 246, 251], input: [255, 255, 255], card: [255, 255, 255], overlay: [252, 253, 255], menu: [253, 254, 255], code: [248, 250, 253], float: [40, 42, 48] },
        dark: { base: [20, 22, 28], layer: [30, 32, 40], side: [14, 16, 22], input: [28, 30, 38], card: [34, 36, 44], overlay: [38, 40, 48], menu: [40, 42, 50], code: [18, 20, 26], float: [30, 32, 40] },
        backdrop: {
          light: 'radial-gradient(1200px 800px at 12% -10%, #CFE0FF 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, #E4D9FF 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #FFE6D8 0%, transparent 60%), #EEF2F9',
          dark: 'radial-gradient(1200px 800px at 12% -10%, rgba(58, 92, 176, 0.42) 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, rgba(96, 70, 168, 0.38) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(150, 84, 60, 0.28) 0%, transparent 60%), #0E1016',
        },
      },
      paper: {
        name: '纸墨书卷', desc: '宣纸底色、朱砂点缀，更不透明更耐读',
        level: 'soft', radius: 'sm', blur: false, accent: 'cinnabar', font: 'song', weight: 'normal', leading: 'normal',
        light: { base: [252, 250, 245], layer: [255, 253, 248], side: [247, 244, 237], input: [255, 254, 250], card: [255, 254, 251], overlay: [253, 251, 246], menu: [254, 252, 247], code: [246, 243, 236], float: [52, 44, 38] },
        dark: { base: [26, 24, 21], layer: [34, 31, 27], side: [20, 18, 16], input: [32, 29, 25], card: [38, 35, 30], overlay: [42, 38, 33], menu: [44, 40, 35], code: [22, 20, 18], float: [36, 32, 28] },
        backdrop: {
          light: 'radial-gradient(1100px 700px at 10% -10%, #F3E3C8 0%, transparent 60%), radial-gradient(900px 650px at 90% 0%, #F0D9CF 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E7E0CF 0%, transparent 60%), #F6F1E7',
          dark: 'radial-gradient(1100px 700px at 10% -10%, rgba(150, 110, 60, 0.28) 0%, transparent 60%), radial-gradient(900px 650px at 90% 0%, rgba(120, 60, 50, 0.22) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(90, 80, 60, 0.2) 0%, transparent 60%), #12100E',
        },
      },
      celadon: {
        name: '竹韵青瓷', desc: '青瓷釉色与竹影，安静清爽',
        level: 'standard', radius: 'md', blur: true, accent: 'teal', font: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [248, 251, 249], layer: [255, 255, 255], side: [241, 246, 243], input: [255, 255, 255], card: [255, 255, 255], overlay: [251, 253, 252], menu: [252, 254, 253], code: [244, 248, 246], float: [34, 48, 44] },
        dark: { base: [17, 23, 21], layer: [26, 34, 31], side: [13, 18, 16], input: [24, 31, 28], card: [30, 38, 35], overlay: [34, 43, 39], menu: [36, 45, 41], code: [15, 20, 18], float: [26, 34, 31] },
        backdrop: {
          light: 'radial-gradient(1200px 800px at 12% -10%, #CFEBDD 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, #D8F0E4 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E6F2D6 0%, transparent 60%), #EDF5F0',
          dark: 'radial-gradient(1200px 800px at 12% -10%, rgba(40, 120, 96, 0.36) 0%, transparent 60%), radial-gradient(1000px 700px at 88% 0%, rgba(60, 110, 90, 0.3) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(90, 110, 60, 0.24) 0%, transparent 60%), #0C1110',
        },
      },
      sakura: {
        name: '落樱手账', desc: '樱粉柔光与手账质感，圆角更大',
        level: 'soft', radius: 'lg', blur: true, accent: 'rose', font: 'noto', weight: 'normal', leading: 'loose',
        light: { base: [253, 249, 251], layer: [255, 255, 255], side: [249, 242, 245], input: [255, 255, 255], card: [255, 255, 255], overlay: [254, 251, 252], menu: [254, 252, 253], code: [249, 244, 247], float: [58, 40, 48] },
        dark: { base: [26, 20, 24], layer: [35, 27, 32], side: [20, 15, 19], input: [32, 25, 30], card: [40, 31, 37], overlay: [44, 34, 40], menu: [46, 36, 42], code: [22, 17, 20], float: [36, 28, 33] },
        backdrop: {
          light: 'radial-gradient(1100px 750px at 10% -10%, #FFD9E6 0%, transparent 58%), radial-gradient(950px 700px at 90% 0%, #FFE6D9 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, #E9DCFF 0%, transparent 60%), #F8F1F4',
          dark: 'radial-gradient(1100px 750px at 10% -10%, rgba(170, 70, 110, 0.34) 0%, transparent 58%), radial-gradient(950px 700px at 90% 0%, rgba(160, 90, 60, 0.26) 0%, transparent 55%), radial-gradient(900px 700px at 50% 112%, rgba(100, 70, 160, 0.28) 0%, transparent 60%), #120E11',
        },
      },
      native: {
        name: '原生界面', desc: '不改表面与背景，只保留衬线字体', native: true,
        level: 'soft', radius: 'host', blur: false, accent: 'blue', font: 'noto', weight: 'deep', leading: 'normal',
        light: { base: [255, 255, 255], layer: [255, 255, 255], side: [249, 250, 251], input: [255, 255, 255], card: [255, 255, 255], overlay: [255, 255, 255], menu: [255, 255, 255], code: [245, 246, 247], float: [40, 42, 48] },
        dark: { base: [21, 21, 23], layer: [44, 44, 46], side: [21, 21, 23], input: [44, 44, 46], card: [44, 44, 46], overlay: [53, 54, 56], menu: [53, 54, 56], code: [27, 27, 28], float: [30, 32, 40] },
        backdrop: { light: '#FFFFFF', dark: '#151517' },
      },
    }

    const PACK_ORDER = ['native', 'mist', 'celadon', 'sakura', 'paper', 'custom']

    // ------------------------------------------------------------------ 自定义颜色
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
      const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
      return [(h / 6) * 360, s, l]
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

    let customCache = { key: '', pack: null }

    /** 用一个颜色生成整套外观：表面只取色相、亮度锁在安全区间，所以任何颜色都不会把文字对比度拉低。 */
    function customPack(hex) {
      const key = safeColor(hex, '#4A78D6')
      if (customCache.key === key) return customCache.pack
      const [h, s0, l0] = rgbToHsl(hexToRgb(key))
      const s = Math.min(0.62, Math.max(0.1, s0))
      const tint = (l, k = 1) => hslToRgb([h, s * k, l])
      const pack = {
        name: '自定义颜色', desc: '按所选颜色生成表面、背景与强调色',
        level: 'standard', radius: 'md', blur: true, accent: 'blue', font: 'noto', weight: 'deep', leading: 'normal',
        accentSpec: {
          name: '自定义',
          light: fitAccent(h, Math.min(0.75, s0), l0, [255, 255, 255], -1),
          dark: fitAccent(h, Math.min(0.75, s0), l0, [20, 22, 28], 1),
          tintLight: tint(0.93, 0.5),
          tintDark: tint(0.26, 0.45),
        },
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

    const packOf = (id) => (id === 'custom' ? customPack(store.prefs.customColor) : PACKS[id]) || PACKS.mist
    const currentPack = () => packOf(store.prefs.pack)
    const packAccent = (p) => p.accentSpec || ACCENTS[p.accent] || ACCENTS.blue
    const currentAccent = () => ACCENTS[store.prefs.accent] || packAccent(currentPack())

    // ------------------------------------------------------------------ 玻璃
    // 各档位的不透明度。代码块与深色浮层始终接近不透明，优先保易读性。
    const LEVEL_ALPHA = {
      soft: { base: 0.88, layer: 0.86, side: 0.82, input: 0.92, card: 0.88, overlay: 0.95, code: 0.97 },
      standard: { base: 0.76, layer: 0.7, side: 0.66, input: 0.84, card: 0.74, overlay: 0.92, code: 0.95 },
      strong: { base: 0.62, layer: 0.56, side: 0.52, input: 0.74, card: 0.6, overlay: 0.86, code: 0.93 },
    }

    const RADIUS = {
      host: null, // 保持宿主默认圆角
      sm: { '--dsw-radius-xs': '4px', '--dsw-radius-sm': '6px', '--dsw-radius-md': '10px', '--dsw-radius-lg': '14px', '--dsw-radius-xl': '18px', '--dsw-radius-panel': '24px' },
      md: { '--dsw-radius-xs': '6px', '--dsw-radius-sm': '10px', '--dsw-radius-md': '14px', '--dsw-radius-lg': '20px', '--dsw-radius-xl': '24px', '--dsw-radius-panel': '32px' },
      lg: { '--dsw-radius-xs': '8px', '--dsw-radius-sm': '12px', '--dsw-radius-md': '18px', '--dsw-radius-lg': '24px', '--dsw-radius-xl': '30px', '--dsw-radius-panel': '40px' },
    }

    const clamp255 = (n) => Math.min(255, Math.max(0, Math.round(n)))
    const shift = (rgb, n) => [clamp255(rgb[0] + n), clamp255(rgb[1] + n), clamp255(rgb[2] + n)]
    const rgba = (rgb, a) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`
    const solid = (rgb) => `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
    const safeColor = (value, fallback) => (/^#[0-9a-fA-F]{3,8}$/u.test(String(value || '')) ? String(value) : fallback)

    /** 自定义背景（纯色 / 图片）下才需要保护：主题包渐变本身已校验过对比度。 */
    const guardOn = () => store.prefs.guard && store.prefs.bg !== 'pack'

    function surfaceTokens(level, guard) {
      const pack = currentPack()
      const table = LEVEL_ALPHA[level]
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

    function glassTokens(calm) {
      const prefs = store.prefs
      const level = calm ? 'soft' : (LEVEL_ALPHA[prefs.level] ? prefs.level : 'standard')
      const tokens = surfaceTokens(level, guardOn())
      // 玻璃边缘的高光描边：宿主把 --dsw-elevation-stroke-color 用在所有浮起表面上。
      tokens['--dsw-elevation-stroke-color'] = {
        light: 'rgba(255, 255, 255, 0.78)',
        dark: 'rgba(255, 255, 255, 0.18)',
      }
      const radius = RADIUS[prefs.radius] || RADIUS.md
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

    function backdropLayers(calm) {
      const prefs = store.prefs
      const pack = currentPack()
      if (calm) return PLAIN
      if (prefs.bg === 'solid') {
        return { light: safeColor(prefs.bgLight, PLAIN.light), dark: safeColor(prefs.bgDark, PLAIN.dark) }
      }
      if (prefs.bg === 'image' && store.bgImage) {
        const fit = prefs.bgFit === 'contain' ? 'contain' : 'cover'
        const layer = `url("${store.bgImage}") center / ${fit} no-repeat`
        return { light: `${layer}, ${tailColor(pack.backdrop.light)}`, dark: `${layer}, ${tailColor(pack.backdrop.dark)}` }
      }
      return pack.backdrop
    }

    // ------------------------------------------------------------------ 面板样式
    // 选择器都带 .dlg-set 前缀，避免宿主样式表里的 button / input 规则压过这里的设置。
    const PANEL_CSS = `
.dlg-set{display:flex;flex-direction:column;gap:12px;padding:4px 0 12px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5}
.dlg-set .dlg-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dlg-set .dlg-head>.t{font-size:15px;font-weight:600}
.dlg-set .dlg-sub{color:var(--dsw-alias-label-tertiary);font-size:12px}
.dlg-set .dlg-head>.sp,.dlg-set .dlg-card-h>.sp{flex:1}
.dlg-set .dlg-badge{padding:1px 8px;border-radius:999px;background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-secondary);font-size:12px}
.dlg-set .dlg-card{border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);padding:12px 14px}
.dlg-set .dlg-card-h{display:flex;align-items:center;gap:8px;margin:0 0 8px}
.dlg-set .dlg-card-h>h4{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-row{display:flex;align-items:center;gap:12px;padding:6px 0}
.dlg-set .dlg-row>.k{flex:0 0 104px;color:var(--dsw-alias-label-secondary)}
.dlg-set .dlg-row>.v{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dlg-set .dlg-seg{display:inline-flex;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);overflow:hidden}
.dlg-set .dlg-seg-btn{padding:5px 12px;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;user-select:none;white-space:nowrap}
.dlg-set .dlg-seg-btn+.dlg-seg-btn{border-left:.5px solid var(--dsw-alias-border-l3)}
.dlg-set .dlg-seg-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-seg-btn.on{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:500}
.dlg-set .dlg-sw{position:relative;flex:none;width:36px;height:20px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-layer-3);cursor:pointer}
.dlg-set .dlg-sw::after{content:'';position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:left .15s ease}
.dlg-set .dlg-sw.on{background:var(--dsw-alias-state-business-primary);border-color:transparent}
.dlg-set .dlg-sw.on::after{left:18px;background:#fff}
.dlg-set .dlg-range{flex:1;min-width:140px;accent-color:var(--dsw-alias-state-business-primary)}
.dlg-set .dlg-range-val{flex:0 0 48px;text-align:right;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dlg-set .dlg-dots{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dlg-set .dlg-dot{width:20px;height:20px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:50%;cursor:pointer}
.dlg-set .dlg-dot.on{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.dlg-set .dlg-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,1fr));gap:10px}
.dlg-set .dlg-tile{display:flex;align-items:center;gap:10px;padding:8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);cursor:pointer;text-align:left}
.dlg-set .dlg-tile:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-tile.on{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px var(--dsw-alias-state-business-primary) inset}
.dlg-set .dlg-thumb{flex:none;position:relative;width:44px;height:32px;border:.5px solid var(--dsw-alias-border-l3);border-radius:6px;overflow:hidden}
.dlg-set .dlg-thumb>.bar{position:absolute;left:6px;right:6px;bottom:6px;height:9px;border-radius:3px}
.dlg-set .dlg-thumb>.dot{position:absolute;right:5px;top:5px;width:8px;height:8px;border-radius:50%}
.dlg-set .dlg-tile>.tx{min-width:0}
.dlg-set .dlg-tile>.tx>.n{color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlg-set .dlg-tile>.tx>.d{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlg-set .dlg-input{flex:1;min-width:180px;padding:5px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;outline:none}
.dlg-set .dlg-input:focus,.dlg-set .dlg-area:focus{border-color:var(--dsw-alias-state-business-primary)}
.dlg-set .dlg-btn{padding:5px 12px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;font-size:13px}
.dlg-set .dlg-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dlg-set .dlg-color{width:30px;height:24px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:6px;background:transparent;cursor:pointer}
.dlg-set .dlg-area{width:100%;box-sizing:border-box;min-height:64px;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;font-family:var(--ds-font-family-code,monospace);resize:vertical}
.dlg-set .dlg-tip{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.6}
.dlg-set .dlg-status{color:var(--dsw-alias-state-business-primary);font-size:12px}
.dlg-set .dlg-preview{padding:12px 14px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base)}
.dlg-set .dlg-pv-h{margin:0 0 6px;color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-pv-p{margin:0 0 8px;color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-pv-p>.s{color:var(--dsw-alias-label-secondary)}
.dlg-set .dlg-pv-table{width:100%;border-collapse:collapse;margin:0 0 8px}
.dlg-set .dlg-pv-table th,.dlg-set .dlg-pv-table td{border:.5px solid var(--dsw-alias-border-l3);padding:4px 8px;text-align:left;color:var(--dsw-alias-label-primary)}
.dlg-set .dlg-pv-table th{background:var(--dsw-alias-bg-layer-3)}
.dlg-set .dlg-pv-code{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-xs,6px);background:var(--dsw-alias-markdown-code-block);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,monospace);font-size:12px;overflow:auto}
`

    /** 别的插件直接给 body 铺了背景图或渐变时，本插件不抢页面背景。 */
    function foreignPageBackground() {
      if (typeof document === 'undefined' || !document.body) return false
      return Boolean(document.body.style.backgroundImage)
    }

    function styleText(calm) {
      // 外观关闭、「官方默认」、或别的插件已经铺了页面背景时，只保留设置面板自己的样式。
      if (!store.prefs.glass || currentPack().native || foreignPageBackground()) return PANEL_CSS
      const layers = backdropLayers(calm)
      const scrim = guardOn() && !calm
      const withScrim = (css, color) => (scrim ? `linear-gradient(${color}, ${color}), ${css}` : css)
      // body 自己不再铺色：否则 body + 外框 + 中栏三层半透明叠加后几乎不透明，玻璃感就没了。
      // 画布底色由 html 的背景提供，面板各自只算一层。
      return `html{background:${withScrim(layers.light, SCRIM.light)};background-attachment:fixed}
html:has(body[data-ds-dark-theme]){background:${withScrim(layers.dark, SCRIM.dark)}}
body{background-color:transparent !important}
${PANEL_CSS}`
    }

    // ------------------------------------------------------------------ 设置面板
    const LEVELS = [['soft', '轻'], ['standard', '标准'], ['strong', '强']]
    const RADIUS_OPTS = [['host', '默认'], ['sm', '小'], ['md', '中'], ['lg', '大']]
    const SERIF_OPTS = [['content', '正文+标题'], ['all', '全界面'], ['off', '关闭']]
    const FONT_OPTS = [['noto', '思源宋体'], ['cambria', 'Cambria + 思源'], ['song', '宋体系'], ['custom', '自定义']]
    const WEIGHT_OPTS = [['light', '细'], ['normal', '标准'], ['deep', '加深'], ['heavy', '极深']]
    const LEADING_OPTS = [['tight', '紧凑'], ['normal', '标准'], ['loose', '舒展']]
    const BG_OPTS = [['pack', '主题包渐变'], ['solid', '纯色'], ['image', '图片']]
    const FIT_OPTS = [['cover', '填满'], ['contain', '完整']]

    function applyPack(id) {
      if (id !== 'custom' && !PACKS[id]) return
      const p = packOf(id)
      setPrefs({
        pack: id, custom: false, level: p.level, radius: p.radius, blur: p.blur, accent: 'pack',
        bg: 'pack', serif: 'content', font: p.font, weight: p.weight, leading: p.leading,
      })
    }

    function exportText() {
      return JSON.stringify(store.prefs, null, 2)
    }

    function importText(text) {
      let raw
      try { raw = JSON.parse(text) } catch { return '配置不是合法的 JSON' }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return '配置格式不对'
      const next = { ...DEFAULT_PREFS }
      for (const key of Object.keys(DEFAULT_PREFS)) {
        if (typeof raw[key] === typeof DEFAULT_PREFS[key]) next[key] = raw[key]
      }
      if (typeof raw.bgImage === 'string' && raw.bgImage.startsWith('data:image/')) setBgImage(raw.bgImage)
      setPrefs(next)
      return ''
    }

    /** 本地图片先缩到 1920px 以内再转 JPEG，只存一份压缩版，铺在 html 上不加滤镜。 */
    function readImage(file) {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const k = Math.min(1, 1920 / Math.max(img.width, img.height))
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
        if (file) readImage(file)
      }
      input.click()
    }

    /** 把节点数组摊平成多个子节点，顺便补 key，避免 React 的列表警告。 */
    const spread = (nodes) => nodes.filter(Boolean).map((node, i) => (node.key == null ? React.cloneElement(node, { key: 'k' + i }) : node))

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

    const kids = (children) => (Array.isArray(children) ? spread(children) : (children == null ? [] : [children]))

    function Row({ label, children }) {
      return h('div', { className: 'dlg-row' }, h('span', { className: 'k' }, label), h('span', { className: 'v' }, ...kids(children)))
    }

    function Card({ title, children, hiddenTip }) {
      return h('div', { className: 'dlg-card' },
        h('div', { className: 'dlg-card-h' }, h('h4', null, title), h('span', { className: 'sp' })),
        ...(hiddenTip ? [h(Tip, { key: 'hidden' }, hiddenTip)] : kids(children)))
    }

    const Tip = ({ children }) => h('div', { className: 'dlg-tip', style: { marginTop: 6 } }, children)

    /** 设置导航里的 16×16 标识：面板 + 衬线字干 + 文字行，右上角叠一片玻璃。
     *  与 Codex UI 同走官方 settings.section.icon 插槽，线条用 currentColor 跟随文字色。 */
    function SectionIcon({ size = 16 }) {
      return h('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('rect', { key: 'card', x: 2, y: 5, width: 9, height: 9, rx: 2 }),
        h('path', { key: 'serif', d: 'M5 7.5v4M3.7 7.5h2.6M3.7 11.5h2.6' }),
        h('path', { key: 'lines', d: 'M7.8 8.5h1.4M7.8 10.5h1.4' }),
        h('rect', { key: 'glass', x: 10, y: 1.5, width: 4.5, height: 4.5, rx: 1.5, fill: 'currentColor', fillOpacity: 0.16 }),
      )
    }

    function SettingsPanel() {
      const { prefs, bgImage, status } = useStore()
      const [draft, setDraft] = React.useState('')
      const [note, setNote] = React.useState('')
      const set = setPrefs
      const own = (patch) => set({ ...patch, custom: true })
      const pack = currentPack()
      const message = note || status

      const copy = () => {
        const text = exportText()
        setDraft(text)
        const fallback = () => setNote('已填到下方文本框，请手动复制')
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => setNote('配置已复制到剪贴板'), fallback)
        } else fallback()
      }

      const runImport = () => setNote(importText(draft) || '配置已导入')

      return h('div', { className: 'dlg-set' },
        h('div', { className: 'dlg-head' },
          h('span', { className: 't' }, PLUGIN_NAME),
          h('span', { className: 'dlg-sub' }, '字体与玻璃表面'),
          h('span', { className: 'dlg-badge' }, pack.name + (prefs.custom ? ' · 已自定义' : '')),
          h('span', { className: 'sp' }),
          prefs.custom ? h('button', { type: 'button', className: 'dlg-btn', onClick: () => applyPack(prefs.pack) }, '还原主题包') : null,
          h('button', { type: 'button', className: 'dlg-btn', onClick: () => set({ ...DEFAULT_PREFS }) }, '恢复默认'),
          h('button', { type: 'button', className: 'dlg-btn', onClick: () => set({ glass: false, serif: 'off', custom: true }) }, '全部关闭'),
        ),

        h('div', { className: 'dlg-card' },
          h('div', { className: 'dlg-card-h' }, h('h4', null, '主题包'), h('span', { className: 'sp' })),
          h('div', { className: 'dlg-tiles' }, PACK_ORDER.map((id) => {
            const p = packOf(id)
            return h('div', { key: id, className: 'dlg-tile' + (prefs.pack === id ? ' on' : ''), onClick: () => applyPack(id) },
              h('div', { className: 'dlg-thumb', style: { background: p.backdrop.light } },
                h('div', { className: 'bar', style: { background: rgba(p.light.layer, 0.72) } }),
                h('div', { className: 'dot', style: { background: solid(packAccent(p).light) } })),
              h('div', { className: 'tx' }, h('div', { className: 'n' }, p.name), h('div', { className: 'd' }, p.desc)))
          })),
          h(Row, { key: 'custom', label: '自定义颜色' },
            h('input', {
              type: 'color', className: 'dlg-color', value: safeColor(prefs.customColor, '#4A78D6'),
              onChange: (e) => set({ pack: 'custom', customColor: e.target.value, custom: true }),
            }),
            h('span', { className: 'dlg-tip' }, '选一个颜色，自动生成表面、背景与强调色（浅色、深色各一版）')),
          h(Tip, null, '主题包一次设定表面、背景、强调色、圆角、字体与字重；之后改任何单项都会标成「已自定义」，可随时还原。配色跟随 DSH 的浅色 / 深色模式，每套都给了两版。'),
          h(Tip, null, '与 Codex UI 共存：两个插件同时写同一批表面令牌时，后写入的一方生效。想用本插件的主题包，把 Codex UI 的主题设为「官方默认」；想用它的主题，把本插件切到「原生界面」。'),
        ),

        Card({ title: '外观', hiddenTip: pack.native ? '「原生界面」不改表面、圆角、模糊与强调色，交给 DSH 原生或其他主题插件；本插件此时只生效字体部分。' : '', children: [
          h(Row, { key: 'glass', label: '总开关' },
            h(Switch, { checked: prefs.glass, label: '外观总开关', onChange: (v) => set({ glass: v }) })),
          h(Row, { key: 'level', label: '强度' },
            h(Seg, { options: LEVELS, value: prefs.level, onChange: (v) => own({ level: v }) })),
          h(Row, { key: 'radius', label: '圆角' },
            h(Seg, { options: RADIUS_OPTS, value: prefs.radius, onChange: (v) => own({ radius: v }) })),
          h(Row, { key: 'blur', label: '浮层模糊' },
            h(Switch, { checked: prefs.blur, label: '浮层模糊', onChange: (v) => own({ blur: v }) })),
          h(Row, { key: 'accent', label: '强调色' },
            h('div', { className: 'dlg-seg' }, h('div', {
              className: 'dlg-seg-btn' + (prefs.accent === 'pack' ? ' on' : ''),
              onClick: () => own({ accent: 'pack' }),
            }, '跟随主题包')),
            h('div', { className: 'dlg-dots' }, Object.keys(ACCENTS).map((id) => h('button', {
              key: id,
              type: 'button',
              title: ACCENTS[id].name,
              className: 'dlg-dot' + (prefs.accent === id ? ' on' : ''),
              style: { background: `linear-gradient(90deg, ${solid(ACCENTS[id].light)} 50%, ${solid(ACCENTS[id].dark)} 50%)` },
              onClick: () => own({ accent: id }),
            })))),
          h(Tip, { key: 'tip' }, '模糊只加在菜单、提示、对话框这类小面积浮层上，消息区不加滤镜；强度越高越通透，代码块始终接近不透明以保证可读。'),
        ] }),

        Card({ title: '背景', hiddenTip: pack.native ? '「原生界面」不改背景；选其他主题包后可以自定义纯色或本地图片底图。' : '', children: [
          h(Row, { key: 'bg', label: '背景' },
            h(Seg, { options: BG_OPTS, value: prefs.bg, onChange: (v) => own({ bg: v }) })),
          prefs.bg === 'solid' ? h(Row, { key: 'solid', label: '纯色' },
            h('span', null, '浅色'),
            h('input', {
              type: 'color', className: 'dlg-color', value: safeColor(prefs.bgLight, '#EEF2F9'),
              onChange: (e) => own({ bgLight: e.target.value }),
            }),
            h('span', null, '深色'),
            h('input', {
              type: 'color', className: 'dlg-color', value: safeColor(prefs.bgDark, '#0E1016'),
              onChange: (e) => own({ bgDark: e.target.value }),
            })) : null,
          prefs.bg === 'image' ? h(Row, { key: 'image', label: '图片' },
            h('button', { type: 'button', className: 'dlg-btn', onClick: pickImage }, bgImage ? '更换图片' : '选择图片'),
            bgImage ? h('button', { type: 'button', className: 'dlg-btn', onClick: () => setBgImage('') }, '清除') : null,
            h(Seg, { options: FIT_OPTS, value: prefs.bgFit, onChange: (v) => set({ bgFit: v }) })) : null,
          h(Row, { key: 'guard', label: '文字清晰保护' },
            h(Switch, { checked: prefs.guard, label: '文字清晰保护', onChange: (v) => set({ guard: v }) })),
          h(Tip, { key: 'tip' }, '图片会自动压到 1920px 以内再保存，只铺一层静态背景，不加滤镜。开启保护后，自定义背景会加一层极轻的遮罩并抬高不透明度，保证正文看得清。'),
        ] }),

        Card({ title: '字体', children: [
          h(Row, { key: 'serif', label: '范围' },
            h(Seg, { options: SERIF_OPTS, value: prefs.serif, onChange: (v) => own({ serif: v }) })),
          h(Row, { key: 'font', label: '字体' },
            h(Seg, { options: FONT_OPTS, value: prefs.font, onChange: (v) => own({ font: v }) })),
          prefs.font === 'custom' ? h(Row, { key: 'custom', label: '自定义' },
            h('input', {
              className: 'dlg-input', value: prefs.fontCustom, placeholder: '例如：LXGW WenKai, 霞鹜文楷',
              onChange: (e) => own({ fontCustom: e.target.value }),
            })) : null,
          h(Row, { key: 'weight', label: '字重' },
            h(Seg, { options: WEIGHT_OPTS, value: prefs.weight, onChange: (v) => own({ weight: v }) })),
          h(Row, { key: 'scale', label: '字号' },
            h('input', {
              type: 'range', className: 'dlg-range', min: 80, max: 140, step: 5, value: Number(prefs.scale) || 100,
              onChange: (e) => set({ scale: Number(e.target.value) }),
            }),
            h('span', { className: 'dlg-range-val' }, (Number(prefs.scale) || 100) + '%')),
          h(Row, { key: 'leading', label: '行高' },
            h(Seg, { options: LEADING_OPTS, value: prefs.leading, onChange: (v) => own({ leading: v }) })),
          h(Tip, { key: 'tip' }, '「正文+标题」只换聊天正文与标题的字体族，按钮、徽标等小字界面保持无衬线；「全界面」会写进 DSH 官方的字体设置。字重用字体自带的真实字重（思源宋体 300–900），正文、强调、标题、表格与小字各取一档。字体需已安装在系统里。'),
        ] }),

        h('div', { className: 'dlg-card' },
          h('div', { className: 'dlg-card-h' }, h('h4', null, '预览'), h('span', { className: 'sp' })),
          h('div', { className: 'dlg-preview' },
            h('div', { className: 'dlg-pv-h', style: { font: 'var(--dsw-font-markdown-h3)' } }, '标题：衬线层次预览'),
            h('p', { className: 'dlg-pv-p', style: { font: 'var(--dsw-font-markdown-base)' } },
              '正文示例：墨面只改表面、描边与强调色，文字颜色不动。',
              h('strong', { style: { font: 'var(--dsw-font-markdown-base-strong)' } }, '强调文字更重'),
              '。',
              h('span', { className: 's', style: { font: 'var(--dsw-font-markdown-small)' } }, '小字说明用次要色。')),
            h('table', { className: 'dlg-pv-table' },
              h('thead', null, h('tr', null,
                h('th', { style: { font: 'var(--dsw-font-markdown-table-head)' } }, '分类'),
                h('th', { style: { font: 'var(--dsw-font-markdown-table-head)' } }, '数量'))),
              h('tbody', null, h('tr', null,
                h('td', { style: { font: 'var(--dsw-font-markdown-table)' } }, '通话与外卖记录'),
                h('td', { style: { font: 'var(--dsw-font-markdown-table)' } }, '22')))),
            h('pre', { className: 'dlg-pv-code' }, 'const glass = true // 代码块始终接近不透明')),
          h(Tip, null, '预览与聊天区用的是同一组令牌，改动即时生效。'),
        ),

        Card({ title: '性能与备份', children: [
          h(Row, { key: 'perf', label: '性能模式' },
            h(Switch, { checked: prefs.perf, label: '性能模式', onChange: (v) => set({ perf: v }) })),
          h(Tip, { key: 'perf-tip' }, '性能模式关闭全部模糊、改用平面背景并提高不透明度；系统开启「减少透明度」时也会自动按此档运行。'),
          h(Row, { key: 'backup', label: '备份' },
            h('button', { type: 'button', className: 'dlg-btn', onClick: copy }, '复制配置'),
            h('button', { type: 'button', className: 'dlg-btn', onClick: runImport }, '导入下方配置')),
          h('textarea', {
            key: 'area', className: 'dlg-area', value: draft,
            placeholder: '在这里粘贴配置 JSON 后点「导入下方配置」',
            onChange: (e) => setDraft(e.target.value),
          }),
          message ? h('div', { key: 'note', className: 'dlg-status' }, message) : null,
        ] }),
      )
    }

    // ------------------------------------------------------------------ 挂载
    return {
      inject: ['slots'],
      apply(ctx) {
        const STYLE_ID = 'dsh-liquid-glass/style'
        let theme = null
        let layer = null
        let ladder = null
        let warned = false
        let wroteTextFont = false

        const reduced = typeof matchMedia === 'function'
          ? matchMedia('(prefers-reduced-transparency: reduce)')
          : null

        const writeStyle = (calm) => {
          if (typeof document === 'undefined') return
          let tag = document.head.querySelector('style[data-plugin-css="' + STYLE_ID + '"]')
          if (!tag) {
            tag = document.createElement('style')
            tag.dataset.plugin = 'dsh-liquid-glass'
            tag.dataset.pluginCss = STYLE_ID
            document.head.appendChild(tag)
          }
          tag.textContent = styleText(calm)
        }

        const disposeLayer = () => {
          if (typeof layer === 'function') layer()
          layer = null
        }

        applyAll = () => {
          const prefs = store.prefs
          const calm = Boolean(prefs.perf || (reduced && reduced.matches))
          writeStyle(calm)
          if (!theme) return

          const tokens = {}
          // 「官方默认」不接管表面与强调色，交给 DSH 原生或其他主题插件。
          if (prefs.glass && !currentPack().native) {
            Object.assign(tokens, glassTokens(calm))
            Object.assign(tokens, accentTokens())
          }
          if (prefs.serif === 'content') {
            if (!ladder || !ladder.ok) ladder = ladderInfo()
            if (ladder.ok) Object.assign(tokens, serifTokens(ladder.scaleOk))
            else if (!warned) {
              warned = true
              console.warn('[dsh-liquid-glass] 宿主未提供完整的 markdown 字阶分件令牌，衬线未启用')
            }
          }

          disposeLayer()
          if (Object.keys(tokens).length > 0) {
            layer = theme.overrideTokens('dsh-liquid-glass', tokens)
          }

          // 「全界面」走官方字体设置；离开该档时把写进去的字体清回内置字体栈。
          if (prefs.serif === 'all') {
            theme.setFontFamily('text', serifStack())
            wroteTextFont = true
          } else if (wroteTextFont) {
            theme.setFontFamily('text', '')
            wroteTextFont = false
          }
        }

        ctx.inject(['theme'], (scope) => {
          theme = scope.theme
          applyAll()
          scope.effect(() => {
            if (!reduced) return
            const onChange = () => applyAll()
            reduced.addEventListener('change', onChange)
            return () => reduced.removeEventListener('change', onChange)
          }, 'dsh-liquid-glass: 减少透明度监听')
          // 卸载或主题服务消失时把改动全部收回，界面回到原生。
          scope.effect(() => () => {
            disposeLayer()
            if (wroteTextFont && theme) theme.setFontFamily('text', '')
            wroteTextFont = false
            theme = null
          }, 'dsh-liquid-glass: 收回令牌')
        })

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register(
          { name: 'settings.section.icon', id: 'dsh-liquid-glass' },
          SectionIcon,
        ))
        ctx.slots.inject('settings.section', () => ctx.slots.register(
          { name: 'settings.section', id: 'dsh-liquid-glass', order: 212, label: () => PLUGIN_NAME },
          SettingsPanel,
        ))
      },
    }
  },
})
