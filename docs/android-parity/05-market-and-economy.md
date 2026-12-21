# 05 — Woodland Market, Storage & Progression Economy

> **Reference Web Files**: `src/components/hud/MarketModal.jsx`, `src/context/GameContext.jsx` (`buyMarketItem`, `refreshMarket`, `instantRestockMarketSlot`, `unlockMarketSlot`, `getStorageCapacity`, `countStorageUsage`, `applyProgression`), `src/data/seedData.js`.

---

## 1. Woodland Market UI & 3-Tab Structure

Render inside `CozyModal(pattern: true, size: xl)` with header badges for **Pantry Storage (`used/total`, coral alert when full)** and **Gold (`CozyGoldPill`)**:

| Tab | Contents | Grid (Mobile Landscape) |
|---|---|---|
| **Daily Crates** (`topShelf`) | 6 rotating ingredient/seed crates showing `stock left` / `Sold out` + individual restock countdown (`Returns in m:ss`) | 3-column compact cards (`2` rows) |
| **Reserve Shelf** (`bottomShelf`) | Permanent bulk/rare crates (Mint bundles, Bulk Seeds, Runes, Grand Berry Crates) locked behind one-time Gold unlocks (`10,000G`–`18,000G+`) | 2-column dashed lock cards → solid cards once unlocked |
| **Customization Shop** (`themes`) | 7 Prestige Café Themes (`Pastel` Lv.3 through `Celestial` Lv.25) purchased with **Gold + Platinum Coins** | 3-column theme preview cards |

### 1.1 Exact Market Rules & Timers
- **Global Restock Timer**: Every **`90,000 ms` (`90s`)**, all `topShelf` slots refill to `maxStock` and clear `restockAt`.
- **Per-Slot Sold-Out Timer**: When a purchase drops `slot.stock` to `0`, set `slot.restockAt = now + (slot.restockSec ?? 25) * 1000`. On any simulation tick where `now >= slot.restockAt`, refill `stock = maxStock`.
- **Instant Restock (Single Slot)**: Costs **`20 Gold`** → immediately restores `stock = maxStock`, `restockAt = null`.
- **Full Market Refresh**: Costs **`50 Gold`** (`market.refreshCost`) → shuffles 6 random entries from `MARKET_TOP_CATALOG` into `topShelf`, refills all `bottomShelf` slots, and resets `nextGlobalRestockAt = now + 90_000`.
- **Storage Gating**: Before deducting Gold, check `hasStorageSpaceForRewards(inventory, grid, [reward])`. If full, play `error` SFX and show toast: *"Storage full (used/total)! Place storage or compost spoiled food."*

### 1.2 Theme Shop Pricing Table
| Theme ID | Unlock Level | Gold Cost | Platinum Cost |
|---|---|---|---|
| `pastel` | Lv. 3 | `400` | `4` |
| `oriental` | Lv. 5 | `700` | `7` |
| `japanese` | Lv. 8 | `1,100` | `10` |
| `medieval` | Lv. 12 | `1,600` | `14` |
| `fantasy` | Lv. 16 | `2,200` | `18` |
| `whimsical` | Lv. 20 | `3,000` | `24` |
| `celestial` | Lv. 25 | `4,200` | `32` |

---

## 2. Capacity-Based Storage & Perishable Spoilage

### 2.1 Storage Capacities (`getStorageCapacity`)
Total pantry capacity is computed dynamically from placed storage furniture in the 12×12 café grid:
- `fridge`: sum of placed Refrigerators (`0%` spoilage for cold items).
- `basket`: sum of placed Woven Baskets (dry storage).
- `pantry`: sum of placed Pantry Crates (dry storage).
- `total = fridge + basket + pantry`; `totalUsed = fridgeUsed + basketUsed + pantryUsed + satchelUsed` (includes both fresh and spoiled items!).

### 2.2 Perishable Spoilage Tick
- Any ingredient with `qty > 0 && requiresCold && storage != 'fridge'` tracks `expiresAt = addedAt + SPOIL_DURATION_MS`.
- Each simulation tick (`1500ms`):
  - `freshness = clamp(round((expiresAt - now) / SPOIL_DURATION_MS * 100), 0, 100)`.
  - If `now >= expiresAt`: move full `qty` into `inventory.spoiled` as `{ id: 'spoiled_<itemId>_<now>', originalId: item.id, name: 'Spoiled <name>', qty, storage }`, and zero out the fresh stack.
  - Spoiled items still occupy storage slots until **composted** in the Garden Compost Bin (`+35 pts` each) or discarded!

---

## 3. Player Progression, Milestones & Platinum Economy

Implemented in `applyProgression(player, addedGold, addedXp, addedRep)`:
- **Level-Up Curve**: While `xp >= xpToNext`: `xp -= xpToNext`, `level += 1`, `xpToNext = round(xpToNext * 1.35)`.
- **Platinum Coins per Level-Up**:
  - Levels `5, 10, 15, 20`: **`+10 Platinum`**
  - All other levels: **`+5 Platinum`**
  - **First Discovery Bonus** (`applyDiscoveryProgression`): **`+2 Platinum`** per newly discovered recipe or rune.
- **Level Milestones** (`[5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]`):
  - Awards `milestone * 100` Gold automatically on crossing and queues `levelUpNotice` celebration modal.
