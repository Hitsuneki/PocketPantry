# Pocket Pantry — Android Parity Audit & Master Implementation Plan

> **Target Audience**: AI Coding Agent maintaining the Flutter/Flame Android build of Pocket Pantry.  
> **Source of Truth**: Web version (`src/`, `public/workstation/`, `public/garden/`).  
> **Goal**: Bring the Android build to full **UX/UI harmony, Cozy Organic art direction, and gameplay parity** with the web version—while keeping mobile landscape touch ergonomics crisp and lightweight.

---

## 1. Visual & Gameplay Audit of Current Android Build

The following defects were identified directly from the 12 current Android screenshots and **must all be resolved**:

| # | Screen / Area | Observed Defect in Current Android Build | Target Fix (Doc Reference) |
|---|---|---|---|
| **1** | **Top HUD (Global)** | Expanding the top-right menu (`Market`, `Tasks`, `Staff`, `Milestones`, `Mail`, `Settings`, `X`) **collides directly on top of** the top-left `ProfileCard` (covering Gold, Platinum, and Rep pills) and clips a toast underneath. | Compact scaled top HUD with non-overlapping icon-only/popover overflow; guaranteed horizontal clearance. → [`01-design-system-and-hud.md`](./01-design-system-and-hud.md) |
| **2** | **HUD Sizing & Harmony** | All HUD pills (`Index`, `Pantry`, `ModeBar`, `Customize`, `Workspaces/Collect/Serve`) are oversized (~52–64 dp tall) and stacked two rows deep in Café mode, eating ~35% of the screen. | Downscale HUD to harmonious mobile-landscape proportions (`36–44 dp` pills, single bottom row, tight spacing). → [`01-design-system-and-hud.md`](./01-design-system-and-hud.md) |
| **3** | **ModeBar Badges** | Yellow padlock icons appear on **unlocked** tabs (`Café`, `Kitchen`) instead of only showing a compact `Lv.3 🔒` pill on locked `Alchemy`. | Fix lock-state predicate and badge styling to match `ModeBar.jsx`. → [`01-design-system-and-hud.md`](./01-design-system-and-hud.md) |
| **4** | **Toast Overlap** | Top-center toast (`Ledger queued (+5g) · +3 Rep`) overlaps the top-left ProfileCard's Reputation counter. | Anchor toasts safely below the top HUD row (`top: safeTop + 56dp`) or in a clear top-center lane. → [`01-design-system-and-hud.md`](./01-design-system-and-hud.md) |
| **5** | **Workstation Overflow Crash** | Both **Hearth Oven (Bake)** and **Alchemist Cauldron** trigger a Flutter **`BOTTOM OVERFLOWED BY 67 PIXELS`** RenderFlex error; ingredient cards spill out of the card and collide with the bottom `ModeBar`. | Replace the static modal-style card with the full-bleed `WorkstationLayout` + scrollable right-hand scalloped pantry drawer. → [`02-workstations-and-drop-physics.md`](./02-workstations-and-drop-physics.md) |
| **6** | **Workstation Gameplay & Visuals** | Workstations are rendered as sterile white cards with 4–6 empty grey boxes and a tiny corner icon. Missing: centerpiece vessel art (`Stand`/`Pot`/`Basket`/`Cauldron`/`Altar`), **gravity + squash-and-stretch ingredient drop animation into the pot**, animated lid/crystal, steam/bubble/burst particles, orbital slots, and **full-bleed changeable station backgrounds**. | Implement all 4 interactive stages (`BakeStage`, `CookStage`, `CauldronStage`, `RuneAltarStage`), drop physics, 3-beat crafting choreography, and 8 per-station backdrops. → [`02-workstations-and-drop-physics.md`](./02-workstations-and-drop-physics.md) |
| **7** | **Garden Not Isometric** | Garden is a flat white card with 8 grey rectangles labeled `Raw Soil` and a generic mountain icon. Completely missing the 21×21 isometric meadow, lawn variants, 4-stage soil transitions, 3-stage crop sprites, Central Rune Totem + 3×3 aura, drag-sweep painting, pinch-zoom, and pollinator swarm. | Replace flat card with the full **21×21 Isometric Garden Viewport** (Flame or CustomPainter iso engine + floating Gardener's Workbench). → [`03-isometric-garden-mechanics.md`](./03-isometric-garden-mechanics.md) |
| **8** | **Customize Mode Height** | Bottom Customize drawer spans 3 tall rows (~38% of screen height), blocking the lower half of the isometric café. | Replace with right-hand `CozyScallopedDrawer` (matching web `CustomizeDrawer.jsx`) so ≥65% of the café stays unobstructed. → [`04-cafe-customize-and-modals.md`](./04-cafe-customize-and-modals.md) |
| **9** | **Modal Art Direction & Clipping** | Modals (`Mail`, `Milestones`, `Settings`, `Pantry`, `Grimoire`, `Staff`) look like flat generic Material forms, clip against top/bottom edges, and show the overlapped top HUD behind them. `Notice Board` cards are tall empty white slabs. `Staff` Waiter shows a generic grey silhouette instead of a sprite. | Unify all modals under `CozyModal` / `CozyScallopedDrawer` with Cozy Organic Cream tokens, proper scroll insets, compact card density, and real staff portraits. → [`04-cafe-customize-and-modals.md`](./04-cafe-customize-and-modals.md) |

---

## 2. Modular Specification Index

Read and implement these documents **in order**:

1. **[`01-design-system-and-hud.md`](./01-design-system-and-hud.md)** — Cozy Organic Cream palette, typography (`Fredoka` + `Nunito`), mobile-landscape HUD scale, zero-overlap layout math, safe-area rules, and reusable `CozyModal` / `CozyScallopedDrawer` primitives.
2. **[`02-workstations-and-drop-physics.md`](./02-workstations-and-drop-physics.md)** — **Unified 1-Viewport Workspace** (`Bake | Cook | Brew | Rune` in-place segmented rail with zero scene transition), single config-driven dynamic stage (`4/4/6/4` slots + lock badges), **Integrated Cleanliness State (`0–100%`)** with visual grime on both vessel & Café floor sprite + speed penalty / `0%` lock + player/staff scrubbing, 8 selectable per-station backgrounds, **gravity + squash-and-stretch ingredient drop animation**, 3-beat crafting choreography, and scrollable right-hand scalloped pantry drawer.
3. **[`03-isometric-garden-mechanics.md`](./03-isometric-garden-mechanics.md)** — 21×21 isometric meadow engine, deterministic lawn/soil textures, untended decay + warning tufts, 3-stage botanical crop sprites, Central Rune Totem `(10,10)` 3×3 aura, pollinator swarm, touch sweep + pinch-zoom controls, and Gardener's Workbench dock.
4. **[`04-cafe-customize-and-modals.md`](./04-cafe-customize-and-modals.md)** — Café action bar de-cluttering, right-hand scalloped Customize Drawer, and visual/density fixes for Notice Board, Staff Roster, Pantry Silos, Grimoire, Mailbox, Milestones, and Settings.
5. **[`05-market-and-economy.md`](./05-market-and-economy.md)** — Woodland Market 3-tab shelves, restock/refresh timers, Reserve unlocks, Theme Shop pricing, capacity-based storage & perishable spoilage, and Platinum/Milestone progression math.
6. **[`06-staff-algorithms-and-management.md`](./06-staff-algorithms-and-management.md)** — Staff shift slots (including Bonus Shift), stamina/overwork/rest/tips formulas, tile-by-tile BFS pathfinding, and the **Order-Driven Ticket Queue (`orderTickets[]`)** coordinating Waiter (order pickup/delivery/maintenance), Chef (strictly stationed next to appliances, cleanliness check & ingredient deduction), Cashier (opposing counter side), and Maid (stains/dirty tables/dirty workstations).
7. **[`07-customers-stains-and-garden-math.md`](./07-customers-stains-and-garden-math.md)** — Strict Chair-to-Table & Connected Table validation, 6-phase Customer lifecycle, Combo / Menu Variety / Theme Harmony / Welcome Mat / Pet / Chef's Whim math, event-driven Tile Stain spawning & cleaning, and exact Garden tile drop tables, decay catch-up, Compost, Wild Thicket, and Pollinator formulas.
8. **[`08-customization-mode.md`](./08-customization-mode.md)** — Full Café Customization Mode spec: right-docked scalloped drawer geometry, live telemetry strip, 4 categories & sub-types, whole-theme presets, drag-paint strokes, Move/Stash/Rotate touch controls, ghost preview with chair-to-table validation, smart auto-cutaway, and 40-step transactional Undo/Redo draft persistence.
9. **[`09-customer-algorithm-and-behavior.md`](./09-customer-algorithm-and-behavior.md)** — Complete **Order-Driven Customer AI** spec: priority spawn order, clean-table seating requirement, `waiting_to_order` → `waiting_for_food` → `eating` (marks table dirty + rolls floor stain) → `queuing_counter` → `awaiting_checkout` (Directional Counter opposing-side Cashier check or manual tap) → `leaving` (`customerOut`).
10. **[`10-chair-mapping-and-direction-alignment.md`](./10-chair-mapping-and-direction-alignment.md)** — Exact isometric axes (`TILE_W=84, TILE_H=42`), `FACING_DELTAS` & `*_north/_west/_east/_south` sprite alignment, Chair-to-Table validation & rings, Counter front (`north`) vs. back (`south`) service tiles, Appliance stand tiles, wall left/right mapping, and exact Z-index & anchor offsets.

---

## 3. Recommended Execution Order & Verification Gates

1. **Phase 1 — Design Tokens & HUD Shell (`01`)**
   - Gate: Test on `800×360` (compact phone landscape) and `915×412` (standard phone landscape). Zero HUD collisions when top-right menu is open; zero toast collisions; `ModeBar` lock badge only on locked Alchemy.
2. **Phase 2 — Workstations & Drop Physics (`02`)**
   - Gate: Zero RenderFlex overflow errors across all 4 stations. Selecting an ingredient visibly drops it into the open vessel with squash-and-stretch bounce, shadow, and puff. All 8 backgrounds switch full-bleed and persist per station.
3. **Phase 3 — Isometric Garden (`03`)**
   - Gate: 21×21 isometric grid renders at 60 FPS (or 30 FPS in Battery Saver). 1-finger drag sweeps tiles with Smart Tool / AoE; 2-finger pinch zooms (`0.52×–1.85×`) and pans without accidentally tilling tiles. Totem at `(10,10)` shows 3×3 aura.
4. **Phase 4 — Café Customize & Modals (`04`)**
   - Gate: Customize drawer leaves ≥65% of the café floor visible and interactive. All modals sit cleanly within safe bounds with Cozy Organic styling, real staff portraits, and zero clipped cards.
