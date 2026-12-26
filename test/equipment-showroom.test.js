import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import staticAssets from '../src/config/static-assets.json';
import { IMAGE_FORMATS, RESPONSIVE_IMAGE_ASSETS } from '../src/config/image-assets.js';
import { createEquipmentCatalog } from '../src/data/equipment/showroom/catalog.js';
import { EQUIPMENT_COPY } from '../src/data/equipment/showroom/translations.js';
import {
  findUnlocalizedStrings,
  missingEquipmentTranslations
} from '../src/data/equipment/showroom/equipment-i18n.js';
import { productFromDeepLink } from '../src/ui/equipment-showroom.js';

const existingData = JSON.parse(
  await readFile(
    new URL('../src/data/equipment/showroom/equipment-data.json', import.meta.url),
    'utf8'
  )
);
const solaxData = JSON.parse(
  await readFile(
    new URL('../src/data/equipment/showroom/solax-products.json', import.meta.url),
    'utf8'
  )
);
const solaxSource = JSON.parse(
  await readFile(
    new URL('../src/data/equipment/provenance/solax-source.json', import.meta.url),
    'utf8'
  )
);
const data = {
  ...existingData,
  categories: solaxData.categories,
  products: [...existingData.products, ...solaxData.products]
};
const assetsByUrl = new Map(
  staticAssets.flatMap((asset) => asset.urls.map((url) => [url, asset.source]))
);
const localAsset = (url) => {
  const source = assetsByUrl.get(url);
  assert.ok(source, `No canonical source registered for ${url}`);
  return new URL(`../${source}`, import.meta.url);
};
const documentContents = new Map();
const loadDocument = (url) => {
  if (!documentContents.has(url)) documentContents.set(url, readFile(localAsset(url)));
  return documentContents.get(url);
};

test('equipment products have unique ids and complete interactive content', () => {
  assert.equal(new Set(data.products.map(({ id }) => id)).size, data.products.length);
  for (const product of data.products) {
    assert.ok(data.categories.some(({ id, enabled }) => id === product.category && enabled));
    assert.equal(product.hotspots.length, 5);
    assert.equal(new Set(product.hotspots.map(({ id }) => id)).size, 5);
    assert.ok(product.hotspots.every(({ label, text }) => label && text));
    assert.ok(product.highlights.length && Object.keys(product.specs).length);
    assert.ok(product.documents.some(({ url }) => url === product.datasheetPdf));
  }
});

test('every published SolaX card has a source record', () => {
  const publishedSourceIds = new Set([
    'x1-lite-lv',
    'tbat-lv-d53',
    ...solaxData.products.map(({ source }) => source.packId)
  ]);
  const sourceIds = new Set(solaxSource.primary_products.map(({ id }) => id));
  assert.ok([...publishedSourceIds].every((id) => sourceIds.has(id)));
  assert.equal(solaxSource.ecosystem_components.length, 12);
});

test('equipment images and customer-named PDF downloads exist and fit the static asset budget', async () => {
  for (const product of data.products) {
    assert.ok((await stat(localAsset(product.image))).size > 0);
    for (const document of product.documents) {
      assert.match(document.url.split('/').pop(), /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\.pdf$/u);
      assert.ok(document.pages > 0 && document.language && document.sizeLabel);
      const file = await loadDocument(document.url);
      assert.equal(file.subarray(0, 5).toString(), '%PDF-');
      assert.ok(file.length < 25 * 1024 * 1024, document.url);
    }
  }
});

test('every published showroom URL resolves to a canonical source', async () => {
  const referencedAssets = new Set([
    data.hero.background,
    ...data.products.flatMap((product) => [
      product.image,
      product.datasheetPdf,
      ...product.documents.map(({ url }) => url)
    ])
  ]);
  const generatedAssetPaths = RESPONSIVE_IMAGE_ASSETS.flatMap(({ name, widths }) =>
    widths.flatMap((width) => IMAGE_FORMATS.map((format) => `/images/${name}-${width}.${format}`))
  );
  const publicAssetPaths = new Set([...assetsByUrl.keys(), ...generatedAssetPaths]);
  assert.ok([...referencedAssets].every((path) => publicAssetPaths.has(path)));
});

test('localized catalogues share every technical identifier and provide complete HY/EN copy', () => {
  const ruCatalog = createEquipmentCatalog('ru');
  missingEquipmentTranslations.clear();
  for (const locale of ['hy', 'en']) {
    const catalog = createEquipmentCatalog(locale);
    assert.deepEqual(
      catalog.categories.map(({ id }) => id),
      ruCatalog.categories.map(({ id }) => id)
    );
    assert.deepEqual(
      catalog.products.map(({ id }) => id),
      ruCatalog.products.map(({ id }) => id)
    );
    assert.deepEqual(
      catalog.products.map(({ image, datasheetPdf }) => ({ image, datasheetPdf })),
      ruCatalog.products.map(({ image, datasheetPdf }) => ({ image, datasheetPdf }))
    );
    assert.deepEqual(
      catalog.products.map(({ brand, name }) => ({ brand, name })),
      ruCatalog.products.map(({ brand, name }) => ({ brand, name }))
    );
    assert.deepEqual(findUnlocalizedStrings(catalog), []);
  }
  assert.deepEqual([...missingEquipmentTranslations], []);
});

test('localized LONGi Guardian uses the canonical display strings', () => {
  const hy = createEquipmentCatalog('hy').products.find(
    ({ id }) => id === 'longi-hi-mo-x10-guardian-lr7-72hvdf'
  );
  const en = createEquipmentCatalog('en').products.find(
    ({ id }) => id === 'longi-hi-mo-x10-guardian-lr7-72hvdf'
  );
  assert.equal(hy.model, 'LR7-72HVDF');
  assert.equal(en.model, 'LR7-72HVDF');
  assert.equal(hy.powerRange, '640–665 Վտ');
  assert.equal(en.powerRange, '640–665 W');
  assert.equal(
    hy.shortDescription,
    'Բարձր արդյունավետությամբ կրկնակի ապակյա մոդուլ՝ HPBC 2.0 տեխնոլոգիայով և Anti-Dust կառուցվածքով՝ բարդ պայմաններում հուսալի աշխատանքի համար։'
  );
  assert.equal(
    en.shortDescription,
    'High-efficiency dual-glass module with HPBC 2.0 and an Anti-Dust design for reliable performance in demanding conditions.'
  );
});

test('a valid product deep link opens the requested localized showroom product', () => {
  const productId = 'longi-hi-mo-x10-guardian-lr7-72hvdf';
  const products = createEquipmentCatalog('en').products;
  const productById = new Map(products.map((product) => [product.id, product]));
  const selected = productFromDeepLink(productById, products[0], `?product=${productId}`);

  assert.equal(selected?.id, productId);
  assert.equal(selected?.category, 'solar-panels');
  assert.ok(selected?.image);
  assert.ok(selected?.shortDescription);
  assert.ok(Object.keys(selected?.specs ?? {}).length);
  assert.ok(selected?.highlights?.length);
  assert.ok(selected?.documents?.length);
});

test('an invalid product deep link falls back to the normal showroom default', () => {
  const products = createEquipmentCatalog('hy').products;
  const productById = new Map(products.map((product) => [product.id, product]));

  assert.equal(
    productFromDeepLink(productById, products[0], '?product=not-a-catalog-product'),
    products[0]
  );
});

test('new products use sourced data and do not invent mounting warranty or current prices', () => {
  const panel = data.products.find(({ id }) => id === 'znshine-zxnr-bd132');
  assert.equal(panel.powerRange, '620–650 Вт');
  assert.equal(panel.specs.dimensions, '2382 × 1134 × 30 мм');
  assert.equal(panel.specs.maxEfficiency, '24,1% (650 Вт, STC)');
  const mounting = data.products.find(({ id }) => id === 'gck-triangle-2200');
  assert.ok(mounting.warrantyNote && mounting.documentsNote && mounting.imageNote);
  assert.equal(mounting.specs.warranty, undefined);
  assert.equal(mounting.price, undefined);
  assert.equal(data.products.filter(({ model }) => model === 'LR8-66HVD').length, 1);
});

test('every product has its own crawlable, localized static document', async () => {
  for (const locale of ['hy', 'ru', 'en']) {
    const folder = (locale === 'hy' ? '' : locale + '/') + 'equipment/';
    const index = await readFile(
      new URL('../.generated/site/' + folder + 'index.html', import.meta.url),
      'utf8'
    );
    const { products } = createEquipmentCatalog(locale);
    for (const product of products) {
      const path = folder + product.id + '/';
      assert.ok(index.includes("href='/" + path + "'"), path);
      const html = await readFile(
        new URL('../.generated/site/' + path + 'index.html', import.meta.url),
        'utf8'
      );
      assert.equal(html.match(/<h1\b/gu)?.length, 1, path);
      const heading = html.match(/<h1 data-product-name>([^<]+)<\/h1>/u)?.[1];
      assert.ok(heading?.includes(product.name), path);
      assert.ok(html.includes("rel='canonical' href='https://yourenergy.am/" + path + "'"), path);
      assert.ok(html.includes("data-product-image src='" + product.displayImage + "'"), path);
      assert.ok(html.includes("href='" + product.datasheetPdf + "'"), path);
      assert.match(html, /class='equipment-spec-list'><div><dt>[^<]+<\/dt><dd>[^<]+<\/dd>/u, path);
      const schema = JSON.parse(html.match(/type='application\/ld\+json'>([^<]+)<\/script>/u)[1]);
      assert.equal(schema['@type'], 'Product');
      assert.equal(schema.sku, product.id);
      assert.equal(schema.offers, undefined);
      assert.ok(!html.includes('undefined'));
    }
  }
});
test('the equipment catalogue exposes keyboard navigation, zoom and a missing-image state', async () => {
  const html = await readFile(
    new URL('../.generated/site/equipment/index.html', import.meta.url),
    'utf8'
  );
  assert.ok(
    html.includes(
      "<h1 id='equipment-title' data-page-title>" + EQUIPMENT_COPY.hy.page.title + '</h1>'
    )
  );
  assert.match(html, /<details class='equipment-menu'>/u);
  assert.match(html, /<select [^>]*data-product-select/u);
  assert.match(html, /<a href='[^']+' data-product-next/u);
  assert.match(html, /<a href='[^']+' data-product-previous/u);
  assert.match(html, /<button [^>]*data-fullscreen-open aria-label='[^']+'/u);
  assert.match(html, /<dialog [^>]*data-product-explorer/u);
  assert.match(html, /data-zoom/u);
  assert.match(html, /data-product-image-missing hidden/u);
  assert.doesNotMatch(html, /cellOrientation|կավելացվի ավելի ուշ/u);
});
