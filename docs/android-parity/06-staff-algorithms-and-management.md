# 06 — Staff Management, Stamina, Overwork & Role AI Algorithms

> **Reference Web Files**: `src/utils/staffMechanics.js`, `src/utils/staffCarry.js`, `src/context/GameContext.jsx` (lines 1115–1535, 1856–1971, 2251–2950), `src/components/hud/StaffModal.jsx`.

---

## 1. Shift Slots, Hiring & Upgrades

- **5 Shift Slots**: `maid`, `cashier`, `waiter`, `chef`, plus `bonus` (initially locked; unlockable for **`450 Gold`** to run a second staffer of any hired role simultaneously).
- **Upgrade Cost Formula**:
  - Unhired: `member.hireCost`
  - Hired: `member.upgradeBaseCost + (member.level - 1) * 75`
- **Staff XP**: Every completed task grants `+12` staff XP (`applyStaffXpAndLevel`).

---

## 2. Stamina, Overwork, Rest & Tips Formulas

All café simulation runs on a **`SIM_TICK_MS = 1500ms`** heartbeat:

| Constant / Formula | Exact Value / Equation |
|---|---|
| `OVERWORK_THRESHOLD_MS` | `600,000 ms` (10 min base) |
| `getOverworkThresholdMs(m)` | `round(600_000 * (1 + (level - 1) * 0.01))` |
| `OVERWORK_STAMINA_RATIO` | `0.15` (15% of `maxStamina`) |
| `OVERWORK_STAT_MULTIPLIER` | `0.5` (**50% penalty** to all stats & carry limits while Overworked) |
| **Passive Stamina Drain** (per tick while Café Open & on shift) | `(maxStamina * 1500) / getOverworkThresholdMs(m)` |
| **Active Task Stamina Drain** | `-2.0` stamina per completed task (`addStaffTips`) |
| **Overworked Trigger** | `workedMs >= thresholdMs || stamina <= round(maxStamina * 0.15)` |
| **Overworked Movement Penalty** | `canStaffMoveThisTick = !overworked || (simTick % 2 == 0)` (half walking speed!) |
| **Send to Rest Duration** | `max(15_000, ceil((maxStamina - stamina) * 450))` ms (smoothly interpolates stamina to 100%, clears `overworked` & `workedMs = 0` on completion) |
| **Instant Recover Stamina Cost** | `0` if full & not resting/overworked; else `max(25, round(missing * 0.45 + (level - 1) * 5 + (overworked ? 15 : 0)))` Gold |
| **Tip Jar Cap** (`getStaffTipsCap`) | `baseTipsCap (default 500) + (level - 1) * 100` |
| **Tip Incentive per Task** | `raw = (1 + floor((level - 1) / 5)) + (roleEdge ? 1 : 0) + (isCombo ? 1 : 0)`; halved (`max(1, floor(raw * 0.5))`) if overworked |

### Effective Role Stats (`getStaffEffectiveStats`, all multiplied by `0.5` if Overworked)
- `cookBonusPct`: `min(30, baseCook + (level - 1) * 0.5)`
- `goldBonusPct`: `baseGold (12) + (level - 1) * 6`
- `speedBonusPct`: `min(50, baseSpeed (15) + (level - 1) * 5)`
- `cleanGold`: `baseCleanGold (12) + (level - 1) * 3`
- `cleanRep`: `baseCleanRep (2) + (level - 1)`

---

## 3. Tile-by-Tile BFS Pathfinding (Zero Teleporting!)

All 4 staff roles and all customers navigate the 12×12 isometric grid using **4-directional orthogonal BFS** (`findNextBfsStep` / `findNextBfsStepToAnyTarget`):
- A tile `(r, c)` is walkable iff `0 <= r, c < 12` and `grid[r][c].objectType == null`.
- Each tick moves an entity **at most 1 tile** along the shortest BFS path (or 0 tiles if overworked on an odd tick).
- **Counter Sides**:
  - **South Service Tile** (`getCounterSouthTile`): Staff side (where **Chef** deposits food and **Cashier** stands to process checkout).
  - **North Service Tile** (`getCounterNorthTile`): Guest / Waiter pickup side (where **Customers** queue to pay and **Waiters** pick up plated food).

---

## 4. Concise 4-Role AI State Machines

All 4 roles move **1 BFS tile per `1500ms` tick** (half speed when Overworked: move only on even ticks).

### 4.1 Maid (Stains → Patrol)
1. **On claimed stain**: Sweep for **`3` ticks** (`Sweeping`) → remove stain, award `cleanGold`, `5 XP`, `max(1, round(cleanRep * petRepMult))`, add tip, spawn popup.
2. **Else**: Claim nearest unclaimed walkable stain → BFS 1 step (`Walking`).
3. **No stains**: Patrol open tiles when Café open (`Patrolling`), else `Idle`.

### 4.2 Chef (Must Work Next to Appliances → Counter South)
- **Strict Stationing Rule**: Chef **must stay stationed next to an appliance** (`getApplianceStandTile`: front tile preferred, else nearest open adjacent side) whenever not carrying a ready batch—never roaming the dining floor.
1. **Carrying ready batch (`carrySlots` non-empty)**: BFS to a counter **South** service tile (`Delivering Food`) → deposit via `addCounterFood`, clear tray, add tip (`Stocking Counter`), then immediately return to an appliance.
2. **Appliance has ready slot (`now >= completesAt`)**: BFS to that appliance's stand tile → pick up batch (`batchYield`) into `carrySlots` (`Collecting Food`) and target a counter South tile.
3. **Idle / Cooking**: BFS to an unclaimed cooking (or any) appliance's stand tile and **remain stationed right next to it** (`Cooking` / `Prepping`; `Idle` if Café closed).

### 4.3 Waiter (Counter North → Connected Table Delivery)
- **Tray Capacity**: `slots = min(6, 2 + floor((lv-1)/4))` (strictly 1 recipe/slot), `perSlot = min(8, 2 + floor((lv-1)/3))`; halved if Overworked.
1. **Carrying food + unclaimed `seated` guest exists**: BFS to the closest open tile adjacent to **any table in the guest's connected table group** (`getConnectedTableDeliverySpots`) → deliver & trigger `processCustomerPurchaseInState`, deduct tray, add tip (`Serving`).
2. **Else loadable counter exists**: BFS to nearest counter **North** tile (`Walking to Counter`) → load food up to tray limits (`Collecting Food`).
3. **Else**: Patrol when open (`Working`), `Idle` when closed.

### 4.4 Cashier (Strict Counter South → Multi-Tick Checkout)
- **Strict Stationing Rule**: Must stand on the counter's **South** tile directly opposite a `paying` guest on that counter's **North** tile before `Processing`.
1. **Stationed opposite claimed `paying` guest**: Process for **`3` ticks** (`4` if Overworked) → run checkout (Gold/Rep/XP + Combo/Variety/Harmony/Pet/Whim/Pollinator), transition guest to `leaving`, add tip (`Checking Out`).
2. **Else**: Claim an unclaimed `paying` guest's counter South tile → BFS there (`Walking to Counter`) → start `checkoutJob`.
