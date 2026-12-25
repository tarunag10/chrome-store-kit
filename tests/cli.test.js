import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { checkKit } from '../src/lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const kitRoot = join(here, '..');
const cli = join(kitRoot, 'src', 'cli.mjs');
const fixtureConfig = join(here, 'fixtures', 'config.json');

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    ...options,
  });
}

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'chrome-store-kit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// A tiny stand-in for Chrome: parses --screenshot=<path> and writes a stub file.
function fakeChrome(dir) {
  const bin = join(dir, 'fake-chrome.sh');
  writeFileSync(
    bin,
    '#!/bin/sh\nfor arg in "$@"; do\n  case "$arg" in\n    --screenshot=*) : > "${arg#--screenshot=}" ;;\n  esac\ndone\n',
    'utf8',
  );
  chmodSync(bin, 0o755);
  return bin;
}

function seedConfig(dir) {
  const configPath = join(dir, 'chrome-store-kit.config.json');
  writeFileSync(configPath, readFileSync(fixtureConfig, 'utf8'), 'utf8');
  return configPath;
}

test('init scaffolds the config into an empty directory', (t) => {
  const dir = tempDir(t);
  const result = runCli(['init', dir]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Initialized Chrome Store Kit config'));
  const configPath = join(dir, 'chrome-store-kit.config.json');
  assert.ok(existsSync(configPath));
  const template = JSON.parse(readFileSync(join(kitRoot, 'templates', 'config.example.json'), 'utf8'));
  assert.deepEqual(JSON.parse(readFileSync(configPath, 'utf8')), template);
});

test('init keeps an existing config and adds the store:assets script to package.json', (t) => {
  const dir = tempDir(t);
  const configPath = join(dir, 'chrome-store-kit.config.json');
  writeFileSync(configPath, '{"product":{"name":"Existing"}}\n', 'utf8');
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'my-ext', scripts: { test: 'echo ok' } }), 'utf8');

  const result = runCli(['init', dir]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(configPath, 'utf8'), '{"product":{"name":"Existing"}}\n');
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.test, 'echo ok');
  assert.equal(pkg.scripts['store:assets'], 'chrome-store-kit generate --config chrome-store-kit.config.json');

  // Running init twice is idempotent and preserves a customized script.
  pkg.scripts['store:assets'] = 'custom command';
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg), 'utf8');
  assert.equal(runCli(['init', dir]).status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts['store:assets'], 'custom command');
});

test('generate writes listing, privacy policy, HTML sources, PNG stubs and manifest', (t) => {
  const dir = tempDir(t);
  const configPath = seedConfig(dir);
  const chrome = fakeChrome(dir);

  const result = runCli(['generate', '--config', configPath, '--chrome', chrome]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Generated Chrome Web Store kit for Focus Mate'));

  const outDir = join(dir, 'chrome-web-store');
  for (const file of ['LISTING.md', 'PRIVACY_POLICY.md', 'README.md']) {
    assert.ok(existsSync(join(outDir, file)), `missing ${file}`);
  }
  assert.equal(
    readFileSync(join(outDir, 'PRIVACY_POLICY.md'), 'utf8'),
    readFileSync(join(here, 'fixtures', 'expected-privacy.md'), 'utf8'),
  );
  const listing = readFileSync(join(outDir, 'LISTING.md'), 'utf8');
  assert.ok(listing.includes('| Store icon | `store-icon-128.png` | 128 x 128 | Yes |'));
  assert.ok(listing.includes('### Summary\n\nHide distracting overlays and keep browsing focused.'));

  const assetNames = [
    'store-icon-128.png',
    'promo-small-440x280.png',
    'marquee-1400x560.png',
    'screenshot-1-before-after.png',
    'screenshot-2-popup-control.png',
    'screenshot-3-settings.png',
    'screenshot-4-safety.png',
    'screenshot-5-coverage.png',
  ];
  for (const name of assetNames) {
    assert.ok(existsSync(join(outDir, 'assets', name)), `missing asset ${name}`);
  }
  assert.ok(existsSync(join(outDir, 'source', 'store-icon-128.html')));
  const manifest = JSON.parse(readFileSync(join(outDir, 'assets', 'asset-manifest.json'), 'utf8'));
  assert.equal(manifest.product, 'Focus Mate');
  assert.equal(manifest.assets.length, 8);
  assert.deepEqual(manifest.assets.map((a) => a.name), assetNames);
});

test('generate fails with a clear error when the config is missing', (t) => {
  const dir = tempDir(t);
  const result = runCli(['generate', '--config', join(dir, 'nope.json')]);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('Config not found:'));
});

test('check passes after generate when given the config and chrome', (t) => {
  const dir = tempDir(t);
  const configPath = seedConfig(dir);
  const chrome = fakeChrome(dir);
  assert.equal(runCli(['generate', '--config', configPath, '--chrome', chrome]).status, 0);

  const result = runCli(['check', '--config', configPath, '--chrome', chrome]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Chrome Store Kit is installed.'));
});

test('check reports missing generated assets and exits non-zero', (t) => {
  const dir = tempDir(t);
  const configPath = seedConfig(dir);
  const chrome = fakeChrome(dir);

  const result = runCli(['check', '--config', configPath, '--chrome', chrome]);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('Missing generated files'));
  assert.ok(result.stderr.includes('LISTING.md'));
});

test('check reports invalid config fields and exits non-zero', (t) => {
  const dir = tempDir(t);
  const configPath = join(dir, 'chrome-store-kit.config.json');
  writeFileSync(
    configPath,
    JSON.stringify({ product: { name: 'Thing', summary: 'x'.repeat(200) }, privacy: { singlePurpose: '' } }),
    'utf8',
  );
  const chrome = fakeChrome(dir);

  const result = runCli(['check', '--config', configPath, '--chrome', chrome]);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('product.summary is 200 characters'));
  assert.ok(result.stderr.includes('privacy.singlePurpose'));
});

test('check with an explicit missing config exits non-zero', (t) => {
  const dir = tempDir(t);
  const chrome = fakeChrome(dir);
  const result = runCli(['check', '--config', join(dir, 'missing.json'), '--chrome', chrome]);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('Config not found'));
});

test('check without a config only verifies installation', (t) => {
  const dir = tempDir(t);
  const chrome = fakeChrome(dir);
  const result = runCli(['check', '--chrome', chrome], { cwd: dir });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Chrome Store Kit is installed.'));
  assert.ok(result.stdout.includes('Template config:'));
});

test('checkKit returns missing-files errors without throwing', (t) => {
  const dir = tempDir(t);
  const configPath = seedConfig(dir);
  const chrome = fakeChrome(dir);
  const result = checkKit({ configPath, chrome });
  assert.equal(result.errors.some((e) => e.includes('Could not find Chrome')), false);
  assert.ok(result.errors.some((e) => e.includes('Missing generated files')));
  assert.ok(result.info.includes(`Config: ${configPath}`));
});

test('cli prints usage for unknown commands and exits 1; --help exits 0', () => {
  const unknown = runCli(['bogus']);
  assert.equal(unknown.status, 1);
  assert.ok(unknown.stdout.includes('Chrome Store Kit'));
  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes('Usage:'));
});

test('unknown flags are ignored rather than treated as a target', (t) => {
  const dir = tempDir(t);
  const configPath = seedConfig(dir);
  const chrome = fakeChrome(dir);
  assert.equal(runCli(['generate', '--config', configPath, '--chrome', chrome]).status, 0);
  const result = runCli(['check', '--bogus', '--config', configPath, '--chrome', chrome]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(dir, 'bogus')), false);
});
