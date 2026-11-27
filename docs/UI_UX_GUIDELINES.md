# Learnify — UI/UX Design System & Guidelines

## 1. Design Philosophy
Learnify combines the clarity of a modern SaaS product (Linear / Stripe) with the warmth and trust of a premier education marketplace.
- **Avoid:** Generic AI dashboard clutter, neon/purple-heavy gradients, oversized hero headings, excessive `rounded-3xl` nesting, fake/non-functional buttons, and low-contrast text.
- **Embrace:** Crisp typographic hierarchy, disciplined whitespace, subtle 1px borders, purposeful micro-interactions, and high-contrast accessible surfaces.

## 2. Design Tokens (Centralized in `client/src/styles/index.css` & Tailwind)

### Color Palette (Light Mode Primary + Clean Dark Video Player)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAFB` | Page background |
| `--bg-surface` | `#FFFFFF` | Cards, modals, sidebars |
| `--bg-subtle` | `#F3F4F6` | Secondary surfaces, table headers, skeletons |
| `--text-primary` | `#111827` | Headings, primary copy (contrast > 14:1) |
| `--text-secondary` | `#4B5563` | Subtitles, metadata, descriptions |
| `--text-muted` | `#6B7280` | Captions, placeholders |
| `--brand-primary` | `#2563EB` (Cobalt Blue) | Primary CTAs, active nav, focus rings |
| `--brand-primary-hover` | `#1D4ED8` | Primary button hover |
| `--brand-accent` | `#0D9488` (Teal) | Progress bars, completion badges, learning streaks |
| `--status-success` | `#16A34A` | Approved, Paid, Completed |
| `--status-warning` | `#D97706` | Pending Review, Draft |
| `--status-danger` | `#DC2626` | Rejected, Suspended, Destructive actions |
| `--border-default` | `#E5E7EB` | 1px structural borders |

### Typography Scale
- **Font Family:** `Plus Jakarta Sans` (headings/UI) + `Inter` (body/tables) + `JetBrains Mono` (codes, prices, certificates).
- **Scale:**
  - `H1 (Hero)`: `clamp(2rem, 4vw, 3rem)` / `font-bold` / `tracking-tight` / `leading-tight`
  - `H2 (Section)`: `1.75rem` (28px) / `font-semibold` / `tracking-tight`
  - `H3 (Card/Panel)`: `1.125rem` (18px) / `font-semibold`
  - `Body`: `0.9375rem` (15px) or `1rem` (16px) / `leading-relaxed`
  - `Caption/Meta`: `0.8125rem` (13px) / `text-secondary`

### Spacing, Radii & Elevation
- **Spacing Scale:** 4px base (`4, 8, 12, 16, 24, 32, 48, 64, 96`).
- **Border Radii:** `rounded-md` (6px) for inputs/buttons, `rounded-lg` (8px) for cards/tables, `rounded-xl` (12px) for modals/featured panels.
- **Shadows:** `shadow-xs` for cards at rest (`0 1px 2px rgba(0,0,0,0.04)`), `shadow-md` on hover/dropdowns, `shadow-lg` for dialogs.

## 3. Core Component Standards
- **Course Card:** 16:9 thumbnail (`object-cover`), category badge, 2-line clamped title, instructor name, star rating + count, duration/lessons meta, price (`font-mono` with strikethrough original price if discounted). Consistent height across grid items.
- **Buttons:** Clear variants (`primary`, `secondary`, `outline`, `ghost`, `destructive`), disabled & loading spinner states on all async actions.
- **Forms:** React Hook Form + Zod inline field errors, accessible `<label>`s, clear helper text.
- **States:** Every data view implements **Loading Skeletons**, **Empty State** (icon + concise message + primary CTA), and **Error State** (with Retry button).

## 4. Layout Architecture
1. **Public Layout:** Sticky top navbar (Logo, Categories dropdown, Search bar, Teach on Learnify, Login/Signup or User menu) + main content + structured 4-column Footer.
2. **Dashboard Layouts (Student / Instructor / Admin):** Collapsible left sidebar (mobile drawer on `< lg`), top header bar (breadcrumbs, notifications bell, role badge, user avatar menu), max-width `1440px` content container.
3. **Video Learning Layout:** Dedicated distraction-free dark-framed theater player on the left/top + collapsible Curriculum Sidebar on the right with section accordions, completion checkboxes, and resource tabs.
