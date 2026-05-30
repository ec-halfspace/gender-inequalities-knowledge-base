import fs from 'fs'
import path from 'path'
import pdfParse from 'pdf-parse'

const INGEST_FILE    = path.resolve('raw/_to_ingest.md')
const EXTRACTED_DIR  = path.resolve('raw/extracted')
const UNFETCHABLE    = path.resolve('raw/unfetchable.md')
const FETCH_TIMEOUT_MS = 15_000
const MIN_TEXT_LENGTH  = 200

// ---------------------------------------------------------------------------
// Error classes
// ---------------------------------------------------------------------------

/** DNS failure, connection refused, TLS error, timeout. */
class NetworkError extends Error {
  name = 'NetworkError'
  constructor(reason: string) { super(reason) }
}

/** Server responded with a non-2xx status code. name is e.g. "HTTP403". */
class HTTPError extends Error {
  name: string
  constructor(public readonly status: number, url: string) {
    super(`HTTP ${status} fetching ${url}`)
    this.name = `HTTP${status}`
  }
}

/** URL resolved successfully but the response is not a PDF. */
class NoPDFError extends Error {
  name = 'NoPDFError'
  constructor(contentType: string) {
    super(`URL resolved to "${contentType}" — not a PDF. Download the paper manually and add the local path (raw/pdfs/...) to re-ingest.`)
  }
}

/** PDF was fetched but could not be parsed, or contains no usable text. */
class PDFParseError extends Error {
  name = 'PDFParseError'
  constructor(reason: string) { super(reason) }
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

/**
 * Returns a slug that does not collide with an existing file from a different
 * source. If the base slug is already taken by the same source, it is reused
 * (safe overwrite). If taken by a different source, appends -2, -3, …
 */
function resolveSlug(baseSlug: string, dir: string, source: string): { slug: string; collided: boolean } {
  let slug = baseSlug
  let counter = 2
  for (;;) {
    const candidate = path.join(dir, `${slug}.md`)
    if (!fs.existsSync(candidate)) return { slug, collided: false }
    const firstLine = fs.readFileSync(candidate, 'utf-8').split('\n')[0]
    const existingSource = firstLine.replace(/^# Source:\s*/, '').trim()
    if (existingSource === source) return { slug, collided: false }
    slug = `${baseSlug}-${counter++}`
  }
}

async function parsePDF(buffer: Buffer, context: string): Promise<string> {
  let data: { text: string }
  try {
    data = await pdfParse(buffer)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    throw new PDFParseError(`PDF parsing failed (${context}): ${msg}`)
  }
  if (!data.text || data.text.trim().length < MIN_TEXT_LENGTH) {
    throw new PDFParseError(
      `Extracted text is empty or too short (${data.text?.trim().length ?? 0} chars) — ` +
      `likely a scanned image PDF with no text layer (${context})`
    )
  }
  return data.text
}

// ---------------------------------------------------------------------------
// Fetching & parsing
// ---------------------------------------------------------------------------

async function fromURL(url: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  let res: Response
  try {
    res = await fetch(url, { signal: controller.signal })
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    throw new NetworkError(
      isAbort
        ? `Timed out after ${FETCH_TIMEOUT_MS / 1000}s`
        : (err instanceof Error ? err.message : String(err))
    )
  } finally {
    clearTimeout(timer)
  }

  if (!res.ok) throw new HTTPError(res.status, url)

  const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim()
  if (!contentType.includes('application/pdf')) throw new NoPDFError(contentType)

  const buffer = Buffer.from(await res.arrayBuffer())
  return parsePDF(buffer, url)
}

async function fromLocalPDF(filePath: string): Promise<string> {
  if (!fs.existsSync(filePath)) throw new Error(`File not found: ${filePath}`)
  const buffer = fs.readFileSync(filePath)
  return parsePDF(buffer, filePath)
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
    'These sources could not be retrieved as PDFs. They will not be retried automatically.',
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
  const failed: string[] = []

  for (const source of sources) {
    process.stdout.write(`[ingest] Processing: ${source} ... `)
    try {
      const baseSlug = deriveSlug(source)
      const text = await extract(source)

      const { slug, collided } = resolveSlug(baseSlug, EXTRACTED_DIR, source)
      if (collided) {
        console.warn(`\n[ingest] ⚠  Slug collision: "${baseSlug}" already used by a different source. Writing as "${slug}".`)
      }

      const outPath = path.join(EXTRACTED_DIR, `${slug}.md`)
      fs.writeFileSync(outPath, `# Source: ${source}\n\n${text}`)
      console.log(`done → raw/extracted/${slug}.md`)
      succeeded++
    } catch (err) {
      const keyword = err instanceof Error ? err.name : 'UnknownError'
      const message = err instanceof Error ? err.message : String(err)
      const reason = `[${keyword}] ${message}`
      console.log(`FAILED: ${reason}`)
      failed.push(source)
      unfetchable.set(source, reason)
    }
  }

  // Persist unfetchable list (all failures end up here)
  saveUnfetchable(unfetchable)

  // Always clear the queue entirely
  fs.writeFileSync(INGEST_FILE, '')

  // Summary
  console.log('')
  console.log(`[ingest] Extracted:   ${succeeded} source(s) → raw/extracted/`)
  if (failed.length > 0) {
    console.log(`[ingest] Failed:      ${failed.length} source(s) — logged in raw/unfetchable.md`)
    console.log('')
    console.log('         To ingest them: download the PDFs manually, place in raw/pdfs/,')
    console.log('         and add the local path to raw/_to_ingest.md.')
    failed.forEach(s => console.log(`           • ${s}`))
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
