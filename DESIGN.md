---
name: ChronoTrace Coral
world: coral
genre: modern-minimal
description: Repository-scale causal incident forensics designed in Hallmark Coral — warm cotton stationery on a daylight felt desk, General Sans & Geist Mono, letterpress card controls, and pressed coral ink exclusively for settled verdicts and focus.
colors:
  paper: "oklch(97% 0.006 55)"
  paper-2: "oklch(94.5% 0.007 55)"
  paper-3: "oklch(91.5% 0.009 55)"
  cotton: "oklch(98.8% 0.0045 80)"
  desk: "oklch(94.3% 0.008 64)"
  ink: "oklch(21% 0.012 38)"
  ink-2: "oklch(29% 0.013 40)"
  print: "oklch(23% 0.012 38)"
  muted: "oklch(47% 0.013 45)"
  rule: "oklch(87% 0.009 55)"
  rule-2: "oklch(81% 0.011 55)"
  board: "oklch(22% 0.011 40)"
  board-type: "oklch(96.5% 0.006 70)"
  accent: "oklch(74% 0.125 30)"
  accent-2: "oklch(54% 0.165 29)"
  accent-ink: "oklch(21% 0.012 38)"
  paid: "oklch(55.5% 0.15 33)"
  focus: "oklch(54% 0.17 30)"
typography:
  display:
    fontFamily: "General Sans, Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  body:
    fontFamily: "General Sans, Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  figure:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
rounded:
  card: "8px"
  input: "6px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-ink:
    backgroundColor: "{colors.board}"
    textColor: "{colors.board-type}"
    rounded: "{rounded.card}"
    padding: "12px 24px"
  button-card:
    backgroundColor: "{colors.cotton}"
    textColor: "{colors.print}"
    rounded: "{rounded.card}"
    padding: "12px 20px"
---

## Overview

ChronoTrace follows the **Hallmark Coral (`modern-minimal`, `light/grotesk-sans/warm`)** visual system paired with **Impeccable** and **UI/UX Pro Max** craft discipline: fine cotton stationery resting on a warm grey felt desk lit cleanly from the left. Records, commit slips, diffs, and recall comparisons look and behave like physical archival sheets with real edge lighting and right-falling shadows rather than generic glow-heavy dark templates.

## Colors

- **Felt Desk & Warm Paper Grounds:** Primary hero canvas uses `--color-desk: oklch(94.3% 0.008 64)` under a subtle daylight wash from top-left and generated SVG felt grain (`felt.svg`). Section surfaces alternate cleanly onto `--color-paper: oklch(97% 0.006 55)` and `--color-paper-2: oklch(94.5% 0.007 55)`.
- **Cotton Stationery Sheets:** Active workspace cards, incident reports, and index rows sit on `--color-cotton: oklch(98.8% 0.0045 80)` with `--tex-cotton` (`cotton.svg`) and `--color-print: oklch(23% 0.012 38)` ink.
- **Restrained Coral Ink:** Warm coral (`--color-paid: oklch(55.5% 0.15 33)`, `--color-accent-2: oklch(54% 0.165 29)`, `--color-focus: oklch(54% 0.17 30)`) is reserved exclusively for settled forensic verdicts (`Traced · 3/3`), broken invariant notices, link hover underlines, and keyboard `:focus-visible` outlines. Never used as full-bleed bands or decorative fills.
- **Dark Ink Board Band:** One calm bottom architectural band (`--color-board: oklch(22% 0.011 40)` with `--color-board-type: oklch(96.5% 0.006 70)`) anchors the pipeline breakdown.

## Typography

- **Display (`General Sans 600`):** Tight `-0.03em` tracking, sentence case, roman numerals, crisp line height (`1.02`–`1.08`), `text-wrap: balance`, with `Geist Sans` bundled locally as a zero-FOIT fallback.
- **Prose & Controls (`General Sans 400 / 500`):** Sentence-case labels (`--color-muted`) and plain, specific explanatory prose (`max-width: 65ch`). Never uppercase tracked-caps badges or decorative mono labels.
- **Tabular Figures & Code (`Geist Mono 400 / 500`):** Used strictly for commit SHAs, stack traces, unified diffs, file paths, and aligned column telemetry numbers (`tabular-nums`).

## Layout

1. **Top Navigation Bar:** Warm translucent header with vector emblem, `ChronoTrace` wordmark, concise section anchors (`Workbench`, `Savant vs. RAG`, `Pipeline`), pressed-groove execution switcher (`Live API` | `Cached replay`), and cotton `Export` control.
2. **Hero Stationery Desk Showcase (`HeroDeskShowcase`):** Two-column asymmetry over `--color-desk` — left editorial headline, one concise value sentence, `.btn--ink` + `.btn--card` CTAs; right interactive layered cotton dossier (`Incident report`, clickable 3-commit causal slips, SVG ink stamp filter verdict `Traced · 3/3`).
3. **Interactive Forensic Workbench (`#workbench`):** Sticky/structured target intake rail (`Presets (3)` / `Public GitHub`, `Low effort` / `High effort`, index list, crash trace, primary `.btn--ink` runner) paired with telemetry strip, archival SVG commit arc graph, two-player Savant vs. RAG recall comparison, unified diff viewer, and stateful follow-up thread.
4. **Dark Ink Board Pipeline (`#architecture`):** Three crisp cotton slips resting on `--color-board` detailing SubQ Snap pre-scoring, Savant 4M full-context ingestion, and stateful `previous_response_id` follow-ups.

## Elevation & Depth

Single directional light source from top-left (`--edge-stock` lit top/left inner bevel + hairline border; `--cast-stock` subtle warm shadow falling down-right). Hovering interactive letterpress cards lifts `-1px` to `--cast-stock-lift`; pressing depresses `1px`. Choice grooves use `--press-groove` recessed shadows inside cotton. Zero neon glows or glassmorphism.

## Shapes

Consistent tactile radii: `8px` (`--radius-card` / `--radius-stock`) on cotton sheets and letterpress buttons, `6px` (`--radius-input`) on form controls, `12px` on pressed choice grooves, and `1px` `--color-rule` dividers between ledger rows.
