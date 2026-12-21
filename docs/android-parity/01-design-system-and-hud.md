# 01 — Cozy Organic Design System & Mobile-Landscape HUD

> **Reference Web Files**: `src/index.css`, `src/App.jsx`, `src/components/hud/ProfileCard.jsx`, `src/components/hud/TopRightBar.jsx`, `src/components/hud/ModeBar.jsx`, `src/components/ui/CozyModal.jsx`, `src/components/ui/CozyScallopedDrawer.jsx`.

---

## 1. Exact Design Tokens (Cozy Organic Cream)

Replace generic flat Material/white surfaces and harsh dark borders with the exact web tokens:

### 1.1 Color Palette
| Token | Hex | Usage |
|---|---|---|
| `cream` | `#F2EDE0` | Base canvas, drawers, modal sheets |
| `creamLight` | `#FAF6EC` | Elevated cards, floating HUD pills (`94%` opacity), reading panes |
| `creamDeep` | `#EAE3D2` | Inset wells, secondary containers |
| `oat` | `#EFEAD9` | Patterned backdrop tint |
| `card` | `#F7F3E6` | List item cards |
| `slot` | `#E6DFCE` | Empty slots, soft pills, chips |
| `slotRing` | `#DCD4C0` | Hover/border ring on soft slots |
| `tab` | `#E3DCCB` | Inactive circular category tabs & icon buttons |
| `dottedLine` | `#D5CCB8` | Ruled dividers (`1px` dashed/dotted) |
| `espresso` | `#3E3126` | Primary text & ink |
| `inkSoft` | `#4A3B2E` | Secondary body text |
| `inkIcon` | `#5C4D3C` | Default icon tint |
| `taupe` | `#8C7D6B` | Muted labels, subtitles, counts |
| `cocoa` | `#3A2E25` | Active pill/tab fill, primary dark CTA (`Customize`, active `ModeBar` item) |
| `cocoaSoft` | `#524235` | Active circular tab fill |
| `honey` | `#F5C754` | Level badge, coin medallion, primary highlight |
| `honeyRing` | `#F2BD41` | Selected slot / active focus ring (`2dp`) |
| `honeySoft` | `#FBE7A6` | Soft gold badge background |
| `amberInk` | `#C27C1E` | Reward values, timestamps, Chef's Whim text |
| `coral` | `#E86A4A` | Notification count badges, overworked alert, remove `-` dot |
| `sage` | `#8FA67A` | Fresh/success accent |
| `sageDeep` | `#5F7A4F` | Primary green action pill (`Forage`, `Auto` tool active) |
| `sageSoft` | `#E1E8D3` | Completed chip / pollinator active pill |
| `skySoft` / `skyInk` | `#DBE7EA` / `#4F7480` | Chilled / Fridge / Totem Irrigation aura |
| `lilac` / `lilacSoft` | `#9A86C2` / `#E7E0F1` | Alchemy / Cauldron / Star-Dust accents |

### 1.2 Typography & Elevation
- **Display Font (`Fredoka`)**: Screen titles, HUD labels, pill buttons, card headings (`FontWeight.w600`–`w700`).
- **Body Font (`Nunito`)**: Descriptions, numeric counters (`tabularFigures` enabled), subtitles (`FontWeight.w600`–`w800`).
- **Shadows (Soft Warm Espresso, Never Black)**:
  - `cozyFloatShadow`: `BoxShadow(color: Color(0x593E3126), blurRadius: 16, offset: Offset(0, 6))`
  - `cozySheetShadow`: `BoxShadow(color: Color(0x593E3126), blurRadius: 28, offset: Offset(0, 12))`
- **Radii**:
  - Modal sheet: `24.0` (mobile landscape; web is `32px`)
  - Inner cards: `16.0`, inset wells: `14.0`, pills/HUD buttons: `999.0` (StadiumBorder).

---

## 2. Mobile-Landscape Responsive Scale & Zero-Overlap HUD

### 2.1 Root Cause of Current Android Issues
1. HUD controls are ~`52–60dp` tall with wide horizontal padding, appropriate for a tablet/desktop, not a `360–412dp` tall phone in landscape.
2. Top-right menu expands horizontally across the entire top edge, colliding straight into the top-left `ProfileCard`.
3. Bottom `ModeBar` + Café action pills stack vertically to `>110dp` high, crushing the playfield.

### 2.2 Mandatory HUD Dimensions (Phone Landscape `height < 480dp`)
Compute a single `uiScale = (screenHeight / 420.0).clamp(0.82, 1.0)` and apply `SafeArea` padding (`left/right` notch/cutout insets, `top: max(8, viewPadding.top)`, `bottom: max(8, viewPadding.bottom)`).

#### Top-Left: Compact `ProfileCard` (Single Pill, Max Width `<= 270dp`)
- **Height**: `44dp` (instead of `60dp`).
- **Avatar**: `34dp` circular `CritterAvatar` with overlapping `Lv.N` honey pill (`14dp` tall, `9sp` bold) at bottom-center.
- **Right column (2 tight lines)**:
  - Line 1: `Pantry Keeper` (`12sp` Fredoka bold) + compact XP bar (`48dp` wide × `5dp` tall) + `89/100` (`9sp` taupe).
  - Line 2: 3 micro currency pills (`18dp` tall, `10sp` tabular bold):
    - Gold (`#3A2E25` pill + honey coin dot)
    - Platinum (`#435244` pill + `P` dot)
    - Rep (`#E6DFCE` pill + star icon)
- Tapping `ProfileCard` opens **Baker Passport / Milestones** modal (removes the need for a separate top-bar `Milestones` pill!).

#### Top-Right: Non-Overlapping Utility Cluster (`Height: 38dp`)
- **NEVER expand a 6-button horizontal text bar across the top edge.**
- Match web `TopRightBar.jsx` adapted for mobile landscape:
  - Always show **4 compact circular/pill buttons** with `6dp` gap (total width `~176dp`, leaving `>300dp` clear gap from `ProfileCard` even on `800dp` screens):
    1. **Market** (`38dp` circle or compact pill with icon + optional label only if `width >= 900dp`)
    2. **Staff** (`38dp` circle with coral dot if overworked / honey dot if tips ready)
    3. **Mail** (`38dp` circle with coral unread count badge)
    4. **Settings** (`38dp` circle)
  - Put **Tasks / Memo** as a compact collapsible **Middle-Left floating pill** (matching web `TasksWidget.jsx`—collapsed by default on narrow phones to a `Memo` pill with `N Ready` honey badge; expands on tap to the Notice Board modal).
  - When **Customize Mode** is active: hide `ProfileCard`, hide `TasksWidget`, hide `BottomLeft`, hide `ModeBar`, and move a single **`← Save & Back`** cocoa pill to Top-Left (`top: safeTop, left: safeLeft`).

#### Bottom HUD Row (Single Row, `Height: 42dp`, `bottom: safeBottom`)
- **Bottom-Left**: Two compact pills (`38dp` tall, `paddingHorizontal: 12dp`, `gap: 6dp`):
  - `Index` (Grimoire icon + `11sp` Fredoka)
  - `Pantry` (Chest/Basket icon + `11sp` Fredoka, optional coral dot if spoiled items exist)
- **Bottom-Center (`ModeBar`)**: Single floating `creamLight` capsule (`padding: 3dp`, `height: 42dp`):
  - **3-Tab Mobile Navigation**: **`Garden`** · **`Workspace`** *(unified in-place `Bake | Cook | Brew | Rune` rail)* · **`Café`**.
  - Active tab: solid `cocoa` (`#3A2E25`) capsule, `creamLight` text/icon, `4dp` honey indicator dot at bottom-center.
  - **CRITICAL FIX**: Remove the buggy yellow lock badges from `ModeBar` tabs! Station-level locks (`Brew Lv.3 🔒`, `Cook Lv.5 🔒`, `Rune Lv.7 🔒`) now live directly on the **In-Place Station Rail** inside `Workspace`.
- **Bottom-Right**: `Customize` pill (`cocoa` fill, `38dp` tall) — **ONLY visible in Café mode** (hide in Garden, Bake/Cook, and Cauldron/Runes, just like `App.jsx` line 261!).

#### Toast / Banner Safe Zone
- Anchor all toasts at **`top: safeTop + 50dp`**, horizontally centered, `maxWidth: 320dp`, `pointer-events: none` (`IgnorePointer`).
- This guarantees toasts **never** collide with `ProfileCard` or `TopRightBar`.

---

## 3. Reusable Cozy UI Primitives (Flutter Implementation Guide)

### 3.1 `CozyModal`
- Scrim: `Color(0x593E3126)` (`espresso` @ 35% opacity) covering the **entire screen including HUD** (`z-index` above HUD so overlapped top bars are cleanly dimmed and non-interactive).
- Sheet constraints: `maxHeight: screenHeight - safeTop - safeBottom - 16dp`, `maxWidth: min(screenWidth - safeLeft - safeRight - 32dp, sizeMaxWidth)`.
- Internal structure: `Column(mainAxisSize: MainAxisSize.min)` with fixed `Header` (icon medallion + Fredoka title + taupe subtitle + optional `CozyGoldPill` + circular `CozyCloseButton`), `Flexible(child: SingleChildScrollView(...))` body, and optional fixed `Footer`.
- **NEVER use unbounded `Column` inside modals** — every modal body must scroll cleanly inside `Flexible`/`Expanded` to prevent any `RenderFlex overflow`.

### 3.2 `CozyScallopedDrawer` (Right-Docked Drawer)
Used by **Workstations (Pantry/Reagent Drawer)**, **Pantry Storage**, and **Café Customize Mode**:
- Width: `min(320dp, screenWidth * 0.42)` on phone landscape (up to `380dp` on tablets).
- Left edge silhouette: Custom `CustomClipper<Path>` drawing repeating soft semicircular cloud scallops (`radius: 12dp`, `spacing: 24dp`) along the left vertical edge, with `cream` (`#F2EDE0`) fill and soft drop shadow.
- Right vertical rail inside drawer (`36dp` wide): Circular category tabs (`32dp` diameter, `tab` `#E3DCCB` inactive, `cocoaSoft` or station `accent.primary` active).
- Main inner column: Compact header + optional search toggle + `Expanded(child: GridView.builder(...))` with `3` columns of `CozySlot` / `IngredientCard`.
