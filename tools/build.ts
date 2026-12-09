// Builds the Boreal Orca theme files from the Boreal VS Code extension.
//
//   node tools/build.ts [--source <path to boreal-vscode-theme>] [--check]
//
// Writes themes/<id>.json and terminal/<id>.json. Exits 1, writing nothing, if a color would be
// dropped by Orca's contrast check or a file breaks Orca's limits. --check runs the checks only.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { contrast, isHex, over, parseHex, toHex } from './color.ts'
import { checkTokens, MIN_SYNTAX } from './orca-rules.ts'
import { APP_OVERRIDES, SYNTAX_OVERRIDES } from './overrides.ts'
import { APP_TOKEN_SOURCES, TERMINAL_SOURCES, TRANSLUCENT_TOKENS } from './vscode-map.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// The VS Code theme repo, cloned next to this one.
const DEFAULT_SOURCE = path.resolve(ROOT, '..', 'boreal-vscode-theme')
// Orca refuses theme files over 16 KiB.
const MAX_THEME_BYTES = 16 * 1024

type TokenRule = {
  name?: string
  scope: string | string[]
  settings: { foreground?: string; fontStyle?: string }
}
type VsTheme = {
  name: string
  type: 'dark' | 'light'
  colors: Record<string, string>
  tokenColors: TokenRule[]
  dropped: string[]
}
type Contribution = { id: string; title: string; path: string }

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`cannot read ${file}: ${(error as Error).message}`)
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads a VS Code theme and the files it includes; the including theme wins. */
function loadVsTheme(file: string): VsTheme {
  const raw = readJson(file)
  if (!isRecord(raw)) {
    throw new Error(`${file} is not a JSON object`)
  }
  const base: VsTheme =
    typeof raw.include === 'string'
      ? loadVsTheme(path.resolve(path.dirname(file), raw.include))
      : { name: '', type: 'dark', colors: {}, tokenColors: [], dropped: [] }
  const colors = isRecord(raw.colors) ? (raw.colors as Record<string, string>) : {}
  if (typeof raw.tokenColors === 'string') {
    throw new Error(`${file}: tokenColors as a file path is not supported`)
  }
  const tokenColors = Array.isArray(raw.tokenColors) ? (raw.tokenColors as TokenRule[]) : []
  return {
    name: typeof raw.name === 'string' ? raw.name : base.name,
    type: raw.type === 'light' ? 'light' : raw.type === 'dark' ? 'dark' : base.type,
    colors: { ...base.colors, ...colors },
    tokenColors: [...base.tokenColors, ...tokenColors],
    dropped: [...base.dropped, ...(raw.semanticTokenColors ? ['semanticTokenColors'] : [])]
  }
}

function slug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** The first VS Code color that is set and not fully transparent. */
function pick(colors: Record<string, string>, keys: readonly string[]): string | undefined {
  return keys
    .map((key) => colors[key])
    .find((value) => value !== undefined && isHex(value) && parseHex(value)[3] > 0)
}

function appTokens(id: string, colors: Record<string, string>): Record<string, string> {
  const editor = colors['editor.background']
  if (!editor) {
    throw new Error(`${id}: editor.background is not set`)
  }
  const editorRgba = parseHex(editor)
  const tokens: Record<string, string> = {}
  for (const [token, keys] of Object.entries(APP_TOKEN_SOURCES)) {
    const value = pick(colors, keys)
    if (!value) {
      continue
    }
    const rgba = parseHex(value)
    tokens[token] =
      rgba[3] < 1 && !TRANSLUCENT_TOKENS.has(token) ? toHex(over(rgba, editorRgba)) : toHex(rgba)
  }
  for (const [token, fix] of Object.entries(APP_OVERRIDES[id] ?? {})) {
    const current = tokens[token] ?? null
    if (current !== (fix.was?.toLowerCase() ?? null)) {
      throw new Error(
        `${id}: override for ${token} expects ${fix.was ?? 'unset'}, theme has ${current ?? 'unset'}`
      )
    }
    tokens[token] = fix.value.toLowerCase()
  }
  return tokens
}

/** Orca's tokenColors: no descendant selectors (`a b`), syntax colors fixed and checked. */
function syntaxRules(
  id: string,
  rules: readonly TokenRule[],
  surface: string,
  problems: string[]
): { rules: TokenRule[]; droppedScopes: number } {
  const background = parseHex(surface)
  let droppedScopes = 0
  const out: TokenRule[] = []
  for (const rule of rules) {
    const scopes = (Array.isArray(rule.scope) ? rule.scope : rule.scope.split(','))
      .map((s) => s.trim())
      .filter(Boolean)
    const kept = scopes.filter((s) => !/\s/.test(s))
    droppedScopes += scopes.length - kept.length
    const [only] = kept
    if (only === undefined) {
      continue
    }
    const settings: TokenRule['settings'] = {}
    if (rule.settings.foreground) {
      const original = rule.settings.foreground.toLowerCase()
      settings.foreground = SYNTAX_OVERRIDES[original]?.value.toLowerCase() ?? original
      const ratio = contrast(parseHex(settings.foreground), background)
      if (ratio < MIN_SYNTAX) {
        problems.push(
          `${id}: syntax ${settings.foreground} (${only}) is ${ratio.toFixed(2)}:1, needs ${MIN_SYNTAX}:1`
        )
      }
    }
    if (rule.settings.fontStyle) {
      settings.fontStyle = rule.settings.fontStyle
    }
    out.push({
      ...(rule.name ? { name: rule.name } : {}),
      scope: kept.length === 1 ? only : kept,
      settings
    })
  }
  return { rules: out, droppedScopes }
}

/** Terminal colors must be opaque 6-digit hex, so translucent ones go onto the background. */
function terminalColors(colors: Record<string, string>): Record<string, string> {
  const background = pick(colors, TERMINAL_SOURCES.background ?? [])
  if (!background) {
    throw new Error('no terminal background')
  }
  const bg = parseHex(background)
  const out: Record<string, string> = {}
  for (const [slot, keys] of Object.entries(TERMINAL_SOURCES)) {
    const value = pick(colors, keys)
    if (value) {
      out[slot] = toHex(over(parseHex(value), [bg[0], bg[1], bg[2], 1]))
    }
  }
  return out
}

function themeJson(base: string, tokens: Record<string, string>, rules: TokenRule[]): string {
  // One rule per line keeps the file readable and well under Orca's 16 KiB limit.
  const tokenLines = Object.entries(tokens).map(([k, v]) => `    ${JSON.stringify(k)}: "${v}"`)
  const ruleLines = rules.map((rule) => `    ${JSON.stringify(rule)}`)
  return [
    '{',
    '  "schemaVersion": 1,',
    `  "base": "${base}",`,
    '  "tokens": {',
    tokenLines.join(',\n'),
    '  },',
    '  "tokenColors": [',
    ruleLines.join(',\n'),
    '  ]',
    '}',
    ''
  ].join('\n')
}

function manifestPaths(family: 'themes' | 'terminalThemes'): Map<string, string> {
  const manifest = readJson(path.join(ROOT, 'orca-plugin.json'))
  const contributes = isRecord(manifest) && isRecord(manifest.contributes) ? manifest.contributes : {}
  const list = Array.isArray(contributes[family]) ? (contributes[family] as Contribution[]) : []
  return new Map(list.map((c) => [c.id, c.path]))
}

function main(): void {
  const { values } = parseArgs({
    options: { source: { type: 'string' }, check: { type: 'boolean', default: false } }
  })
  const source = path.resolve(values.source ?? DEFAULT_SOURCE)
  const pkg = readJson(path.join(source, 'package.json'))
  const contributes = isRecord(pkg) && isRecord(pkg.contributes) ? pkg.contributes : {}
  const themes = Array.isArray(contributes.themes)
    ? (contributes.themes as { label: string; path: string }[])
    : []
  if (!themes.length) {
    throw new Error(`${source}/package.json lists no themes`)
  }

  const appPaths = manifestPaths('themes')
  const terminalPaths = manifestPaths('terminalThemes')
  const problems: string[] = []
  const files = new Map<string, string>()

  for (const entry of themes) {
    const id = slug(entry.label)
    const vs = loadVsTheme(path.join(source, entry.path))
    if (vs.type !== 'dark') {
      problems.push(`${id}: only dark themes are supported (orca-rules.ts mirrors dark only)`)
      continue
    }
    const tokens = appTokens(id, vs.colors)
    problems.push(...checkTokens(tokens).map((p) => `${id}: ${p}`))
    const surface = tokens['--editor-surface'] ?? tokens['--background'] ?? ''
    const { rules, droppedScopes } = syntaxRules(id, vs.tokenColors, surface, problems)
    const theme = themeJson(vs.type, tokens, rules)
    const bytes = Buffer.byteLength(theme)
    if (bytes > MAX_THEME_BYTES) {
      problems.push(`${id}: theme file is ${bytes} bytes, Orca's limit is ${MAX_THEME_BYTES}`)
    }
    const terminal = { schemaVersion: 1, mode: vs.type, terminal: terminalColors(vs.colors) }

    const appPath = appPaths.get(id)
    const terminalPath = terminalPaths.get(id)
    if (!appPath || !terminalPath) {
      problems.push(`${id}: orca-plugin.json needs a themes and a terminalThemes entry with id "${id}"`)
      continue
    }
    files.set(appPath, theme)
    files.set(terminalPath, `${JSON.stringify(terminal, null, 2)}\n`)
    const notes = [
      `${Object.keys(tokens).length} tokens`,
      `${rules.length} syntax rules`,
      `${bytes} bytes`,
      droppedScopes ? `${droppedScopes} descendant scopes dropped` : '',
      vs.dropped.length ? `ignored: ${vs.dropped.join(', ')}` : ''
    ].filter(Boolean)
    console.log(`${id}: ${notes.join(', ')}`)
  }

  if (problems.length) {
    console.error(`\n${problems.length} problem(s); nothing written:`)
    for (const p of problems) {
      console.error(`  - ${p}`)
    }
    process.exit(1)
  }
  if (values.check) {
    console.log('check passed; nothing written (--check)')
    return
  }
  for (const [rel, content] of files) {
    const file = path.join(ROOT, rel)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, content)
    console.log(`wrote ${rel}`)
  }
  if (!existsSync(path.join(ROOT, 'LICENSE'))) {
    console.warn('warning: no LICENSE file')
  }
}

try {
  main()
} catch (error) {
  console.error(`error: ${(error as Error).message}`)
  process.exit(1)
}
