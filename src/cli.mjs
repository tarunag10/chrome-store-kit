#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import {
  buildAssetRows,
  checkKit,
  deepMerge,
  defaults,
  findChrome,
  getAssets,
  listingMarkdown,
  pageShell,
  parseArgs,
  privacyMarkdown,
  readmeMarkdown,
  templateConfig,
  usageText,
} from './lib.mjs';

function usage(exitCode = 0) {
  console.log(usageText.trim());
  process.exit(exitCode);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function renderAsset(chromeBin, source, target, width, height) {
  const userDataDir = join(dirname(source), '.chrome-user-data');
  rmSync(userDataDir, { recursive: true, force: true });
  const result = spawnSync(chromeBin, [
    '--headless=new',
    '--disable-gpu',
    '--disable-background-networking',
    '--disable-extensions',
    '--hide-scrollbars',
    '--no-first-run',
    '--run-all-compositor-stages-before-draw',
    '--virtual-time-budget=1000',
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    '--force-device-scale-factor=1',
    '--default-background-color=00000000',
    `--screenshot=${target}`,
    pathToFileURL(source).href,
  ], { stdio: 'pipe', timeout: 12000 });
  rmSync(userDataDir, { recursive: true, force: true });

  if (!existsSync(target)) {
    const stderr = result.stderr?.toString() || 'No stderr returned.';
    throw new Error(`Failed to render ${target}\n${stderr}`);
  }
}

function generate(configPath, options) {
  const resolvedConfigPath = resolve(configPath || 'chrome-store-kit.config.json');
  if (!existsSync(resolvedConfigPath)) {
    throw new Error(`Config not found: ${resolvedConfigPath}`);
  }

  const repoRoot = dirname(resolvedConfigPath);
  const config = deepMerge(defaults, readJson(resolvedConfigPath));
  const outDir = resolve(repoRoot, config.output.dir || 'chrome-web-store');
  const assetsDir = join(outDir, 'assets');
  const sourceDir = join(outDir, 'source');
  const chromeBin = findChrome(options.chrome);
  const assets = getAssets(config);

  mkdirSync(assetsDir, { recursive: true });
  mkdirSync(sourceDir, { recursive: true });

  for (const asset of assets) {
    const source = join(sourceDir, `${asset.name}.html`);
    const target = join(assetsDir, `${asset.name}.png`);
    writeFileSync(source, pageShell(config, asset), 'utf8');
    renderAsset(chromeBin, source, target, asset.width, asset.height);
  }

  writeFileSync(join(outDir, 'LISTING.md'), listingMarkdown(config, buildAssetRows()), 'utf8');
  writeFileSync(join(outDir, 'PRIVACY_POLICY.md'), privacyMarkdown(config), 'utf8');
  writeFileSync(join(outDir, 'README.md'), readmeMarkdown(config), 'utf8');
  writeJson(join(assetsDir, 'asset-manifest.json'), {
    generatedAt: new Date().toISOString(),
    product: config.product.name,
    assets: assets.map(({ name, width, height }) => ({ name: `${name}.png`, width, height })),
  });

  console.log(`Generated Chrome Web Store kit for ${config.product.name}`);
  console.log(outDir);
}

function init(target = '.') {
  const repoRoot = resolve(target);
  mkdirSync(repoRoot, { recursive: true });
  const configPath = join(repoRoot, 'chrome-store-kit.config.json');
  if (!existsSync(configPath)) {
    copyFileSync(templateConfig, configPath);
  }

  const packagePath = join(repoRoot, 'package.json');
  if (existsSync(packagePath)) {
    const pkg = readJson(packagePath);
    pkg.scripts = pkg.scripts || {};
    pkg.scripts['store:assets'] = pkg.scripts['store:assets'] || 'chrome-store-kit generate --config chrome-store-kit.config.json';
    writeJson(packagePath, pkg);
  }

  console.log(`Initialized Chrome Store Kit config at ${configPath}`);
}

function check(options = {}) {
  const result = checkKit({ configPath: options.config || options.target, chrome: options.chrome });
  for (const line of result.info) console.log(line);
  for (const line of result.warnings) console.warn(`Warning: ${line}`);
  for (const line of result.errors) console.error(`Error: ${line}`);
  if (result.errors.length === 0) {
    console.log('Chrome Store Kit is installed.');
  } else {
    process.exit(1);
  }
}

const { command, target, options } = parseArgs(process.argv.slice(2));

try {
  if (options.help || !command || command === '--help' || command === '-h') usage(0);
  if (command === 'init') init(target || '.');
  else if (command === 'generate') generate(options.config || target || 'chrome-store-kit.config.json', options);
  else if (command === 'check') check({ ...options, target });
  else usage(1);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
