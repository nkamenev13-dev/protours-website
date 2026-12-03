import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { get } from 'node:http';
import { articles } from './journal.mjs';

const origin = process.env.SEO_ORIGIN;
const port = '8097';
const server = origin ? null : spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port }, stdio: 'inherit' });
const base = origin ?? `http://127.0.0.1:${port}`;
const canonicalOrigin = 'https://www.protours.fr';
const failures = [];
async function check(name, run) {
  try { await run(); } catch (error) { failures.push(`${name}: ${error.message}`); }
}
try {
  if (server) {
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch(`${base}/health`)).ok) break; } catch {}
      await setTimeout(100);
    }
  }
  const response = await fetch(`${base}/sitemap.xml`);
  assert.equal(response.status, 200);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  assert.equal(new Set(urls).size, urls.length);
  const pages = new Map();
  for (const url of urls) {
    await check(url, async () => {
      assert.equal(new URL(url).origin, canonicalOrigin);
      const result = await fetch(`${base}${new URL(url).pathname}`, { redirect: 'manual' });
      assert.equal(result.status, 200);
      assert(!result.headers.get('x-robots-tag')?.includes('noindex'));
      const html = await result.text();
      assert.equal(html.match(/rel="canonical" href="([^"]+)"/)?.[1], url);
      assert(!/<meta[^>]+(?:name="robots"[^>]+content="[^"]*noindex|content="[^"]*noindex[^>]+name="robots")/i.test(html));
      const alternates = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
      const article = articles.find(item => url.endsWith(`/${item.slug}.html`) && item.status === 'published');
      const expectedLanguages = article ? ['en', 'fr'].filter(lang => article[lang]) : ['en', 'fr'];
      assert.deepEqual(alternates.map(link => link[1]).sort(), [...expectedLanguages, 'x-default'].sort());
      for (const [, language, target] of alternates) {
        assert(urls.includes(target), `hreflang ${language} missing from sitemap: ${target}`);
      }
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        const target = new URL(href.replaceAll('&amp;', '&'), url);
        if (target.origin !== canonicalOrigin || target.pathname.startsWith('/assets/') || /\.(?:ico|png|svg)$/.test(target.pathname)) continue;
        assert(urls.includes(target.origin + target.pathname), `Internal link to noncanonical URL: ${href}`);
      }
      const images = [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
      for (const image of images) if (image.includes('/optimized/')) {
        assert(/width="\d+"/.test(image) && /height="\d+"/.test(image), 'Missing image dimensions');
        assert(image.includes('srcset='), 'Missing responsive variants');
      }
      for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
        const entities = JSON.parse(json);
        for (const entity of Array.isArray(entities) ? entities : [entities]) {
          if (entity['@type'] === 'Article') {
            assert.equal(entity.mainEntityOfPage, url);
            assert.equal(entity.inLanguage, html.match(/<html lang="([^"]+)"/)?.[1]);
            assert(html.includes(`<h1>${entity.headline}</h1>`));
            assert(entity.datePublished <= entity.dateModified);
            assert.equal((await fetch(entity.image.replace(canonicalOrigin, base), { method: 'HEAD' })).status, 200);
            for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert(html.includes(`id="${id}"`), `Broken article anchor: ${id}`);
          }
          if (entity['@type'] === 'CollectionPage') for (const item of entity.mainEntity.itemListElement) assert(urls.includes(item.url));
          if (entity['@type'] === 'BreadcrumbList') {
            for (const item of entity.itemListElement) assert(urls.includes(item.item));
            assert.equal(entity.itemListElement.at(-1).item, url);
          }
        }
      }
      pages.set(url, { html, alternates });
    });
  }
  for (const [url, { alternates }] of pages) {
    for (const [, , target] of alternates) {
      await check(`reciprocal ${url}`, () => assert(pages.get(target)?.alternates.some(link => link[2] === url)));
    }
  }
  await check('robots.txt', async () => {
    const robots = await fetch(`${base}/robots.txt`).then(r => r.text());
    assert(robots.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
    assert(!/Disallow:\s*\//.test(robots));
  });
  const aliases = {
    '/index.html': '/', '/en': '/', '/en/': '/', '/en/index.html': '/',
    '/fr': '/fr/index.html', '/fr/': '/fr/index.html',
    '/en/destinations': '/en/destinations.html',
    '/en/champagne.html/': '/en/champagne.html',
    '/ru/champagne.html': '/en/champagne.html',
    '/privacy.html': '/en/privacy.html', '/offer': '/en/offer.html',
  };
  for (const [path, target] of Object.entries(aliases)) {
    await check(`redirect ${path}`, async () => {
      const result = await fetch(`${base}${path}?trip=champagne&utm_source=test`, { redirect: 'manual' });
      assert.equal(result.status, 308);
      const location = new URL(result.headers.get('location'), base);
      assert.equal(location.pathname, target);
      assert.equal(location.search, '?trip=champagne&utm_source=test');
      assert.equal((await fetch(location, { redirect: 'manual' })).status, 200);
    });
  }
  if (server) {
    await check('canonical host and protocol', async () => {
      const request = (path, headers) => new Promise((resolve, reject) => {
        get(`${base}${path}`, { headers }, result => { result.resume(); resolve(result); }).on('error', reject);
      });
      const r = await request('/en/destinations', { Host: 'protours.fr', 'X-Forwarded-Proto': 'http' });
      assert.equal(r.statusCode, 308);
      assert.equal(r.headers.location, `${canonicalOrigin}/en/destinations.html`);
      const https = await request('/en/destinations.html', { Host: 'www.protours.fr', 'X-Forwarded-Proto': 'https' });
      assert.equal(https.statusCode, 200);
    });
  }
  await check('404', async () => assert.equal((await fetch(`${base}/en/not-a-real-tour.html`)).status, 404));
  await check('gzip and HTML HEAD', async () => {
    const r = await fetch(`${base}/`, { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(r.headers.get('content-encoding'), 'gzip');
    assert((await r.text()).includes('<!doctype html>'));
    assert.equal((await fetch(`${base}/`, { method: 'HEAD' })).status, 200);
  });
  // Every referenced generated image must exist and use immutable caching.
  const manifest = JSON.parse(await readFile(new URL('./assets/image-manifest.json', import.meta.url), 'utf8'));
  for (const image of Object.values(manifest)) for (const variant of [...image.variants, ...(image.cardVariants ?? [])]) {
    await check(variant.src, async () => {
      const r = await fetch(`${base}/assets/${variant.src}`, { method: 'HEAD' });
      assert.equal(r.status, 200);
      assert(r.headers.get('cache-control')?.includes('immutable'));
      assert.equal(Number(r.headers.get('content-length')), variant.bytes);
    });
  }
  if (failures.length) throw new Error(failures.join('\n'));
  console.log(`PASS: ${urls.length} canonical pages, reciprocal hreflang, robots, redirects, HTTP status, responsive image assets and caching`);
} finally {
  server?.kill();
}
