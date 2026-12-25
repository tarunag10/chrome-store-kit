import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildAssetRows,
  deepMerge,
  defaults,
  getAssets,
  listingMarkdown,
  pageShell,
  privacyMarkdown,
  readmeMarkdown,
} from '../src/lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'config.json'), 'utf8'));
const config = deepMerge(defaults, fixture);

test('getAssets produces the eight upload-ready assets with Chrome Web Store sizes', () => {
  const assets = getAssets(config);
  assert.deepEqual(
    assets.map((asset) => [asset.name, asset.width, asset.height]),
    [
      ['store-icon-128', 128, 128],
      ['promo-small-440x280', 440, 280],
      ['marquee-1400x560', 1400, 560],
      ['screenshot-1-before-after', 1280, 800],
      ['screenshot-2-popup-control', 1280, 800],
      ['screenshot-3-settings', 1280, 800],
      ['screenshot-4-safety', 1280, 800],
      ['screenshot-5-coverage', 1280, 800],
    ],
  );
  assert.equal(assets[0].transparent, true);
});

test('getAssets pads short coverage and safety lists to keep the layout intact', () => {
  const assets = getAssets(config);
  const safety = assets.find((a) => a.name === 'screenshot-4-safety').body;
  const coverage = assets.find((a) => a.name === 'screenshot-5-coverage').body;
  assert.equal((safety.match(/>Skipped</g) || []).length, 5);
  assert.equal((coverage.match(/class="panel"/g) || []).length, 8);
  assert.ok(coverage.includes('Custom rules'));
});

test('getAssets escapes HTML in user-supplied strings', () => {
  const htmlConfig = deepMerge(config, {
    product: { name: 'A <b> & "B"' },
    brand: { tagline: '<img onerror=x>' },
    features: ['Plain feature'],
  });
  const assets = getAssets(htmlConfig);
  const promo = assets.find((a) => a.name === 'promo-small-440x280').body;
  assert.ok(promo.includes('A &lt;b&gt; &amp; &quot;B&quot;'));
  assert.ok(promo.includes('&lt;img onerror=x&gt;'));
  assert.ok(!promo.includes('<img onerror=x>'));
});

test('getAssets falls back to tagline when no feature is provided', () => {
  const noFeatures = deepMerge(config, { features: [] });
  const popup = getAssets(noFeatures).find((a) => a.name === 'screenshot-2-popup-control').body;
  assert.ok(popup.includes(config.brand.tagline));
});

test('pageShell embeds the requested size and brand colors', () => {
  const html = pageShell(config, { width: 400, height: 200, body: '<div>hi</div>', transparent: true });
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('width: 400px'));
  assert.ok(html.includes('height: 200px'));
  assert.ok(html.includes('background: transparent'));
  assert.ok(html.includes(config.brand.primary));
  assert.ok(html.includes('<body><div>hi</div></body>'));
});

test('buildAssetRows lists every generated file and required flag', () => {
  const rows = buildAssetRows();
  for (const file of [
    'store-icon-128.png',
    'promo-small-440x280.png',
    'marquee-1400x560.png',
    'screenshot-1-before-after.png',
    'screenshot-5-coverage.png',
  ]) {
    assert.ok(rows.includes(`\`${file}\``), `missing ${file}`);
  }
  assert.equal(rows.split('\n').length, 8);
});

test('privacyMarkdown matches the golden fixture', () => {
  const expected = readFileSync(join(here, 'fixtures', 'expected-privacy.md'), 'utf8');
  assert.equal(privacyMarkdown(config), expected);
});

test('listingMarkdown includes summary, permission justifications and checklist', () => {
  const markdown = listingMarkdown(config, buildAssetRows());
  assert.ok(markdown.startsWith('# Focus Mate Chrome Web Store Listing'));
  assert.ok(markdown.includes(`Character count: ${config.product.summary.length} of 132.`));
  assert.ok(markdown.includes('### Name\n\nFocus Mate'));
  assert.ok(markdown.includes('### `activeTab`\n\nUsed to apply controls to the active tab.'));
  assert.ok(markdown.includes('- Hides distracting page overlays.'));
  assert.ok(markdown.includes('### Single Purpose\n\nFocus Mate reduces distracting overlays.'));
  assert.ok(markdown.includes('`chrome-web-store/assets/`'));
  assert.ok(markdown.includes('## Submission Checklist'));
});

test('listingMarkdown adds placeholders when features/permissions are empty', () => {
  const minimal = deepMerge(config, { features: [], permissions: [] });
  const markdown = listingMarkdown(minimal, buildAssetRows());
  assert.ok(markdown.includes('- Add your extension features in chrome-store-kit.config.json.'));
  assert.ok(markdown.includes('- Add 3 to 4 short bullets in chrome-store-kit.config.json.'));
  assert.ok(markdown.includes('Add permission justifications in chrome-store-kit.config.json.'));
});

test('readmeMarkdown documents outputs and asset sizes', () => {
  const markdown = readmeMarkdown(config);
  assert.ok(markdown.includes('chrome-store-kit generate --config chrome-store-kit.config.json'));
  assert.ok(markdown.includes('`LISTING.md`'));
  assert.ok(markdown.includes('Marquee promotional image: 1400 x 560 PNG, optional.'));
});
