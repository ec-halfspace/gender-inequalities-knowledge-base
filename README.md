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
  ingest.ts           # Processes raw/_to_ingest.md and updates the wiki
  lint_wiki.ts        # Health-checks the wiki for missing fields, stale data
  generate_slides.ts  # Outputs a Reveal.js deck from wiki content

.cursor/rules/        # AI agent rules (project conventions, schemas, tone)
```

---

## How to Ingest New Papers

### Step 1 — Queue your sources

**From a URL** (journal abstract page or direct PDF link):
```
# raw/_to_ingest.md
https://www.aeaweb.org/articles?id=10.1257/jel.20160995
https://nber.org/papers/w26345.pdf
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

The script distinguishes three outcomes for each source:

| Result | What happens |
|---|---|
| ✅ PDF fetched | Full text saved to `raw/extracted/<slug>.md` |
| ⚠️ URL resolves but no PDF | Logged to `raw/unfetchable.md` — removed from queue |
| 🔄 Network error / timeout | Left in `raw/_to_ingest.md` for retry |

If a source lands in `raw/unfetchable.md` (e.g. a journal abstract page behind a paywall), download the PDF manually, place it in `raw/pdfs/`, and add the local path to `raw/_to_ingest.md` to retry.

> **First run only:** if `node_modules/` is missing, `ingest.sh` runs `npm install` automatically.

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
| `./ingest.sh` | Full extraction workflow — checks deps, runs ingest, prints next step |
| `npm run ingest` | Run the ingest script directly (same as `npx ts-node scripts/ingest.ts`) |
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
| Wiki | 3 studies (full-text verified), 3 concepts — ingested May 2026 (Cortés et al., Minni et al., Field et al.) |
| Dashboard | Not yet built |
| Slides | Not yet generated |
| Scripts | Not yet implemented |
