# 09 — Customer Algorithm & Behavior Specification

> **Reference Web Files**: `src/context/GameContext.jsx` (lines 51, 847–1040, 1483–1508, 2014–2250, 4131–4217), `src/components/cafe/CafeViewport.jsx` (lines 1376–1560), `src/data/seedData.js` (`CUSTOMER_CRITTERS`).

---

## 1. Customer Roster & Priority Spawn Order

- **Priority First 3 Guests** (`PRIORITY_CUSTOMER_ORDER`, tracked via `customerSpawnSeq`):
  1. `fox` — **Still In Love** (`mobile_assets/characters/customers/still_in_love.png`)
  2. `doe` — **Admire Vega** (`mobile_assets/characters/customers/admire_vega.png`)
  3. `oguri_cap` — **Oguri Cap** (`mobile_assets/characters/customers/oguri_cap.png`)
- **Subsequent Guests (`customerSpawnSeq >= 3`)**: Random pick from `CUSTOMER_CRITTERS` (`squirrel` / Haru Urara, `owl` / Oguri Cap, `hedgehog` / Admire Vega, `fox` / Still In Love, `doe` / Admire Vega, `oguri_cap` / Oguri Cap).

---

## 2. Spawning Algorithm (Per `1500ms` Tick)

Spawning runs **only when** `cafeOpen == true && entrancePos != null && exitPos != null`:
1. `validChairs = findAllValidChairs(grid)` (chairs facing an orthogonally adjacent `table`).
2. `maxGuests = min(validChairs.length, 6)`.
3. If `customers.length < maxGuests`:
   - `spawnChance = min(0.65, 0.22 + validChairs.length * 0.06 + player.reputation * 0.003)`
   - On `random() < spawnChance`: filter `freeChairs` (no customer currently targeting `(row, col)`), pick one at random, increment `customerSpawnSeq`, and spawn at `(entrancePos.row, entrancePos.col)` in state **`entering`**.

---

## 3. Exact 6-Phase State Machine & Pathfinding Rules

Every customer advances **1 orthogonal BFS tile per `1500ms` tick** (no teleporting).

| Phase | Movement & Target | Transition / Edge Cases |
|---|---|---|
| **1. `entering`** | `findNextBfsStep(grid, row, col, seatRow, seatCol, allowOccupiedTarget: true)` | • If `!cafeOpen` → immediately switch to `leaving` (`"Closed — see you soon!"`).<br>• If target chair becomes invalid → despawn guest.<br>• On **first tile step** (`!entryStainSpawned`), call `spawnCustomerStain(prevRow, prevCol, variant: 0)`.<br>• On reaching `(seatRow, seatCol)` → **`seated`** (`seatedAt = now`). |
| **2. `seated`** | Stationary on chair (`isSeated = true`) | • If `!cafeOpen` → switch to `leaving`.<br>• If chair becomes invalid → despawn.<br>• Waits until a **Waiter** reaches any open tile adjacent to the guest's connected table group (or manual Serve) and runs `processCustomerPurchaseInState`.<br>• If no discovered dishes are available → sets thought `"Browsing..."`. |
| **3. `eating`** | Stationary on chair (`isSeated = true`) | • `eatDuration = round(eatingDurationMs * spatial.speedMultiplier)`, where `eatingDurationMs = 7000 + randomInt(0..9000)` (`7–16s`) and `speedMultiplier = 0.9` (distinct Entrance/Exit) or `1.2` (same tile bottleneck).<br>• When `now - eatingAt >= eatDuration`:<br>&nbsp;&nbsp;1. Roll post-meal crumb stain: `random() < 0.38 * spatial.stainChanceFactor` at `(min(11, seatRow + 1), seatCol)`.<br>&nbsp;&nbsp;2. Claim a free counter **North** tile via `findCounterQueueTile`.<br>&nbsp;&nbsp;3. Transition → **`queuing_counter`**. |
| **4. `queuing_counter`** | `findNextBfsStep(grid, row, col, targetRow, targetCol)` (strict walkable) | • **0 Counters**: Immediately enter `paying` with warning `"No Counter! Place a Counter to collect payment"`.<br>• **Counter Retention (`keptSpot`)**: Keeps already-claimed `(targetRow, targetCol)` if still a valid unclaimed counter North tile (prevents guests jittering between counters); otherwise calls `findCounterQueueTile` to pick a random unclaimed counter North tile.<br>• If all counter North tiles are currently claimed by other `queuing_counter` / `paying` guests → wait in place (`targetRow = null`) until a spot frees up.<br>• On arriving at `counterSpot` → **`paying`** (`payingAt = now`). |
| **5. `paying`** | Stationary at counter North tile | • Waits for **Cashier** (standing on opposite counter South tile, `3` ticks or `4` if overworked) OR **player tap** (`checkoutCustomer`).<br>• Manual tap cancels any in-progress Cashier `checkoutJob` for that guest and resets Cashier to `Ready`.<br>• On checkout → **`leaving`** (`thought: "Bye-bye!"`), or despawns immediately if `exitPos == null`. |
| **6. `leaving`** | `findNextBfsStep(grid, row, col, exitPos.row, exitPos.col, allowOccupiedTarget: true)` | • Despawns immediately upon reaching `(exitPos.row, exitPos.col)` (or if `exitPos == null`). |

---

## 4. Ordering & Purchase Behavior (`processCustomerPurchaseInState`)

When a Waiter serves a `seated` guest using `availableStock` (only **discovered** recipes with `qty > 0`):
1. Partition stock into `foodDishes` (`patisserie` or `hearthcraft`) and `brewDishes` (`cauldron_brews` or `coffee_machine`).
2. **Combo Order (`75%` chance when both food & brew exist)**:
   - Picks 1 random food + 1 random brew (`1` unit each, `unitsBought = 2`).
   - `comboBonusGold = max(1, round((foodPrice + brewPrice) * 0.20))`.
   - `isCombo = true`, thought: `"Combo +20% (+XG): <Food> & <Brew>"`.
3. **Standard Order (fallback)**:
   - Picks 1 random dish, `quantity = min(stockQty, randomInt(1..2))`.
   - `isCombo = false`, thought: `"×N <Dish> · Pg ea"`.
4. Deducts purchased quantities from Waiter's tray (or `cafeStock`), transitions guest to **`eating`**.

---

## 5. On-Screen Bubbles & Tap Interactions

| Guest State | Overhead Floating Indicator | Tap Behavior |
|---|---|---|
| `seated` | Cream pill: `Browsing…` (or current thought) | Opens `CritterDialogueBox` with character-specific cozy banter & dish portrait |
| `eating` | Bouncing `sageSoft` pill with heart icon + ordered dish/combo text | Opens `CritterDialogueBox` |
| `paying` (Cashier active) | `skySoft` pill: `Processing… 2/3` (non-clickable) | Tap guest to chat |
| `paying` (No Cashier / idle) | Bouncing **`honey` button**: `🪙 Collect!` (or red `No Counter!` disabled) | Tapping `Collect!` runs `checkoutCustomer(guest.id)` → awards Gold/Rep/XP + floating `+Gold` popup + `collection` SFX |

> **Important**: All customers are hidden while `customizeOpen == true` so they never interfere with tile placement, and closing the Café (`cafeOpen = false`) gracefully lets `eating` / `paying` guests finish while immediately sending `entering` and `seated` guests to `leaving`.
