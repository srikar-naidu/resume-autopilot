# Resume engine specification

## 1. Parsing

### PDF

1. Reject encrypted files with a clear error.
2. Extract text items with font name, size, weight, fill color, x/y, width, height, page index.
3. Cluster items into lines (y-tolerance) and blocks (x-gaps → columns).
4. Detect headings via size/weight/uppercase/known section labels (`Experience`, `Education`, `Projects`, `Skills`, `Certificates`, etc.).
5. Map contact lines via regex: email, phone, LinkedIn, GitHub, location.
6. Build entities with new `cuid`s; `source=upload`; `approvalStatus=pending_review` until confirm.
7. If almost no text but images present → `SCANNED_IMAGE` limitation; do not fake OCR unless a future OCR module is added (out of MVP).

### DOCX

1. Unzip safely (no `..` paths).
2. Read `document.xml` + `styles.xml` for heading styles, fonts, colors, spacing.
3. Convert paragraphs/runs to structured blocks; preserve numbering/bullets.
4. Extract same entity types as PDF.

### Shared post-process

- Deduplicate near-identical bullets.
- Dates: parse month/year; store ISO when possible; keep `raw` display string.
- Skills: split on commas/pipes/bullets; do not expand into implied skills.

AI enrichment (optional): given raw text, propose entity JSON; **Zod validate**; user still reviews. Discard unknown fields. Discard metrics not present in source text.

## 2. Structured career data

`CareerEntity.type`:

`PROFILE_FIELD` | `EDUCATION` | `EXPERIENCE` | `PROJECT` | `SKILL` | `ACHIEVEMENT` | `CERTIFICATION` | `CONTRIBUTION` | `COURSE` | `LEADERSHIP`

Shared fields: `id`, `type`, `title`, `description`, `organization`, `startDate`, `endDate`, `location`, `source`, `verificationStatus` (`unverified` | `verified` | `contradicted`), `approvalStatus` (`pending` | `approved` | `rejected` | `deferred`), `includeInResume`, `priority`, `evidenceUrl`, `metadata` JSON (tech, bullet lines, stats).

`PROFILE_FIELD` keys: `fullName`, `email`, `phone`, `location`, `website`, `linkedin`, `github`, `college`, `degree`, `graduationYear`. Edits only via explicit profile form.

## 3. Template profile

JSON stored in `TemplateProfile.payload`:

```json
{
  "page": { "widthPt": 612, "heightPt": 792, "margin": { "top": 36, "right": 48, "bottom": 36, "left": 48 } },
  "fonts": { "primary": "Times New Roman", "fallback": ["Times New Roman", "Georgia", "serif"] },
  "colors": { "text": "#000000", "heading": "#000000", "link": "#0563C1", "divider": "#333333" },
  "type": {
    "nameSize": 18, "sectionSize": 12, "bodySize": 10, "metaSize": 9,
    "headingWeight": 700, "bodyWeight": 400, "minBodySize": 9
  },
  "layout": { "columns": 1, "headerAlign": "center", "bulletGlyph": "•", "sectionDivider": "line" },
  "sections": [{ "id": "experience", "heading": "Experience", "order": 2 }],
  "limitations": []
}
```

Never replace this with a stock theme unless `limitations` includes `FALLBACK_GENERIC` **and** the UI showed that warning (must not happen silently). Prefer reconstructing CSS from the profile even when imperfect.

## 4. Layout reconstruction

- Generate HTML document with CSS variables from the profile.
- Header: name and contacts in original alignment.
- Sections in stored order.
- Bullets use stored glyph.
- Links: color from profile; `href` from entities; underline per profile.
- Do not overlay text on a screenshot of the original PDF as the primary strategy (glyph collision). Screenshot may be used only as a side-by-side reference in the compare UI.

DOCX path: if the original is DOCX and structure is simple, optionally emit DOCX then convert to PDF; HTML path remains canonical for one-page measurement.

## 5. Content ranking

Score each approved, `includeInResume` entity:

```
score = 0.30*recency + 0.25*evidence + 0.20*strength + 0.15*relevance + 0.10*userPriority
```

- Recency: exponential decay on `endDate` or `updatedAt`.
- Evidence: verified URL (merged PR, cert) > unverified.
- Strength: impact keywords only if present in description; **no invented numbers**.
- Relevance: overlap with target role keywords if any; else 1.
- User priority: pinned items get a boost; `includeInResume=false` score 0 (excluded).

Engine actions:

| Action | When |
| --- | --- |
| add | New approved item, space available |
| replace | New item strictly better than oldest similar type |
| merge | Duplicate project/PR same title/URL |
| exclude | Low score, keep in record |
| ask | Dropping `priority=high` or fixed education |

## 6. Bullet generation

Rules:

- One line, ~18–28 words, past tense, start with a strong verb when natural.
- Technologies only if on the entity.
- If metric missing, qualitative fact (“Shipped merged pull requests to org X”) — never “increased performance 40%”.
- Team projects: do not claim sole authorship.

Implementation: template strings from entity fields first; AI rewrite optional with schema `{ bullet: string }` and a critic that rejects digits not in the source entity.

## 7. One-page enforcement

Measurement: render HTML in a page-sized viewport; if `scrollHeight > pageHeight` or PDF page count > 1:

1. Compress whitespace to profile minimum (not below).
2. Shorten bullets (strip adverbs, trim trailing clauses).
3. Merge duplicate skills.
4. Drop lowest-ranked optional bullets.
5. Drop lowest-ranked projects/experience (ask if high importance).
6. Stop. Never reduce font below `minBodySize`. Never reduce margins below 0.5" unless original was smaller. Never CSS-clip overflow to fake one page.

Export allowed only if validator says `pageCount === 1` and `clipped === false`.

## 8. ATS analysis

Checks (each pass/fail/partial with weight). Score = round(100 * weighted passes). **Not** a vendor ATS prediction.

| Check | Why |
| --- | --- |
| Extractable text | ATS cannot read images |
| Reading order | Columns can scramble |
| Standard section headings | Parsers key off labels |
| Contact email/phone present | Recruiter reachability |
| Single page | Many ATS/humans skip page 2 |
| Dates parseable | Timeline |
| No tables-as-layout if detected | Some ATS break |
| Links valid format | Evidence |
| Keyword coverage vs optional JD | Relevance |
| Skill list text (not only icons) | Parse |
| Bullet clarity (verb + object) | Readability |
| Evidence quality | Trust |

Each result: `{ id, outcome, weight, detail, improve }`.

Improve loop: apply only formatting/heading normalization/bullet shortening from existing facts. Re-score. Halt on user stop or no remaining safe actions.

## 9. PDF rendering and validation

- Playwright Chromium `printToPDF` with exact page size.
- `pdf-lib` confirm `pageCount === 1`.
- Extract text; ensure name and at least one section heading present.
- Heuristic overlap: if two text items share > 80% bounding box, fail `OVERLAP`.
- Selectable: extraction length > 40 characters for a normal resume.
- Store both PDF bytes and a JSON text dump for diffs.

Fallback if Playwright/Chromium is not installed: `pdf-lib` simple text layout using profile fonts (core 14) — still one page, still not a “generic colorful template”, but set limitation `PDF_ENGINE_FALLBACK`. UI must show this. Never pretend it is Chromium-identical.
