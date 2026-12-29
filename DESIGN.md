# DataTank Design System — Product Edition

Near-black B2B product UI with warm, approachable typography, crisp hover feedback, and purposeful motion.

---

## 1. Color Tokens

| Token | Hex | Purpose |
|---|---|---|
| `--bg` | `#07090A` | Primary canvas |
| `--surface` | `#101415` | Flat panels, controls, tables |
| `--surface-raised` | `#161D1E` | Interactive hover elevation & header chrome |
| `--border` | `#1F2728` | Hairline borders & dividers |
| `--border-strong` | `#334345` | Active / hovered borders |
| `--text` | `#F2F5F4` | Primary text |
| `--muted` | `#9AA6A4` | Secondary descriptions |
| `--accent` | `#19C3B1` | Primary CTA, active states, eligible tank layers |
| `--accent-hover` | `#2BD6C4` | Primary hover fill |
| `--accent-ink` | `#07090A` | High-contrast ink on accent buttons |
| `--warn` | `#F2A33A` | **Warnings ONLY** (expiring ≤ 3d, failed/pending/retry, always paired with icon + text) |

No gradient blobs, glass cards, icon tiles, stock art, or nested cards.

---

## 2. Typography (Distinctive Product Pairing)

- **Headings & UI Nav:** `Space Grotesk` (`500`, `600`, `700`) — sharp, modern product character.
- **Body & Controls:** `DM Sans` (`400`, `500`, `600`, `700`) — calm, friendly readability.
- **Data, MB Figures, Transaction IDs:** `IBM Plex Mono` (`400`, `500`, `600`) with `tabular-nums`.

---

## 3. Motion & Interaction (`emil-design-eng` + `choreograph`)

- **Curves:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` · `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
- **Properties:** `transform`, `opacity`, `background-color`, `border-color` only. Never `transition: all`.
- **Durations:**
  - Button / chip hover & press: `150ms` (`translateY(-1px)` on hover, `scale(0.98)` on press).
  - Tab/panel crossfade: `220ms` (`opacity` + `translateY(6px)`).
  - Tank layer level change: `280ms` (`--ease-out`).
  - Arriving ledger row: `240ms` (`opacity` + `translateY(-6px)`).
  - Hero entrance (lead + support): single wave under `300ms` total.
- **Gating:** All hovers wrapped in `@media (hover: hover) and (pointer: fine)`. Transform motion disabled under `@media (prefers-reduced-motion: reduce)`.
