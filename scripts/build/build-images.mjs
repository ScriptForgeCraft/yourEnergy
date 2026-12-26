import { copyFile, cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { compress as compressFont } from 'wawoff2';
import { RESPONSIVE_IMAGE_VARIANTS, IMAGE_FORMATS } from '../../src/config/image-assets.js';
import { projectRoot, publicRoot } from './paths.mjs';
import { EQUIPMENT_IMAGE_WIDTHS, equipmentImageUrl } from '../../src/config/equipment-images.js';

const sourceDir = resolve(projectRoot, 'assets/images');
const outputDir = resolve(publicRoot, 'images');
const cacheDir = resolve(projectRoot, '.generated/image-cache');
const staticAssets = JSON.parse(
  await readFile(resolve(projectRoot, 'src/config/static-assets.json'), 'utf8')
);

// Only owned generated directories are cleared. Cached encodings are content-addressed.
await rm(publicRoot, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await mkdir(cacheDir, { recursive: true });
await cp(resolve(projectRoot, 'public'), publicRoot, { recursive: true });
const currentCache = new Set();
const outputUrls = new Set();
const assetIds = new Set();

const claimOutput = (url) => {
  if (!url.startsWith('/') || url.includes('..') || outputUrls.has(url)) {
    throw new Error(`Invalid or duplicate asset URL: ${url}`);
  }
  outputUrls.add(url);
  return resolve(publicRoot, url.slice(1));
};
const requireSource = async (source) => {
  try {
    return await readFile(source);
  } catch (cause) {
    throw new Error(`Missing canonical source asset: ${source}`, { cause });
  }
};
for (const asset of staticAssets) {
  if (assetIds.has(asset.id)) throw new Error(`Duplicate asset ID: ${asset.id}`);
  assetIds.add(asset.id);
  const source = resolve(projectRoot, asset.source);
  await requireSource(source);
  for (const url of asset.urls) {
    const destination = claimOutput(url);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
    if (url.startsWith('/fonts/') && url.endsWith('.ttf')) {
      // Lossless container compression: preserve every glyph and original font URL.
      await writeFile(
        claimOutput(url.replace(/\.ttf$/u, '.woff2')),
        await compressFont(await readFile(source))
      );
    }
    if (equipmentImageUrl(url) !== url) {
      for (const width of EQUIPMENT_IMAGE_WIDTHS) {
        const responsiveDestination = claimOutput(equipmentImageUrl(url, width));
        await mkdir(dirname(responsiveDestination), { recursive: true });
        await sharp(source)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 95, alphaQuality: 100, effort: 4 })
          .toFile(responsiveDestination);
      }
    }
  }
}

for (const {
  name,
  source,
  widths,
  quality,
  crop,
  legacyUrls = [],
  progressiveJpeg = true
} of RESPONSIVE_IMAGE_VARIANTS) {
  if (assetIds.has(name)) throw new Error(`Duplicate asset ID: ${name}`);
  assetIds.add(name);
  const sourcePath = resolve(sourceDir, `${source}.png`);
  const bytes = await requireSource(sourcePath);
  for (const url of legacyUrls) await copyFile(sourcePath, claimOutput(url));
  const metadata = await sharp(bytes).metadata();
  if (
    crop &&
    (crop.left + crop.width > metadata.width || crop.top + crop.height > metadata.height)
  ) {
    throw new Error('Crop exceeds source dimensions for ' + name);
  }
  const availableWidth = crop?.width ?? metadata.width;
  // Keep existing cache entries for the normal progressive-JPEG policy.
  // The process backdrop alone uses a non-progressive fallback, so only it
  // needs a new encoding cache key.
  const encoding = progressiveJpeg
    ? { widths, quality, sharp: sharp.versions, encoder: 3 }
    : { widths, quality, progressiveJpeg, sharp: sharp.versions, encoder: 4 };
  if (crop) encoding.crop = crop;
  const digest = createHash('sha256').update(bytes).update(JSON.stringify(encoding)).digest('hex');
  const cache = resolve(cacheDir, digest);
  currentCache.add(digest);
  await mkdir(cache, { recursive: true });
  for (const width of widths) {
    if (!availableWidth || width > availableWidth) {
      throw new Error(
        `${sourcePath}: preset requests ${width}px; available width is ${availableWidth ?? 'unknown'}px. Upscaling is forbidden.`
      );
    }
    const names = IMAGE_FORMATS.map((extension) => `${name}-${width}.${extension}`);
    const cached = names.map((filename) => resolve(cache, filename));
    const ready = await Promise.all(
      cached.map((file) =>
        stat(file).then(
          () => true,
          () => false
        )
      )
    );
    if (!ready.every(Boolean)) {
      const image = sharp(bytes);
      if (crop) image.extract(crop);
      image.resize({ width, withoutEnlargement: true });
      const avifQuality = quality ?? 90;
      await Promise.all([
        image
          .clone()
          .avif({ quality: avifQuality, effort: 4, chromaSubsampling: '4:4:4' })
          .toFile(cached[0]),
        image.clone().webp({ quality: 95, alphaQuality: 100, effort: 4 }).toFile(cached[1]),
        image
          .clone()
          .jpeg({
            quality: 95,
            chromaSubsampling: '4:4:4',
            progressive: progressiveJpeg,
            mozjpeg: true
          })
          .toFile(cached[2])
      ]);
    }
    for (const [index, filename] of names.entries()) {
      await copyFile(cached[index], claimOutput(`/images/${filename}`));
    }
  }
}
for (const entry of await readdir(cacheDir)) {
  if (!currentCache.has(entry))
    await rm(resolve(cacheDir, entry), { recursive: true, force: true });
}
const og = await requireSource(resolve(sourceDir, 'common/og.png'));
await sharp(og)
  .resize(1200, 630, { fit: 'cover', position: 'centre', withoutEnlargement: true })
  .png({ compressionLevel: 9, palette: true })
  .toFile(claimOutput('/og.png'));
await writeFile(
  resolve(projectRoot, '.generated/asset-urls.json'),
  JSON.stringify([...outputUrls].sort(), null, 2)
);
