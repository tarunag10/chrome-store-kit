import test from 'node:test';
import assert from 'node:assert/strict';

import { deepMerge, escapeHtml, parseArgs, slug, validateConfig } from '../src/lib.mjs';

test('escapeHtml escapes markup characters and quotes', () => {
  assert.equal(escapeHtml('A & B <tag> "quoted" \'single\''), 'A &amp; B &lt;tag&gt; &quot;quoted&quot; &#39;single&#39;');
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(42), '42');
});

test('slug lowercases, collapses separators, strips edge dashes and falls back', () => {
  assert.equal(slug('Focus Shield'), 'focus-shield');
  assert.equal(slug('  Hello,   World!!  '), 'hello-world');
  assert.equal(slug('Café Crème'), 'caf-cr-me');
  assert.equal(slug('---'), 'extension');
  assert.equal(slug(''), 'extension');
  assert.equal(slug(null), 'extension');
  assert.equal(slug('Ünïcode 123'), 'n-code-123');
});

test('deepMerge merges nested objects and preserves untouched defaults', () => {
  const base = { product: { name: 'Default', category: 'Productivity' }, features: ['a'], output: { dir: 'out' } };
  const merged = deepMerge(base, { product: { name: 'Custom' } });
  assert.deepEqual(merged, {
    product: { name: 'Custom', category: 'Productivity' },
    features: ['a'],
    output: { dir: 'out' },
  });
  assert.equal(base.product.name, 'Default', 'base is not mutated');
});

test('deepMerge replaces arrays instead of concatenating', () => {
  const merged = deepMerge({ features: ['a', 'b'] }, { features: ['c'] });
  assert.deepEqual(merged.features, ['c']);
  const empty = deepMerge({ features: ['a'] }, { features: [] });
  assert.deepEqual(empty.features, []);
});

test('deepMerge handles null and primitive overlays', () => {
  assert.deepEqual(deepMerge({ a: { b: 1 } }, null), { a: { b: 1 } });
  assert.deepEqual(deepMerge({ a: { b: 1 } }, { a: null }), { a: { b: 1 } });
  assert.deepEqual(deepMerge({ a: 1 }, { a: 2 }), { a: 2 });
  assert.equal(deepMerge(5, 3), 3);
  assert.deepEqual(deepMerge(undefined, { a: 1 }), { a: 1 });
  assert.deepEqual(deepMerge({ a: 1 }, { b: undefined }), { a: 1, b: undefined });
});

test('parseArgs parses command, target, --config and --chrome', () => {
  assert.deepEqual(parseArgs(['generate', '--config', 'cfg.json', '--chrome', '/bin/chrome']), {
    command: 'generate',
    target: undefined,
    options: { config: 'cfg.json', chrome: '/bin/chrome' },
  });
  assert.deepEqual(parseArgs(['init', 'some-dir']), {
    command: 'init',
    target: 'some-dir',
    options: {},
  });
  assert.deepEqual(parseArgs(['check', '--config', 'cfg.json']), {
    command: 'check',
    target: undefined,
    options: { config: 'cfg.json' },
  });
});

test('parseArgs records help flag and unknown options', () => {
  assert.deepEqual(parseArgs(['generate', '--help']), {
    command: 'generate',
    target: undefined,
    options: { help: true },
  });
  assert.deepEqual(parseArgs(['generate', '--bogus', '--config', 'cfg.json']), {
    command: 'generate',
    target: undefined,
    options: { config: 'cfg.json', unknown: ['--bogus'] },
  });
  assert.deepEqual(parseArgs([]), { command: undefined, target: undefined, options: {} });
});

test('validateConfig accepts a complete config', () => {
  const config = {
    product: {
      name: 'Focus Mate',
      summary: 'Short summary.',
      category: 'Productivity',
      language: 'English',
      developer: 'Tarun',
      support: 'Support text',
    },
    brand: { primary: '#111', secondary: '#222', accent: '#333', background: '#444', panel: '#555' },
    features: ['Feature'],
    safety: [],
    coverage: [],
    permissions: [{ name: 'storage', reason: 'Saves settings.' }],
    privacy: { singlePurpose: 'a', dataUsage: 'b', pageAccess: 'c', network: 'd' },
    output: { dir: 'chrome-web-store' },
  };
  assert.deepEqual(validateConfig(config), { errors: [], warnings: [] });
});

test('validateConfig reports missing fields, bad types and summary overflow', () => {
  const { errors } = validateConfig({
    product: { name: '', summary: 'x'.repeat(140), category: 'Productivity', language: 'English', developer: 'Dev', support: 'Support' },
    brand: {},
    features: 'nope',
    permissions: [{ name: 'storage', reason: '' }],
    privacy: { singlePurpose: 'a', dataUsage: 'b', pageAccess: '', network: 'd' },
    output: {},
  });
  assert.ok(errors.includes('product.name must be a non-empty string'));
  assert.ok(errors.includes('product.summary is 140 characters; Chrome Web Store allows 132'));
  assert.ok(errors.includes('privacy.pageAccess must be a non-empty string'));
  assert.ok(errors.includes('features must be an array'));
  assert.ok(errors.includes('permissions[0].reason must be a non-empty string'));
});

test('validateConfig warns about empty features, permissions and missing brand colors', () => {
  const { errors, warnings } = validateConfig({
    product: {
      name: 'Focus Mate',
      summary: 'Short summary.',
      category: 'Productivity',
      language: 'English',
      developer: 'Tarun',
      support: 'Support text',
    },
    brand: {},
    features: [],
    safety: [],
    coverage: [],
    permissions: [],
    privacy: { singlePurpose: 'a', dataUsage: 'b', pageAccess: 'c', network: 'd' },
    output: {},
  });
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => w.includes('features is empty')));
  assert.ok(warnings.some((w) => w.includes('permissions is empty')));
  assert.ok(warnings.some((w) => w.includes('brand.primary')));
});

test('validateConfig rejects non-object config', () => {
  assert.deepEqual(validateConfig([]).errors, ['config must be a JSON object']);
  assert.deepEqual(validateConfig(null).errors, ['config must be a JSON object']);
});
