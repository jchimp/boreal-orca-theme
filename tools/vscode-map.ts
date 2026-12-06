// Which VS Code workbench color fills each Orca token. For each token the first key the theme
// sets (and that is not fully transparent) wins; tokens left out are derived by Orca.
//
// Adapted from tools/import-vscode-theme/color-map.mjs in stablyai/orca-plugins (MIT), so this
// plugin maps colors the same way Orca's own importer does. Additions are marked.

export const APP_TOKEN_SOURCES: Readonly<Record<string, readonly string[]>> = {
  '--background': ['editor.background'],
  '--editor-surface': ['editor.background'],
  '--foreground': ['editor.foreground', 'foreground'],
  '--card': ['editorGroupHeader.tabsBackground', 'panel.background'],
  '--popover': ['editorWidget.background', 'menu.background', 'quickInput.background'],
  '--popover-foreground': ['editorWidget.foreground', 'menu.foreground', 'quickInput.foreground'],
  '--primary': ['button.background'],
  '--primary-foreground': ['button.foreground'],
  '--secondary': ['button.secondaryBackground'],
  '--secondary-foreground': ['button.secondaryForeground'],
  '--muted': ['input.background'],
  '--muted-foreground': ['descriptionForeground', 'editorLineNumber.foreground'],
  '--accent': ['list.hoverBackground', 'list.inactiveSelectionBackground'],
  '--accent-foreground': ['list.hoverForeground'],
  '--border': ['panel.border', 'editorGroup.border', 'widget.border', 'contrastBorder'],
  '--input': ['input.border'],
  // Change: cursor first. Orca paints the editor cursor with --ring, so the VS Code cursor color
  // wins over focusBorder. Focus rings follow it.
  '--ring': ['editorCursor.foreground', 'focusBorder'],
  '--chart-1': ['charts.blue'],
  '--chart-2': ['charts.green'],
  '--chart-3': ['charts.yellow'],
  '--chart-4': ['charts.purple'],
  '--chart-5': ['charts.orange'],
  '--sidebar': ['sideBar.background'],
  '--sidebar-foreground': ['sideBar.foreground'],
  '--sidebar-border': ['sideBar.border'],
  '--worktree-sidebar-active': ['list.inactiveSelectionBackground'],
  '--worktree-sidebar-active-border': ['list.inactiveFocusOutline'],
  '--host-badge': ['badge.background'],
  '--host-badge-foreground': ['badge.foreground'],
  '--tab-bar': ['editorGroupHeader.tabsBackground'],
  '--tab-active': ['tab.activeBackground'],
  '--tab-active-foreground': ['tab.activeForeground'],
  '--tab-active-indicator': ['tab.activeBorderTop', 'tab.activeBorder'],
  '--tab-inactive': ['tab.inactiveBackground'],
  '--tab-inactive-foreground': ['tab.inactiveForeground'],
  '--split-divider': ['editorGroup.border'],
  '--split-divider-hover': ['sash.hoverBorder'],
  '--chat-user-message': ['chat.requestBackground'],
  '--chat-inline-code': ['textPreformat.background'],
  '--chat-inline-code-foreground': ['textPreformat.foreground'],
  '--chat-code-block': ['textCodeBlock.background'],
  '--text-link': ['textLink.foreground'],
  // Addition: without it Orca selects text with --ring at 30%, not the theme's selection color.
  '--editor-selection': ['editor.selectionBackground'],
  '--diff-added': ['gitDecoration.addedResourceForeground', 'editorGutter.addedBackground'],
  '--diff-added-background': [
    'diffEditor.insertedLineBackground',
    'diffEditor.insertedTextBackground'
  ],
  '--diff-added-emphasis': ['diffEditor.insertedTextBackground'],
  '--diff-added-gutter': ['diffEditorGutter.insertedLineBackground'],
  '--diff-removed': ['gitDecoration.deletedResourceForeground', 'editorGutter.deletedBackground'],
  '--diff-removed-background': [
    'diffEditor.removedLineBackground',
    'diffEditor.removedTextBackground'
  ],
  '--diff-removed-emphasis': ['diffEditor.removedTextBackground'],
  '--diff-removed-gutter': ['diffEditorGutter.removedLineBackground'],
  '--git-decoration-added': ['gitDecoration.addedResourceForeground'],
  '--git-decoration-modified': ['gitDecoration.modifiedResourceForeground'],
  '--git-decoration-deleted': ['gitDecoration.deletedResourceForeground'],
  '--git-decoration-renamed': ['gitDecoration.renamedResourceForeground'],
  '--git-decoration-untracked': ['gitDecoration.untrackedResourceForeground'],
  '--git-decoration-copied': ['gitDecoration.addedResourceForeground'],
  '--git-decoration-ignored': ['gitDecoration.ignoredResourceForeground']
}

/** Tokens Orca accepts translucent. Every other token must be opaque, so a translucent VS Code
 *  color is painted onto the editor background first. */
export const TRANSLUCENT_TOKENS: ReadonlySet<string> = new Set([
  '--border',
  '--input',
  '--sidebar-border',
  '--worktree-sidebar-active',
  '--worktree-sidebar-active-border',
  '--host-badge',
  '--split-divider',
  '--split-divider-hover',
  '--chat-user-message',
  '--chat-inline-code',
  '--chat-code-block',
  '--editor-selection',
  '--diff-added-background',
  '--diff-added-emphasis',
  '--diff-added-gutter',
  '--diff-removed-background',
  '--diff-removed-emphasis',
  '--diff-removed-gutter'
])

/** VS Code keys for each terminal slot, first set wins. */
export const TERMINAL_SOURCES: Readonly<Record<string, readonly string[]>> = {
  background: ['terminal.background', 'panel.background', 'editor.background'],
  foreground: ['terminal.foreground', 'editor.foreground', 'foreground'],
  cursor: ['terminalCursor.foreground', 'editorCursor.foreground'],
  cursorAccent: ['terminalCursor.background'],
  selectionBackground: ['terminal.selectionBackground', 'editor.selectionBackground'],
  selectionForeground: ['terminal.selectionForeground'],
  black: ['terminal.ansiBlack'],
  red: ['terminal.ansiRed'],
  green: ['terminal.ansiGreen'],
  yellow: ['terminal.ansiYellow'],
  blue: ['terminal.ansiBlue'],
  magenta: ['terminal.ansiMagenta'],
  cyan: ['terminal.ansiCyan'],
  white: ['terminal.ansiWhite'],
  brightBlack: ['terminal.ansiBrightBlack'],
  brightRed: ['terminal.ansiBrightRed'],
  brightGreen: ['terminal.ansiBrightGreen'],
  brightYellow: ['terminal.ansiBrightYellow'],
  brightBlue: ['terminal.ansiBrightBlue'],
  brightMagenta: ['terminal.ansiBrightMagenta'],
  brightCyan: ['terminal.ansiBrightCyan'],
  brightWhite: ['terminal.ansiBrightWhite']
}
