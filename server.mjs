import { createReadStream } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createLeadHandler } from './lead-api.mjs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const root = fileURLToPath(new URL('./dist', import.meta.url));
const leadHandler = createLeadHandler({ tours: JSON.parse(await readFile(join(root, 'lead-config.json'), 'utf8')) });
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

async function findFile(pathname) {
  const path = resolve(root, `.${pathname}`);
  if (path !== root && !path.startsWith(`${root}${sep}`)) return null;

  const candidates = pathname.endsWith('/') ? [join(path, 'index.html')]
    : extname(path) ? [path] : [`${path}.html`, join(path, 'index.html')];
  for (const candidate of candidates) {
    const info = await stat(candidate).catch(error => {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    });
    if (info?.isFile()) return { path: candidate, size: info.size, directory: candidate === join(path, 'index.html') };
  }
  return null;
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let url;
  let pathname;
  try {
    url = new URL(req.url, 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
    if (pathname.includes('\\') || pathname.includes('\0')) throw new Error('Invalid path');
  } catch {
    res.writeHead(400).end();
    return;
  }

  if (await leadHandler(req, res, url)) return;
  if (req.method === 'POST') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  if (pathname === '/lead-config.json') { res.writeHead(404).end(); return; }

  if (pathname === '/health') {
    res.writeHead(200, { 'Content-Type': types['.txt'] }).end('ok');
    return;
  }

  try {
    // Consolidate aliases before responding, preserving booking and campaign parameters.
    let targetPath = pathname.replace(/\/{2,}/g, '/');
    targetPath = targetPath.replace(/\.html\/$/, '.html');
    if (/^\/(?:index(?:\.html)?|(?:en|ru)(?:\/(?:index(?:\.html)?)?)?)\/?$/.test(targetPath)) targetPath = '/';
    else if (/^\/fr\/?$/.test(targetPath)) targetPath = '/fr/index.html';
    else if (/^\/(?:privacy|offer)(?:\.html)?\/?$/.test(targetPath)) {
      targetPath = `/en/${targetPath.split('/')[1].replace(/\.html$/, '')}.html`;
    } else if (targetPath.startsWith('/ru/')) {
      targetPath = targetPath.replace('/ru/', '/en/');
      if (/^\/en\/index(?:\.html)?\/?$/.test(targetPath)) targetPath = '/';
    }
    const targetFile = await findFile(targetPath);
    if (targetFile && !extname(targetPath) && !targetPath.endsWith('/')) targetPath += '.html';
    const host = (req.headers.host ?? '').split(':')[0].toLowerCase();
    const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(host) || host === '';
    const forceOrigin = !localHost && (host !== 'www.protours.fr' || req.headers['x-forwarded-proto']?.split(',')[0].trim() === 'http');
    if ((targetFile && targetPath !== pathname) || forceOrigin) {
      const location = `${forceOrigin ? 'https://www.protours.fr' : ''}${targetFile ? targetPath : url.pathname}${url.search}`;
      res.writeHead(308, { Location: location }).end();
      return;
    }
    const file = await findFile(pathname);
    if (!file) {
      res.writeHead(404, { 'Content-Type': types['.txt'] }).end('Not found');
      return;
    }
    if (file.directory && !pathname.endsWith('/')) {
      const directory = url.pathname.replace(/^\/+/, '/');
      res.writeHead(308, { Location: `${directory}/${url.search}` }).end();
      return;
    }
    const compress = /\btext\/|javascript|xml/.test(types[extname(file.path)] ?? '') && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    res.writeHead(200, {
      'Content-Type': types[extname(file.path)] ?? 'application/octet-stream',
      ...(compress ? { 'Content-Encoding': 'gzip' } : { 'Content-Length': file.size }),
      'Vary': 'Accept-Encoding',
      'Cache-Control': pathname.startsWith('/assets/optimized/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') res.end();
    else if (compress) await pipeline(createReadStream(file.path), createGzip(), res);
    else await pipeline(createReadStream(file.path), res);
  } catch (error) {
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error(error);
    if (!res.headersSent) res.writeHead(500).end();
  }
}).listen(Number(process.env.PORT ?? 8080), '0.0.0.0');
