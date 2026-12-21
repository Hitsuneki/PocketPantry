# 04 — Café HUD, Customize Drawer & Modal Harmony

> **Reference Web Files**: `src/components/cafe/CafeViewport.jsx`, `src/components/cafe/CustomizeDrawer.jsx`, `src/components/hud/TasksWidget.jsx`, `src/components/hud/StaffModal.jsx`, `src/components/hud/BottomLeft.jsx`, `src/components/stations/IndexModal.jsx`, `src/components/modals/MailModal.jsx`.

---

## 1. Café Mode HUD De-Cluttering

### Current Android Problem
- In Screenshot 2, three huge pills (`Workspaces`, `Collect +16g`, `Serve (28)`) sit in a second row stacked directly above `ModeBar`, covering the lower corner of the isometric café floor.
- The background behind the café is a plain flat beige with no warm ambiance.

### Required Fix
1. **Unify Café Action Pills**:
   - Move `Workspaces` / `Collect +Ng` / `Serve (N)` into a **compact vertical pill cluster on the Middle-Right** (just like Garden's utility rail) OR a slim `34dp`-tall floating pill bar with `6dp` gap above `ModeBar` (`total bottom height <= 84dp` instead of `120dp+`).
   - Only show `Collect +Ng` when `pendingCounterGold > 0` (pulsing honey pill).
   - Only show `Serve (N)` as a compact badge/action when plated dishes are ready or manual serve is triggered.
2. **Café Backdrop**: Apply subtle radial warm cream vignette (`#FAF6EC` center → `#EAE3D2` outer edges) behind the isometric café room so the room feels grounded and cozy.

---

## 2. Customize Mode — Right-Hand `CozyScallopedDrawer`

### Current Android Problem
- In Screenshot 8, the bottom Customize sheet is **3 tall rows high (~38% of screen height)**, hiding the bottom half of the isometric café and making tile placement frustrating.

### Required Fix (Match Web `CustomizeDrawer.jsx`)
Replace the giant bottom sheet with a **Right-Docked `CozyScallopedDrawer`** (`width: min(290dp, screenWidth * 0.38)`):
- **Visible Playfield**: Shifts the isometric café camera slightly left so **≥ 62–68% of the screen** is open, full-height isometric room for unobstructed placement!
- **Top-Left Control**: Single cocoa pill **`← Save & Back`** (commits draft) + compact **`Undo`** & **`Cancel`** icon buttons + **`Cutaway`** toggle chip + current **Gold pill**.
- **Drawer Vertical Category Rail (Right edge, 4 circular tabs)**:
  1. `Appliances` (sub-chips: `All`, `Oven`, `Stove`, `Brewer`, `Microwave`)
  2. `Furniture` (sub-chips: `All`, `Tables`, `Chairs`, `Counters`, `Storage`)
  3. `Structure` (sub-chips: `Floors`, `Walls`)
  4. `Flow & Decor` (sub-chips: `Entrance & Exit`, `Stash & Pets`)
- **Drawer Body**: Compact 1-row toolbar (search icon toggle + theme filter dropdown + sort toggle) + `Expanded(child: GridView.builder(crossAxisCount: 3))` of circular `CozySlot` cards showing sprite thumbnail, name, and cost/stash count badge.

---

## 3. Modal Visual & Density Fixes (All 6 Modals)

Every modal must use `CozyModal` (`cream` `#F2EDE0` sheet, `creamLight` `#FAF6EC` cards, `Fredoka` titles, `Nunito` body, warm espresso shadow, full-screen dimming scrim covering the HUD).

### 3.1 Notice Board / Tasks (`TasksWidget` + Modal)
- **Current Bug (Screenshot 11)**: The 3 task cards (`Beloved Hearth`, `Cozy Seating Hall`, `Signature Menu`) are huge empty vertical slabs with tiny centered text (`18 / 50 Rep`) and giant blank voids.
- **Fix**:
  - Use a compact **horizontal card layout** or properly filled **3-column board card** with:
    - Top: Category icon medallion + Fredoka task title + description line.
    - Middle: Visual progress bar (`cozy-track` in `sageDeep`/`honey`) + `18 / 50 Rep` label.
    - Bottom: Reward pill (`+2 Pt`, `+60g`) + `Claim` honey CTA button (active when ready).
  - Add `Claim All` pill in the modal header when `tabReadyCount > 0`, and Daily Reset countdown timer (`Xh Ym Zs`) on the `Daily Orders` tab.

### 3.2 Café Staff Roster (`StaffModal`)
- **Current Bugs (Screenshot 12)**: Waiter displays a generic grey Material `person` silhouette instead of a sprite; 4th staff card clips at the bottom.
- **Fix**:
  - **Bind real Waiter sprite** (from the café staff sprite atlas / `StaffPortrait`) so all 4 roles (`Chef`, `Waiter`, `Cashier`, `Maid`) have illustrated portraits.
  - Adopt web's **Active Shift Medallions** strip at top (5 circular slots: `Maid`, `Cashier`, `Waiter`, `Chef`, `Bonus 450g`) with live status dots (`sageDeep` active, `skyInk` resting, `coral` overworked).
  - Ensure the roster list sits inside `Expanded(child: ListView.builder(...))` with compact `72dp` row height and `Collect All Tips` honey pill in the header.

### 3.3 Pantry Silos & Cold Storage (`BottomLeft` Drawer)
- **Current Bug (Screenshot 10)**: Looks like a plain white form with huge empty halves.
- **Fix**: Render as a **Right-Docked `CozyScallopedDrawer`** (or compact `CozyModal` with circular `CozySlotGrid`) featuring 5 category tabs (`Pantry Goods`, `Pantry Storage`, `Recipes`, `Seeds`, `Runes`), compact storage capacity progress bars (`Satchel`, `Basket`, `Crate`, `Fridge`), spoil countdown chips (`m:ss`), and 1-tap `Move to Fridge` / `Compost Spoiled` action pills.

### 3.4 Pocket Pantry Grimoire / Index (`IndexModal`)
- **Current Bug (Screenshot 9)**: Cards are too tall/wide; only 6 items fit on screen.
- **Fix**: Use `CozyModal(pattern: true)` with a compact 4-column grid (`childAspectRatio: 1.45` or square `CozySlot` medallions) so 12+ discoveries are visible at a glance; undiscovered entries use soft `slot` (`#E6DFCE`) well styling with subtle `?` silhouette and `+2 Pt` hint.

### 3.5 PocketPost Mailbox & Level Celebrations (Milestones)
- **Current Bugs (Screenshots 1 & 3)**: Plain flat cards; Milestones clips `Lv.30` at the bottom and overlaps top HUD.
- **Fix**:
  - `MailModal`: Use star-pattern `CozyModal(pattern: true)` with compact letter rows (sender avatar/seal, bold Fredoka subject, 2-line preview, `Claim Gift` honey pill or `Claimed` sage chip).
  - `Milestones`: Open from tapping `ProfileCard` (Baker Passport) with `Expanded(child: ListView)` and generous bottom padding (`16dp`) so no card ever clips against the sheet edge.

### 3.6 Settings & Cloud Backup
- **Current Bug (Screenshot 4)**: Generic Material sliders and switches with oversized vertical spacing.
- **Fix**: Compact 2-column grid on phone landscape:
  - Left column: Audio sliders (`Master`, `BGM`, `SFX`) styled with `cocoa` active track & `honey` thumb inside a `creamLight` card.
  - Right column: Toggles (`Haptic Feedback`, `Battery Saver 30 FPS`), `Restart Tutorial` honey pill, and `Cloud Backup / Sync Now` status card.
