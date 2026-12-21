# 08 — Café Customization Mode (Android Parity Spec)

> **Reference Web Files**: `src/components/cafe/CustomizeDrawer.jsx`, `src/components/cafe/CafeViewport.jsx` (lines 105–310, 640–810), `src/context/GameContext.jsx` (`toggleCustomize`, `applyCafeTheme`, `rotateObject`, `setEntranceMarker`, `setExitMarker`, `equipPet`), `src/utils/seatingValidator.js`.

---

## 1. Layout & Viewport Geometry (Fixes the 38%-Height Bottom Blocker)

**Replace the 3-row bottom sheet** with a **Right-Docked `CozyScallopedDrawer`** so the full height of the 12×12 isometric café remains unobstructed:

- **Visible Playfield**: Left `62%–68%` of screen (`availWidth = screenWidth - drawerWidth`); shift isometric camera center left into the open viewport and auto-fit scale.
- **Right-Docked Drawer**: `width = min(290dp, screenWidth * 0.38)` on phone landscape (up to `380dp` on tablets), scalloped left edge (`#F2EDE0`), `4` circular category tabs on the right vertical rail.
- **Hidden Normal HUD**: While `customizeOpen == true`, hide `ProfileCard`, `TasksWidget`, `BottomLeft`, `ModeBar`, and `Customize` button.
- **Top-Left Action Pill**: **`← Save & Back`** (`cocoa` `#3A2E25` pill) + compact **`Cancel`** (discard draft) + **`Gold` pill**.

---

## 2. Live Telemetry & Tool Strip (Top of Playfield)

Compact single-row floating capsule (`height: 34dp`, horizontally scrollable if narrow) centered above the café playfield:
- **Live Telemetry Chips**:
  - `Valid Seats: N` (`sageSoft` if `>= 1`, `honeySoft` if `0`) — live count from `evaluateCafeSeating(grid)`.
  - `Storage: used/cap` — updates live as Refrigerators / Baskets / Crates are placed or stashed.
  - `Door: Ready / Missing` (`sageSoft` if both Entrance & Exit placed, `coralSoft` if missing).
  - `Facing: N / W / E / S` — shows active brush or selected tile facing.
- **Utility Controls**:
  - **`Cutaway: ON/OFF`** (`autoCutaway`, default `ON`).
  - **`Undo` / `Redo`** (40-step snapshot stack).
  - **Tool Mode Switch**: `Place` (active brush), **`Move`**, **`Stash`** (return item to Stash for free without selling), **`Rotate`** (`N → W → S → E`).
  - **Zoom**: 2-finger pinch (`0.60×–1.60×`) + pan, plus optional `− / % / +` buttons.

---

## 3. Right-Hand Drawer Catalog & Controls

### 3.1 Four Vertical Category Tabs & Sub-Types
| Tab (Right Rail) | Sub-Type Filter Pills | Items Included |
|---|---|---|
| **1. Appliances** | `All`, `Oven`, `Stove` *(Lv.5 lock)*, `Brewer`, `Microwave` *(Lv.10 lock)* | Themed appliances + `cozy_cartoon` special editions |
| **2. Furniture** | `All`, `Tables`, `Chairs`, `Counters`, `Storage` | Tables, chairs, counters, Refrigerators, Woven Baskets, Pantry Crates |
| **3. Structure** | `Floors`, `Walls` | 4 floor swatches & 4 wall styles per owned theme (free to paint) |
| **4. Flow & Decor** | `Entrance & Exit`, `Stash & Pets` | Entrance Mat (`IN`), Exit Mat (`OUT`), Potted Herb (`decor`), Stashed items (stacked by `objectType + theme + variant` with `×qty`), Café Pets (Adopt / Equip) |

### 3.2 Drawer Toolbar & Footer Controls
- **Theme Filter Dropdown**: Filters catalog to `Owned Themes` or any specific unlocked theme.
- **Whole-Theme Preset Button** (appears when a specific theme is selected): **`Apply Whole Theme Preset`** (`honey` pill) — paints all walls & floors to that theme in 1 tap (recorded as 1 Undo snapshot).
- **Marker Quick-Clear** (when on `Entrance & Exit`): `Clear Entrance` and `Clear Exit` soft pills.
- **Compact Footer Strip**: Search toggle (`Search...`), Sort cycle (`Default` / `Price` / `A–Z`), and **`Owned / Stashed Only`** funnel toggle.
- **Slot Grid**: `3` columns on phone (`4` on tablet) of circular `CozySlot` cards showing item sprite, top-left `×qty` badge (if in Stash → **Free to place!**), or bottom-right Gold cost pill (`45G`) / `Lv.5 🔒` lock badge / `✓` equipped pet badge.

---

## 4. Interactive Placement, Painting & Mobile Touch Ergonomics

### 4.1 Touch Gestures
- **1-Finger Tap** on tile:
  - In `Place` mode (object/stash/marker): Place item on empty tile (deducts from Stash first if owned, else deducts Gold; locks if `stove < Lv.5` or `microwave < Lv.10`).
  - In `Place` mode (floor/wall): Paint tile or back wall segment.
  - In `Move` mode: Tap 1 selects source object (`moveSource`); Tap 2 on empty tile relocates it (`moveTileObject`).
  - In `Stash` mode: Moves tapped object into `state.stash` (preserving appliance upgrade level & theme/variant) for free reuse later.
  - Tap an existing object in `Select` mode: Opens a compact **floating tile action bar** above the tile: **`Rotate`** · **`Move`** · **`Stash`** · **`Deselect`**.
- **1-Finger Drag** (when `Floors` or `Walls` brush is active): Continuous **paint stroke** across tiles/wall segments; commits as **one single Undo snapshot** on pointer-up (`finishPaintStroke`).
- **2-Finger Pinch / Drag**: Always pans & zooms the camera (cancels any active paint stroke).

### 4.2 Ghost Preview & Live Chair-to-Table Validation
- While hovering/dragging a placement brush over a tile, render a translucent ghost sprite of the item at its current `facing`:
  - **Valid tile** (empty floor; if `chair`, its facing adjacent tile MUST contain a `table`): **Sage green** highlight ring.
  - **Invalid tile** (occupied or chair not facing a table): **Coral** highlight ring.
- All placed chairs also display subtle live validation rings (green = active seat, coral = invalid / not facing a table).

### 4.3 Smart Auto-Cutaway (`shouldCutObject`)
When `autoCutaway == true` (and not in `Move` / `Stash` mode), automatically fade non-matching objects to ~25% opacity so players can see obscured floor tiles & wall panels clearly:
- `Floors` brush → fade **all** placed objects.
- `Walls` brush → fade objects on `row < 2 || col < 2` (blocking the back walls).
- Specific object/stash brush → fade all objects where `cell.objectType != selectedBaseType`.

---

## 5. Transactional Draft, Undo/Redo & Persistence

- **Snapshot Structure**: `{ grid, wallSwatch, wallSegments, entrancePos, exitPos, stash, gold }`.
- **On Enter Customize**: Capture `initialDraftSnapshot` so **Cancel** can roll back every change cleanly.
- **Undo / Redo Stack**: Max **40 snapshots** (`pushUndoSnapshot` before each place, rotate, move, stash, preset apply, or completed floor/wall paint stroke).
- **On `Save & Back`**: Commit draft to `PlayerSave` (triggers local save + debounced cloud sync), clear undo/redo stacks, re-run `evaluateCafeSeating` and `getCafeSpatialBonuses` (updating Theme Harmony, Welcome Mat, and One-Way Flow immediately), and return to normal Café HUD.
