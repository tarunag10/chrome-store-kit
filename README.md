# Chrome Store Kit

Reusable Chrome Web Store listing, privacy-policy, and image-asset generator for browser extensions.

It creates:

- Chrome Web Store listing copy.
- Permission justifications.
- Privacy policy draft.
- 128 x 128 store icon.
- 440 x 280 promotional tile.
- 1400 x 560 optional marquee image.
- Five 1280 x 800 screenshots.

The output is driven by one JSON config, so you can reuse it across Chrome, Edge, Safari Web Extension, and other browser-extension repos.

## Requirements

- Node.js 18 or newer.
- Google Chrome, Chromium, or `CHROME_BIN` pointing to a Chrome-compatible browser.

## Use In Any Repo

From the target extension repo:

```bash
node /Users/tarunagarwal/Documents/1_App\ Developement_Tarun/chrome-store-kit/src/cli.mjs init .
```

Edit:

```bash
chrome-store-kit.config.json
```

Then generate:

```bash
node /Users/tarunagarwal/Documents/1_App\ Developement_Tarun/chrome-store-kit/src/cli.mjs generate --config chrome-store-kit.config.json
```

Outputs appear in:

```bash
chrome-web-store/
```

## Easier Local Command

Inside this toolkit repo, run:

```bash
npm link
```

Then from any extension repo:

```bash
chrome-store-kit init .
chrome-store-kit generate --config chrome-store-kit.config.json
```

If the repo has a `package.json`, `init` also adds:

```json
{
  "scripts": {
    "store:assets": "chrome-store-kit generate --config chrome-store-kit.config.json"
  }
}
```

So you can run:

```bash
npm run store:assets
```

## Config

Start from:

```bash
templates/config.example.json
```

Important fields:

- `product`: name, summary, category, support text, developer name.
- `brand`: colors, tagline, hero text.
- `features`: feature bullets used in the listing and screenshots.
- `safety`: sensitive flows to show as skipped/avoided.
- `coverage`: sites, integrations, workflows, or supported surfaces.
- `permissions`: Chrome Web Store permission justifications.
- `privacy`: single-purpose and data-use answers.
- `output.dir`: output folder, defaults to `chrome-web-store`.

## Demo

```bash
npm run init:demo
npm run generate:demo
```

Demo output is written under:

```bash
examples/demo-extension/chrome-web-store/
```

## Check

Validate an initialized kit before publishing (config fields, Chrome availability, and generated outputs):

```bash
chrome-store-kit check --config chrome-store-kit.config.json
```

It exits non-zero when the config is invalid, required fields are missing, or generated assets are missing.

## Tests

```bash
npm test
```

Uses Node's built-in test runner (`node --test`) with no dependencies.

## Notes

The generated copy is a strong starting point, but before submission you should still confirm that every claim matches the current extension behavior and the final manifest permissions.
