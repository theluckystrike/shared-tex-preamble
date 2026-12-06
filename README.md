# Shared TeX Preamble

<a href="https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565&frequency=one-time&metadata_source=shared-tex-preamble"><img alt="Pro is 29 dollars once or 9 dollars a month on GitHub Sponsors" src="https://img.shields.io/badge/Pro-%2429%20once%20or%20%249%2Fmonth-ea4aaa?logo=githubsponsors&logoColor=white"></a>

Shared TeX Preamble loads TeX commands from one file in your vault into the math engine of Obsidian. Write `\newcommand{\R}{\mathbb{R}}` one time, and each note can use `\R` in `$...$` and `$$...$$` math. The plugin uses only the public Obsidian API (`loadMathJax` and `renderMath`) and no Node or Electron API, so it can load on Obsidian for phones and tablets too. The end-to-end tests ran in an emulated phone window on desktop. A real phone or tablet was not tested.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/shared-tex-preamble.gif" alt="Reload the shared macros, read two math notes, switch to the Physics library and preview the Draft library" width="720">

## Quick start

1. Create a note named `Macros.md` with a `$$` block of definitions:

```tex
$$
\newcommand{\R}{\mathbb{R}}
\newcommand{\norm}[1]{\left\lVert #1 \right\rVert}
\DeclareMathOperator{\tr}{tr}
$$
```

2. Open "Settings → Shared TeX Preamble" and select the file in "Macro file". The plugin loads it at once.
3. Write `$\norm{x} \in \R$` in a note. The note shows the norm and the set of real numbers.
4. After a change to the macro file, run "Reload the macro file".

## Features

### One macro file for the whole vault

Select one Markdown, `.tex` or `.sty` file in the settings. The plugin reads these definitions: `\newcommand`, `\renewcommand`, `\providecommand`, `\def` and `\DeclareMathOperator`. In a Markdown file, put the definitions in a `$$` block or in a code block marked `tex` or `latex`. A Markdown file without such a block is read as TeX after its front matter. `\providecommand` defines a command only when the math engine does not have it yet. A `%` starts a comment, and `\%` is a percent sign.

The plugin loads the file once at startup, after the math engine of Obsidian is ready. Then it draws each open Reading view again. You do not have to open the macro file first.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/reading-view.png" alt="A linear algebra note in Reading view with inner products, norms and the trace drawn from shared macros" width="720">

### The same commands in each note

The definitions go to the math engine, not into your notes. Two notes that use `\E` or `\Var` get the same output, and neither note changes. If you share a note, the other person also needs the macro file, or the commands show as red text.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/two-notes.png" alt="A probability note and a linear algebra note side by side, both using the shared macros" width="720">

### Reload with a command or on save

After you edit the macro file, run "Shared TeX Preamble: Reload the macro file" from the command palette, or select "Reload the macros" in the settings. The plugin reads the file again, gives the definitions to the engine and draws each open Reading view again. A notice tells you how many definitions loaded and how many Reading views it refreshed.

If you prefer automatic updates while editing, turn on "Auto-reload when the macro file changes" in Settings. Saving the active macro file then reloads your definitions after a short pause and refreshes open Reading views.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/reload-notice.png" alt="A notice after reload: ten definitions loaded and the Reading views refreshed" width="720">

### Insert a macro from the active preamble

Run "Shared TeX Preamble: Insert a macro from the active preamble" while editing a Markdown note to search all commands in your active macro file by name or replacement body. Selecting a macro inserts it at the cursor with empty braces for required arguments and places the cursor inside the first pair of braces.

### Notices for problems

A notice names the problem and the line.

- The file does not exist. The notice gives the path. The plugin creates no file.
- The file has no definitions.
- A definition has no replacement text, a brace that does not close, or uses `#2` with one argument. The other definitions in the file still load.
- The engine rejects a definition.

Package commands are not loaded. If the file has `\require`, `\usepackage`, `\RequirePackage`, `\input` or `\include`, the plugin rejects the whole file before the engine sees it. No definition from that file loads, and no package is downloaded.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/error-notice.png" alt="A notice that reports a parse error on line 4 of the draft macro file" width="720">

### Named macro libraries (Pro)

Add libraries in the settings, each with a name and a file, for example "Physics" for bra-ket notation and "Course" for a class. Select the active library in the settings or with "Shared TeX Preamble: Select a macro library". The plugin loads the library at once. At startup it loads the active library while Pro is on. Select "Macro file" to go back to the free file.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/library-switch.png" alt="A quantum mechanics note with kets and commutators after the Physics library loaded" width="720">

### Library preview with errors (Pro)

Run "Shared TeX Preamble: Preview a macro library" and select a library. A table shows each definition with its line, its argument count, a sample call and the result. Problems show above the table. The plugin expands each sample with its own expander and sends only the expanded math to the engine. So the preview adds no command to the engine, and a library that is not active stays inactive.

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/library-preview.png" alt="The preview of the Draft library: five definitions with samples, a missing replacement text and a sample error" width="720">

## Install

1. Open "Settings → Community plugins", select "Browse" and search for "Shared TeX Preamble".
2. Select "Install" and then "Enable".

For a manual install, copy `main.js`, `manifest.json` and `styles.css` from the release into `<vault>/.obsidian/plugins/shared-tex-preamble/` and enable the plugin. You need Obsidian 1.13.4 or later.

## Usage

1. Create a note named `Macros.md` with a `$$` block of definitions:

   ```tex
   $$
   \newcommand{\R}{\mathbb{R}}
   \newcommand{\norm}[1]{\left\lVert #1 \right\rVert}
   \DeclareMathOperator{\tr}{tr}
   $$
   ```

2. Open "Settings → Shared TeX Preamble" and select the file in "Macro file". The plugin loads it at once.
3. Write `$\norm{x} \in \R$` in a note. The note shows the norm and the set of real numbers.
4. After a change to the macro file, run "Reload the macro file".

An optional first argument works as in LaTeX: `\newcommand{\avg}[2][N]{\frac{1}{#1} \sum #2}` gives `\avg{x}` with N and `\avg[M]{x}` with M.

## Settings

After a minor or major update, this plugin opens one What's new tab in the background. The tab and settings card suggest other NoteMods plugins and Zovo Chat and link to notemods.com for feedback ([privacy](https://notemods.com/privacy/)). The tab sends no data. Turn the tab off in Settings.

| Setting | What it does |
| --- | --- |
| Macro file | The vault file with your definitions: `.md`, `.tex` or `.sty`. |
| Reload the macros | Loads the file again. The description shows the result of the last load. |
| Auto-reload when the macro file changes | Optional toggle. Reloads the active macro file after you save edits and refreshes open Reading views. |
| Removed definitions | A note that explains the limit below. |
| Named libraries (Pro) | A list of libraries, each with a name and a file. |
| Active library (Pro) | The library to load in place of the macro file. |
| Preview a library (Pro) | Opens the preview for a library. |
| Pro | The GitHub Sponsors sign in and status. |

<img src="https://raw.githubusercontent.com/theluckystrike/shared-tex-preamble/HEAD/docs/settings.png" alt="The settings tab with the macro file, the reload row, the note about removed definitions and the Pro libraries" width="720">

The math engine keeps each definition until Obsidian restarts. When you remove a definition from the file, notes can still use it until you restart the app. A changed definition takes effect at the next reload. When you switch libraries, commands of the old library stay usable until a restart, unless the new library defines the same name.

## FAQ

### Does the plugin change my notes?

No. It reads one file and writes no file. The tests check that the note text is the same after a load and after a reload.

### Which Obsidian versions did you test?

The end-to-end tests ran on Obsidian 1.13.4 (MathJax 3) and 1.14.4 (MathJax 4), each in a desktop window and in an emulated phone window of 390 by 844 pixels.

### Does Live Preview update?

Not by itself. Reload draws only Reading views again. Live Preview was not tested. A formula there can keep its old drawing until Obsidian draws it again.

### Does it reload when I save the macro file?

By default, no. Turn on "Auto-reload when the macro file changes" in Settings if you want saves to reload automatically, or run the reload command after an edit.

### Why is my `\usepackage` line rejected?

In MathJax, `\require` asks the engine to load an extension. The plugin loads no extension or package, so it rejects a file with a package command and keeps math loading inside your vault.

## NoteMods Pro

One sponsorship activates Pro in this plugin and across every NoteMods plugin. After 150 licenses sold, the founding tier is closed. Choose between [$29 once for lifetime Pro](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690565&frequency=one-time&metadata_source=shared-tex-preamble) (before the next tier moves to $49 and then $79) or [$9/mo monthly](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690564&frequency=recurring&metadata_source=shared-tex-preamble) with cancel anytime flexibility.

| Plan | Price | Included |
| --- | --- | --- |
| Free | $0 | Core features with no account required |
| NoteMods Pro lifetime | $29 once (next tier $49, then $79) | All Pro features in this plugin and every NoteMods plugin forever |
| NoteMods Pro monthly | $9/mo (cancel anytime) | All Pro features in this plugin and every NoteMods plugin while active |

Explore the [NoteMods starter vault](https://notemods.com/starter-vault/), browse [free NoteMods tools](https://notemods.com/tools/), or use the [quick install guide](https://notemods.com/install-now/) to get set up in minutes.

## Payment, account and network

The core features are free. Pro features need a GitHub Sponsors sponsorship of theluckystrike: $9 a month or more, or $29 once. A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply. Your notes stay readable and editable with or without Pro.

[One payment turns on Pro in every NoteMods plugin](https://notemods.com/pro/).

GitHub handles the payment. Sponsor at https://notemods.com/pro/go?p=shared-tex-preamble&s=readme. You need no account for the free features. Pro needs the GitHub account that sponsors.

Until you select "Sign in with GitHub" in the settings, Shared TeX Preamble makes no network requests. Sign in uses the GitHub device flow. Shared TeX Preamble sends its public client ID and the scope `read:user` to `https://github.com/login/device/code` and shows you a code. While you enter the code at https://github.com/login/device, it asks `https://github.com/login/oauth/access_token` every few seconds to check the sign-in status. The scope permits profile reads only. GitHub needs this access to show the sponsorship tier. It grants no repository scope and no write access.

After sign in, Shared TeX Preamble sends one query to `https://api.github.com/graphql`. It checks if the signed-in account sponsors theluckystrike. It asks for the tier and the total payment to theluckystrike. The plugin reuses a successful check for 7 days. Failed checks can retry after 6 hours. Select Refresh to request an earlier check. It sends no note content, file names or other vault data, and it has no telemetry.

After a successful check, Pro can work offline for up to 14 days. Sign out or a negative sponsorship answer turns Pro off. The plugin stores the GitHub token through the secret storage API of Obsidian. It does not put the token in its saved settings or its local sponsorship data. The local storage of this device keeps your GitHub login, the tier and the time of the last check. Sign out clears the token. You can also revoke the access in your GitHub settings, under Applications.

## Support

Report bugs and feature requests in this repository's issues. Add your Obsidian version, the device and a small macro file that shows the problem.

## 30-second workflow quickstart

1. Create a vault file such as `Macros.md` (or a `.tex` or `.sty` file) with your `\newcommand` or `\DeclareMathOperator` definitions inside a `$$` block or `tex` code block.
2. Open Settings, go to Shared TeX Preamble, and select that file under "Macro file" so the plugin loads your definitions into MathJax right away.
3. Use your shared macros like `$\norm{x} \in \R$` in any note, and run "Reload the macro file" from the command palette whenever you update them.

## Free and Pro comparison

| Feature | Free | NoteMods Pro ($29 once or $9 monthly) |
| --- | --- | --- |
| Core plugin workflow | Included | Included |
| Saved presets and Pro options | Limited | Included across all 278+ NoteMods plugins |
| Activation method | None needed | Instant GitHub sign-in with no license keys |
| Obsidian Starter Vaults | [35 free Starter Vaults](https://notemods.com/starter-vault/) | [35 free Starter Vaults](https://notemods.com/starter-vault/) |

- [Get lifetime Pro ($29 once)](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690565&frequency=one-time)
- [Start monthly Pro ($9/mo, cancel anytime)](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690564&frequency=recurring)
- [Try 60 free Obsidian browser tools](https://notemods.com/tools/)
- [Download 35 Obsidian Starter Vaults](https://notemods.com/starter-vault/)

## Need a custom Obsidian plugin for work

Need custom math tooling, internal vault automation, or a private team plugin? [NoteMods Custom](https://notemods.com/custom/) offers a $199 tweak for targeted fixes, a $999 sprint for a scoped build, and a $9,999 same-day dedicated build when your team can't wait. If you just want Pro across all 278+ existing plugins, [NoteMods Pro](https://notemods.com/pro/) is $9/mo monthly or $29 lifetime.
