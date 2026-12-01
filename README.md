# ProTours

Bilingual static travel website (EN/FR), deployed to Railway from GitHub main.

## Local preview

Requires Node.js 24+. Run `node build.mjs`, then `node server.mjs` (default port 8080).
The generated site is in `dist/`.

## Deployment

The production site is intended to deploy automatically to Railway from the Git repository.

Enquiries use email. Optional `PROTOURS_SHEET_EN` and `PROTOURS_SHEET_FR` variables accept
Google Sheets CSV URLs; otherwise the build uses `tour-catalogue.csv`.

Catalogue card titles are limited to 40 characters including spaces; short descriptions to 120.
The optional Sheets column `Card Title` (or `Название в карточке`) overrides the curated short
title in the matching language. `Tour Name` stays the full title on the tour page (up to 60 characters).
Card text wraps without ellipses; overlong custom card titles fail the build instead of being silently cut.

## Technical SEO

Canonical origin: `https://www.protours.fr`. The Node server permanently redirects the apex
domain, legacy Russian URLs, homepage aliases and extensionless page aliases, preserving query
parameters. Railway terminates TLS and supplies `X-Forwarded-Proto`. Localhost is exempt from
production host/HTTPS redirects. `/health` remains available for Railway.
Sitemap, robots, canonical links and reciprocal EN/FR hreflang are generated together.

After building, run `node check-seo.mjs`. It starts a temporary local server and checks all sitemap
pages, redirects, canonical/hreflang, indexing directives, image variants and cache headers.
Set `SEO_ORIGIN=https://www.protours.fr` to verify the deployed version.

## Photos

Original JPEG files remain in `assets/`. Responsive WebP variants (480, 800 and up to 1280 pixels)
and `assets/image-manifest.json` are committed so production builds have no image-processing dependency.
After adding or replacing a photo, install `sharp` locally (`npm install --no-save sharp`), run
`node optimize-images.mjs`, rebuild and commit variants and manifest with the source photo.
Generated filenames include a content hash and are cached for a year. HTML/CSS/JS use
`no-cache` and gzip. Catalogue cards have separate cropped previews. Photos have intrinsic dimensions and responsive `srcset`/`sizes`;
the first hero/tour photo is eager with high priority and subsequent photos are lazy-loaded.
New remote sheet photos still work, but should be downloaded to the local gallery and processed
to receive these optimizations.

## Analytics

GA4 stream `G-7ME1SE0XS1` loads only after optional analytics consent. The browser remembers the
choice for 180 days; the footer provides privacy preferences. Advertising consent stays denied.

## Travel Journal / Carnet de voyage

Edit `journal.mjs` to add or update an article. Each entry has a stable `slug`, `status`
(`draft` or `published`), ISO `published`/`updated` dates, an optimized local `cover` filename,
related tour slugs and complete `en`/`fr` content. Each language supplies a title, meta description,
cover alt text, introduction, sections with unique anchor IDs and optional editorial source links.
Section HTML is trusted repository content; do not insert untrusted external input.

Published articles are generated as `/en/{slug}.html` and `/fr/{slug}.html`; the index is
`/{language}/journal.html`. The build adds them to the sitemap, navigation and homepage and emits
canonical, reciprocal hreflang, social previews, Article/CollectionPage and BreadcrumbList JSON-LD.
Drafts are omitted from fresh production builds. Keep existing slugs stable when changing titles.
Use the real publication date and change the update date only when the article is revised.
Run the normal build and SEO checks before pushing; Railway deploys from GitHub main.
