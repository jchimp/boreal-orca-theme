// Orca's dark-theme derivations and contrast rules, mirrored so the build fails before Orca would
// silently drop a color at runtime. Sources in stablyai/orca:
//   src/shared/plugins/artifacts/plugin-theme-artifact.ts (DERIVED_TOKENS)
//   src/shared/plugins/artifacts/plugin-theme-css-fallbacks.ts (dark values)
//   src/renderer/src/app-shell/appearance/plugin-theme-contrast-rules.ts
//   src/renderer/src/lib/editor/appearance/plugin-monaco-theme.ts (MIN_SYNTAX_CONTRAST)
// Only the dark base is mirrored: every Boreal variant is dark.

import { contrast, mix, over, parseHex, type Rgba } from './color.ts'

type Rule =
  | { from: readonly string[] }
  | { mixForeground: number; into?: string }
  | { tint: string; percent: number; into?: string }

// What the host registers for an omitted token (plugin-theme-artifact.ts DERIVED_TOKENS).
const THEME_DERIVED: Readonly<Record<string, Rule>> = {
  '--editor-surface': { from: ['--background'] },
  '--card': { from: ['--background'] },
  '--card-foreground': { from: ['--foreground'] },
  '--popover': { from: ['--card', '--background'] },
  '--popover-foreground': { from: ['--card-foreground', '--foreground'] },
  '--primary': { from: ['--foreground'] },
  '--primary-foreground': { from: ['--background'] },
  '--muted': { from: ['--secondary'] },
  '--secondary': { from: ['--muted'] },
  '--muted-foreground': { mixForeground: 70 },
  '--border': { mixForeground: 16 },
  '--accent': { mixForeground: 12 },
  '--accent-foreground': { from: ['--foreground'] },
  '--secondary-foreground': { from: ['--foreground'] },
  '--input': { from: ['--border'] },
  '--ring': { from: ['--primary'] },
  '--sidebar': { mixForeground: 8 },
  '--sidebar-foreground': { from: ['--foreground'] },
  '--sidebar-primary': { from: ['--primary'] },
  '--sidebar-primary-foreground': { from: ['--primary-foreground'] },
  '--sidebar-accent': { from: ['--accent'] },
  '--sidebar-accent-foreground': { from: ['--accent-foreground'] },
  '--sidebar-border': { from: ['--border'] },
  '--sidebar-ring': { from: ['--ring'] },
  '--worktree-sidebar': { from: ['--sidebar'] },
  '--worktree-sidebar-foreground': { from: ['--sidebar-foreground'] },
  '--worktree-sidebar-accent': { from: ['--sidebar-accent'] },
  '--worktree-sidebar-accent-foreground': { from: ['--sidebar-accent-foreground'] },
  '--worktree-sidebar-border': { from: ['--sidebar-border'] },
  '--worktree-sidebar-ring': { from: ['--sidebar-ring'] },
  '--chart-1': { from: ['--primary'] }
}

// What main.css paints for a token that is neither set nor registered (dark base).
const CSS_FALLBACKS: Readonly<Record<string, Rule>> = {
  '--tab-bar': { from: ['--card'] },
  '--tab-active': { mixForeground: 6, into: '--tab-bar' },
  '--tab-active-foreground': { from: ['--foreground'] },
  '--tab-active-indicator': { from: ['--tab-active-foreground'] },
  '--tab-inactive': { from: ['--tab-bar'] },
  '--tab-inactive-foreground': { from: ['--muted-foreground'] },
  '--worktree-sidebar-active': { tint: '--worktree-sidebar-foreground', percent: 10 },
  '--host-badge': { tint: '--accent', percent: 80 },
  '--host-badge-foreground': { from: ['--muted-foreground'] },
  '--diff-added': { from: ['--git-decoration-added'] },
  '--diff-removed': { from: ['--git-decoration-deleted'] },
  '--diff-added-background': { tint: '--diff-added', percent: 16 },
  '--diff-added-emphasis': { tint: '--diff-added', percent: 20 },
  '--diff-removed-background': { tint: '--diff-removed', percent: 18 },
  '--diff-removed-emphasis': { tint: '--diff-removed', percent: 20 },
  '--chat-diff-added': { mixForeground: 30, into: '--diff-added' },
  '--chat-diff-removed': { mixForeground: 30, into: '--diff-removed' },
  '--chat-link': { mixForeground: 30, into: '--text-link' },
  '--chat-canvas': { mixForeground: 5 },
  '--chat-foreground': { mixForeground: 88, into: '--chat-canvas' },
  '--chat-foreground-strong': { mixForeground: 98, into: '--chat-canvas' },
  '--chat-user-message': { mixForeground: 7, into: '--chat-canvas' },
  '--chat-bold-foreground': { from: ['--chat-foreground'] },
  '--chat-muted-foreground': { tint: '--muted-foreground', percent: 83, into: '--chat-canvas' },
  '--chat-code-foreground': { mixForeground: 85, into: '--chat-canvas' },
  '--chat-inline-code-foreground': { from: ['--chat-code-foreground'] },
  '--chat-inline-code': { tint: '--foreground', percent: 6 },
  '--chat-code-block': { tint: '--foreground', percent: 3.5 },
  '--chat-selection': { tint: '--text-link', percent: 40, into: '--chat-canvas' },
  '--chat-selection-foreground': { from: ['--foreground'] },
  '--editor-selection': { tint: '--ring', percent: 30 }
}

const DERIVED: Readonly<Record<string, Rule>> = { ...THEME_DERIVED, ...CSS_FALLBACKS }

const TRANSPARENT: Rgba = [0, 0, 0, 0]

/** The tokens Orca registers: the theme's own, plus THEME_DERIVED filled in order. Only these can
 *  be dropped, so only rules that would drop one of them are checked. */
function registeredTokens(tokens: Readonly<Record<string, string>>): Set<string> {
  const set = new Set(Object.keys(tokens))
  for (const [token, rule] of Object.entries(THEME_DERIVED)) {
    if (set.has(token)) {
      continue
    }
    if ('mixForeground' in rule || ('from' in rule && rule.from.some((s) => set.has(s)))) {
      set.add(token)
    }
  }
  return set
}

/** Every token as Orca would paint it: the theme's value, else its derivation. */
export function resolveTokens(tokens: Readonly<Record<string, string>>): (t: string) => Rgba | null {
  const memo = new Map<string, Rgba | null>()
  const resolve = (token: string): Rgba | null => {
    if (memo.has(token)) {
      return memo.get(token) ?? null
    }
    memo.set(token, null) // guards against cycles
    let value: Rgba | null = null
    const own = tokens[token]
    const rule = DERIVED[token]
    if (own) {
      value = parseHex(own)
    } else if (rule && 'from' in rule) {
      value = rule.from.map(resolve).find((v) => v !== null) ?? null
    } else if (rule && 'mixForeground' in rule) {
      const fg = resolve('--foreground')
      const into = resolve(rule.into ?? '--background')
      value = fg && into ? mix(fg, into, rule.mixForeground) : null
    } else if (rule) {
      const tint = resolve(rule.tint)
      const into = rule.into ? resolve(rule.into) : TRANSPARENT
      value = tint && into ? mix(tint, into, rule.percent) : null
    }
    memo.set(token, value)
    return value
  }
  return resolve
}

type Pair = {
  surface: string
  text: string
  min: number
  over?: readonly string[]
  /** What a failure drops; default both sides. */
  drop?: readonly string[]
  /** Also dropped when the theme omitted the surface, which then follows this token. */
  surfaceSource?: string
}

const MIN_TEXT = 4.5
const MIN_STATUS = 3
const MIN_RING = 2
const MIN_BORDER_ALPHA = 0.05
export const MIN_SYNTAX = 3

const text = (surface: string, txt: string, under: readonly string[] = []): Pair => ({
  surface,
  text: txt,
  min: MIN_TEXT,
  ...(under.length ? { over: under } : {})
})
const chat = (
  surface: string,
  txt: string,
  drop?: readonly string[],
  under: readonly string[] = []
): Pair => ({ ...text(surface, txt, [...under, '--chat-canvas']), ...(drop ? { drop } : {}) })

const PAIRS: readonly Pair[] = [
  text('--background', '--foreground'),
  text('--background', '--muted-foreground'),
  text('--editor-surface', '--foreground'),
  text('--editor-surface', '--muted-foreground'),
  text('--card', '--card-foreground'),
  text('--popover', '--popover-foreground'),
  text('--primary', '--primary-foreground'),
  text('--secondary', '--secondary-foreground'),
  text('--muted', '--muted-foreground'),
  text('--accent', '--accent-foreground'),
  text('--sidebar', '--sidebar-foreground'),
  text('--sidebar-primary', '--sidebar-primary-foreground'),
  text('--sidebar-accent', '--sidebar-accent-foreground'),
  text('--worktree-sidebar', '--worktree-sidebar-foreground'),
  text('--worktree-sidebar-accent', '--worktree-sidebar-accent-foreground'),
  {
    ...text('--worktree-sidebar-active', '--worktree-sidebar-foreground', ['--worktree-sidebar']),
    drop: ['--worktree-sidebar-active']
  },
  text('--host-badge', '--host-badge-foreground', ['--worktree-sidebar']),
  text('--tab-active', '--tab-active-foreground'),
  text('--tab-inactive', '--tab-inactive-foreground'),
  text('--tab-inactive', '--tab-active-foreground'),
  chat('--chat-user-message', '--chat-foreground-strong', ['--chat-user-message']),
  ...['added', 'removed'].flatMap((side): Pair[] => {
    const tint = (kind: string): Pair => ({
      ...text(`--diff-${side}-${kind}`, '--foreground', ['--editor-surface']),
      drop: [`--diff-${side}-${kind}`],
      surfaceSource: `--diff-${side}`
    })
    return [
      tint('background'),
      tint('emphasis'),
      { ...tint('background'), text: `--chat-diff-${side}`, over: ['--chat-canvas'] },
      chat(`--diff-${side}-background`, `--chat-diff-${side}`, ['--chat-code-block'], [
        '--chat-code-block'
      ])
    ]
  }),
  text('--chat-canvas', '--chat-bold-foreground'),
  text('--chat-canvas', '--chat-muted-foreground'),
  chat('--chat-user-message', '--chat-bold-foreground', ['--chat-bold-foreground']),
  ...[[], ['--chat-user-message']].flatMap((under) => [
    chat('--chat-inline-code', '--chat-inline-code-foreground', undefined, under),
    chat('--chat-inline-code', '--chat-link', ['--chat-inline-code'], under)
  ]),
  chat('--chat-code-block', '--chat-code-foreground', ['--chat-code-block']),
  chat('--chat-code-block', '--chat-foreground', ['--chat-code-block']),
  ...[
    [],
    ['--chat-user-message'],
    ['--chat-code-block'],
    ['--chat-inline-code'],
    ['--chat-inline-code', '--chat-user-message']
  ].map((under) => chat('--chat-selection', '--chat-selection-foreground', undefined, under)),
  { ...text('--editor-surface', '--text-link'), drop: ['--text-link'] },
  {
    ...text('--editor-selection', '--foreground', ['--editor-surface']),
    drop: ['--editor-selection']
  },
  chat('--chat-user-message', '--chat-link', ['--chat-user-message']),
  ...['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored'].map(
    (status): Pair => ({
      surface: '--sidebar',
      text: `--git-decoration-${status}`,
      min: MIN_STATUS,
      drop: [`--git-decoration-${status}`]
    })
  )
]

const RINGS: readonly (readonly [string, string])[] = [
  ['--ring', '--background'],
  ['--sidebar-ring', '--sidebar'],
  ['--worktree-sidebar-ring', '--worktree-sidebar'],
  ['--tab-active-indicator', '--tab-active'],
  ['--tab-active-indicator', '--sidebar']
]

const BORDERS = [
  '--border',
  '--input',
  '--sidebar-border',
  '--worktree-sidebar-border',
  '--worktree-sidebar-active-border',
  '--split-divider',
  '--split-divider-hover'
]

/** Every rule the theme breaks, as readable lines. Empty means Orca paints it all. */
export function checkTokens(tokens: Readonly<Record<string, string>>): string[] {
  const resolve = resolveTokens(tokens)
  const registered = registeredTokens(tokens)
  const problems: string[] = []
  for (const pair of PAIRS) {
    const dropped = [
      ...(pair.drop ?? [pair.surface, pair.text]),
      ...(pair.surfaceSource && !tokens[pair.surface] ? [pair.surfaceSource] : [])
    ]
    if (!dropped.some((t) => registered.has(t))) {
      continue
    }
    let surface = resolve(pair.surface)
    const txt = resolve(pair.text)
    if (!surface || !txt) {
      continue
    }
    for (const layer of pair.over ?? []) {
      const beneath = resolve(layer)
      if (beneath) {
        surface = over(surface, beneath)
      }
    }
    if (surface[3] < 1 || txt[3] < 1) {
      problems.push(`${pair.text} on ${pair.surface}: text and surface must be opaque`)
      continue
    }
    const ratio = contrast(surface, over(txt, surface))
    if (ratio < pair.min) {
      const lost = dropped.filter((t) => registered.has(t)).join(', ')
      problems.push(
        `${pair.text} on ${pair.surface}: ${ratio.toFixed(2)}:1, needs ${pair.min}:1 (Orca drops ${lost})`
      )
    }
  }
  for (const [ring, surfaceToken] of RINGS) {
    if (!registered.has(ring)) {
      continue
    }
    const r = resolve(ring)
    const s = resolve(surfaceToken)
    if (r && s) {
      const ratio = contrast(over(r, s), s)
      if (ratio < MIN_RING) {
        problems.push(`${ring} on ${surfaceToken}: ${ratio.toFixed(2)}:1, needs ${MIN_RING}:1`)
      }
    }
  }
  for (const border of BORDERS) {
    const b = resolve(border)
    if (b && b[3] < MIN_BORDER_ALPHA) {
      problems.push(`${border}: alpha ${b[3].toFixed(2)}, needs at least ${MIN_BORDER_ALPHA}`)
    }
  }
  return problems
}
