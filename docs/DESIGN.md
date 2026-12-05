# Design system — Resume Autopilot

## Visual direction

Professional career-management product for engineers. Calm, precise, document-centric.

- **Default: light theme.** Optional dark (`class` strategy).
- Neutral canvas, subtle 1px borders, compact density, strong type hierarchy.
- One accent (ink blue) for primary actions; semantic green/amber/red for verification and warnings.
- Transitions 120–180ms opacity/transform only. No decorative blobs, no heavy glass, no oversized empty cards, no excessive rounding (max `rounded-lg` / 8px).

## Color (light)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#F7F7F5` | App background |
| `--surface` | `#FFFFFF` | Panels |
| `--border` | `#E4E4DE` | Hairline borders |
| `--text` | `#1A1A18` | Primary text |
| `--text-muted` | `#6B6B64` | Secondary |
| `--accent` | `#1D4E8C` | Primary buttons, links |
| `--accent-hover` | `#163E70` | Hover |
| `--success` | `#2F6F4E` | Verified, passed checks |
| `--warning` | `#9A6B12` | Fidelity / approval needed |
| `--danger` | `#A33B2A` | Errors, rejects |
| `--info` | `#3D5A73` | Evidence, GitHub |

Dark: background `#121311`, surface `#1C1D1A`, text `#F3F3EE`, accent `#7EB0E8`. Contrast ≥ 4.5:1 for body text.

## Typography

- UI: `Source Sans 3` (or `ui-sans-serif` stack if font load fails).
- Numeric stats: tabular nums.
- Resume preview is **not** UI type — it uses template profile fonts.
- Scale: 12 / 13 / 14 / 16 / 20 / 24. Headings `tracking-tight`, medium weight. Avoid ultra-thin fonts.

## Spacing and layout

- 8px grid. Page padding 24px. Content max 1200px for operational pages; preview can use full width split.
- App shell: left nav 220px (collapse to icons < 1024px). Top bar: product name, sync status, user.
- Cards: `p-4`, border, no drop-shadow by default (optional `shadow-sm` on popovers).

## Components

- **Button:** primary filled accent; secondary outline; ghost; destructive. Height 36px. **Sync GitHub** and **Sync and Update Resume** are primary and visually prominent.
- **Badge:** source (GitHub / Manual / Upload), verification, approval.
- **Entity row:** title, meta dates, source, evidence link, overflow menu.
- **Inbox item:** suggestion body, structured fields, Accept / Edit / Reject / Later.
- **Diff list:** added (green marker), removed (red), updated (blue).
- **Score meter:** numeric /100 plus breakdown list — not a vanity gauge only.
- **File dropzone:** dashed border, compact, file type hints.
- **PDF frame:** white surface, page shadow minimal, zoom controls.
- **Banner:** fidelity limitations, dev mode, rate limits.

## Main sections (IA)

1. Dashboard  
2. My Career Record  
3. GitHub Integration  
4. Achievement Inbox (count badge)  
5. Resume Editor (section order, include/exclude)  
6. Resume Preview  
7. ATS Quality  
8. Resume History  
9. Job Tailoring  
10. Settings  

## Dashboard

Grid of compact status tiles (not giant empty cards): current version, ATS score, last GitHub sync, pending inbox count. Recent changes list. Primary CTA **Sync and Update Resume**. Secondary: Upload replacement original (does not auto-wipe entities without confirm).

## Resume preview

Must show the **actual generated PDF** (`<iframe>` / object URL from authenticated fetch). Split compare: Original | Current | Version N. No HTML mock that diverges from PDF.

## Responsive

- ≥1280: nav + content + optional preview pane.
- 768–1279: nav icons, stacked preview.
- <768: single column; preview full width; tables become definition lists. Primary actions sticky bottom.

## Interaction

- Optimistic toggle for include-on-resume; rollback on error.
- Destructive actions: confirm dialog.
- Sync: progress text (“Fetching merged PRs page 3…”).
- Toasts for success summaries; errors persist in-page.

## States

- **Empty:** one sentence + one CTA.
- **Loading:** skeleton lines matching density; PDF area shows progress, not a fake resume.
- **Error:** what failed, what the user can do, retry if safe.
- **Partial sync:** yellow banner with counts fetched vs truncated.

## Accessibility

- Focus rings 2px accent.
- Icon buttons have `aria-label`.
- Inbox actions reachable by keyboard.
- Do not convey status by color alone (include text/icon).
- PDF preview alternative: download link always visible.
