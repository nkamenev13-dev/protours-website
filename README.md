# ProTours

Bilingual static travel website (EN/FR), deployed to Railway from GitHub main.

## Local preview

Requires Node.js 24+. Run `npm ci`, `node build.mjs`, then `node server.mjs` (default port 8080).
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
`generate_lead` is emitted only after the server acknowledges an accepted original email, once per
request in the browser session. `mailto`, form validation, Check availability, failed requests and
WhatsApp clicks never generate a lead. Custom events only contain `tour_slug` and `language`.

## Server email and WhatsApp

The original recipient stays `contact@protours.fr` (content.mjs); there is no client-controlled recipient.
On Railway Hobby use the Resend HTTPS API: set `RESEND_API_KEY` and `EMAIL_FROM` to a sender
on the verified ProTours domain. Keep the key only in Railway secrets, never in the browser or repo.
The API uses separate 24-hour idempotency keys for originals and notifications. It takes precedence
over SMTP when both API settings are present. API acceptance is not proof of inbox delivery.
Do not replace the domain's OVH receiving MX records when verifying the sending domain.

For hosting that permits SMTP, configure `SMTP_HOST`, `SMTP_PORT` (465 for TLS or 587 for
STARTTLS), `SMTP_USER`, `SMTP_PASSWORD`, optional verified `SMTP_FROM` (defaults to SMTP_USER).
Without a configured transport the existing mail-draft flow stays available; it cannot confirm delivery.
The server accepts validated same-origin POST `/api/leads`, using UUIDs to suppress concurrent/retried
submissions in a 24-hour in-process cache. It logs only operational status and request ID, never payloads.
This cache is scoped to one server process; it is not a durable queue or multi-replica delivery guarantee.
Ambiguous/failed sends do not generate analytics success or an automatic resend.

After the provider accepts the original, a separate notification goes to `nkamenev13@gmail.com` with the fixed
subject `[ProTours] Новая заявка` and only the tour title and request ID. It has no client Reply-To,
attachments or copied original content. Notification errors are logged separately and cannot reverse
successful receipt of the original. SMTP acceptance is not proof of inbox delivery; check both inboxes
with one clearly labelled test before claiming the delivery test passed.

`PROTOURS_WHATSAPP_NUMBER` is deliberately unset until the owner confirms the number. Set digits only,
including country code, with no plus sign or spaces. A missing/invalid value hides the secondary button
on both languages. The runtime config exposes only this public business number and the email-enabled
flag. WhatsApp messages contain a generic question and tour title, without form field data. Its custom
`whatsapp_click` event stays separate from lead conversion and respects analytics consent.

Run `node check-leads.mjs` for local tests with a fake mailer (no real emails). Test errors, duplicate IDs,
original/notification separation and consent-gated analytics before enabling SMTP in production.

## Travel Journal / Carnet de voyage

Edit `journal.mjs` to add or update an article. Each entry has a stable `slug`, `status`
(`draft` or `published`), ISO `published`/`updated` dates, an optimized local `cover` filename,
related tour slugs and the available language content. English-only articles are supported; the language
switcher points to the other journal index and no nonexistent translation is advertised in hreflang.
Each language supplies a title, meta description,
cover alt text, introduction, sections with unique anchor IDs and optional editorial source links.
Section HTML is trusted repository content; do not insert untrusted external input.

Published articles are generated as `/en/{slug}.html` and `/fr/{slug}.html`; the index is
`/{language}/journal.html`. The build adds them to the sitemap, navigation and homepage and emits
canonical, reciprocal hreflang, social previews, Article/CollectionPage and BreadcrumbList JSON-LD.
Drafts are omitted from fresh production builds. Keep existing slugs stable when changing titles.
Use the real publication date and change the update date only when the article is revised.
Run the normal build and SEO checks before pushing; Railway deploys from GitHub main.
