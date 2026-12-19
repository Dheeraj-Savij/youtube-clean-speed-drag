# YouTube Clean Speed Drag

A lightweight Manifest V3 Chrome extension for controlling YouTube playback speed on both regular videos and Shorts using smooth horizontal drag, keyboard shortcuts, scroll wheel, hold-to-boost keys, and a clickable top-left speed badge.

No ad-accelerator bloat, no background service worker, and strictly scoped to YouTube (`*://*.youtube.com/*`).

## Features

- **Drag-to-Speed:** Left-click and drag horizontally across any YouTube video or Short to snap cleanly between preset speeds (`1x`, `1.25x`, `1.5x`, `1.75x`, `2x`, `2.25x`, `2.5x` by default).
- **Visual Step Bar HUD:** Displays a floating speed label and segmented progress bar while dragging or using shortcuts.
- **Custom Drag Cursor:** Switches the cursor to `ew-resize` while actively dragging.
- **Hold-for-2x Conflict Fix:** Blocks YouTube's built-in left-click hold-for-2x gesture during drags and locks your chosen playback rate with a `ratechange` guard.
- **Persistent Top-Left Badge:** Shows a small, noticeable badge in the top-left corner whenever speed is above `1x`.
  - **Left-click badge:** Reset speed to `1x`.
  - **Right-click badge:** Open a quick speed-picker popover to select any preset directly.
- **Middle-Click Reset:** Middle-click anywhere on the video to snap back to `1x`.
- **Keyboard Shortcuts:**
  - `]` : Step speed up
  - `[` : Step speed down
  - `\` : Reset to `1x`
  - Hold `z` : Temporarily boost to `2x` (returns to your previous speed on release)
  - Hold `x` : Temporarily boost to `2.5x` (returns to your previous speed on release)
- **Shift + Mouse Wheel:** Hold `Shift` and scroll up/down over the player to step through preset speeds.
- **Auto-Reset Per Video:** Every new video or Short automatically starts at `1x`.
- **YouTube Shorts Support:** Works across both standard watch pages and `/shorts/`.
- **Customizable Popup Settings:** Click the extension icon in Chrome's toolbar to customize your preset speeds, step/reset keys, and hold-to-boost keys without editing code. Settings sync automatically via `chrome.storage.sync`.

## Lightweight Architecture

- **Zero background service worker:** Uses no persistent background RAM.
- **YouTube-only scope:** Only runs on `*://*.youtube.com/*`.
- **Single permission:** Uses only `storage` to save your popup preferences.
- **No external dependencies or network requests.**

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions/` in Chrome (or Edge / Brave).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked**.
5. Select the `speed-drag-extension` folder.
6. Refresh any open YouTube tabs.

## Customization

Click the **Clean Speed Drag** icon in your browser toolbar to open the settings popup:
- Edit **Preset Speeds** as a comma-separated list (values from `0.25` to `4`).
- Change the **Up**, **Down**, and **Reset** shortcut keys.
- Customize both **Hold-to-Boost** keys and their target speeds.
- Click **Save** to apply immediately across open YouTube tabs, or **Defaults** to restore the original configuration.