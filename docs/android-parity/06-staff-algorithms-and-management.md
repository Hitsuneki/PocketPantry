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

## 4. Order-Driven Ticket Queue (`orderTickets[]`) & Staff Micro-AI

Service runs as a coordinated ticket pipeline using a central **`orderTickets[]`** queue so **no two staffers ever duplicate the same job**. All 4 roles move **1 BFS tile per `1500ms` tick** (half speed when Overworked: move only on even ticks).

### 4.1 Central `OrderTicket` Schema
```dart
class OrderTicket {
  final String id;
  final String customerId;
  final int seatRow, seatCol, tableRow, tableCol;
  final String recipeId;
  final String requiredStation; // 'bake' | 'cook' | 'cauldron' | 'rune'
  // Lifecycle:
  // waiting_to_order -> taking_order -> passing_order -> open_for_chef
  // -> cooking -> order_ready -> delivering -> served
  String status;
  String? claimedByWaiterId;
  String? claimedByChefId;
  int? counterRow, counterCol;
  int? cookCompletesAt;
}
```
- **Claim Lock Rule**: Before walking to a ticket, a staffer sets `claimedByWaiterId` / `claimedByChefId` (cleared if the staffer goes on `Resting` or the customer leaves).

### 4.2 Waiter Micro-AI (Order Pickup · Delivery · Maintenance)
- **Tray Capacity**: `slots = min(6, 2 + floor((lv-1)/4))`, `perSlot = min(8, 2 + floor((lv-1)/3))`; halved if Overworked.
1. **Finish Active Ticket (`passing_order` / `delivering`)**:
   - If `passing_order`: BFS to nearest counter **North** (front/pass) tile → log ticket for Chef (`status = 'open_for_chef'`, release `claimedByWaiterId`).
   - If `delivering`: BFS to closest open tile adjacent to the ticket's connected table group (`getConnectedTableDeliverySpots`) → serve dish (`status = 'served'`), transition Customer to **`eating`**, award tip (`Serving`).
2. **Pick Up Ready Dish (`order_ready`)**: Claim unclaimed `order_ready` ticket → BFS to its counter **North** tile → pick up dish (`status = 'delivering'`) → walk to Customer table.
3. **Take Seated Customer Order (`waiting_to_order`)**: Claim unclaimed `waiting_to_order` ticket → BFS to Customer's connected table delivery spot → collect order (`status = 'taking_order'` for 1 tick → `passing_order`) → walk to Counter pass.
4. **Maintenance Fallback (When No Active Tickets)**:
   - Wipe nearest **dirty table** (`table.isDirty == true`, 1 tick → clean) OR scrub nearest **dirty workstation** (`cleanliness < 50%`, 2 ticks → `100%`) + earn tip.
5. **Idle**: Patrol when Café open (`Working`), `Idle` when closed.

### 4.3 Chef Micro-AI (Counter Ticket → Workstation → Counter Pass)
- **Strict Stationing Rule**: Chef **must stay stationed next to an appliance** (`getApplianceStandTile`: front tile preferred, else nearest open adjacent side) whenever not carrying a ready dish to the counter.
1. **Carrying Finished Dish (`carryTicketId != null`)**: BFS to a counter **South** (back) tile (`Delivering Food`) → place dish on pass, set ticket `status = 'order_ready'` (`counterRow/Col` set), clear carry, add tip (`Stocking Counter`), then return to workstation.
2. **Active Cooking (`cooking`)**: Remain stationed on the workstation's stand tile until `now >= ticket.cookCompletesAt` (duration scaled by workstation `cleanliness` tier!). On finish: increment workstation dirtiness (`cleanliness = max(0, cleanliness - 8)`), load dish into carry (`Collecting Food`).
3. **Claim Next Open Ticket (`open_for_chef`)**:
   - Claim oldest unclaimed `open_for_chef` ticket whose required workstation exists, has `cleanliness > 0%` (not locked), and player inventory has required ingredients.
   - BFS to that workstation's stand tile → deduct ingredients from `PlayerInventory` → set `status = 'cooking'` and `cookCompletesAt = now + cookDurationMs * dirtinessPenaltyMult`.
   - *(If `cleanliness == 0%`, workstation is locked and displays a coral `Scrub Required!` alert until player or staff scrubs it.)*
4. **Idle**: Remain stationed at an unclaimed home appliance's stand tile (`Prepping` / `Idle`).

### 4.4 Cashier Micro-AI (Directional Counter Opposing Side)
- **Strict Directional Counter Rule**: For a counter at `(r, c)` with `facing`:
  - **Customer Front Side**: `getAdjacentTile(r, c, facing)`
  - **Cashier Opposing Side**: `getAdjacentTile(r, c, OPPOSITE_FACING[facing])` *(rotates dynamically for N / E / S / W)*.
1. **Stationed on Opposing Tile (`isCashierPresent == true`) opposite a `awaiting_checkout` customer**:
   - Run **`3` checkout ticks** (`4` if Overworked, status `Processing`).
   - On completion: award Gold / XP / Rep (with Combo, Variety, Harmony, Pet, Whim, Pollinator bonuses), add tip, transition Customer to **`leaving`** (`customerOut`).
2. **Else**: Claim an unclaimed `awaiting_checkout` customer's counter opposing tile → BFS there (`Walking to Counter`) → begin checkout.

### 4.5 Maid Micro-AI (Floor Stains · Dirty Tables · Dirty Workstations)
1. **Floor Stains**: Claim nearest unclaimed walkable stain → BFS to stain → sweep for **`3` ticks** (`Sweeping`) → remove stain, award `cleanGold`, `5 XP`, `max(1, round(cleanRep * petRepMult))`, add tip.
2. **Dirty Tables / Dirty Workstations (`< 50%`)**: If no floor stains, BFS to nearest dirty table (1 tick wipe) or dirty workstation stand tile (2 ticks scrub → `100%`) + earn tip.
3. **Idle**: Patrol open tiles when Café open (`Patrolling`), else `Idle`.
