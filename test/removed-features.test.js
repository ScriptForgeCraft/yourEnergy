import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { readStylesheet } from './helpers/styles.js';

const root = resolve(import.meta.dirname, '..');
const source = (path) =>
  path.endsWith('.css')
    ? readStylesheet(new URL(`../${path}`, import.meta.url))
    : readFile(resolve(root, path), 'utf8');

test('obsolete public sections, routes and selectors are absent from the active source tree', async () => {
  const files = await Promise.all(
    [
      'src/templates/home.hbs',
      'src/templates/calculator.hbs',
      'src/templates/calculator-migration.hbs',
      'src/templates/support.hbs',
      'src/templates/partials/site-header.hbs',
      'src/templates/partials/site-footer.hbs',
      'src/ui/scrollers.js',
      'src/styles/sections.css',
      'src/styles/tools.css',
      'scripts/build/generate-pages.mjs',
      'scripts/build/page-contexts.mjs',
      'public/robots.txt'
    ].map(source)
  );
  const activeSource = files.join('\n').toLowerCase();
  for (const token of [
    'testimonials',
    'myenergy',
    '/soon/',
    'calculator-workspace-menu',
    'calculator-offer',
    'project-before-after',
    'support-anchor-list',
    'tool-hero__grid',
    'tool-intro',
    'tool-privacy',
    'tool-reference',
    'tool-input-unit',
    'tool-or',
    'offer-scope',
    'tool-form-actions',
    'tool-no-js'
  ]) {
    assert.equal(activeSource.includes(token), false, `obsolete token remains: ${token}`);
  }
});

test('page generator only emits useful support routes', async () => {
  const { createPageRegistry } = await import('../src/config/routes.js');
  const pages = await createPageRegistry();
  assert.ok(pages.some(({ file }) => file === 'privacy/index.html'));
  assert.ok(pages.some(({ file }) => file === 'terms/index.html'));
  const generator = await source('scripts/build/generate-pages.mjs');
  assert.doesNotMatch(generator, /soon/iu);
});

test('every project CTA generates a local project case route', async () => {
  const [generator, projectsTemplate, projectCaseTemplate] = await Promise.all([
    source('scripts/build/page-contexts.mjs'),
    source('src/templates/projects.hbs'),
    source('src/templates/project-case.hbs')
  ]);

  const { FEATURED_PROJECT_CASE_SLUG } = await import('../src/content/projects.js');
  assert.equal(FEATURED_PROJECT_CASE_SLUG, 'modern-home-yerevan');
  assert.match(
    generator,
    /const projectHref = \(slug\) => projectCasePath\(content\.locale, slug\)/u
  );
  assert.match(generator, /href: projectHref\(item\.slug\)/u);
  const { siteRoot } = await import('../scripts/build/paths.mjs');
  for (const prefix of ['', 'ru/', 'en/']) {
    const html = await readFile(resolve(siteRoot, prefix + 'projects/index.html'), 'utf8');
    assert.ok(html.includes("href='/" + prefix + 'projects/' + FEATURED_PROJECT_CASE_SLUG + "/'"));
  }
  assert.match(projectsTemplate, /href='\{\{projectsPage\.featured\.href\}\}'/u);
  assert.match(projectsTemplate, /href='\{\{href\}\}'/u);
  assert.match(projectCaseTemplate, /\{\{> site-header\}\}/u);
  assert.match(projectCaseTemplate, /\{\{> site-footer\}\}/u);
});

test('every published page composes the shared cinematic header and footer', async () => {
  const templates = await Promise.all(
    [
      'src/templates/home.hbs',
      'src/templates/calculator-quick.hbs',
      'src/templates/calculator.hbs',
      'src/templates/support.hbs',
      'src/templates/contacts.hbs'
    ].map(async (path) => [path, await source(path)])
  );

  for (const [path, template] of templates) {
    assert.match(template, /\{\{> site-header\}\}/u, `${path} must use the shared header`);
    assert.match(template, /\{\{> site-footer\}\}/u, `${path} must use the shared footer`);
  }

  const header = await source('src/templates/partials/site-header.hbs');
  assert.doesNotMatch(header, /headerOverlay|headerClass/u);
});
