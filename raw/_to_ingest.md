# Papers to ingest
# -----------------------------------------------------------------------
# HOW THIS FILE WORKS
#   Active lines (no leading #): processed by ./ingest.sh on next run
#   Comment lines (# ...):       reference tracking only — not processed
#
# WORKFLOW FOR A NEW PAPER:
#   1. Drop the PDF into raw/pdfs/ and add its path as an active line below
#   2. Run ./ingest.sh → text lands in raw/extracted/
#   3. Ask the AI: "Please process raw/extracted/ and update the wiki."
# -----------------------------------------------------------------------

# ===================================================================
# ✅ DONE — extracted & wiki entry created
# ===================================================================
# ✅ Kleven, Landais, Søgaard (2019) → wiki/studies/kleven-landais-sogaard-2019.md
# ✅ Exley & Kessler (2022) → wiki/studies/exley-kessler-2022.md
# ✅ Roussille (2024) → wiki/studies/roussille-2024.md
# ✅ Hermes et al. (2024) → wiki/studies/hermes-et-al-2024.md
# ✅ Blundell, Duchini, Simion, Turrell (2025) → wiki/studies/blundell-duchini-simion-turrell-2025.md
# ✅ Hampole, Truffa, Wong (2026) → wiki/studies/hampole-truffa-wong-2026.md
# ✅ Dupas et al. (2025) → wiki/studies/dupas-et-al-2025.md

# ===================================================================
# 📥 NEEDS MANUAL PDF DOWNLOAD — drop PDF in raw/pdfs/ then add path
# ===================================================================
# These URLs only serve HTML abstract pages — the script cannot fetch
# PDFs from them directly. Download manually and add the local path.

# --- Child Penalty ---
# Blau & Kahn (2017) — JEL survey of US gender wage gap 1980–2010
# https://www.aeaweb.org/articles?id=10.1257/jel.20160995
#
# Cortés & Pan (2023) — JEL survey on children and remaining gender gaps
# https://www.aeaweb.org/articles?id=10.1257/jel.20221549
#
# Kleven, Landais, Søgaard (2021) — Biology vs. norms: adoptive families
# https://www.aeaweb.org/articles?id=10.1257/aeri.20200260
#
# Olivetti, Kerr, Goldin (2024) — Motherhood penalty over the life cycle
# https://www.sciencedirect.com/science/article/abs/pii/S0165188924001556
#
# Kleven et al. (2024) — 60 years of Austrian parental leave reforms
# https://www.aeaweb.org/articles?id=10.1257/pol.20210346
#
# Blau (2025) — ILR Review survey of gender inequality in US labor market
# https://journals.sagepub.com/doi/abs/10.1177/00197939241308844
#
# Child Penalty Atlas — Kleven et al., global interactive atlas (website/dataset, no PDF)
# https://childpenaltyatlas.org

# --- Beliefs and Stereotypes ---
# Exley & Nielsen (2024) — Confidence gap is contagious to evaluators
# https://www.aeaweb.org/articles?id=10.1257/aer.20221413
#
# Exley, Hauser, Moore, Pezzuto (2025) — Believed gender differences in generosity
# https://academic.oup.com/qje/article/140/1/403/7926978  ← also retryable below

# --- Corporate Structure and Promotion ---
# Benson, Li, Shue (2026) — Women lower potential ratings despite higher performance
# https://www.aeaweb.org/articles?id=10.1257/aer.20220831

# --- Pay Transparency ---
# Baker et al. (2023) — Canadian sunshine laws and gender pay gap in universities
# https://www.aeaweb.org/articles?id=10.1257/app.20210141
#
# Cullen (2024) — JEP survey of pay transparency evidence
# https://www.aeaweb.org/articles?id=10.1257/jep.38.1.153

# --- Sexual Harassment and Segregation ---
# Folke & Rickne (2022) — Harassment deters women from male-dominated jobs
# https://academic.oup.com/qje/article/137/4/2163/6581192  ← also retryable below

# ===================================================================
# 🔄 RETRY — transient network failures (will be retried on next run)
# ===================================================================
https://www.sciencedirect.com/science/article/abs/pii/S0165188924001556
https://journals.sagepub.com/doi/abs/10.1177/00197939241308844
https://academic.oup.com/qje/article/140/1/403/7926978
https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4747175
https://academic.oup.com/qje/article/137/4/2163/6581192
https://www.sciencedirect.com/science/article/pii/S001429212500009X
https://academic.oup.com/qje/article-abstract/139/3/1557/7608508
https://journals.sagepub.com/doi/10.1177/23780231251360042
