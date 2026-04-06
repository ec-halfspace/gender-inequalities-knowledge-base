#!/usr/bin/env zsh
set -e

# ---------------------------------------------------------------------------
# Ingest workflow
# 1. Check dependencies
# 2. Extract text from all sources queued in raw/_to_ingest.md
# 3. Remind you to ask the AI to update the wiki
# ---------------------------------------------------------------------------

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# -- Check Node / npm -------------------------------------------------------
if ! command -v npm &>/dev/null; then
  echo "❌  npm not found. Install Node.js first:"
  echo "    brew install node"
  exit 1
fi

# -- Install dependencies if needed -----------------------------------------
if [ ! -d node_modules ]; then
  echo "📦  Installing dependencies..."
  npm install --silent
fi

# -- Check the queue is not empty -------------------------------------------
INGEST_FILE="raw/_to_ingest.md"
SOURCES=$(grep -v '^\s*#' "$INGEST_FILE" 2>/dev/null | grep -v '^\s*$' || true)

if [ -z "$SOURCES" ]; then
  echo "ℹ️   Queue is empty. Add URLs or PDF paths to raw/_to_ingest.md, then re-run."
  exit 0
fi

echo "📄  Sources queued:"
echo "$SOURCES" | sed 's/^/    /'
echo ""

# -- Run extraction ---------------------------------------------------------
echo "🔍  Extracting..."
npm run ingest --silent

# -- Done -------------------------------------------------------------------
echo ""
echo "✅  Extraction complete. Extracted files are in raw/extracted/"
echo ""
echo "➡️   Next step: go to Cursor and ask the AI agent:"
echo "    \"Please process raw/extracted/ and update the wiki.\""
