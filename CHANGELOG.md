# Changelog

## 2026-12-29 (Manuscript export + stats)
- Manuscript export: `GET /api/books/:id/export?format=md|txt` download API (safe slug filename, attachment headers, 400 on unsupported format) + Export .md/.txt buttons on library cards with toast feedback.
- Stats: per-chapter and whole-book reading time (200 wpm) and average chapter words in API serialization, shown on cards, editor and reader.
- SEO/OG: description/author/theme-color/robots, Open Graph + Twitter cards, JSON-LD, favicon + OG cover SVG, robots.txt (note: og:image is a relative SVG — swap for an absolute PNG URL once the production domain is final).
- Accessibility: skip-to-main-content link, `id="main-content"` on every view, `aria-current` on primary nav, labelled export buttons.
- Tests: `server/tests/export.test.js` (reading time, filename slug, stats, Markdown/text export content/order, error cases, HTTP download headers). CI already present (`.github/workflows/ci.yml`: install, test, check, build) — verified, unchanged.
- Local template assistant labelling (`isAiModel: false`, "not real AI") preserved everywhere. Not pushed/deployed.

## 2026-12-29
- Security upgrade (Universal Master Instructions audit): API security headers, x-powered-by disabled, write-endpoint rate limiting (429), middleware tests.

## 2026-12-29 (Infra)
- Added MIT `LICENSE` and GitHub Actions CI (`.github/workflows/ci.yml`: install, test, check/build as applicable). Not pushed/deployed in this change.
