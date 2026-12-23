# Design system

The site should read like a well-made annual report written by one person: quiet chrome, careful words, and one moment people remember. That moment is the ledger at the top.

## Direction

- **Product:** a portfolio for a finance and analytics MBA joining corporate FP&A, read by recruiters, hiring managers, and classmates.
- **Character:** exact, calm, a little warm.
- **World:** ledgers, annual reports, footnoted exhibits, and the dot-matrix look of a unit chart.
- **Moments:** the 4,000-dot ledger, and the exhibits that run live in the page.
- **Signature:** squares. The brand mark, the favicon, the section markers, the dots, and the footnote style all come from the same 2px-radius square.

## Color

One dark theme, ink, for the whole page. The page used to cross-fade into a light paper theme for the record and the exhibits, and readers found the jump from black to near-white dazzling, so it never switches now. Depth comes from lightness: panels sit one step lighter than the page, controls one step lighter again.

| Token | Ink | Use |
|---|---|---|
| `--bg` | `#100F0D` | page |
| `--surface` | `#171613` | panels |
| `--raised` | `#201E1A` | controls, image backgrounds |
| `--fg` | `#EFE9DE` | primary text |
| `--fg2` | `#ABA498` | secondary text |
| `--fg3` | `#878074` | muted text, axes |
| `--accent` | `#EA6A47` | the one accent |

No large light surfaces. Every embed is dark too: the Gael demo and the H-1B explorer (its own repo) use the same warm dark palette. If an embed ever has to be a light page, put it behind a button so it loads only when someone asks. Shadows stay off on dark; a panel is set apart by its border and its lighter fill.

All text pairs were checked at 4.5:1 or better. The accent marks one thing per view: the active chapter dots, the current policy, the money lost to fees, the busiest concert year. Hairlines are `--line` and `--line2`, the text color at low opacity. No gradients on surfaces, no glows, no colored shadows.

## Type

- **Instrument Serif** for display only: the name, section and chapter titles, figures. 400 weight, tight tracking at large sizes.
- **Inter** for everything else, 400 to 600. Tabular numbers wherever figures line up.
- A system mono only for the rule code in Exhibit 1.
- Sentence case everywhere. No uppercase tracked labels, no italic emphasis.

## Layout

- Max content width 1320px with a fluid gutter. Spacing on a 4px grid.
- The ledger is a sticky full-height canvas with the chapter text scrolling past on the left (desktop) or underneath as solid panels (tablet and phone).
- The record is a table of native `<details>` rows: compact at rest, scope, results, and tools when open.
- Exhibits share one frame: number, title, two short paragraphs, links and tags, then the working panel and a one-line note on what is real and what is illustrative.

## The ledger

4,000 particles drawn with `fillRect` on one canvas, DPR capped at 2. Each chapter is a layout function that sets a target position, size, opacity, and color mix for every particle. Transitions run about 1.1 seconds with an ease-out and a left-to-right wave delay, and the animation loop stops once everything settles. With reduced motion, layouts snap.

Every layout is an illustration of how a model works, drawn from seeded random numbers. None of it is company data: no customer counts, revenue, or funding appear anywhere on the page.

| Step | Key | What it shows |
|---|---|---|
| Hero | Illustration | a plain grid |
| Nubank 2020 | 1 applicant | applicants ranked by score; below the cutoff dims, the A/B test slice turns accent |
| Klar 2022 | 1 applicant | dots sized by expected value; the most valuable tenth turns accent |
| Nubank 2023 | 1 cohort-month | a vintage triangle; accent deepens as losses mature |
| Kontempo 2024 | 1 business | five risk grades from the scorecard; the declined grade turns accent |
| Tepper 2025 | 1 course | one square per MBA course, a column per mini; the last semester turns accent, the capstone is one wide block under both of its minis |
| NVIDIA 2026 | 1 GPU | sixteen quarters stacked by vertical; the forecast quarters turn accent |

Each caption starts with "Illustration." so no reader takes a shape for a real number.

## Photographs

A block inside Off the clock: a three-column grid of 3:2 frames, the first one twice the size. Each frame links to its 1600px file and opens in a dark lightbox (arrows, swipe, Esc). No captions or places unless Jaime gives them.

To add a photo: export it at 800 and 1600px wide as JPEG and WebP with no metadata into `assets/img/photos/` (`name-800.jpg`, `name-1600.webp`, and so on), copy one `<li>` in `.photo-grid`, and write its alt text. Add `class="is-lead"` to the one that should lead.

## Charts

One accent per chart, thin marks, a recessive grid, direct labels only where they help, and a hover tooltip on every plot. The concert chart labels only the peak year. The fee chart labels its two lines at their ends and lets the accent area match the accent "Lost to fees" figure above it. The policy chart shows all 64 rule combinations faintly, the efficiency path, the random-cut baseline, and the current policy; clicking a combination applies it.

## Motion

- Reveals: 12px rise and fade, once, via IntersectionObserver.
- Hover: color and background only, 150 to 200ms.
- Everything respects `prefers-reduced-motion`.

## Accessibility and performance

- One `<h1>`, sections as `<h2>`, landmarks, skip link, visible focus rings.
- The canvas is `aria-hidden`; each chapter carries a screen-reader description of its visual.
- Footnotes are real links to the notes list, with a popover on hover, focus, or first tap.
- Fonts are self-hosted and preloaded. The Gael demo, the H-1B explorer, and the Spotify player load lazily.
- Asset links carry a `?v=` date; bump it when CSS or JS changes so returning visitors get the new files.

## Writing rules

- Verdict first, numbers inside sentences, plain words.
- No em or en dashes, no "not X but Y", no arrows in text, straight quotes, Oxford comma.
- Headlines and labels end without a period.
- Every figure on the page traces to a note. Company results (customers, revenue, funding, model metrics) stay on the résumé and off the page.
