# Focus Shield Chrome Web Store Listing

## Upload Assets

All generated images are in `chrome-web-store/assets/`.

| Field | File | Size | Required |
|---|---|---:|---|
| Store icon | `store-icon-128.png` | 128 x 128 | Yes |
| Small promotional tile | `promo-small-440x280.png` | 440 x 280 | Yes |
| Marquee promotional image | `marquee-1400x560.png` | 1400 x 560 | Optional |
| Screenshot 1 | `screenshot-1-before-after.png` | 1280 x 800 | Yes |
| Screenshot 2 | `screenshot-2-popup-control.png` | 1280 x 800 | Recommended |
| Screenshot 3 | `screenshot-3-settings.png` | 1280 x 800 | Recommended |
| Screenshot 4 | `screenshot-4-safety.png` | 1280 x 800 | Recommended |
| Screenshot 5 | `screenshot-5-coverage.png` | 1280 x 800 | Recommended |

## Store Listing Fields

### Name

Focus Shield

### Summary

Block distracting overlays, restore page controls, and keep browsing focused.

Character count: 77 of 132.

### Category

Productivity

### Language

English

### Detailed Description

Focus Shield helps users keep browsing with fewer interruptions.

Focus Shield reduces distracting overlays and restores page usability controls.

Key features:

- Hides distracting page overlays.
- Restores scroll and pointer controls.
- Lets users pause protection on individual sites.
- Includes a local settings page.
- Uses safety rules for sensitive workflows.

Focus Shield does not transmit page content to a remote server.

### Short Feature Bullets

- Hides distracting page overlays.
- Restores scroll and pointer controls.
- Lets users pause protection on individual sites.
- Includes a local settings page.

## Permission Justifications

### `activeTab`

Used to apply the user's controls to the active tab.

### `storage`

Used to save local settings and disabled-site preferences.

### `Content script access`

Needed to inspect page overlays and restore page controls.

## Privacy Answers

### Single Purpose

Focus Shield reduces distracting overlays and restores page usability controls.

### Data Usage Summary

Focus Shield stores settings locally in browser storage and does not sell or share user data.

### Page Access

Focus Shield runs on pages so it can detect overlays and restore the browsing surface.

### Network Behavior

Focus Shield does not transmit page content to a remote server.

## Support Copy

For support, use the support URL or email listed on the Chrome Web Store page.

## Submission Checklist

- Build and test the extension package.
- Run `chrome-store-kit generate --config chrome-store-kit.config.json`.
- Confirm the manifest version matches the release package.
- Upload the extension ZIP.
- Upload the store icon, small promo tile, optional marquee, and screenshots from `chrome-web-store/assets/`.
- Publish the privacy policy URL and paste it into the Chrome Web Store dashboard.
- Confirm privacy answers match the latest extension behavior.
