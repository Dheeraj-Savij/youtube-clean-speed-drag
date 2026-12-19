# YouTube Clean Speed Drag

A lightweight, zero-bloat **Manifest V3** Chrome extension that lets you control YouTube playback speed by dragging horizontally across the video player. No ad-blockers, no tracking, no background scripts, and no unnecessary permissions.

---

## ✨ Features

- **Strictly YouTube Only:** Runs exclusively on `*://*.youtube.com/*` so it never interferes with other websites or media players.
- **Discrete Speed Steps (No Slow-Down):** Maps playback speed cleanly across 7 intervals from `1x` to `2.5x`:
  - `1x` → `1.25x` → `1.5x` → `1.75x` → `2x` → `2.25x` → `2.5x`
- **Absolute Left-to-Right Mapping:** The left edge of the video player corresponds to `1x`, and the right edge corresponds to `2.5x`.
- **Top-Left Corner Badge:** Displays a small, crisp, persistent overlay in the top-left corner of the player whenever playback speed is above `1x`. Automatically fades out when reset to `1x`.
- **Floating Drag Pill:** Shows the target speed right next to your cursor while actively dragging.
- **Instant Middle-Click Reset:** Middle-click anywhere on the video player to snap back to `1x` immediately (prevents Chrome's auto-scroll icon from hijacking the click).
- **Smart Click Suppression:** Dragging to adjust speed will **not** accidentally pause or play the video when you release the mouse button.
- **Control-Safe:** Automatically ignores drags on YouTube's bottom control bar, progress bar, volume sliders, buttons, and popup menus.

---

## 🚀 Installation Guide

Because this is a lightweight custom extension, you can install it in **Chrome**, **Brave**, **Edge**, or any Chromium-based browser in under a minute:

1. **Download or Clone** this repository to a permanent folder on your computer (e.g., `speed-drag-extension`).
   - Make sure the folder directly contains:
     - `manifest.json`
     - `content.js`
     - `styles.css`
2. Open your browser and navigate to your extensions page:
   - **Chrome:** `chrome://extensions/`
   - **Edge:** `edge://extensions/`
   - **Brave:** `brave://extensions/`
3. Toggle **Developer mode** ON (usually in the top-right corner).
4. Click **Load unpacked**.
5. Select the `speed-drag-extension` folder.
6. Refresh any already-open YouTube tabs.

---

## 🎮 How to Use

### 1. Adjusting Playback Speed (Left-Click + Drag)
1. Click and hold the **left mouse button** anywhere on the YouTube video area (avoid the bottom progress bar and buttons).
2. Drag horizontally across the player (at least `10px` to activate):
   - **Left side** of the player → `1x`
   - **Middle** of the player → `1.75x`
   - **Right side** of the player → `2.5x`
3. A floating pill follows your cursor while you drag, showing the exact speed step.
4. Release the mouse button to lock in the speed. The video will keep playing normally without pausing.

### 2. Checking Your Current Speed
- Whenever your speed is above `1x`, a compact **top-left badge** (e.g., `1.5x`) stays visible in the upper-left corner of the video player.
- When you return to `1x`, the badge briefly flashes `1x` and then fades away to keep the screen clean.

### 3. Resetting to `1x` (Middle-Click)
- Click the **middle mouse button** (scroll wheel click) anywhere on the video.
- Playback immediately resets to `1x` and briefly flashes the indicator so you know it worked.
- Chrome's auto-scroll wheel icon is suppressed while clicking on the video.

---

## 📁 Project Structure

```text
speed-drag-extension/
├── manifest.json   # Extension configuration (Manifest V3, YouTube-only scope)
├── content.js      # Drag detection, speed mapping, HUD & badge logic, middle-click reset
├── styles.css      # Styling for the top-left badge and floating drag pill
└── README.md       # Documentation
```

---

## ⚙️ Customization

If you want to tweak how the extension feels, open `content.js` in any text editor and adjust the constants at the very top:

```javascript
const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5]; // Add or remove speed steps
const DRAG_THRESHOLD = 10; // Pixels moved before drag activates
```

After saving your changes:
1. Go to `chrome://extensions/`
2. Click the **Reload** icon on **YouTube Clean Speed Drag**
3. Refresh your YouTube tab

---

## 🛠️ Troubleshooting

- **Nothing happens when I drag:**
  - Make sure you refreshed the YouTube tab after installing or reloading the extension.
  - Ensure you started dragging on the video itself, not on the bottom progress bar or player controls.
- **Middle-click opens the browser scroll icon instead of resetting:**
  - Confirm you have the latest version of `content.js` loaded and clicked the **Reload** icon on `chrome://extensions/`.
- **Badge doesn't show up:**
  - The persistent badge only stays visible when the speed is **greater than `1x`**. At `1x`, it only flashes briefly on reset.

---

## 🔒 Privacy & Permissions

- **Zero permissions requested** in `manifest.json`.
- **Zero data collected** or sent to any external servers.
- Runs solely via a lightweight content script on `youtube.com`.