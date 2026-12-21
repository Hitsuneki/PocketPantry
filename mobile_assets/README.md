# Pocket Pantry — Categorized Android PNG Assets (`mobile_assets/`)

All **613 sprites** have been pre-rendered from the web SVGs into **transparent PNGs** (zero `.svg` files — Android/Flutter uses **PNG only**, no `flutter_svg` runtime overhead), plus the **7 workstation backgrounds**, leaving `public/` and web `src/` completely untouched.

See [`asset_manifest.json`](./asset_manifest.json) for the exact 1-to-1 mapping from every `public/` path to its new `mobile_assets/*.png` path.

---

## Export Resolutions (Crisp at up to `1.85×` Pinch-Zoom)

| Category | Target PNG Width | Files | Contents & Mobile Usage |
|---|---:|---:|---|
| **`cafe/themes/<theme>/`** | `256px` | **412** | Grouped **by theme first** (`cozy_cartoon`, `celestial`, `fantasy`, `japanese`, `medieval`, `oriental`, `pastel`, `whimsical`), each with `floors/`, `walls/`, `appliances/`, `furniture/`, `storage/`. Pack **1 PNG sprite atlas per theme** in Flame `SpriteBatch`! |
| **`cafe/stains/`** | `192px` | **4** | `stain_0.png` – `stain_3.png` |
| **`characters/`** | `256px` | **8** | `characters/staff/` (`maid.png`, `cashier.png`, `chef.png`, `staff_maple.png`) and `characters/customers/` (`haru_urara.png`, `admire_vega.png`, `still_in_love.png`, `oguri_cap.png`). |
| **`garden/`** | `256px` tiles / `192px` others | **43** | `tiles/` (10 isometric lawn/soil/overlay PNGs), `crops/` (13), `seeds/` (13), `tools/` (`tool_scythe.png` – `tool_fertilizer.png`). |
| **`items/`** | `192px` | **50** | `ingredients/` (16), `bakes/` (9), `dishes/` (8), `brews/` (8), `runes/` (9). |
| **`workstations/`** | `768px` vessels | **19** | `bake/` (3), `cook/` (3), `cauldron/` (3), `rune/` (3), plus `backgrounds/` (7 backdrops matching `stationThemes.js` IDs). |
| **`ui/`** | `128px` (`192px` sticker) | **75** | `hud/` (4), `modes/` (6), `topbar/` (10), `currency/` (4), `customize/` (6), `utilities/` (7), `effects/` (8), `audio/` (4), `stickers/` (1), `glyphs/` (25). |
| **`_dev_templates/`** | `256px` | **9** | Non-production templates — **exclude from Android `pubspec.yaml`!** |

---

## Android / Flutter Rules
- **Do NOT use `flutter_svg` or `.svg` files** in the Android build.
- Load game world sprites (`cafe/themes/`, `garden/`, `characters/`, `workstations/`) with Flame `Sprite` / `SpriteBatch` and UI sprites with standard `Image.asset(...)`.
