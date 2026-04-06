import fs from 'fs'
import path from 'path'
import pdfParse from 'pdf-parse'

const INGEST_FILE   = path.resolve('raw/_to_ingest.md')
const EXTRACTED_DIR = path.resolve('raw/extracted')
const UNFETCHABLE   = path.resolve('raw/unfetchable.md')

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/** Thrown when a URL resolves but returns no PDF — not a transient failure. */
class NoPDFError extends Error {
  constructor(public readonly source: string, reason: string) {
    super(reason)
    this.name = 'NoPDFError'
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function deriveSlug(source: string): string {
  try {
    const url = new URL(source)
    const segment = url.pathname.split('/').filter(Boolean).pop() ?? 'unknown'
    return slugify(segment.replace(/\.pdf$/i, ''))
  } catch {
    return slugify(path.basename(source, path.extname(source)))
  }
}

// ---------------------------------------------------------------------------
// Fetching & parsing
// ---------------------------------------------------------------------------

async function fromURL(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)

  const contentType = res.headers.get('content-type') ?? ''

  if (contentType.includes('application/pdf')) {
    const buffer = Buffer.from(await res.arrayBuffer())
    const data = await pdfParse(buffer)
    return data.text
  }

  // URL resolved but is not a PDF — this is a definitive dead end for this URL.
  throw new NoPDFError(
    url,
    `URL resolved to "${contentType.split(';')[0].trim()}" — not a PDF. ` +
    `Download the paper manually and add the local path (raw/pdfs/...) to re-ingest.`
  )
}

async function fromLocalPDF(filePath: string): Promise<string> {
  if (!fs.existsSync(filePath)) throw new Error(`File not found: ${filePath}`)
  const buffer = fs.readFileSync(filePath)
  const data = await pdfParse(buffer)
  return data.text
}

async function extract(source: string): Promise<string> {
  const isURL = source.startsWith('http://') || source.startsWith('https://')
  return isURL ? fromURL(source) : fromLocalPDF(source)
}

// ---------------------------------------------------------------------------
// unfetchable.md helpers
// ---------------------------------------------------------------------------

function loadUnfetchable(): Map<string, string> {
  const map = new Map<string, string>()
  if (!fs.existsSync(UNFETCHABLE)) return map
  const lines = fs.readFileSync(UNFETCHABLE, 'utf-8').split('\n')
  for (const line of lines) {
    const match = line.match(/^- `(.+?)` — (.+)$/)
    if (match) map.set(match[1], match[2])
  }
  return map
}

function saveUnfetchable(map: Map<string, string>): void {
  if (map.size === 0) {
    if (fs.existsSync(UNFETCHABLE)) fs.unlinkSync(UNFETCHABLE)
    return
  }
  const lines = [
    '# Unfetchable sources',
    '',
    'These URLs could not be retrieved as PDFs. They will not be retried automatically.',
    'To ingest them: download the PDF manually, place it in `raw/pdfs/`, and add the',
    'local path to `raw/_to_ingest.md`.',
    '',
    ...Array.from(map.entries()).map(([url, reason]) => `- \`${url}\` — ${reason}`),
    '',
  ]
  fs.writeFileSync(UNFETCHABLE, lines.join('\n'))
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!fs.existsSync(INGEST_FILE)) {
    console.log(`[ingest] No ingest file found at ${INGEST_FILE}`)
    return
  }

  const raw = fs.readFileSync(INGEST_FILE, 'utf-8')
  const sources = raw
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#'))

  if (sources.length === 0) {
    console.log('[ingest] Queue is empty — nothing to process.')
    return
  }

  fs.mkdirSync(EXTRACTED_DIR, { recursive: true })

  const unfetchable = loadUnfetchable()
  let succeeded = 0
  const retryLater: string[]  = []  // transient failures — keep in queue
  const noPDF: string[]       = []  // definitive — no PDF at this URL

  for (const source of sources) {
    process.stdout.write(`[ingest] Processing: ${source} ... `)
    try {
      const slug = deriveSlug(source)
      const text = await extract(source)
      const outPath = path.join(EXTRACTED_DIR, `${slug}.md`)
      fs.writeFileSync(outPath, `# Source: ${source}\n\n${text}`)
      console.log(`done → raw/extracted/${slug}.md`)
      succeeded++
    } catch (err) {
      if (err instanceof NoPDFError) {
        const reason = err.message
        console.log(`NO PDF: ${reason}`)
        noPDF.push(source)
        unfetchable.set(source, reason)
      } else {
        const message = err instanceof Error ? err.message : String(err)
        console.log(`FAILED (will retry): ${message}`)
        retryLater.push(source)
      }
    }
  }

  // Persist unfetchable list
  saveUnfetchable(unfetchable)

  // Clear queue — keep only transient failures for retry
  const remaining = retryLater.length > 0
    ? `# Transient failures — retry these:\n${retryLater.join('\n')}\n`
    : ''
  fs.writeFileSync(INGEST_FILE, remaining)

  // Summary
  console.log('')
  console.log(`[ingest] Extracted:    ${succeeded} source(s) → raw/extracted/`)
  if (retryLater.length > 0) {
    console.log(`[ingest] Retry later:  ${retryLater.length} (kept in raw/_to_ingest.md)`)
  }
  if (noPDF.length > 0) {
    console.log(`[ingest] ⚠️  No PDF:   ${noPDF.length} source(s) — logged in raw/unfetchable.md`)
    console.log('')
    console.log('         These URLs resolve but do not serve a PDF. No wiki entries')
    console.log('         will be created for them. Download the PDFs manually and')
    console.log('         re-ingest via raw/pdfs/ to include them in the knowledge base.')
    noPDF.forEach(s => console.log(`           • ${s}`))
  }
  if (succeeded > 0) {
    console.log('')
    console.log('[ingest] Next: ask the AI agent to process raw/extracted/ and update the wiki.')
  }
}

main().catch(err => {
  console.error('[ingest] Fatal error:', err)
  process.exit(1)
})
