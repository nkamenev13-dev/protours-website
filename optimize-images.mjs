import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Generated assets are committed, so Railway builds do not need an image library.
// Run after adding/replacing source photographs; install sharp locally first.
export async function optimizeImages(sharp) {
  const assets = new URL('./assets/', import.meta.url);
  const output = new URL('optimized/', assets);
  await mkdir(output, { recursive: true });
  const manifest = {};
  async function visit(directory, prefix = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name === 'optimized') continue;
      const key = prefix + entry.name;
      if (entry.isDirectory()) { await visit(new URL(`${entry.name}/`, directory), key + '/'); continue; }
      if (!/\.(?:jpg|jpeg|png)$/i.test(entry.name)) continue;
      const input = await readFile(new URL(entry.name, directory));
      const hash = createHash('sha256').update(input).digest('hex').slice(0, 12);
      const metadata = await sharp(input).metadata();
      const rotated = [5, 6, 7, 8].includes(metadata.orientation);
      const width = rotated ? metadata.height : metadata.width;
      const height = rotated ? metadata.width : metadata.height;
      const variants = [];
      for (const size of [...new Set([480, 800, 1280].map(value => Math.min(value, width)))]) {
        const name = `${key.replace(/\.[^.]+$/, '').replaceAll('/', '-')}-${hash}-${size}.webp`;
        const buffer = await sharp(input).rotate().resize({ width: size, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toBuffer();
        await writeFile(new URL(name, output), buffer);
        variants.push({ src: `optimized/${name}`, width: size, bytes: buffer.length });
      }
      manifest[key] = { width, height, originalBytes: input.length, variants };
    }
  }
  await visit(assets);
  await writeFile(new URL('image-manifest.json', assets), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Optimized ${Object.keys(manifest).length} photographs`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: sharp } = await import('sharp');
  await optimizeImages(sharp);
}
