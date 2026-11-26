# MyToolsBox v1.0 — Finalization audit and polish spec

Nov 26, 2026 · @Usman Ahmad

## 1. Verdict and decisions

**The restructure worked. v1.0 needs a polish pass, not more features.** The Spaces, tool contract, Flows engine, Tray, PWA and AI gateway are in place and 173 tools build. What holds it back is presentation: tool pages carry too much chrome and repeated copy, the home hero and footer feel empty or bloated, Flows crams three jobs onto one page, a few copy bugs show on every page, and the catalog still has duplicates. Audited on Nov 26, 2026 from the live site (desktop 1440 px and mobile 390 px) and the code in `mytoolsbox-V2.0`, against iLovePDF and Calculator.net.

| Your suggestion | Decision | Why |
| --- | --- | --- |
| 1. Improve or redesign the logo | **Redesigned and added.** New mark: an open box with a lime lid lifting off, plus a lowercase wordmark. SVG and PNG files are in `public/brand/` (section 3) | The old logo is a 275 KB AI-generated green gradient PNG. It blurs at header size, clashes with the ink + lime palette, and can't be a favicon |
| 2. Hero and footer feel empty | **Agree.** Hero gets a two-column layout with a live "drop any file" panel; the footer drops from 16 legacy columns to 4 compact Space columns (section 7) | The hero fills only the left 55%. The footer still uses the pre-restructure taxonomy (Video, Audio, Editors, AI apps) and some links are wrong |
| 3. Drop sign-in and Firebase; keep everything on the device | **Agree. Go account-free.** Remove Firebase Auth, Firestore and the sign-in UI. Keep favourites, history, saved Flows and outputs in IndexedDB, with backup and restore. AI limits run per device + IP on the server (section 4) | Fits the free, private, no-sign-up promise, removes a whole service, about 150 KB of JS and the sign-in friction. The trade-off is no cross-device sync, which backup files cover |
| 4. Flows page is one long page | **Agree.** Split into a Flows library, a Flow detail/run page and a separate builder (section 8) | Today 36 cards, the builder and the runner stack into a 5,700 px page |
| 5. Delete AI Chat and duplicate or overly basic tools | **Agree.** Remove AI Chat; merge or retire 18 tool pages to get from 173 to about 155 stronger ones, then add 6 missing top PDF jobs (section 5) | Duplicates split SEO and confuse users; generic chat costs AI quota and competes with free chatbots |
| 6. Tool working areas don't feel powerful | **Agree.** New tool page pattern: compact header, a Space tool bar for cross-promotion, a focused full-width workspace, a right-hand rail only after results, and copy cut by about half (section 6) | iLovePDF shows one H1, one line and one big button; Calculator.net keeps sibling tools one click away. We take both ideas without ads or clutter |

## 2. Audit findings

18 issues, most of them small copy or layout fixes that repeat across every page. Fix the High items first; they are visible on all 173 tool pages or affect cost control.

| # | Severity | Where | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | High | All tool pages | Heading bug: "How to bMI calculator". `app/[space]/[tool]/page.tsx` lowercases the first letter of the H1, which breaks acronyms (BMI, PDF, JSON, QR) | Use a manifest field `howToTitle`, falling back to "How to use {name}" |
| 2 | High | Calculators, text and dev tools | Privacy note says "Your files are opened and processed in this browser tab" on pages with no files (BMI, JSON) | Copy per template: files → "Files stay on this device"; text/calc → "Runs in your browser; nothing is sent"; AI → current AI note |
| 3 | High | AI quotas | `.env.example` leaves Upstash empty, and the counter store falls back to in-memory. On Vercel each serverless instance has its own memory, so daily limits and the global cap don't hold | Confirm `UPSTASH_REDIS_REST_*` is set in Vercel. In production, refuse anonymous AI if no shared store is configured |
| 4 | High | Footer, every page | Still the legacy taxonomy (Video, Audio, Editors, AI apps, Workflows); Study Planner, Quiz Maker and Habit Tracker sit under "AI Studio"; links to AI Chat and old names | Generate the footer from the Spaces registry (section 7) |
| 5 | High | Tool pages | The same message appears three times: H1 "Compress a PDF", drop-zone title "Upload PDF File to Compress" plus its paragraph, and a helper line about the Tray | One H1 + one line; drop zone shows only the button, "or drop files here" and accepted types |
| 6 | Medium | Layout | Four container widths: header 1400 px (52 px gutter), home 1200 px, tool workspace 1400 px, tool content 1200 px centred, Flows 1400 px with 32 px gutters. Left edges jump between sections | Two widths only: `--container` 1200 px for pages, `--container-wide` 1400 px for workspaces; same gutters everywhere |
| 7 | Medium | Text tools (JSON etc.) | Output stays "No result yet" until "Process JSON" is clicked | Live output as you type (debounced 250 ms); the button becomes optional |
| 8 | Medium | Calculators | "Processed on your device" badge and star/link icons compete with the H1; BMI input card is half empty; the formula block is missing above the fold | Badge only on file tools; inputs sized to content; add the KaTeX formula and "What this means" under the result |
| 9 | Medium | Mobile home | Eight tall Space cards push popular tools about 2,500 px down | Compact 2-column Space tiles on mobile (icon + name only) |
| 10 | Medium | Flows | 36 presets, many near-duplicates ("Text → uppercase delivery", "JSON → canonical key ordering") | Keep 12 high-intent Flows; the rest become templates inside the builder |
| 11 | Medium | Flow builder | Incompatible operations are listed with "Needs a different input type" | Show only compatible steps; "Show all" toggle for the rest |
| 12 | Medium | Math Solver | "Solution" and "History" tabs show disabled before first use | Show tabs only after a result exists |
| 13 | Low | Header | "Sign in" button | Remove (section 4); the Tray and a "Your stuff" icon replace it |
| 14 | Low | SEO | Organization JSON-LD logo and `manifest.ts` still use `/logo.png` | Point to `/brand/icon-512.png`; favicon to `/brand/favicon.svg` |
| 15 | Low | Breadcrumbs | Compress PDF sits under "Organize" | Add an "Optimize" category (Compress, Repair later) |
| 16 | Low | Tool cards | Every card uses the same file-to-file pictogram, so nothing stands out | One distinct glyph per tool in its Space colour (iLovePDF-style), drawn as a small inline SVG set |
| 17 | Low | Dependencies | Ten `@fontsource` packages for the Design Studio are imported eagerly | Load fonts on demand inside the Design Studio only |
| 18 | Low | Copy | Some descriptions are generic ("AI-powered step-by-step math solver with graphs & OCR") | Plain job-first one-liners; ban "AI-powered" and "&" in taglines |

## 3. New logo

The new mark is **an open box with a lime lid lifting off**: the box is the toolbox, the lifting lid is "getting the job done". It is drawn on the same grid as the UI, uses only the brand ink (`#141416`) and lime (`#C6F432`), and stays readable at 16 px. The wordmark is lowercase **mytoolsbox** in Bricolage Grotesque 700, converted to outlines so it renders identically everywhere. The mark contains no letters, so it survives a rebrand.

&#91;image: New MyToolsBox logo: lockup, header use and icon sizes in light and dark\]

**Already added to your repo in `public/brand/`:**

| File | Use |
| --- | --- |
| `logo-lockup.svg` / `logo-lockup-dark.svg` | Header and footer (mark + wordmark), light and dark |
| `logo-mark.svg` / `logo-mark-dark.svg` | Mark alone: compact header on mobile, OG images |
| `logo-glyph.svg` | Mark without the tile, uses `currentColor` for the box |
| `favicon.svg`, `icon-32.png` | Browser tab |
| `apple-touch-icon.png` (180 px, full-bleed) | iOS home screen |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-maskable.svg` | PWA manifest (`purpose: any` and `maskable`) |
| `logo-preview.png` | Reference sheet (below) |

**Wiring (for Claude Code):**

1. `BrandLogo` renders the lockup SVG inline (no `next/image`), switching light/dark via the theme class; height 28 px in the header, 32 px in the footer.
2. `layout.tsx` metadata icons: `icon` → `/brand/favicon.svg` + `/brand/icon-32.png`, `apple` → `/brand/apple-touch-icon.png`.
3. `manifest.ts` icons → 192/512 (`any`) and `icon-maskable-512.png` (`maskable`); `theme_color` `#141416`, `background_color` `#FAFAF9`.
4. JSON-LD Organization `logo` → `/brand/icon-512.png`; OG image route uses the mark.
5. Delete `public/logo.png` once nothing references it.
6. Brand name in copy stays "MyToolsBox"; the lowercase form is only the wordmark artwork.

## 4. Go account-free: remove Firebase

**Yes, remove Firebase Auth and Firestore.** Everything users keep (favourites, history, saved Flows, saved outputs, AI answers, settings) moves to IndexedDB on their device, alongside the Tray. MyToolsBox becomes a no-account product end to end. This keeps the strongest promise on the site ("no sign-up"), removes a service you'd otherwise have to secure and pay for later, and cuts about 150 KB of Firebase JS from every page.

| What users gain | What users lose | How we cover it |
| --- | --- | --- |
| No sign-in prompts anywhere; faster pages | Sync between phone and laptop | **Backup & restore:** one-click export of everything to a `.mytoolsbox.json` file, import with merge |
| Nothing about them is stored on a server | Data is lost if they clear browser data | `navigator.storage.persist()` on first save, plus a gentle "Back up your stuff" reminder after 20 saved items |
| Same features for everyone | Higher AI limits for signed-in users | One fair daily allowance for every device (below) |

### What changes in the code

1. **Delete:** `firebase` package, `src/lib/firebase/*`, `src/lib/auth/*`, `src/components/auth/*` (sign-in dialog, user menu), `firestore.rules`, `firebase.json`, `/api/ai/conversations`, the Firestore paths in `lib/workspace/store.ts`, `WorkspaceSync`, and all `NEXT_PUBLIC_FIREBASE_*` variables (in `.env.example` and in Vercel).
2. **Workspace store:** IndexedDB only (the existing `idb-kv` helper). Stores: `favorites`, `history` (last 300), `flows`, `items`, `aiHistory` (last 50 threads), `prefs`. Schema version in the store for future migrations.
3. **`/me` becomes "Your stuff":** tabs Favourites, History, Flows, Saved, Settings, Backup. A clear line at the top: "Saved in this browser on this device. Export a backup to move it."
4. **Header:** remove "Sign in"; add a "Your stuff" icon next to the Tray.
5. **Feedback:** the Firestore feedback route goes; "Send feedback" links to `CONTACT_URL`.
6. **One transition release (2 weeks):** if a visitor still has a Firebase session, copy their Firestore favourites/history/saved items into IndexedDB once, then sign them out. After that release, delete the code and the Firebase project.

### AI limits without accounts

| Limit | Value | Enforced by |
| --- | --- | --- |
| Per device per day | 20 units | Server counter keyed by device ID (random UUID in IndexedDB, sent as a header) + IP |
| Per IP per day | 60 units (shared networks like schools and offices) | Server counter keyed by IP |
| Per minute | 6 requests per device, 18 per IP | Sliding window |
| Global per day | Below the providers' free-tier limits | Server counter; friendly "AI is busy" message, other tools keep working |
| Bot check | Turnstile from the 4th AI request each day | Cloudflare Turnstile |

All counters must live in **Upstash Redis** (finding 3); in-memory counters don't work on serverless. The device ID can be reset by clearing storage, which is why the IP cap and Turnstile exist. The UI shows the remaining allowance from `/api/ai/quota`, so the meter can't be faked locally.

## 5. Catalog cleanup

**18 tool pages go away, leaving about 155.** The rule: a tool keeps its own page only if people search for that job by name, or it does something no sibling does. Overlapping tools become one tool with modes, and their old URLs 308-redirect to the matching mode or variant page, so no search traffic is lost.

| Remove or merge | Becomes | Reason |
| --- | --- | --- |
| `ai/chat` | Redirect to `/ai` | Generic chat duplicates free chatbots and burns AI quota; the Space assistants and focused apps cover real jobs |
| `work/kanban-board` + `work/todo-list` + `work/daily-planner` | `/work/task-board` (List, Board and Today views) | Three local task tools with the same data |
| `work/stopwatch` + `work/countdown-timer` | `/work/timer` with variant pages `/work/timer/stopwatch` and `/work/timer/countdown` | One tool, both search terms kept as variants |
| `study/study-timer` | `/study/pomodoro-timer` | Duplicate |
| `work/file-organizer`, `work/text-annotator` | Retired (redirect to `/work`, `/work/notepad`) | Thin, little demand |
| `dev/json-validator` | `/dev/json-formatter` (variant `/validate`) | The formatter already validates |
| `dev/ai-regex-builder` | "Write with AI" button inside `/dev/regex-tester` | AI belongs inside the tool where the result is tested |
| `dev/ai-sql-assistant` | "Explain / write with AI" inside `/dev/sql-formatter` | Same reason |
| `dev/code-doc-generator` + `dev/api-doc-generator` | `/dev/docs-generator` (README, API, code comments) | One AI docs tool with modes |
| `media/extract-audio` | `/media/mp4-to-mp3` (variant "extract audio from video") | Same engine and job |
| `media/grayscale-image`, `media/blur-sharpen-image`, `media/auto-enhance-photo` | Presets in `/media/photo-editor`, with variant pages `/black-and-white`, `/sharpen`, `/auto-enhance` | Filters, not separate tools |
| `docs/text-to-word` | `/docs/text-to-pdf` with a PDF/Word output choice (renamed "Text to PDF or Word") | One converter |
| `docs/pdf-to-markdown` | `/docs/pdf-to-text` with a Text/Markdown option | One extractor |
| `ai/fitness-coach` + `ai/nutrition-guide` | `/ai/fitness-coach` (training + meals) | Overlapping health advice; one safety preset to maintain |

Also **move** `study/pdf-highlighter` to `/docs/edit-pdf` and expand it (highlight, add text, shapes, images, sign). It's the most-searched PDF job the site is missing.

### Gaps worth filling (top PDF jobs, all client-side)

These are standard on every PDF site and have strong search demand. Add them instead of more niche tools: **Organize PDF pages** (reorder, delete, insert blank), **Add page numbers**, **Protect / Unlock PDF** (with the user's password), **OCR PDF** (scan → searchable, Tesseract), **PDF to Excel** (table extraction, basic) and **Excel to PDF**.

## 6. Tool page redesign

The working area should feel like a focused app, not a document: **one clear action above the fold, controls only when they matter, and other tools always one click away.** Three ideas, borrowed and adapted. From iLovePDF: a near-empty start screen with one big button. From Calculator.net: sibling tools kept beside the result. From desktop apps: settings in a fixed side panel with the action button always visible.

&#91;embedded content: file tool page · start, working and done states\]

The Space tool bar stays on every state; settings appear only once files are in, and the sibling rail only after a result.

### Cross-promotion without sidebars everywhere

1. **Space tool bar** (all tool pages, sticky under the header, 44 px): Space glyph + name with a dropdown of every tool in the Space grouped by category, then the 6–8 most-used siblings as text tabs (current one underlined in the Space colour), and "All Docs tools" at the end. Scrolls sideways on mobile. This is iLovePDF's header pattern and fixes discovery on every page.
2. **Continue with…** row on the result: 4–6 compatible next tools (from the registry ports).
3. **Right rail, only when there is room and a reason:** after a result ("More Docs tools", "Flows that use this"), and on calculators at ≥ 1280 px ("Other health calculators"). Never on the empty start screen.
4. **Related tools** at the bottom as a compact 6-item grid (no big pictograms).

### File tools: three states

| State | Layout | Rules |
| --- | --- | --- |
| **Start** | Centred: H1, one line, a large primary button "Select PDF files" in the Space colour, "or drop PDFs here · from Tray · try a sample", a small privacy line. Min height 380 px; the whole page is a drop target | No dashed box, no repeated title, no paragraph inside the drop zone |
| **Working** | Full-width workspace (1400 px): file grid with thumbnails, reorder and "+ Add files" on the left; a 320 px sticky settings panel on the right with presets as large radio cards and the primary button pinned at the panel's bottom ("Compress 3 PDFs →") | Advanced options collapsed; on mobile the panel is a bottom sheet and the button a sticky bottom bar |
| **Done** | Result card: "Done" + size saved ("−78% · 4.2 MB → 0.9 MB"), Download as the dominant button, then Copy, Save, Keep in Tray; Continue with… row; right rail with siblings and Flows | "Start over" as a quiet text button |

### Other templates

- **Text and dev tools:** mode switch as a compact segmented control on the left (not a full-width tab bar); editors fill at least 60% of the viewport height; output updates live; Copy and Download sit in the output header; no "Process" button unless the operation is expensive.
- **Calculators:** inputs left (5/12), result right (7/12) and sticky; result shows the number, category, a one-line "what this means", the formula (KaTeX) and a chart where useful; sibling calculators listed under the result.
- **AI apps:** single 760 px column like a chat: example chips, input pinned at the bottom, streamed answer, small quota meter; tabs like History appear only once there is history.

### Copy budget

- Above the fold: the H1 and **one** line of text, nothing else but controls.
- Never repeat the tool name inside the tool ("Upload PDF File to Compress" goes).
- Below the fold, in one 1200 px column: How it works (one compact row, no cards), FAQ (accordion), Related tools, Guides. The floating privacy note beside the FAQ goes; the privacy line already sits under the button.
- Every card uses a distinct per-tool glyph in its Space colour instead of the shared file-to-file pictogram.

## 7. Home hero and footer

**Fill the empty half of the hero with something useful, and shrink the footer to what people use.** The hero gap comes from a single left column inside a 1200 px container; the footer is long because it still lists 16 legacy groups.

### Hero (desktop ≥ 1024 px: two columns, 7/5)

- **Left:** H1 "Get small jobs done.", one line ("Free tools for PDFs, images, video, code, maths and more. Files never leave your device."), the Ask bar, and the trust row (Files stay on your device · No sign-up · No ads).
- **Right: a "Drop anything" panel.** A live drop zone that recognises the file type and offers the matching jobs. Drop a PDF → Compress, Merge, To JPG, Edit, Sign. An image → Compress, Resize, Remove background, Passport photo. A video → Compress, Trim, To GIF, To MP3. Empty state: three small file chips (PDF, JPG, MP4) and "Drop a file to see what you can do". The file lands in the Tray, so nothing is lost when a tool opens.
- **Under the hero:** a row of 8 quick-action pills with tool glyphs (Compress PDF, Merge PDF, Compress image, Remove background, PDF to Word, QR code, JSON formatter, Loan calculator).
- Spacing: 64 px top and 40 px bottom on desktop (currently 80 + 24 with a large gap below the trust row).
- **Mobile:** Ask bar first, then a full-width "Choose a file" button that opens the same smart panel as a bottom sheet.

### Section order below the hero

1. Jump back in (returning visitors only).
2. Popular tools: 12 cards with distinct glyphs.
3. Spaces: 8 compact tiles (glyph, name, tool count, 3 chips); 2 columns on mobile with icon + name only.
4. Flows: 4 featured Flows + "Build your own".
5. Why MyToolsBox: three short points in one row.

### Footer (about 380 px tall instead of about 1,100)

- **Top row:** logo lockup, the tagline and an "Install the app" button (PWA prompt; hidden when installed or unsupported).
- **Main grid:** the 8 Spaces in 4 columns × 2 rows. Each block shows the Space name in its colour, its top 5 tools, and "All {Space} tools →". Generated from `src/spaces` + popularity, so it never drifts from the catalog again. Delete `lib/navigation/footer-directory.ts`.
- **Bottom bar:** © year MyToolsBox · No ads, no paywalls; links: Flows, Guides, All tools A–Z, About, Contact (→ `CONTACT_URL`), Privacy, Terms.
- **Mobile:** Spaces become collapsible rows (accordion) so the footer stays short.

## 8. Flows: separate pages

**Split the 5,700 px Flows page into a library, a run page and a builder.** Each page does one job, ready-made Flows get their own indexable URLs, and the builder gets the full screen it needs.

| Route | Purpose | Contents | Indexed |
| --- | --- | --- | --- |
| `/flows` | Library | Compact header (title, one line, "Build a Flow" button); tabs **Ready-made (12)** and **My Flows (n)**; category chips (PDF, Images, Data, Text, Files); card grid. Cards show the name, a small step chain and "Use" | Yes |
| `/flows/[slug]` | Run a ready-made Flow | H1, the step chain as a horizontal stepper, the run area (drop files → Run → per-step progress → results with Download all), "Customize" (opens the builder pre-filled), then How it works and FAQ | Yes |
| `/flows/new`, `/flows/edit/[id]` | Builder | Full-width editor: top bar (name, Save, Run, Export/Import); left palette with **compatible steps only** ("Show all" toggle); centre pipeline; right step settings. "Run" opens the same run area in a side drawer | No |
| `/flows/my/[id]` | Run a saved Flow | Same run page as above, from IndexedDB | No |

### Keep 12 ready-made Flows

1. PDF → images under 200 KB
2. Merge PDFs → one smaller PDF
3. Photos → one PDF (A4 or Letter)
4. Images → email-ready pack (each under 200 KB)
5. Images → WebP web assets
6. Images → square social posts (1080 × 1080)
7. PDF → separate page files (ZIP)
8. PDF → watermarked preview images
9. CSV → formatted JSON
10. JSON → spreadsheet-safe CSV
11. Text list → clean, deduplicated, sorted
12. Files → verified delivery archive (SHA-256 manifest)

The other 24 presets become templates inside the builder's "Start from…" menu, so nothing is lost. When OCR and video steps join the Flow engine, add "Scans → searchable PDF" and "Video → GIF under 5 MB" as ready-made Flows.

## 9. Design-system consistency fixes

The palette and type are right; the inconsistencies are in how they are applied. Lock these tokens so every page looks like the same product.

| Area | Rule |
| --- | --- |
| Containers | `--container: 1200px` for marketing and content; `--container-wide: 1400px` for tool workspaces, editors and the header. Gutters 16 / 24 / 32 px at mobile / tablet / desktop on every page |
| Vertical rhythm | Section spacing 64 px desktop, 40 px mobile; heading-to-content 20 px |
| Type scale | H1: home 56/60, Space 44, tool 32 (26 on mobile); H2 24; body 16; minimum text 13 px (drop-zone helpers and Flow chips are 11–12 px today) |
| Primary actions | Tool CTAs use a **strong** Space colour that passes 4.5:1 with white: Docs `#D63B42`, Media `#6A48F0`, Create `#DB2777`, Dev `#047857`, Study `#0369A1`, Calc `#B45309`, Work `#4F46E5`, AI Studio ink `#141416`. The current light accents stay for bars, chips and glyphs |
| Lime `#C6F432` | Brand moments only: logo lid, focus ring, the "done" check. Never as button text background with white text |
| Disabled buttons | Primary at 40% opacity with a tooltip saying why ("Add a file first"), never a flat grey block |
| Cards | One card style: 1 px border, 12 px radius, 16–20 px padding, no shadow; hover darkens the border. Flows and Space cards currently use larger radii and padding |
| Glyphs | One 24 px glyph per tool (Lucide base, 1.75 stroke, Space colour on a 10% tint chip); file-type badges only inside the workspace |
| Dark mode | Use lighter Space tints for text and glyphs on dark surfaces; re-check every CTA at 4.5:1 |
| Header | 56 px: logo lockup, Spaces menu, Flows, AI Studio, Ask bar, Tray, Your stuff, theme. No Sign in |
| Motion | 150 ms hover, 220 ms panels; the "done" moment animates the size-saved figure once |

## 10. Implementation order and Claude Code prompts

Seven steps, about 2–3 weeks, each shippable on its own. Work on a branch `polish/v1`, check the Vercel preview after each step, and keep `npm run test:redirects` green (merged and removed tools add redirects). Start every session with: *"Read CLAUDE.md, docs/blueprint.md and the v1.0 Finalization tab (docs/finalization.md)."* Export this tab as Markdown to `docs/finalization.md` first.

1. **Quick fixes (1 day).** *"Fix findings 1, 2, 3, 5, 14, 15 and 18 from docs/finalization.md section 2: the How-to heading bug, template-specific privacy copy, production refusal of anonymous AI without Upstash, the repeated drop-zone copy, the logo references, an Optimize category for Compress PDF, and generic taglines. Then wire the new logo from public/brand per section 3 and delete public/logo.png."*
2. **Account-free (2–3 days).** *"Implement section 4: remove Firebase Auth, Firestore, the sign-in UI and related routes; move the workspace to IndexedDB with backup/restore; rename /me to 'Your stuff'; add the one-release Firestore-to-IndexedDB transition; switch AI limits to device + IP with the values in section 4. List every file you will delete before deleting."*
3. **Catalog cleanup (1–2 days).** *"Apply section 5: remove ai/chat and merge or retire the listed tools into modes and variant pages, with 308 redirects from every old URL. Move study/pdf-highlighter to /docs/edit-pdf. Update the sitemap, search index and Space featured lists. Show me the redirect table before changing files."*
4. **Design tokens and shell (2 days).** *"Apply section 9: container tokens, type scale, strong Space CTA colours, card style, disabled states, header without Sign in. Then add the Space tool bar from section 6 to all tool pages."*
5. **Tool templates (4–5 days).** *"Rebuild the File, Text, Calculator and AI templates per section 6: three file-tool states with the sticky settings panel, live text output, the calculator layout with formula and siblings, the AI single column, the Continue-with row and the right rail after results, and the trimmed below-the-fold content. Start with docs/compress-pdf, dev/json-formatter, calc/bmi-calculator and ai/math-solver, show me screenshots at 1440 px and 390 px, then roll out to the rest."*
6. **Home and footer (1–2 days).** *"Implement section 7: two-column hero with the Drop anything panel, quick-action pills, the new section order, compact mobile Space tiles, and the registry-generated 4×2 footer. Delete lib/navigation/footer-directory.ts."*
7. **Flows pages (2 days).** *"Implement section 8: /flows library with Ready-made and My Flows tabs, /flows/\[slug\] run pages, the full-width builder at /flows/new and /flows/edit/\[id\], /flows/my/\[id\], compatible-only step palette, and the 12 ready-made Flows; move the other presets into builder templates."*

Then add the six missing PDF tools from section 5, run Lighthouse and axe on every template, and fix whatever falls under 95.

### Definition of done for v1.0

- [ ] No page mentions sign-in; the Firebase project can be deleted
- [ ] Every old URL resolves in one redirect (`test:redirects`)
- [ ] Tool pages: one H1 + one line above the fold; Space tool bar present; no repeated copy
- [ ] AI quotas backed by Upstash in production
- [ ] Footer under 400 px tall on desktop; hero has no empty half
- [ ] Flows split into library, run and builder pages
- [ ] Lighthouse ≥ 95 (performance, accessibility, SEO) on home, a Space page and one page per template, desktop and mobile
