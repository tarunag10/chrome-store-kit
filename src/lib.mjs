import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const kitRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const templateConfig = join(kitRoot, 'templates', 'config.example.json');

export const defaults = {
  product: {
    name: 'Extension Name',
    summary: 'Describe the extension in one short Chrome Web Store summary.',
    category: 'Productivity',
    language: 'English',
    developer: 'Your Name',
    support: 'Use the support channel listed on the Chrome Web Store listing.',
    privacyPolicyLastUpdated: new Date().toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  },
  brand: {
    tagline: 'Make browsing calmer.',
    hero: 'A cleaner browsing experience',
    primary: '#00d4ff',
    secondary: '#44f0a4',
    accent: '#ff9d3f',
    background: '#07111f',
    panel: '#12213a',
  },
  features: [],
  safety: [],
  coverage: [],
  permissions: [],
  privacy: {
    singlePurpose: 'Describe the extension single purpose.',
    dataUsage: 'Describe what is stored and whether anything is transmitted.',
    pageAccess: 'Describe why page access is needed.',
    network: 'Describe network behavior.',
  },
  output: {
    dir: 'chrome-web-store',
  },
};

export const usageText = `Chrome Store Kit

Usage:
  chrome-store-kit init [repo-dir]
  chrome-store-kit generate --config path/to/chrome-store-kit.config.json [--chrome path/to/chrome]
  chrome-store-kit check [--config path/to/chrome-store-kit.config.json]

Examples:
  node /path/to/chrome-store-kit/src/cli.mjs init .
  node /path/to/chrome-store-kit/src/cli.mjs generate --config chrome-store-kit.config.json
`;

export function parseArgs(argv) {
  const [command, ...args] = argv;
  const options = {};
  const unknown = [];
  let target;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--config') {
      options.config = args[i + 1];
      i += 1;
    } else if (arg === '--chrome') {
      options.chrome = args[i + 1];
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('-')) {
      unknown.push(arg);
    } else if (!target) {
      target = arg;
    }
  }
  if (unknown.length > 0) options.unknown = unknown;
  return { command, target, options };
}

export function deepMerge(base, overlay) {
  if (Array.isArray(base) || Array.isArray(overlay)) return overlay ?? base;
  if (!base || typeof base !== 'object') return overlay ?? base;
  const merged = { ...base };
  for (const [key, value] of Object.entries(overlay ?? {})) {
    merged[key] = deepMerge(base[key], value);
  }
  return merged;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function slug(value) {
  return String(value ?? 'extension')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'extension';
}

export function findChrome(explicit) {
  const candidates = [
    explicit,
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error('Could not find Chrome. Set CHROME_BIN or pass --chrome /path/to/chrome.');
  }
  return found;
}

export function logoMark(config, size = 128) {
  const primary = config.brand.primary;
  const secondary = config.brand.secondary;
  const bg = config.brand.background;
  const pad = Math.round(size * 0.125);
  const inner = size - pad * 2;
  const radius = Math.round(size * 0.23);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="20" y1="18" x2="108" y2="112" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${primary}"/>
      <stop offset="1" stop-color="${secondary}"/>
    </linearGradient>
    <filter id="s" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#001320" flood-opacity=".28"/>
    </filter>
  </defs>
  <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="${radius}" fill="url(#g)" filter="url(#s)"/>
  <path d="M39 61c0-16 11-29 25-29s25 13 25 29v13c0 7-5 12-12 12h-6v-9h-7v16H52V77h-7v9h-6c-7 0-12-5-12-12V61Z" fill="${bg}"/>
  <circle cx="55" cy="60" r="5" fill="#f7fbff"/>
  <circle cx="73" cy="60" r="5" fill="#f7fbff"/>
  <path d="M83 83h22v9H92v10h-9V83Z" fill="${bg}"/>
</svg>`;
}

export function pageShell(config, { width, height, body, transparent = false }) {
  const b = config.brand;
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    html, body { width: ${width}px; height: ${height}px; margin: 0; overflow: hidden; }
    body {
      font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #f7fbff;
      background: ${transparent ? 'transparent' : b.background};
    }
    .asset {
      position: relative;
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background:
        radial-gradient(circle at 18% 18%, color-mix(in srgb, ${b.primary} 24%, transparent), transparent 30%),
        radial-gradient(circle at 86% 72%, color-mix(in srgb, ${b.secondary} 18%, transparent), transparent 28%),
        linear-gradient(135deg, ${b.background} 0%, #0e2138 48%, #102a38 100%);
    }
    .grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: linear-gradient(90deg, transparent, black 18%, black 82%, transparent);
    }
    .brand { font-size: 56px; font-weight: 850; line-height: 0.98; letter-spacing: 0; }
    .subtitle { margin-top: 18px; color: #c9d6e4; font-size: 25px; line-height: 1.28; max-width: 600px; }
    .eyebrow { color: ${b.secondary}; text-transform: uppercase; font-weight: 780; font-size: 16px; letter-spacing: 1px; }
    .panel {
      border: 1px solid rgba(255,255,255,0.12);
      background: color-mix(in srgb, ${b.panel} 86%, black);
      box-shadow: 0 24px 80px rgba(0,0,0,0.32);
      border-radius: 18px;
    }
    .browser {
      position: absolute;
      background: #eef3f7;
      color: #172033;
      border-radius: 16px;
      box-shadow: 0 28px 72px rgba(0,0,0,0.36);
      overflow: hidden;
    }
    .browser-top {
      height: 52px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 18px;
      background: #dfe7ee;
      border-bottom: 1px solid #cbd6df;
    }
    .dot { width: 12px; height: 12px; border-radius: 999px; background: #ff5f56; }
    .dot:nth-child(2) { background: #ffbd2e; }
    .dot:nth-child(3) { background: #27c93f; }
    .bar { flex: 1; height: 26px; border-radius: 999px; background: #f8fbfd; margin-left: 12px; color: #6d7d8b; font-size: 12px; display: flex; align-items: center; padding: 0 14px; }
    .article { padding: 34px 42px; }
    .line { height: 14px; border-radius: 999px; background: #d2dce5; margin: 15px 0; }
    .line.dark { background: #172033; height: 24px; width: 76%; }
    .modal {
      position: absolute;
      width: 360px;
      min-height: 230px;
      border-radius: 20px;
      background: #ffffff;
      color: #172033;
      box-shadow: 0 24px 74px rgba(4,8,18,0.32);
      padding: 30px;
      text-align: center;
      border: 1px solid #d9e2eb;
    }
    .button { height: 42px; border-radius: 12px; background: #172033; color: white; display: flex; align-items: center; justify-content: center; font-weight: 750; }
    .tag { display: inline-flex; align-items: center; gap: 9px; padding: 10px 14px; border-radius: 999px; background: rgba(255,255,255,0.1); color: #dce8f4; font-size: 17px; font-weight: 650; }
    .check { width: 14px; height: 14px; border-radius: 50%; background: ${b.secondary}; box-shadow: 0 0 0 5px color-mix(in srgb, ${b.secondary} 16%, transparent); }
  </style>
</head>
<body>${body}</body>
</html>`;
}

export function getAssets(config) {
  const p = config.product;
  const b = config.brand;
  const coverage = [...config.coverage];
  while (coverage.length < 8) coverage.push('Custom rules');
  const safety = [...config.safety];
  while (safety.length < 5) safety.push('Sensitive flows');
  const feature = config.features[0]?.replace(/\.$/, '') || b.tagline;

  return [
    {
      name: 'store-icon-128',
      width: 128,
      height: 128,
      transparent: true,
      body: `<div style="width:128px;height:128px">${logoMark(config, 128)}</div>`,
    },
    {
      name: 'promo-small-440x280',
      width: 440,
      height: 280,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:32px;top:34px">${logoMark(config, 74)}</div>
        <div style="position:absolute;left:32px;top:128px;font-size:38px;font-weight:850;line-height:1.02">${escapeHtml(p.name)}</div>
        <div style="position:absolute;left:32px;top:174px;width:220px;color:#c9d6e4;font-size:17px;line-height:1.28">${escapeHtml(b.tagline)}</div>
        <div class="panel" style="position:absolute;right:28px;top:42px;width:142px;height:176px;padding:16px">
          <div style="height:8px;border-radius:99px;background:${b.secondary};width:42px;margin-bottom:18px"></div>
          <div style="height:72px;border-radius:14px;background:#f4f8fb;margin-bottom:14px;position:relative">
            <div style="position:absolute;inset:18px 14px;border-radius:10px;border:2px solid ${b.primary};opacity:.75"></div>
          </div>
          <div style="height:11px;border-radius:99px;background:#6b7d92;margin-bottom:8px"></div>
          <div style="height:11px;border-radius:99px;background:#31445b;width:72%"></div>
        </div>
      </div>`,
    },
    {
      name: 'marquee-1400x560',
      width: 1400,
      height: 560,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:86px;top:92px">${logoMark(config, 104)}</div>
        <div style="position:absolute;left:86px;top:226px" class="brand">${escapeHtml(p.name)}</div>
        <div style="position:absolute;left:86px;top:346px" class="subtitle">${escapeHtml(p.summary)}</div>
        <div class="browser" style="right:80px;top:60px;width:610px;height:410px">
          <div class="browser-top"><span class="dot"></span><span class="dot"></span><span class="dot"></span><div class="bar">example.com</div></div>
          <div class="article">
            <div class="line dark"></div><div class="line" style="width:92%"></div><div class="line" style="width:88%"></div><div class="line" style="width:96%"></div><div class="line" style="width:78%"></div>
            <div style="margin-top:38px;border:2px dashed ${b.secondary};border-radius:18px;padding:22px;color:#0f593c;background:#eafff5;font-size:24px;font-weight:800">Experience improved</div>
          </div>
        </div>
      </div>`,
    },
    {
      name: 'screenshot-1-before-after',
      width: 1280,
      height: 800,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:70px;top:54px" class="eyebrow">Core experience</div>
        <div style="position:absolute;left:70px;top:91px" class="brand">${escapeHtml(b.hero)}</div>
        <div class="browser" style="left:70px;bottom:70px;width:520px;height:500px;filter:saturate(.82)">
          <div class="browser-top"><span class="dot"></span><span class="dot"></span><span class="dot"></span><div class="bar">before</div></div>
          <div class="article"><div class="line dark"></div><div class="line"></div><div class="line" style="width:84%"></div><div class="line" style="width:92%"></div></div>
          <div style="position:absolute;inset:52px 0 0;background:rgba(8,16,28,.52);backdrop-filter:blur(3px)"></div>
          <div class="modal" style="left:80px;top:146px"><div style="font-size:26px;font-weight:850">Interruption</div><div style="margin:18px 0;color:#6b7d8b;font-size:18px">This blocks the page.</div><div class="button">Continue</div></div>
        </div>
        <div class="browser" style="right:70px;bottom:70px;width:520px;height:500px">
          <div class="browser-top"><span class="dot"></span><span class="dot"></span><span class="dot"></span><div class="bar">after ${escapeHtml(p.name)}</div></div>
          <div class="article"><div class="line dark"></div><div class="line" style="width:92%"></div><div class="line" style="width:88%"></div><div class="line" style="width:96%"></div><div class="line" style="width:76%"></div><div class="line" style="width:90%"></div><div class="line" style="width:83%"></div></div>
          <div style="position:absolute;right:32px;bottom:34px;background:#eafff5;color:#0f593c" class="tag"><span class="check"></span> Page restored</div>
        </div>
      </div>`,
    },
    {
      name: 'screenshot-2-popup-control',
      width: 1280,
      height: 800,
      body: `<div class="asset">
        <div class="grid"></div>
        <div class="browser" style="left:72px;top:72px;width:690px;height:560px">
          <div class="browser-top"><span class="dot"></span><span class="dot"></span><span class="dot"></span><div class="bar">current site</div></div>
          <div class="article"><div class="line dark"></div><div class="line" style="width:92%"></div><div class="line" style="width:80%"></div><div class="line" style="width:96%"></div><div class="line" style="width:88%"></div></div>
        </div>
        <div class="panel" style="position:absolute;right:118px;top:110px;width:350px;padding:24px">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:22px">${logoMark(config, 46)}<div style="font-size:26px;font-weight:850;color:${b.primary}">${escapeHtml(p.name)}</div></div>
          <div style="display:flex;align-items:center;gap:12px;background:#172b48;border-radius:12px;padding:14px;margin-bottom:16px"><span class="check"></span><span style="font-size:17px">example.com</span></div>
          <div style="height:48px;border-radius:12px;background:${b.primary};color:#081425;font-weight:800;display:flex;align-items:center;justify-content:center;margin-bottom:12px">Disable on this site</div>
          <div style="height:48px;border-radius:12px;background:${b.accent};color:#081425;font-weight:800;display:flex;align-items:center;justify-content:center">Undo last action</div>
          <div style="margin-top:16px;color:#8da2b8;font-size:15px">${escapeHtml(feature)}</div>
        </div>
        <div style="position:absolute;left:820px;bottom:120px;width:360px">
          <div class="eyebrow">Controls</div>
          <div style="font-size:48px;font-weight:850;line-height:1.05;margin-top:14px">Pause, undo, or keep going.</div>
        </div>
      </div>`,
    },
    {
      name: 'screenshot-3-settings',
      width: 1280,
      height: 800,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:78px;top:74px" class="eyebrow">Settings</div>
        <div style="position:absolute;left:78px;top:112px;font-size:54px;font-weight:850;line-height:1.05">Tune protection for your browsing style.</div>
        <div class="panel" style="position:absolute;right:108px;top:92px;width:530px;padding:30px">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:26px">${logoMark(config, 48)}<div style="font-size:29px;font-weight:850;color:${b.primary}">${escapeHtml(p.name)} Settings</div></div>
          ${['Enable globally', 'More coverage', 'Debug locally'].map((label, i) => `<div style="display:flex;align-items:center;gap:14px;border-radius:14px;background:#162b49;padding:16px;margin-bottom:12px"><div style="width:24px;height:24px;border-radius:7px;background:${i === 0 ? b.secondary : '#2f4560'};border:2px solid ${i === 0 ? b.secondary : '#6d8196'}"></div><div style="font-size:19px">${label}</div></div>`).join('')}
          <div style="margin-top:26px;color:${b.primary};font-size:20px;font-weight:800">Allowlisted Sites</div>
          <div style="height:118px;border-radius:14px;background:#0d1c32;border:1px solid #314760;margin-top:12px;padding:18px;color:#91a8be;font-family:ui-monospace, SFMono-Regular, Menlo, monospace;font-size:18px">bank.example<br>checkout.example</div>
        </div>
      </div>`,
    },
    {
      name: 'screenshot-4-safety',
      width: 1280,
      height: 800,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:74px;top:70px" class="eyebrow">Safety rules</div>
        <div style="position:absolute;left:74px;top:110px;font-size:56px;font-weight:850;line-height:1.04;width:600px">Built to avoid sensitive page flows.</div>
        <div style="position:absolute;left:74px;top:285px;color:#c9d6e4;font-size:25px;line-height:1.32;width:515px">${escapeHtml(config.privacy.singlePurpose)}</div>
        <div class="panel" style="position:absolute;right:86px;top:92px;width:520px;padding:28px">
          ${safety.slice(0, 5).map((label) => `<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.1);padding:20px 0"><div style="font-size:24px;font-weight:750">${escapeHtml(label)}</div><div style="font-size:18px;font-weight:850;color:${b.accent}">Skipped</div></div>`).join('')}
        </div>
      </div>`,
    },
    {
      name: 'screenshot-5-coverage',
      width: 1280,
      height: 800,
      body: `<div class="asset">
        <div class="grid"></div>
        <div style="position:absolute;left:78px;top:74px" class="eyebrow">Coverage</div>
        <div style="position:absolute;left:78px;top:112px;font-size:56px;font-weight:850;line-height:1.04;width:560px">Rules for the places your users actually visit.</div>
        <div style="position:absolute;left:78px;top:310px;color:#c9d6e4;font-size:25px;line-height:1.32;width:530px">Use this screen to show supported sites, workflows, integrations, or the extension surfaces that matter.</div>
        <div style="position:absolute;right:76px;top:94px;width:544px;display:grid;grid-template-columns:repeat(2,1fr);gap:18px">
          ${coverage.slice(0, 8).map((item) => `<div class="panel" style="height:118px;padding:22px;display:flex;align-items:center;gap:16px"><span class="check"></span><div style="font-size:25px;font-weight:800">${escapeHtml(item)}</div></div>`).join('')}
        </div>
      </div>`,
    },
  ];
}

export function buildAssetRows() {
  return [
    ['Store icon', 'store-icon-128.png', '128 x 128', 'Yes'],
    ['Small promotional tile', 'promo-small-440x280.png', '440 x 280', 'Yes'],
    ['Marquee promotional image', 'marquee-1400x560.png', '1400 x 560', 'Optional'],
    ['Screenshot 1', 'screenshot-1-before-after.png', '1280 x 800', 'Yes'],
    ['Screenshot 2', 'screenshot-2-popup-control.png', '1280 x 800', 'Recommended'],
    ['Screenshot 3', 'screenshot-3-settings.png', '1280 x 800', 'Recommended'],
    ['Screenshot 4', 'screenshot-4-safety.png', '1280 x 800', 'Recommended'],
    ['Screenshot 5', 'screenshot-5-coverage.png', '1280 x 800', 'Recommended'],
  ]
    .map((row) => `| ${row[0]} | \`${row[1]}\` | ${row[2]} | ${row[3]} |`)
    .join('\n');
}

export function listingMarkdown(config, assetRows = buildAssetRows()) {
  const p = config.product;
  const permissionLines = config.permissions.map((permission) => `### \`${permission.name}\`\n\n${permission.reason}`).join('\n\n');
  const featureLines = config.features.map((item) => `- ${item}`).join('\n');
  const shortBullets = config.features.slice(0, 4).map((item) => `- ${item}`).join('\n');
  const description = `${p.name} helps users keep browsing with fewer interruptions.\n\n${config.privacy.singlePurpose}\n\nKey features:\n\n${featureLines || '- Add your extension features in chrome-store-kit.config.json.'}\n\n${config.privacy.network}`;

  return `# ${p.name} Chrome Web Store Listing

## Upload Assets

All generated images are in \`${config.output.dir}/assets/\`.

| Field | File | Size | Required |
|---|---|---:|---|
${assetRows}

## Store Listing Fields

### Name

${p.name}

### Summary

${p.summary}

Character count: ${p.summary.length} of 132.

### Category

${p.category}

### Language

${p.language}

### Detailed Description

${description}

### Short Feature Bullets

${shortBullets || '- Add 3 to 4 short bullets in chrome-store-kit.config.json.'}

## Permission Justifications

${permissionLines || 'Add permission justifications in chrome-store-kit.config.json.'}

## Privacy Answers

### Single Purpose

${config.privacy.singlePurpose}

### Data Usage Summary

${config.privacy.dataUsage}

### Page Access

${config.privacy.pageAccess}

### Network Behavior

${config.privacy.network}

## Support Copy

${p.support}

## Submission Checklist

- Build and test the extension package.
- Run \`chrome-store-kit generate --config chrome-store-kit.config.json\`.
- Confirm the manifest version matches the release package.
- Upload the extension ZIP.
- Upload the store icon, small promo tile, optional marquee, and screenshots from \`${config.output.dir}/assets/\`.
- Publish the privacy policy URL and paste it into the Chrome Web Store dashboard.
- Confirm privacy answers match the latest extension behavior.
`;
}

export function privacyMarkdown(config) {
  const p = config.product;
  return `# ${p.name} Privacy Policy

Last updated: ${p.privacyPolicyLastUpdated}

${p.name} is a browser extension. ${config.privacy.singlePurpose}

## Data Collection

${config.privacy.dataUsage}

## Page Access

${config.privacy.pageAccess}

## Network Requests

${config.privacy.network}

## User Controls

Users can manage the extension through the browser extension popup and settings page. Document any product-specific controls here before publishing.

## Contact

${p.support}
`;
}

export function readmeMarkdown(config) {
  return `# Chrome Web Store Materials

Generated with Chrome Store Kit.

## Regenerate

\`\`\`bash
chrome-store-kit generate --config chrome-store-kit.config.json
\`\`\`

## Output

- \`LISTING.md\`: Chrome Web Store copy, permission justifications, and checklist.
- \`PRIVACY_POLICY.md\`: Privacy policy draft to publish at a public URL.
- \`assets/\`: Upload-ready PNG images.
- \`source/\`: HTML source previews for the generated images.

## Asset Sizes

- Store icon: 128 x 128 PNG.
- Small promotional tile: 440 x 280 PNG.
- Screenshots: 1280 x 800 PNG.
- Marquee promotional image: 1400 x 560 PNG, optional.
`;
}

const requiredProductFields = ['name', 'summary', 'category', 'language', 'developer', 'support'];
const requiredPrivacyFields = ['singlePurpose', 'dataUsage', 'pageAccess', 'network'];
const arrayFields = ['features', 'safety', 'coverage', 'permissions'];
const maxSummaryLength = 132;

/**
 * Validate the merged config before generating assets/listing copy.
 * Returns { errors, warnings } with human-readable messages.
 */
export function validateConfig(config) {
  const errors = [];
  const warnings = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return { errors: ['config must be a JSON object'], warnings };
  }
  const product = config.product || {};
  for (const field of requiredProductFields) {
    if (typeof product[field] !== 'string' || product[field].trim() === '') {
      errors.push(`product.${field} must be a non-empty string`);
    }
  }
  if (typeof product.summary === 'string' && product.summary.length > maxSummaryLength) {
    errors.push(`product.summary is ${product.summary.length} characters; Chrome Web Store allows ${maxSummaryLength}`);
  }
  const privacy = config.privacy || {};
  for (const field of requiredPrivacyFields) {
    if (typeof privacy[field] !== 'string' || privacy[field].trim() === '') {
      errors.push(`privacy.${field} must be a non-empty string`);
    }
  }
  for (const field of arrayFields) {
    if (!Array.isArray(config[field])) {
      errors.push(`${field} must be an array`);
    }
  }
  if (Array.isArray(config.features) && config.features.length === 0) {
    warnings.push('features is empty; the listing will contain placeholder bullets');
  }
  if (Array.isArray(config.permissions) && config.permissions.length === 0) {
    warnings.push('permissions is empty; the listing will ask for permission justifications');
  }
  for (const [index, permission] of (Array.isArray(config.permissions) ? config.permissions : []).entries()) {
    if (!permission || typeof permission.name !== 'string' || permission.name.trim() === '') {
      errors.push(`permissions[${index}].name must be a non-empty string`);
    }
    if (!permission || typeof permission.reason !== 'string' || permission.reason.trim() === '') {
      errors.push(`permissions[${index}].reason must be a non-empty string`);
    }
  }
  const output = config.output || {};
  if (output.dir !== undefined && (typeof output.dir !== 'string' || output.dir.trim() === '')) {
    errors.push('output.dir must be a non-empty string');
  }
  const brand = config.brand || {};
  for (const field of ['primary', 'secondary', 'accent', 'background', 'panel']) {
    if (typeof brand[field] !== 'string' || brand[field].trim() === '') {
      warnings.push(`brand.${field} is not set; generated assets will use fallback colors`);
    }
  }
  return { errors, warnings };
}

/**
 * Check an initialized kit: config validity, Chrome availability, and generated outputs.
 */
export function checkKit({ configPath, outDir, chrome } = {}) {
  const info = [];
  const errors = [];
  const warnings = [];

  if (!existsSync(templateConfig)) {
    errors.push(`Template config missing: ${templateConfig}`);
  } else {
    info.push(`Template config: ${templateConfig}`);
  }

  let chromeBin = null;
  try {
    chromeBin = findChrome(chrome);
    info.push(`Chrome: ${chromeBin}`);
  } catch (error) {
    errors.push(error.message);
  }

  const explicitConfig = Boolean(configPath);
  let resolvedConfigPath = configPath;
  if (!resolvedConfigPath) {
    const candidate = resolve('chrome-store-kit.config.json');
    if (existsSync(candidate)) resolvedConfigPath = candidate;
  } else {
    resolvedConfigPath = resolve(resolvedConfigPath);
  }

  if (!resolvedConfigPath || !existsSync(resolvedConfigPath)) {
    const message = `Config not found: ${resolvedConfigPath || resolve('chrome-store-kit.config.json')}`;
    if (explicitConfig) errors.push(message);
    else warnings.push(`${message}. Pass --config path/to/chrome-store-kit.config.json to validate a kit.`);
    return { errors, warnings, info, configPath: resolvedConfigPath };
  }
  info.push(`Config: ${resolvedConfigPath}`);

  let raw;
  try {
    raw = JSON.parse(readFileSync(resolvedConfigPath, 'utf8'));
  } catch (error) {
    errors.push(`Config is not valid JSON: ${error.message}`);
    return { errors, warnings, info, configPath: resolvedConfigPath };
  }
  const config = deepMerge(defaults, raw);
  const result = validateConfig(config);
  errors.push(...result.errors);
  warnings.push(...result.warnings);

  const resolvedOutDir = outDir
    ? resolve(outDir)
    : resolve(dirname(resolvedConfigPath), config.output.dir || 'chrome-web-store');
  const expectedFiles = [
    ...getAssets(config).map((asset) => join('assets', `${asset.name}.png`)),
    join('assets', 'asset-manifest.json'),
    'LISTING.md',
    'PRIVACY_POLICY.md',
  ];
  const missing = expectedFiles.filter((relative) => !existsSync(join(resolvedOutDir, relative)));
  if (missing.length > 0) {
    errors.push(`Missing generated files in ${resolvedOutDir}: ${missing.join(', ')}. Run chrome-store-kit generate.`);
  } else {
    info.push(`Outputs: ${resolvedOutDir}`);
  }

  return { errors, warnings, info, configPath: resolvedConfigPath, outDir: resolvedOutDir };
}
