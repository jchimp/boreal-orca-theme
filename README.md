# Boreal for Orca

Nord UI colors with VS Code Dark+ syntax highlighting (green comments, yellow functions, teal
types), as a theme plugin for [Orca](https://github.com/stablyai/orca). It is a port of the **Boreal
VS Code theme** ([jchimp/boreal-vscode-theme](https://github.com/jchimp/boreal-vscode-theme)).

| Theme | Editor background | UI source |
|---|---|---|
| Boreal | `#272a30` | Nord Palette — Nord Aurora |
| Boreal Darker | `#252932` | Nord Palette — Nord Aurora Darker |
| Boreal Wave | `#212121` | Nord Wave |

Each variant has an app theme (UI and syntax colors) and a terminal theme (ANSI colors) of the
same name. The plugin is content only: no code runs in Orca.

The plugin also adds a Rust grammar, so `.rs` files get the same colors as in VS Code. See
[Rust highlighting](#rust-highlighting).

## Install

The commands below need the Orca CLI. It comes with the Orca app, but on Windows the installer
does not add it to PATH. The CLI is in `%LOCALAPPDATA%\Programs\orca\resources\bin`. To add that
folder to your user PATH, run this in PowerShell, then open a new terminal:

```powershell
$bin = "$env:LOCALAPPDATA\Programs\orca\resources\bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$bin*") {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$bin", "User")
}
```

To check it: `orca --version`.

Pick one:

- **Development folder (this machine).** Orca reads the folder in place and reloads when files
  change. It skips `node_modules/`, `.git/` and `.orca/`.

  ```sh
  orca plugin dev load .
  ```

  To remove it: `orca plugin dev unload .`

- **From GitHub** (needs a `vX.Y.Z` release tag):

  ```sh
  orca plugin install jchimp/boreal-orca-theme
  ```

Do not use `orca plugin install .` on a working copy. A folder install copies everything,
`node_modules/` included.

Then open **Settings → Appearance**. Pick a Boreal theme, and pick the Boreal terminal theme of
the same name.

## Build

The theme files in `themes/` and `terminal/` are generated. Do not edit them by hand. The source
of truth is the Boreal VS Code extension.

Needs Node 23.6 or later (runs TypeScript with no build step) and the Orca CLI.

```sh
npm install              # TypeScript, for the typecheck only
npm run check            # check colors against Orca's rules; write nothing
npm run build            # write themes/ and terminal/
npm run typecheck
npm run validate         # Orca's own validator: orca plugin validate .
```

By default the build reads `../../VSCode-Themes/jchimp.boreal`. To read another location:
`node tools/build.ts --source <path>`.

### How the build works

| File | What it does |
|---|---|
| `tools/build.ts` | Reads the VS Code themes listed in the extension's `package.json`, follows `include`, writes the Orca files. |
| `tools/vscode-map.ts` | Which VS Code color fills each Orca token. Taken from Orca's own VS Code importer. |
| `tools/orca-rules.ts` | Orca's dark-theme derivations and contrast rules, mirrored from the Orca source. |
| `tools/overrides.ts` | The colors changed so that Orca accepts them. Each fix records the original color and why it changed. |
| `tools/color.ts` | Hex parsing, blending and WCAG contrast. |

The build stops and writes nothing if:

- a color would fail Orca's contrast check (Orca drops such colors at runtime and uses its own),
- an override no longer matches the VS Code color it replaces, or
- a theme file is larger than Orca's 16 KiB limit.

### Differences from the VS Code theme

- **Contrast fixes.** Orca needs 4.5:1 for text, 3:1 for syntax colors and git file names, and
  2:1 for focus rings. A few Boreal colors were moved just far enough to pass, for example
  secondary text and the regex color. See `tools/overrides.ts` for the full list.
- **Opaque colors.** Orca needs opaque text and surfaces, so semi-transparent VS Code colors are
  blended onto the editor background. Borders, diff tints and the selection keep their alpha.
  Terminal colors are always opaque.
- **Not carried over.** `semanticTokenColors` (not supported by Orca) and scope selectors with a
  space, such as `source.css variable` (the official importer drops these too).
- **Fewer UI colors.** Orca has about 75 UI tokens and VS Code has hundreds, so many VS Code
  colors (status bar, activity bar, minimap) have no Orca equivalent.
- **Editor colors from shared tokens.** In Orca's editor, the cursor uses `--ring` (the focus
  ring color), the current-line highlight uses `--accent` (the hover fill), and line numbers use
  `--muted-foreground`. To keep the VS Code cursor, `--ring` comes from `editorCursor.foreground`,
  so focus rings take the cursor color too: teal `#8fbcbb` in Boreal and Boreal Darker, yellow
  `#ebcb8b` in Boreal Wave.

## Rust highlighting

Orca's editor colors Rust with Monaco's basic tokenizer. It knows about eight kinds of token, so
function names, type names and macros all get the same color, whatever the theme says. This
plugin adds the TextMate grammar that VS Code uses for Rust. Orca then colors `.rs` files from the
theme's `tokenColors`, the same as VS Code: functions and macros yellow, types teal, control-flow
keywords purple.

| File | What it is |
|---|---|
| `syntaxes/rust.tmLanguage.json` | Copied unchanged from VS Code 1.148 (`extensions/rust/syntaxes`). VS Code takes it from [dustypomerleau/rust-syntax](https://github.com/dustypomerleau/rust-syntax) at commit `24e041c`. |
| `syntaxes/rust-language-configuration.json` | Comments, brackets and auto-closing pairs, written in Orca's format. |

To update the grammar, copy the new file from a VS Code install or from rust-syntax. The build
does not touch `syntaxes/`.

Things to know:

- **All themes.** Orca uses the grammar for every theme while the plugin is enabled, not only
  for Boreal.
- **No rust-analyzer colors.** In VS Code, rust-analyzer adds semantic colors on top of the
  grammar. Orca does not support semantic tokens, so the result matches VS Code with
  rust-analyzer turned off.
- **`orca plugin validate` does not check grammars.** It accepts a grammar whose `include` points
  at a rule that does not exist. When Orca loads such a grammar it rejects every grammar in the
  plugin, so test a new grammar in Orca before release.

## Credits

- UI colors: [Nord Palette](https://github.com/AvetisDN/nord-palette) by AvetisDN (MIT) and
  [Nord Wave](https://github.com/DimitrisNL/nord-wave) by Dimitrios Lytras.
- Syntax colors: Dark+ from
  [VS Code](https://github.com/microsoft/vscode/tree/main/extensions/theme-defaults) by Microsoft
  (MIT).
- Rust grammar: [rust-syntax](https://github.com/dustypomerleau/rust-syntax) by Dustin
  Pomerleau (MIT), as shipped in VS Code.
- Palette: [Nord](https://www.nordtheme.com) by Arctic Ice Studio (MIT).
- Color mapping and contrast rules: [Orca](https://github.com/stablyai/orca) and
  [Orca plugins](https://github.com/stablyai/orca-plugins) by Stably.

## License

MIT. See [LICENSE](LICENSE), which includes the third-party notices.
