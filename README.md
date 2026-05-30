# Gender Inequalities Knowledge Base

An LLM-maintained knowledge base on workplace gender inequalities, drawing from economics and sociology research. The project produces three outputs: a structured wiki, a public-facing dashboard, and presentation slides.

---

## What This Project Does

Sources (papers, reports, URLs) are dropped into `raw/` by a human. The AI agent reads them, extracts findings, and writes everything into `wiki/` — structured markdown files organized by study and concept. The wiki feeds a Next.js dashboard deployed on Vercel and can generate Reveal.js slide decks on demand.

---

## Project Structure

```
raw/                  # Human drops sources here — never edited by the AI
  _to_ingest.md       # Queue of URLs/paths to process next
  unfetchable.md      # Sources that failed extraction, with error type
  pdfs/               # Local PDFs (git-ignored)
  extracted/          # Extracted plain-text from PDFs (git-ignored)

wiki/                 # Entirely written and maintained by the AI
  _index.md           # Master index of all concepts and studies
  concepts/           # One file per concept (e.g. gender-pay-gap.md)
  studies/            # One file per study (e.g. blau-kahn-2017.md)

dashboard/            # Next.js public website reading wiki/ as content
  app/                # App Router pages
  components/         # UI components
  lib/                # Wiki-reading helpers (no component reads files directly)
  public/             # Static assets

slides/               # Generated Reveal.js HTML decks

  scripts/              # CLI tools (TypeScript/Node.js)
  scan_utils.ts       # Shared types, dedup helpers, --since parser
  scan_all.ts         # Orchestrator: runs all sources, writes to _to_ingest.md
  scan_nber.ts        # NBER source scanner (also runnable standalone)
  scan_iza.ts         # IZA source scanner (also runnable standalone)
  ingest.ts           # Extracts queued sources to raw/extracted/
  lint_wiki.ts        # Health-checks the wiki for missing fields, stale data
  generate_slides.ts  # Outputs a Reveal.js deck from wiki content

scan.sh               # Shell wrapper for scripts/scan_all.ts
ingest.sh             # Shell wrapper for scripts/ingest.ts

.cursor/rules/        # AI agent rules (project conventions, schemas, tone)
```

---

## How to Ingest New Papers

### Step 0 — (Optional) Discover new papers automatically

```bash
./scan.sh
```

Scans **NBER** and **IZA** for recent working papers matching gender-related keywords (`gender norms`, `gender inequality`, `gender gap`, `child penalty`, `gender wage gap`) and appends new PDF URLs to `raw/_to_ingest.md`. Already-ingested, already-queued, and unfetchable papers are automatically skipped across all sources.

```bash
./scan.sh --since=2024       # papers from January 2024 onwards
./scan.sh --since=2025-09    # papers from September 2025 onwards
# default: start of last year
```

You can also run a single source:
```bash
npm run scan:nber -- --since=2025
npm run scan:iza  -- --since=2025
```

**Adding a new source** (e.g. World Bank): create `scripts/scan_worldbank.ts` exporting a `source: ScanSource` object, then add one import line to `scripts/scan_all.ts`.

### Step 1 — Queue your sources

**From a URL** (direct PDF link):
```
# raw/_to_ingest.md
https://www.nber.org/system/files/working_papers/w34716/w34716.pdf
```

**From a local PDF** — drop it into `raw/pdfs/` (git-ignored) and add the path:
```
raw/pdfs/my-paper.pdf
```

One source per line. Lines starting with `#` are ignored.

### Step 2 — Extract text

```bash
./ingest.sh
```

The script distinguishes two outcomes for each source:

| Result | What happens |
|---|---|
| ✅ PDF extracted | Full text saved to `raw/extracted/<slug>.md` |
| ❌ Any failure | Logged to `raw/unfetchable.md` with error type — removed from queue |

Failure types logged in `raw/unfetchable.md`:

| Tag | Cause |
|---|---|
| `[NetworkError]` | DNS failure, timeout (15s), TLS error |
| `[HTTP403]` / `[HTTP404]` / `[HTTP429]` | Paywall, missing page, rate-limited |
| `[NoPDFError]` | URL resolves to HTML (abstract/landing page) |
| `[PDFParseError]` | Corrupted, password-protected, or image-only PDF |

If a source lands in `raw/unfetchable.md`, download the PDF manually, place it in `raw/pdfs/`, and add the local path to `raw/_to_ingest.md` to retry.

> **First run only:** if `node_modules/` is missing, `ingest.sh` and `scan.sh` both run `npm install` automatically.

### Step 3 — Update the wiki

Open Cursor and ask the AI agent:

> "Please process `raw/extracted/` and update the wiki."

**Guardrail:** the agent will only create a `wiki/studies/` file if a corresponding extracted file exists in `raw/extracted/`. Papers without full extracted text are skipped and reported — the agent will never write study files from abstracts, web searches, or training knowledge alone.

The agent will, in order:
1. Check `raw/extracted/` and process only papers present there
2. Create or update `wiki/studies/<slug>.md` for each extracted paper
3. Update all relevant `wiki/concepts/<slug>.md` files (creating new ones if needed)
4. Update `wiki/_index.md`
5. Report what changed, list any skipped sources, and suggest 2–3 follow-up papers to enrich

### Step 4 — Commit

```bash
git add wiki/
git commit -m "ingest: add [paper title(s)]"
```

`raw/extracted/`, `raw/pdfs/`, and `raw/unfetchable.md` are all git-ignored — they stay local only.

---

## Scripts

| Command | What it does |
|---|---|
| `./scan.sh` | Scan all sources (NBER + IZA) for new gender papers, queue in `_to_ingest.md` |
| `./scan.sh --since=2025-06` | Same, limited to papers from June 2025 onwards (YYYY or YYYY-MM) |
| `./ingest.sh` | Extract queued sources — saves full text to `raw/extracted/` |
| `npm run scan:all` | Run all scanners directly |
| `npm run scan:nber` | Run only the NBER scanner |
| `npm run scan:iza` | Run only the IZA scanner |
| `npm run ingest` | Run the ingest script directly |
| `npm run lint:wiki` | Flag missing metadata, broken links, stale stats |
| `npm run slides` | Generate a Reveal.js deck from wiki content |

---

## Dashboard

- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Content layer:** `wiki/` markdown files — no database, no CMS
- **Deployment:** Vercel — `git push main` deploys automatically
- **URL structure:**
  - `/` — headline stats and site intro
  - `/concepts` — browsable concept list
  - `/studies` — filterable study list (year, geography, type)
  - `/concepts/[slug]` — individual concept page
  - `/studies/[slug]` — individual study page

---

## Principles

- **Cite everything.** Every claim links to a study file.
- **Distinguish correlation from causation.** Flag contested or limited evidence explicitly.
- **Rigorous but accessible.** No unexplained jargon.
- **Human adds sources; AI writes the wiki.** These roles never reverse.

---

## Status

| Component | Status |
|---|---|
| Repo structure | Set up |
| `scan.sh` / `scripts/scan_all.ts` | Implemented — discovers new gender papers from NBER + IZA |
| `ingest.sh` / `scripts/ingest.ts` | Implemented — extracts PDFs with typed error handling |
| Wiki | Empty — ready for first ingestion |
| Dashboard | Not yet built |
| Slides | Not yet generated |
