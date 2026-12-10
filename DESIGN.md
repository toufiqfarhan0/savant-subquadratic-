---
name: ChronoTrace Arcade
world: arcade
description: Repository-scale causal incident forensics built around an after-hours arcade cabinet aesthetic (Hallmark Arcade ember/grille).
colors:
  paper: "oklch(14% 0.04 312)"
  paper-2: "oklch(18.5% 0.042 312)"
  paper-3: "oklch(23% 0.045 312)"
  ink: "oklch(95% 0.014 315)"
  ink-2: "oklch(87% 0.018 315)"
  muted: "oklch(71% 0.024 315)"
  rule: "oklch(34% 0.05 312)"
  accent: "oklch(66% 0.215 40)"
  accent-2: "oklch(88% 0.195 115)"
  accent-ink: "oklch(14% 0.04 312)"
  focus: "oklch(88% 0.195 115)"
  crt-r: "oklch(63% 0.24 25)"
  crt-g: "oklch(80% 0.25 140)"
  crt-b: "oklch(60% 0.24 265)"
  crt-c: "oklch(78% 0.14 200)"
  shade: "oklch(8% 0.02 315)"
typography:
  display:
    fontFamily: "Bungee, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "0em"
  body:
    fontFamily: "Chivo, ui-sans-serif, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  figure:
    fontFamily: "Silkscreen, monospace"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0em"
rounded:
  card: "4px"
  pill: "0px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.card}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "10px 16px"
---

## Overview

ChronoTrace adopts the **Hallmark Arcade (`ember/grille`)** visual world: an after-hours arcade cabinet that is loud and lit through high-contrast colour, display lettering, CRT aperture-grille screens, and physical press mechanics rather than generic glow gradients or cartoon sprites.

## Colors

- **Ground & Cabinet Surfaces:** Deep aubergine CRT ground (`--color-paper: oklch(14% 0.04 312)`), recessed wells (`--color-paper-2: oklch(18.5% 0.042 312)`), and elevated bands (`--color-paper-3: oklch(23% 0.045 312)`), bounded by hairline `--color-rule: oklch(34% 0.05 312)`.
- **Loud Two-Player Inks:** **Ember** (`--color-accent: oklch(66% 0.215 40)`) leads primary controls, active cursor menu rows, and RAG blind-spot contrast; **Acid** (`--color-accent-2: oklch(88% 0.195 115)`) answers with high-score metrics, hard offset shadows, and keyboard focus outlines.
- **CRT Channels (`.crt`):** Subpixel RGB aperture grille (`--color-crt-r`, `--color-crt-g`, `--color-crt-b`, `--color-crt-c`) paired with static `--color-shade` scanlines strictly on screen frames and display headers, never behind body prose.

## Typography

- **Display (`Bungee 400`):** Uppercase, untracked (`line-height: 1.02`) on the wordmark and marquee `h1` (`<= 28` characters), carrying a single crisp zero-blur RGB channel split (`-1.5px` `--color-crt-r` / `+1.5px` `--color-crt-c`).
- **Heads & Prose (`Chivo`):** Sentence-case `900` heavy headings at `-0.02em` and `1.0` leading; `700` control labels and units; `400` body prose at `1.6` leading.
- **Score Figures (`Silkscreen 700`):** Rendered strictly at `40px+` (`2.5rem+`) for headline telemetry score lines and two-player recall scores (`tabular-nums`), paired with `Chivo 700` units.
- **Diffs & Code (`JetBrains Mono`):** Used exclusively for SHAs, file paths, stack traces, unified diffs, and endpoints.

## Layout

- **Two-Panel Cabinet Stage (`max-width: 1440px`):** Sticky marquee header (`Bungee` RGB split title + `Live API | Cached mode` stepper + `Export Markdown`), asymmetric **Player Intake Rail (`370px`)** with cursor-lit preset rows, and **Main CRT Forensic Stage** featuring:
  1. `Silkscreen` 40px+ telemetry score line across `--rule-bar` columns (`tokens`, `cached`, `reasoning`, `cost`).
  2. `.crt` Aperture-Grille Causal Graph (`>= 640px` interactive SVG + `< 640px` vertical step controller).
  3. Two-Player Recall Split (Player 1 **SubQ Savant 4M** keyed Acid vs. Player 2 **Chunked RAG** keyed Ember).
  4. Colorized Diff Well & Stateful Follow-Up Thread.

## Elevation & Depth

Zero Gaussian blur shadows anywhere. Primary buttons and key pressable panels use hard zero-blur offset block depth (`box-shadow: 6px 6px 0 var(--color-accent-2)`), slamming toward the offset on press (`translate: 3px 3px; box-shadow: 2px 2px 0 var(--color-accent-2)`). Wells step up cleanly in aubergine tone (`--color-paper-2`) bounded by `--rule-bar: 2px` borders.

## Shapes

Strict `--rule-bar: 2px` borders on wells and controls, `--rule-hair: 1px` dividers between ledger rows, `4px` (`--radius-card`) on buttons and cabinet panels, and `0px` (`--radius-pill`) square tags and inputs.

## Components

- **Cursor Row Menu:** Selected incident preset snaps immediately (`steps(1)`) to solid Ember background with dark `--color-accent-ink` typography.
- **Coin-Op Press Action:** Primary trace button combines Ember fill, `--color-ink` `2px` border, Acid offset shadow, and mechanical active depression.
- **CRT Causal Screen:** `.crt::after` static 1px RGB grille + horizontal scanline overlay sits strictly inside the graph and marquee screen frames (`pointer-events: none`).

## Do's and Don'ts

- **Do:** Keep Ember and Acid alternating cleanly like Player 1 vs. Player 2 across figures, controls, and recall comparisons.
- **Don't:** Use soft blurred drop shadows, phosphor outer halos, magenta-cyan gradients, drawn controller/joystick sprites, or small (`< 40px`) Silkscreen copy.
