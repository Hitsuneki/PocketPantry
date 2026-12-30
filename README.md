# Pocket Pantry

A cozy fantasy café and garden prototype built with React and Vite. Player progress, garden plots, recipe discoveries, synthesis records, tasks, and mail rewards are saved locally in the browser.

## Supabase setup & development

Pocket Pantry uses **Supabase** (Auth, PostgreSQL, Row Level Security, and RPC functions in [`supabase/migrations/`](supabase/migrations/)) with no PHP or MySQL server required.

1. Copy [`.env.example`](.env.example) to `.env` and set your Supabase credentials from **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
2. Push your branch to GitHub (if Supabase GitHub Integration is connected) or run `supabase db push` so the SQL migration in [`supabase/migrations/`](supabase/migrations/) creates all tables, RLS policies, auth trigger, and RPCs.
3. Install dependencies and start the Vite dev server:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). React changes hot-reload while the dev server is running.

### Guest / demo mode (no account, no Supabase)

Click **Play as Guest** on the sign-in screen to play the full game with
progress saved only in your browser's localStorage — no account and no
Supabase project needed. If `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
are not set at all, the game starts in guest mode automatically, so a
fresh deployment is playable out of the box. Signing in later starts from
your account save; guest progress stays on the device.

### Background music

Put `.mp3` tracks in `public/audio/bgm/`; Vite discovers and sorts them into the playlist on startup. Adding or removing a track while the dev server is running refreshes the page. After the first click or key press, music starts if enabled. Use **Settings → Cozy Ambience** to change volume, pause or resume, skip tracks, and toggle shuffle; these preferences are saved in the browser.

## Game modes

- **Forage:** Plant seeds, tend six garden plots, harvest ingredients, and forage the wild thicket.
- **Cook:** Experiment with two to four ingredients to discover café recipes or make a sample snack.
- **Apothecary:** Combine two to six ingredients, harvested plants, and runes to synthesize rare items.
- **Cafe:** Prepare unlocked recipes at compatible appliances and serve them for rewards.

The Index records unlocked café recipes, collected runes, and successful synthesis combinations. Tasks and mail offer claimable rewards.

## Café customization

Choose from eight themes: Cozy Cartoon, Fantasy, Celestial, Oriental, Pastel, Japanese, Medieval, and Whimsical. The catalog includes 33 floor swatches, 32 wall variants, themed furniture and appliances, décor, pets, and the item stash. Cozy Cartoon is selected by default; Mintdrop items are offered as separate editions.

Enter **Customize** from the Café to use the dedicated decorating HUD. Choose a category and theme, then click or drag to paint floor tiles or wall segments. Use **Move** to relocate a placed item, **Stash** to store it, **Rotate** or `R` to change its facing, and **Undo** or `Ctrl+Z` to revert the last layout action. **Auto Cutaway** filters unrelated objects for the active category; turn it off to preview the full room. Selecting a theme also enables **Apply [theme]** to update the room surfaces and supported themed furniture/appliances. Use **Back to Café** to save and exit.

Theme and variant IDs, wall-segment styles, and the room layout are saved in the game-state snapshot. Existing saves are migrated to the new catalog. The renderer uses themed artwork from `public/cafe/`, `public/appliance/`, and `public/furniture/` for floors, walls, ovens, brewers, refrigerators, tables, chairs, counters, baskets, and crates. HUD glyphs come from `public/icons/`. The theme-to-file and icon mappings are in [`src/data/cafeAssetManifest.js`](src/data/cafeAssetManifest.js).

## Development cheats

When running with `npm run dev`, use **Dev Cheats** in the lower-right corner to add gold or set your balance directly. The change is saved through the normal game-state endpoint, updating both the saved snapshot and profile balance. This panel is only available in development builds. Editing only the profile table in SQL can be overwritten because the saved game snapshot is loaded first and the open client periodically saves its own state.

## Designing game art in Figma

Start with [`public/asset-templates/isometric-floor-tile.svg`](public/asset-templates/isometric-floor-tile.svg): drag it into Figma or use **File → Place image**, then ungroup the imported SVG to edit its vector layers. The artboard matches the game's floor tile exactly: an 84 × 42 px top face in a 2:1 isometric projection, plus 6 px of side depth. Hide or delete `construction-guides` before exporting.

For a new floor design, edit the top face and side colors or add pattern vectors clipped to the diamond. Keep the diamond outline and dimensions unchanged so tiles meet cleanly. Export as SVG to preserve crisp edges, or PNG at 1× (84 × 50 px) for a raster asset.

### Isometric props and walls

The [`public/asset-templates/`](public/asset-templates/) folder also contains:

- [`isometric-wall-left.svg`](public/asset-templates/isometric-wall-left.svg) and [`isometric-wall-right.svg`](public/asset-templates/isometric-wall-right.svg): the game's 44 × 176 px rendered wall segment. The viewBox is 42 × 176 and the wall face is 42 px wide by 168 px tall, divided into seven 21 px courses.
- [`isometric-wall-floor-join-left.svg`](public/asset-templates/isometric-wall-floor-join-left.svg) and [`isometric-wall-floor-join-right.svg`](public/asset-templates/isometric-wall-floor-join-right.svg): screen-space examples showing each wall side joined to a full-size floor tile. The floor is layered over the wall base just as it is in the game. Use these to check the join; export the wall segment by itself when making a wall sprite.
- [`isometric-prop-template.svg`](public/asset-templates/isometric-prop-template.svg): a transparent 88 × 96 px object canvas with an 84 × 42 px ground-diamond guide centered at (44, 66). Keep the ground contact point aligned when making placeable props.
- [`ui-screen-template.svg`](public/asset-templates/ui-screen-template.svg): editable 1440 × 900 desktop and 390 × 844 mobile screen layouts for a UI overhaul. The mobile frame is a suggested redesign target; the game UI currently reflows and uses full-screen views rather than fixed mobile pixel dimensions.

Current sprite canvas dimensions from [`src/components/assets/IsometricSprites.jsx`](src/components/assets/IsometricSprites.jsx):

| Sprite | Canvas (px) |
| --- | ---: |
| Floor tile | 84 × 50 |
| Chair, table, woven basket, pet | 88 × 84 / 56 × 56 |
| Counter, pantry crate, microwave | 88 × 86 |
| Oven | 88 × 92 |
| Coffee machine | 88 × 90 |
| Refrigerator | 88 × 96 |
| Staff / customer | 64 × 74 / 56 × 64 |
| Staff portrait | 64 × 64 |
| Market keeper | 108 × 114 |
| Cooking pot / alchemy cauldron | 210 × 190 |
| Wall segment | 42 × 176 viewBox; 44 × 176 rendered element; face 42 × 168 |

Use the table as the exact export size when replacing a specific sprite. The shared prop template is a starting canvas; resize the Figma frame to the sprite's listed dimensions before export. Existing props are inline SVG, so adapt exported vectors into `IsoObjectSprite` to preserve its facing and cooking states. Floor and wall renderers also apply game-side states; retain those when replacing their artwork.

### UI layout references

The game shell fills the viewport. The desktop template uses a 16 px inset to map the existing HUD anchors and shows example overlay zones. For a first-pass redesign, keep content inside those anchors and duplicate the screen for each mode and overlay state.

Current overlay max widths are responsive constraints, not fixed export sizes: Customize 1120 px, Tasks 340 px, Mail 340 px, Appliance 512 px, Inventory 576 px, Index 768 px, Market 896 px, Staff 1024 px, and Settings / result dialogs 448 px. Most centered dialogs also use 16 px viewport padding; Market and Staff cap their height at 90 vh. The auth form is 448 px max width. Rework these as needed for the new design and test narrow screens rather than treating the desktop dimensions as universal.

The current floor renderer builds tiles from inline SVG in [`src/components/assets/IsometricSprites.jsx`](src/components/assets/IsometricSprites.jsx) and applies hover, selection, and placement indicators at runtime. For a standalone decorative image, the exported SVG or PNG can instead be used as an image asset.

## Checks

```sh
npm run lint
npm run build
```
