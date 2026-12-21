# 10 — Chair Mapping, Isometric Axes & Asset Direction Alignment

> **Android Asset Format Rule (MANDATORY)**: Android uses **pre-rendered `.png` sprites only** (`mobile_assets/`). **Do NOT load `.svg` files or use `flutter_svg`** anywhere in the Android build. All directional placeables, floors, walls, stains, crops, characters, and workstation vessels are `.png` assets rendered via Flame `Sprite` / `SpriteBatch` or Flutter `Image.asset`.
>
> **Reference Web Files**: `src/utils/seatingValidator.js`, `src/data/cafeAssetManifest.js` (`ASSET_DIRECTIONS`, `getApplianceAssetUrl`, `getFurnitureAssetUrl`, `getWallAssetUrl`), `src/components/assets/IsometricSprites.jsx`, `src/components/cafe/CafeViewport.jsx`, `src/context/GameContext.jsx` (`getApplianceStandTile`, `getCounterServiceTile`).

---

## 1. Isometric Grid & Screen-Space Axes (12×12 Café)

```dart
const int gridSize = 12;
const double tileW = 84.0;
const double tileH = 42.0;
const double wallUnitH = 21.0; // WALL_HEIGHT (7) * 21 = 147px tall

Offset getTileScreenPos(int row, int col) => Offset(
  originX + (col - row) * (tileW / 2),
  originY + (col + row) * (tileH / 2),
);
```

### Exact Directional Mapping (`FACING_DELTAS` & `ASSET_DIRECTIONS`)
Every directional placeable uses the exact same 4-way mapping between logical `facing`, grid delta `(dRow, dCol)`, on-screen visual direction, and sprite filename suffix:

| `facing` | `(dRow, dCol)` | Screen Direction | Sprite Suffix (`mobile_assets/`) | Opposite (`OPPOSITE_FACING`) |
|---|---|---|---|---|
| **`N`** | `(0, -1)` | **Top-Left** (`-42, -21`) | `*_north.png` | **`S`** |
| **`W`** | `(-1, 0)` | **Top-Right** (`+42, -21`) | `*_west.png` | **`E`** |
| **`E`** | `(+1, 0)` | **Bottom-Left** (`-42, +21`) | `*_east.png` | **`W`** |
| **`S`** | `(0, +1)` | **Bottom-Right** (`+42, +21`) | `*_south.png` | **`N`** |

- **Rotation Cycle (`FACING_ORDER`)**: `['N', 'E', 'S', 'W']` (default placement facing = `'S'`).
- **Rule**: Never swap `E` and `W`! Because `x = originX + (col - row) * 42`, `row - 1` (`W`) moves **up-right** and `row + 1` (`E`) moves **down-left**.

---

## 2. Chair-to-Table Mapping & Validation (`isChairValid`)

A chair at `(row, col)` with `cell.facing` is an **Active Seat** if and only if:
1. `target = (row + FACING_DELTAS[facing].dRow, col + FACING_DELTAS[facing].dCol)` is inside `0..11`.
2. `grid[target.row][target.col].objectType == 'table'`.

### Quick Verification Examples
- Table at `(5, 5)`:
  - Chair at `(5, 6)` must face **`N`** (`col - 1` → `(5, 5)`) → uses `*_north.png`.
  - Chair at `(6, 5)` must face **`W`** (`row - 1` → `(5, 5)`) → uses `*_west.png`.
  - Chair at `(4, 5)` must face **`E`** (`row + 1` → `(5, 5)`) → uses `*_east.png`.
  - Chair at `(5, 4)` must face **`S`** (`col + 1` → `(5, 5)`) → uses `*_south.png`.

### Floor Validation Rings (Drawn on Tile Under Chair)
- **Valid Chair**: Solid emerald ellipse (`rx: 27, ry: 13.5`, fill `#10B981 @ 24%`, stroke `#10B981`, `2.5px`).
- **Invalid Chair**: Dashed coral/rose ellipse (`rx: 27, ry: 13.5`, fill `#F43F5E @ 22%`, stroke `#F43F5E`, `2.2px`, dash `[4, 3]`).
- **Ghost Preview**: Applying the same rule during Customize mode highlights the target tile **green** only when empty AND (if `chair`) paired with an adjacent table in its current `facing`.

---

## 3. Directional Service Tiles for Counters & Appliances

### 3.1 Counters (`getCounterServiceTile`) — **Strict Front vs. Back**
Side tiles of a counter are **never** used:
- **Customer & Waiter Side (`side == 'north'` — Front of Counter)**:
  - `tile = getAdjacentTile(counterRow, counterCol, facing)` (same direction as `facing`).
  - Customers queue & pay here; Waiters pick up plated dishes here.
- **Chef & Cashier Side (`side == 'south'` — Back of Counter)**:
  - `tile = getAdjacentTile(counterRow, counterCol, OPPOSITE_FACING[facing])`.
  - Chefs deposit finished batches here; Cashiers **must stand here** to process checkout for the guest on the opposite `north` tile.

### 3.2 Appliances (`getApplianceStandTile`) — **Front-Preferred**
Applies to `oven`, `stove`, `microwave`, `coffee_machine`:
1. Check the **front tile** (`getAdjacentTile(appRow, appCol, facing)`). If walkable, Chef **always** stands here.
2. Only if the front tile is blocked, fall back to the nearest walkable orthogonal side (`offset +1, +3, +2` in facing cycle) by Manhattan distance from the Chef.

### 3.3 Storage & Non-Service Placeables
- `table`, `refrigerator`, `woven_basket`, `pantry_crate` all render using `*_north / *_west / *_east / *_south.png` matching `cell.facing`.
- **Tables** also flood-fill orthogonally (`getConnectedTableGroup`) so Waiters can deliver to *any* open walkable tile adjacent to any table in the connected group.

---

## 4. Walls, Floor Bevels, Anchors & Z-Index Depth Sorting

### 4.1 Walls & Floor Edges
- **Left Back Wall** (`col == 0`, `row = 0..11`): Uses `*_left.png` (`wallSegments['left-<row>']`).
- **Right Back Wall** (`row == 0`, `col = 0..11`): Uses `*_right.png` (`wallSegments['right-<col>']`).
- **Floor Edge Bevels**: `showLeftBevel = (row == 11)`, `showRightBevel = (col == 11)` (`6px` front thickness skirt on `84×50` tile).
- **Floor Swatch Overdraw**: Floor image draws at `x: -3.5, y: -11, w: 91, h: 70` clipped to the exact isometric diamond/bevel path so seams never show gaps.

### 4.2 Exact Z-Order & Sprite Anchor Offsets (Relative to Tile Center `(x, y + 21)`)
All entities use horizontal center `-50%` (`Anchor.bottomCenter` or equivalent offset) so feet/bases align flush on the isometric diamond:

| Layer | Z-Index Formula | Vertical Offset from Tile Center |
|---|---|---|
| **Floor Tiles** | `1 + row + col` | Top-left at `(x - 42, y)` |
| **Floor Stains** | `85 + row + col` | Centered on `(x, y + 21)` (`84×46`) |
| **Placeables (Furniture / Appliances / Counters / Storage)** | `100 + (row + col) * 10 + 4` | `translate(-50%, -66px)` |
| **Equipped Pet** | `100 + (row + col) * 10 + 6` | `translate(-50%, -44px)` |
| **Customers** | `100 + (row + col) * 10 + 7` | `translate(-50%, -56px)` |
| **Staff (Maid / Chef / Waiter / Cashier)** | `100 + (row + col) * 10 + 8` | `translate(-50%, -62px)` |
| **Floating Popups** | `900` | Centered above tile |

> **Why the `+4 / +6 / +7 / +8` sub-layers matter**: A seated Customer (`+7`) on `(row, col)` always renders **in front of** their Chair (`+4`), and a Staff member (`+8`) walking past renders cleanly in front of same-depth furniture while still sorting behind closer rows (`(row + col + 1) * 10`).
