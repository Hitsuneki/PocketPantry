# 07 — Customer Lifecycle, Tile Stains & Garden Tile Math

> **Reference Web Files**: `src/utils/seatingValidator.js`, `src/context/GameContext.jsx` (lines 106–315, 847–1040, 2010–2250, 4219–4260, 4547–4610, 5489–5795).

---

## 1. Strict Chair-to-Table Seating & Connected Tables

- **Isometric Facing Deltas (`FACING_DELTAS`)**:
  - `N`: `(dRow: 0, dCol: -1)` (top-left)
  - `W`: `(dRow: -1, dCol: 0)` (top-right)
  - `E`: `(dRow: +1, dCol: 0)` (bottom-left)
  - `S`: `(dRow: 0, dCol: +1)` (bottom-right)
- **`isChairValid(grid, row, col)`**: A chair is an **Active Seat** iff its facing adjacent tile is inside `0..11` AND contains `objectType == 'table'`. Invalid chairs never seat guests.
- **Connected Table Groups (`getConnectedTableGroup`)**: Orthogonally adjacent `table` tiles flood-fill into a single logical table group so Waiters can deliver food from *any* open side of the merged table.

---

## 2. Customer 6-Phase Lifecycle & Spawning

### 2.1 Spawning (Only when `cafeOpen && entrancePos != null && exitPos != null`)
- `maxGuests = min(validChairs.length, 6)`
- Per simulation tick (`1500ms`), if `customers.length < maxGuests`:
  - `spawnChance = min(0.65, 0.22 + validChairs.length * 0.06 + player.reputation * 0.003)`
  - Pick a random unoccupied valid chair, spawn critter at `entrancePos` in state `entering`.

### 2.2 The 6 Phases
| Phase | Behavior & Transition |
|---|---|
| **1. `entering`** | Walks 1 BFS tile/tick toward `(seatRow, seatCol)` (`allowOccupiedTarget: true`). On first step off entrance tile, spawns **Entry Footprint Stain** (`variant 0`). Arriving at chair → `seated`. If Café closes → `leaving`. |
| **2. `seated`** | Waits for a **Waiter** (or manual Serve) to deliver food. If no discovered dishes are stocked, thought shows `"Browsing..."`. Once served (`processCustomerPurchaseInState`) → `eating`. |
| **3. `eating`** | Eats for `eatDuration = round(baseMs * spatial.speedMultiplier)`, where `baseMs = 7000..16000 ms` (random). When done: rolls **Post-Meal Crumb Stain**, claims a free counter **North** tile (`findCounterQueueTile`) → `queuing_counter`. |
| **4. `queuing_counter`** | Walks 1 BFS tile/tick toward claimed counter North tile. On arrival → `paying` (`payingAt = now`). If `counterCount == 0`, enters `paying` with warning *"No Counter! Place a Counter to collect payment"*. |
| **5. `paying`** | Waits at counter North tile for **Cashier** (3–4 ticks) or **player tap** (`checkoutCustomer`) to collect payment. On payment → `leaving`. |
| **6. `leaving`** | Walks 1 BFS tile/tick toward `exitPos`. Despawns upon reaching `exitPos`. |

---

## 3. Combo, Repetition Decay, Harmony, Pet & Chef's Whim Math

1. **Food + Brew Combo (`processCustomerPurchaseInState`)**:
   - Whenever both a food dish (`patisserie` / `hearthcraft`) AND a brew (`cauldron_brews` / `coffee_machine`) are stocked, **`75%` chance** to order 1 of each as a **Combo**.
   - `comboBonusGold = max(1, round((foodPrice + brewPrice) * 0.20))` (**+20% Gold**).
   - Otherwise orders `1–2` units of a single random stocked discovered dish.
2. **Menu Variety / Repetition Decay (`getMenuVarietyRep`)**:
   - Tracks the last `20` sold `recipeId`s (`recentCafeSales`).
   - For each recipe in the purchase: `mult = max(0.25, 1.0 - repeatsInLast20 * 0.15)`.
   - Purchase variety multiplier = average of its recipe multipliers (`0.25×` floor to `1.0×` fresh).
3. **Café Spatial Bonuses (`getCafeSpatialBonuses`)**:
   - **One-Way Flow**: Distinct `entrancePos != exitPos` → `speedMultiplier = 0.9` (**10% faster eating**). Same tile bottleneck → `1.2` (**20% slower**).
   - **Welcome Mat**: Any `decor` or checkered/mosaic/flagstone/terracotta tile at or orthogonally adjacent to `entrancePos` → `stainChanceFactor = 0.7` (**-30% floor stains**).
   - **Theme Harmony Aura**: Counts theme IDs across all 24 wall segments (`weight 1`), 144 floor tiles (`weight 1`), and placed tables/chairs (`weight 3` each). If top theme share `>= 60%` → **`+15% Reputation`** (`harmonyMult = 1.15`).
4. **Daily Chef's Whim Trio (`trackChefsWhimSale`)**:
   - Deterministic daily pick of 1 Patisserie + 1 Hearthcraft + 1 Cauldron Brew seeded by `YYYY-MM-DD`. Serving all 3 in one day awards **`+25 Reputation`** (`trioBonusRep`).
5. **Final Checkout Formulas**:
   - `earnedGold = round(purchase.gold * (1 + (petGoldPct + cashierGoldBonusPct) / 100))`
   - `earnedRep = round(purchase.rep * varietyMult * petRepMult * harmonyMult) + trioBonusRep + ecoStatus.farmFreshRepBonus`
   - `earnedXp = round(purchase.xp * (1 + petXpPct / 100))`

---

## 4. Tile Stain Mechanics (Event-Driven, 1 Stain Per Tile Max)

- **Hard Cap & No Stacking**:
  - Maximum **`5`** active stains (`sparkles`) on the café floor at once.
  - **Strictly 1 stain (1 variant/type) per tile**: Stains **never** stack on top of each other. If `(row, col)` already has a stain OR contains an object, `spawnCustomerStain` immediately returns `false` (no random stacking, no overwriting).
  - Opening the café **never** spawns ambient stains.
- **Trigger 1 — Entry Footprint**: When a customer takes their first step from `entrancePos` (`!cust.entryStainSpawned`), attempts to spawn `stain_0.png` (`stainVariant = 0`) on their tile (skipped if a stain is already there).
- **Trigger 2 — Post-Meal Crumbs**: When a customer finishes `eating`, rolls `random() < 0.38 * stainChanceFactor` (`0.266` with Welcome Mat). If true, attempts to spawn 1 random `stain_0..3.png` at `(min(11, seatRow + 1), seatCol)` (skipped if occupied or already stained).
- **Cleaning**:
  - **Manual Tap (`cleanSparkle`)**: Removes stain immediately → **`+10 Gold`**, **`+3 Reputation`**, `clean-sweep` SFX.
  - **Maid Auto-Clean**: Walks to stain via BFS, sweeps for `3` ticks (`4.5s`), awards `maidStats.cleanGold`, `5 XP`, `round(maidStats.cleanRep * petRepMult)`.

---

## 5. Garden Tile Mechanics & Offline Decay Math

### 5.1 Exact Action Table (`performGardenSweep`, max 9 tiles per sweep)
| Action | Valid On | Drops / Formulas | Next `soilState` |
|---|---|---|---|
| `mow` | `grassland` | `1–2` `grass_clippings` + **`15%` chance** for `1` starter seed (`seed_honeyberry`, `seed_wheat`, or `seed_mint`) | `pebbly_soil` (`untendedSince = now`) |
| `clear_pebbles` | `pebbly_soil` | `1–2` `mossy_pebble` | `raw_soil` (`untendedSince = now`) |
| `till` | `raw_soil` | None (`till-land` SFX) | `tilled_soil` (`untendedSince = now`) |
| `plant` | `tilled_soil` | Consumes `1` seed. If inside **3×3 active Rune Totem aura**: `growSec = max(10, round(baseGrow * 0.85))` and `isWatered = true`! Else `growSec = max(10, baseGrow)`. | `planted` (`untendedSince = null`) |
| `water` | `planted` (`!isWatered`) | Reduces **remaining** grow time by **25%**: `harvestAt = now + floor((harvestAt - now) * 0.75)` | `planted` (`isWatered = true`) |
| `fertilize` | `planted` (`!fertilizerType`) | Only allowed while **`elapsedPct <= 0.85`**. Consumes `1` `rich_loam_fertilizer` or `star_dust_fertilizer`. | `planted` (`fertilizerType` set) |
| `harvest` | `planted` (`now >= harvestAt`) | Base `qty = 2..4` (random). `rich_loam`: `ceil(qty * 1.5)`. `star_dust`: `qty * 2`. Verdant Rune drop: **`20%`** base (`35%` with `star_dust`). Awards **`+8 XP, +2 Rep`**. | **`raw_soil`** (`untendedSince = now`) |

### 5.2 Untended Overgrowth Decay (`syncLocalGardenOvergrowth`)
Runs every `15s` and on offline resume using UTC epoch timestamps:
- `tilled_soil` → `raw_soil` (`10 min` = `600,000 ms`)
- `raw_soil` → `pebbly_soil` (`20 min` = `1,200,000 ms`)
- `pebbly_soil` → `grassland` (`30 min` = `1,800,000 ms`, assigns random `grassVariant 0..3`)
- Loops up to 3 transitions so long offline sessions decay accurately in one pass.

### 5.3 Compost Bin, Wild Thicket & Pollinator Ecosystem
- **Compost Bin (`craftCompost`)**:
  - Points added: `spoiledQty * 35 + grassClippingsUsed * 20`.
  - Every **`100 pts`** converts into **`+1 Rich Loam Fertilizer`** (remainder points kept).
- **Wild Thicket (`forageWildThicket`)**:
  - Always grants `1` wild seed pouch from 10 woodland crops + `1–2` wild crops (if storage has room) + **`20%` chance** for `1` `rune_verdant`.
- **Pollinator Ecosystem (`getGardenEcosystemStatus`)**:
  - Active when `grasslandCount >= 15` **OR** `>= 1` ripe `Blossom & Nectar Flora` crop is on the field.
  - Effects: Every **`60,000 ms`**, automatically waters 1 unwatered growing crop (`-25%` remaining time) AND grants **`+1★ Farm-Fresh Reputation`** on every Café customer checkout!
