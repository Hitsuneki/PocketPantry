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

## 3. Exact Order-Driven Dine-In State Machine

Every customer advances **1 orthogonal BFS tile per `1500ms` tick** (no teleporting) and coordinates with Staff through the central `orderTickets[]` queue.

| Phase | Movement & Behavior | Transition / Edge Cases |
|---|---|---|
| **1. `entering`** | `findNextBfsStep(grid, row, col, seatRow, seatCol, allowOccupiedTarget: true)` | • Claims an unoccupied valid chair whose paired table is **clean** (`!table.isDirty`).<br>• If `!cafeOpen` → immediately switch to `leaving` (`customerOut`).<br>• On **first tile step** (`!entryStainSpawned`), attempts `spawnCustomerStain(prevRow, prevCol, variant: 0)` (skipped if tile already stained).<br>• On arriving at chair → selects a specific unlocked recipe for the current venue, creates an `OrderTicket(status: 'waiting_to_order')`, enters **`waiting_to_order`**. |
| **2. `waiting_to_order`** | Stationary on chair (`isSeated = true`) | • Displays overhead recipe/order bubble (`Waiting to order…`).<br>• Waits for a **Waiter** to claim the ticket, walk to the table (`taking_order`), and log it at the Counter pass (`passing_order` → `open_for_chef`).<br>• Once Waiter takes the order → enters **`waiting_for_food`**. If `!cafeOpen` → cancel ticket & switch to `leaving`. |
| **3. `waiting_for_food`** | Stationary on chair (`isSeated = true`) | • **Chef** claims ticket → cooks at required workstation (deducting ingredients & dirtying workstation) → places dish at Counter (`order_ready`).<br>• **Waiter** picks up ready dish → walks back to table → serves (`serving`).<br>• On delivery → enters **`eating`** (`eatState`). |
| **4. `eating` (`eatState`)** | Stationary on chair (`isSeated = true`) | • Eats for `eatDuration = round(random(minEatMs, maxEatMs) * spatial.speedMultiplier)` (`7000–16000ms` base; `0.9×` one-way flow / `1.2×` bottleneck).<br>• **Upon finishing**:<br>&nbsp;&nbsp;1. **Marks table dirty** (`table.isDirty = true` — blocks new guests from seating here until wiped by Maid/Waiter/player).<br>&nbsp;&nbsp;2. Rolls floor stain (`random() < 0.38 * spatial.stainChanceFactor`, strictly 1 stain per tile, cap 5).<br>&nbsp;&nbsp;3. Vacates seat and claims an unclaimed counter **customer-facing (front)** tile (`facing`) → **`queuing_counter`**. |
| **5. `queuing_counter`** | `findNextBfsStep(grid, row, col, targetRow, targetCol)` (strict walkable) | • Retains already-claimed counter front tile (`keptSpot`) to prevent jitter; if all counters are claimed, waits in place.<br>• If `counterCount == 0`, enters `awaiting_checkout` with warning `"No Counter!"`.<br>• On arriving at counter front tile → **`awaiting_checkout`**. |
| **6. `awaiting_checkout`** | Stationary at counter front (`facing`) tile | • **Directional Counter Check**: Checks `isCashierPresent` on the exact **opposing side** (`OPPOSITE_FACING[counter.facing]`, dynamically rotated for N/E/S/W).<br>• If `isCashierPresent`: Cashier runs `3` checkout ticks (`4` if overworked) → awards Gold/XP/Rep → **`leaving`** (`customerOut`).<br>• If no Cashier present: Customer waits with bouncing **`🪙 Collect!`** pill so player can tap for immediate manual checkout OR wait for Cashier to arrive. |
| **7. `leaving` (`customerOut`)** | `findNextBfsStep(grid, row, col, exitPos.row, exitPos.col, allowOccupiedTarget: true)` | • Despawns immediately upon reaching `(exitPos.row, exitPos.col)` (or immediately if `exitPos == null`). |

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
