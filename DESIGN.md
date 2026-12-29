# DataTank Design System

Restrained, near-black B2B engineering interface. Inspired by the calm precision of `tastecode.dev` without copying layout, copy, or assets. Every pixel earns its space.

---

## 1. Color Tokens

| Token | Hex | Purpose |
|---|---|---|
| `--bg` | `#07090A` | Global near-black canvas |
| `--surface` | `#101415` | Flat elevated panels, ledger rows, preview frame |
| `--surface-raised` | `#151B1C` | Subtle hover surface / table header band |
| `--border` | `#1F2728` | Single-pixel hairline dividers and borders |
| `--border-strong` | `#2E3A3C` | Focused / active interactive borders |
| `--text` | `#F2F5F4` | Primary copy & headings (contrast ≥ 16:1 on `--bg`) |
| `--muted` | `#9AA6A4` | Secondary copy & descriptions (contrast ≥ 7.4:1 on `--bg`) |
| `--accent` | `#19C3B1` | Single accent: primary CTA fill, tank active layers, links |
| `--accent-ink` | `#07090A` | Text on `--accent` buttons (contrast ≥ 9:1) |
| `--warn` | `#F2A33A` | **Warnings ONLY** (expiring ≤ 3 days, failed/pending alerts, always paired with icon + text) |
| `--warn-surface` | `#1F180D` | Subtle dark amber tint backing warning text |

No gradient blobs, glassmorphism, neon glows, secondary decorative hues, or stock artwork.

---

## 2. Typography

- **Sans (text & headings):** `Inter`, system-ui fallback. Weights: `400`, `500`, `600`, `700`.
- **Mono (figures, transaction IDs, data labels, units):** `JetBrains Mono`, ui-monospace fallback. Weights: `400`, `500`, `600`.
- **Display headline:** `clamp(2.4rem, 5.2vw, 4.1rem)`, line-height `1.06`, tracking `-0.035em`, `text-wrap: balance`.
- **Section heading:** `clamp(1.5rem, 2.6vw, 2rem)`, line-height `1.18`, tracking `-0.025em`.
- **Body floor:** `1rem` (`16px`), line-height `1.6`, measure `60–68ch`, `text-wrap: pretty`.
- **Data figures:** Always `font-family: var(--font-mono)` with `font-variant-numeric: tabular-nums`.

---

## 3. Layout & Spacing

- **Container:** `max-width: 1120px`, horizontal padding `20px` (mobile `360px`) / `32px` (desktop `1440px`).
- **Spacing scale (4px base):** `4, 8, 12, 16, 24, 32, 48, 64, 96, 120`.
- **Rhythm:** Tight within groups (`8–16px`), generous between sections (`80–112px`).
- **Flat hierarchy:** Hairline borders (`1px solid var(--border)`) and whitespace separate content. **Never nest cards inside cards.** **No eyebrows/kickers above headings.** **No one-sided accent bars on rounded boxes.** **No icon-tile grids.**
- **Touch targets:** Minimum `48px` height on primary/secondary buttons, `44px` on nav controls.
- **Browser chrome:** Custom `::selection`, `caret-color`, thin dark scrollbars, and `2px solid var(--accent)` focus-visible outlines.

---

## 4. Motion (`emil-design-eng`)

- **Curves:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` · `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
- **Properties:** `transform` and `opacity` only (plus explicit `background-color` / `border-color` on hovers). **Never `transition: all`.**
- **Durations:** Press/hover `140–180ms`, state transitions (tank level / ledger row arriving) `260ms`, maximum `300ms`.
- **Gating:** Hover effects wrapped in `@media (hover: hover) and (pointer: fine)`. All transform motion disabled under `@media (prefers-reduced-motion: reduce)`.
- **Restraint:** Only animate where motion explains state (e.g., interactive tank layer level change on the Home preview).

---

## 5. Accessibility & Honesty Rules

- Never rely on colour alone: `#F2A33A` expiry/warning states always pair with an icon and explicit text (`Expiring in 2d`, `Pending`, `Failed`).
- Visible keyboard focus ring on every interactive element.
- **Sample data** is always visibly labelled `Sample data`.
- **Simulated API** is stated in the header, hero, preview, and footer.
- **No** telecom brand names, invented customers, logos, testimonials, retention lift numbers, or legal compliance claims.
