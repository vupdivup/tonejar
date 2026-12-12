# Design system: Lead Sheet

Tone Jar is styled with **Lead Sheet**, a quiet, vintage system based on the hand-copied jazz fake books of the 1970s. It takes four things from them: a cream cover framed in one heavy black rule, comb binding down the spine, chord changes lettered by a copyist's pen, and typewritten index pages. Everything else is stripped away.

The full reference, with live component previews, is the Lead Sheet design system on claude.ai: https://claude.ai/artifact/SGYdNks6TxKVPhMRbUgmJY. This file covers how Tone Jar applies it. The tokens live as CSS custom properties at the top of `src/style.css`, so use those instead of hard-coded values.

## Principles

1. **One figure per screen.** The prompt is hand-lettered, large, in `--ink`, inside the frame. Everything around it is small typed text, mostly in `--ink-muted`.
2. **Paper and ink.** The colors are `--ground`, `--surface`, `--surface-2`, `--ink` and `--ink-muted`. The one accent, `--stamp`, may appear once per screen at most, as a small mark. The app doesn't use it yet.
3. **Ruled, not filled.** Structure comes from rules: the frame, hairlines, underlines and the five-line staff. Corners are square. There are no shadows, gradients or blur.
4. **Hand for content, typewriter for everything else.** Petaluma Script sets prompts, note chips and the brand, which is written on the cover like a fake book's title. Everything else is Courier Prime: buttons, labels, subtitles and settings.
5. **Quiet by default.** If something isn't the prompt or the Next button, it should be smaller, muted, or both.

## Color

There are two themes, chosen by `prefers-color-scheme`. **Paper** (light) is the identity. **Night** (dark) is the same book in a dim room. Check every change in both.

| Token | Paper | Night | Use |
| --- | --- | --- | --- |
| `--ground` | `#ebe3d1` | `#171612` | Page background |
| `--surface` | `#f4eee1` | `#211f1b` | The sheet, the dialog |
| `--surface-2` | `#e0d6c1` | `#2c2924` | Recessed: multi-item tiles, chips, selected option tags |
| `--rule` | `#cbbfa6` | `#3d3932` | Decorative hairlines and the staff. Never the only edge of a control |
| `--control-line` | `#7d725f` | `#857c6c` | Borders of controls (3:1 on every surface) |
| `--ink` | `#1d1b17` | `#ede5d3` | Text, prompts, the frame, selection marks (over 11:1) |
| `--ink-muted` | `#5c5445` | `#a59c8a` | Labels, subtitles, hints (at least 5.1:1) |
| `--fill` / `--on-fill` | ink / `#f4eee1` | ink / `#171612` | The one solid object: the Next board (and Done in settings) |
| `--stamp` | `#9a3b2e` | `#d77a66` | A single small accent mark |
| `--binder` | `#1d1b17` | `#5c564d` | Comb-binding slots (decoration only) |

Selection is never a solid fill. A chosen tab or count is bold `--ink` with a `--rule-heavy` underline. A chosen option tag in settings keeps regular weight, with `--ink` text and an ink border on `--surface-2`. Filters, where any number can be on, use a ticked box instead (see Filters below), so several on at once never join into one heavy bar.

## Type

| Family | Token | Sets |
| --- | --- | --- |
| Petaluma Script | `--font-hand` | The brand (`.brand`, underlined with one light pen stroke in `--ink-muted`), prompt titles (`.title`), note and chord chips (`.chip`) |
| Courier Prime | `--font-type` | Everything else: regular, **bold** for buttons, titles and the chosen tab, *italic* for subtitles |

- Prompt titles fit their tile (`--chars`, see `.title`). The ceiling is 96px (6rem) on phones and grows with the screen's short side (`15vmin`) on tablets and desktops, so the prompt reads from the music stand. Subtitles and progression chips scale the same way.
- A long title carries its own line break (a `\n` in `Prompt.title`), and is sized by its longest line: "C♯ minor / pentatonic" stays large instead of shrinking to fit one line.
- Labels (`.kind`, `.per-row-label`, settings `h3`) are typed capitals at 13px with `0.06em` tracking, set by CSS from sentence-case text.
- On portrait tablets (700–960px wide, where the footer stacks, and at least 960px tall) the typed controls step up, because the stand is further from the eye than a phone in the hand: mode tabs to 17px, filters and Per row to 19px. Everything else keeps the phone sizes: landscape and squarer windows are short, and the one-row footer of wider screens has no room for more. Tabs and footer change together, so the tabs never outgrow the filters.
- Buttons and tabs are sentence case: "Next", "Per row".
- Courier Prime has no ♯ or ♭, so `--font-type` falls back to Petaluma for those two glyphs. Always write real ♯ ♭ characters. `font-synthesis: none` stops browsers faking a bold Petaluma, which smears them.
- The fonts are self-hosted in `src/fonts/` (SIL Open Font License, licenses alongside) and precached by the service worker, so the app works offline. Don't load fonts from a CDN.

## Icons

Icons replace words only where they cut clutter and the meaning is plain.

- The set is **Phosphor, Light weight** (MIT), from `@phosphor-icons/core`. Its thin line matches Lead Sheet's 1.5px pen line. Don't mix in other sets or weights.
- `src/icons.ts` imports each icon the app uses as raw SVG, so Vite bundles it and it works offline. Add an icon there, then render it with `icon(name)`.
- Icons are drawn in `currentColor`, so they follow `--ink`, `--ink-muted` and `--on-fill` in both themes. They are 24px by default (`.icon`), 22px in the tabs and 26px on Next; on portrait tablets the tab icons are 26px and the Per row and filter icons grow with their text.
- Icons are decorative (`aria-hidden`). The control must still have a name: a visible label, `aria-label`, or visually hidden text (`.visually-hidden`). An icon-only control also gets a `title`.
- Where an icon appears today: Settings (gear, icon only), the mode tabs (above the label, hidden on screens shorter than 500px), Per row and Filters (rows and funnel icons in place of the label; the funnel is dropped below 400px), the filter checkboxes (`square`, `check-square`, `minus-square`, 20px, 18px below 400px) and Next (arrow after the word). The mode tabs keep their labels, because an icon alone can't say "Solfege".
- The app icon (`public/icon.svg`) is a bound page, full bleed with no frame: three comb slots along the left, and Phosphor's `music-note` filling the page. It is the one place the Fill weight is used, because a Light line is under half a pixel at 16px. The SVG is Paper, and a `prefers-color-scheme` media query inside it switches it to Night, so the browser tab follows the theme. It is the source of the tab icons only (`favicon.ico`, `pwa-64x64.png`), and matches the home-screen icons so the app looks the same everywhere.
- The home-screen icons (`pwa-192x192.png`, `pwa-512x512.png`, the maskable icon and the apple-touch icon) come from `public/icon-launcher.svg`, the same page with smaller marks. Launchers cut icons into their own rounded shapes, so a frame would clash and get clipped, and the marks must clear the crop. The page is full bleed in `--surface` cream, with the slots and note kept inside the maskable safe zone (Android shows only the middle two thirds). It is Paper only. After changing either SVG, run `npm run icons`, which generates from both.

## Space, rules, radius

- Spacing: `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-6` 24 · `--space-8` 32 · `--space-12` 48 · `--space-18` 72.
- Rules: `--rule-heavy` 3px (the frame, selection underlines), `--rule-light` 1px (inner rule, control borders, hairlines).
- Radius: `--radius-0` everywhere, `--radius-1` (2px) on chips only, `--radius-round` for octave dots.
- Touch targets are at least `--space-12`. Next is at least `--space-18` tall.

## The parts, and where they live

| Part | Classes | Notes |
| --- | --- | --- |
| Bound sheet | `.sheet`, `.spine` | The comb binding down the left edge of the practice area. The spine hides below 360px. Use it on the main sheet only. |
| Frame | `.card`, `.card::before` | A heavy ink rule, with a light inner rule `--space-2` inside it (dropped below 400px). The kind (`.card > .kind:first-child`) sits on the top rule. One frame per screen, never nested. |
| Prompt | `.title`, `.subtitle` | Hand-lettered title. The subtitle is typed italic in `--ink-muted`. |
| Multi-item row | `.row.multi .tile` | Recessed `--surface-2` tiles, numbered with typed numerals at the top left. Up to four across, but only two on narrow (640px and below) or portrait screens, so a portrait tablet stacks rows into the frame's height instead of shrinking each title to fit a narrow tile. Above 640px, if stacking would make the page scroll (a squarer window, or 8 to a row), `fitRow` in `main.ts` adds `.across` and the row goes back to four across. |
| Chips | `.chips`, `.chip` | Hand-lettered on `--surface-2`, with octave dots for solfege. On landscape tablets a lone 12-bar blues in the frame sits beside its key. |
| Mode tabs | `.tabs`, `.tab` | Typed index tabs on a `--rule` hairline, each with its icon above the label. The chosen one is bold with a heavy underline. |
| Filters | `.filter-bar`, `.filters .filter` | The mode's high-level filters (Triads, 7ths, Modes…) in the footer: a funnel icon in place of the label, then one typed checkbox per filter, since any number can be on: a Phosphor box before the word, ticked when on, a dash when mixed, empty when off. On and mixed are `--ink`, off is `--ink-muted`; all stay regular weight with no underline, a tier quieter than Per row. Each stands for several options in settings: on when all of them are chosen, off when none are, and mixed (the dash plus a typed count such as "2/3") in between. Tapping one redraws the row. When one line can't hold a mode's filters with every count showing, they sit two by two (`.stacked`, set by `fitFilters` in `main.ts`), so the layout never changes as filters are tapped. A filter that would leave nothing to draw can't be turned off. Solfege has none, so the bar is hidden. Controls stay in the footer: the sheet holds only the prompt. |
| Per row | `.per-row-label`, `.segmented` | A rows icon in place of the label, then the same treatment as the mode tabs. |
| Next | `.next` | A `--fill` board with a `--rule-light` inner rule inset `--space-2`, echoing the frame. The word, then an arrow. Up to 960px wide it spans the screen under Filters and Per row, nearest the thumb; wider, tablets included, the footer is one row: Per row, Next, then Filters. The keyboard hint shows only with a fine pointer, on its own line below. |
| Outline buttons | `.ghost`, `.ghost.icon-button` | Typed bold in a `--control-line` box. Settings is an icon-only, `--space-12` square. |
| Settings | `.settings`, `.toggle` | Option tags are ruled boxes. A five-line staff separates the sections. |

## Motion

A new prompt cuts in, with no fade. Next and Done press down 1px; under `prefers-reduced-motion`, even that is removed. Outline buttons recess to `--surface-2` while pressed.

The browser's own tap highlight (the blue or grey flash on mobile) is turned off app-wide with `-webkit-tap-highlight-color: transparent` on `:root`. Press feedback comes from the controls themselves, in Lead Sheet's own terms. Keyboard focus still shows the `:focus-visible` ink outline.
