import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APPLIANCE_TYPES,
  FACING_ORDER,
  GRID_SIZE,
  PLACEABLE_CATALOG,
  createApplianceState,
  createInitialGameState,
  getApplianceUpgradeCost,
  getStaffUpgradeCost,
} from '../data/seedData';
import { evaluateCafeSeating } from '../utils/seatingValidator';
import { playSfx } from '../utils/soundFx';
import { GameContext } from './useGame';

const STORAGE_KEY = 'pocket_pantry_milestone1_v1';

function applyProgression(player, addedGold, addedXp, addedRep) {
  let nextLevel = player.level;
  let nextXp = player.xp + addedXp;
  let nextXpToNext = player.xpToNext;

  while (nextXp >= nextXpToNext) {
    nextXp -= nextXpToNext;
    nextLevel += 1;
    nextXpToNext = Math.round(nextXpToNext * 1.35);
  }

  return {
    ...player,
    level: nextLevel,
    xp: nextXp,
    xpToNext: nextXpToNext,
    gold: Math.max(0, player.gold + addedGold),
    reputation: Math.max(0, player.reputation + addedRep),
  };
}

function loadSavedState() {
  if (typeof window === 'undefined') return createInitialGameState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== GRID_SIZE) {
      return createInitialGameState();
    }
    return {
      ...createInitialGameState(),
      ...parsed,
    };
  } catch {
    return createInitialGameState();
  }
}

export function GameProvider({ children }) {
  const [state, setState] = useState(loadSavedState);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState(null);
  const [lastPlacedKey, setLastPlacedKey] = useState(null);

  const pushToast = useCallback((message, tone = 'amber') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  // 1-second live tick for cooking countdowns
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Periodic sparkle spawning + Maid auto-clean loop
  useEffect(() => {
    const spawnInterval = setInterval(() => {
      setState((prev) => {
        if (prev.sparkles.length >= 4) return prev;
        const openTiles = [];
        for (let r = 1; r < GRID_SIZE; r++) {
          for (let c = 1; c < GRID_SIZE; c++) {
            const hasObj = prev.grid[r][c].objectType !== null;
            const hasSparkle = prev.sparkles.some((s) => s.row === r && s.col === c);
            if (!hasObj && !hasSparkle) {
              openTiles.push({ row: r, col: c });
            }
          }
        }
        if (openTiles.length === 0) return prev;
        const pick = openTiles[Math.floor(Math.random() * openTiles.length)];
        return {
          ...prev,
          sparkles: [
            ...prev.sparkles,
            { id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, row: pick.row, col: pick.col },
          ],
        };
      });
    }, 14000);

    return () => clearInterval(spawnInterval);
  }, []);

  const maidHired = state.staff.maid?.hired;
  const maidLevel = state.staff.maid?.level ?? 1;

  useEffect(() => {
    if (!maidHired) return undefined;
    const cleanDelayMs = Math.max(5500, (16 - maidLevel * 2.5) * 1000);

    const maidTimer = setInterval(() => {
      setState((prev) => {
        if (!prev.staff.maid?.hired || prev.sparkles.length === 0) return prev;
        const [cleaned, ...rest] = prev.sparkles;
        const baseRep = prev.staff.maid.repPerSparkle + (prev.staff.maid.level - 1) * 2;
        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const repMult = pet?.bonusType === 'rep' ? 1 + pet.bonusPct / 100 : 1;
        const finalRep = Math.max(1, Math.round(baseRep * repMult));

        return {
          ...prev,
          sparkles: rest,
          player: applyProgression(prev.player, 0, 4, finalRep),
          staff: {
            ...prev.staff,
            maid: {
              ...prev.staff.maid,
              tile: { row: cleaned.row, col: cleaned.col },
            },
          },
          stats: {
            ...prev.stats,
            sparklesCleaned: prev.stats.sparklesCleaned + 1,
          },
        };
      });
    }, cleanDelayMs);

    return () => clearInterval(maidTimer);
  }, [maidHired, maidLevel]);

  const seating = useMemo(() => evaluateCafeSeating(state.grid), [state.grid]);

  const bonuses = useMemo(() => {
    const equippedPet = state.pets.find((p) => p.id === state.equippedPetId) || null;
    const cashier = state.staff.cashier;
    const maid = state.staff.maid;

    const goldBonusPct =
      (equippedPet?.bonusType === 'gold' ? equippedPet.bonusPct : 0) +
      (cashier?.hired ? cashier.goldBonusPct + (cashier.level - 1) * 6 : 0);

    const repBonusPct = equippedPet?.bonusType === 'rep' ? equippedPet.bonusPct : 0;
    const xpBonusPct = equippedPet?.bonusType === 'xp' ? equippedPet.bonusPct : 0;
    const speedBonusPct = cashier?.hired
      ? Math.min(50, cashier.speedBonusPct + (cashier.level - 1) * 5)
      : 0;

    return {
      equippedPet,
      goldBonusPct,
      repBonusPct,
      xpBonusPct,
      speedBonusPct,
      maidRepPerSparkle: maid?.hired ? maid.repPerSparkle + (maid.level - 1) * 2 : 0,
    };
  }, [state.pets, state.equippedPetId, state.staff]);

  // --- Core PHP-PDO-mappable Action Functions ---

  const placeTileObject = useCallback(
    (row, col, objectType, facing = 'S') => {
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
      const catalogItem = PLACEABLE_CATALOG[objectType];
      if (!catalogItem) return;

      setState((prev) => {
        const existing = prev.grid[row][col];
        if (existing.objectType !== null) {
          playSfx('error', prev.settings);
          pushToast('That tile already has an item! Remove it first or pick an empty tile.', 'rose');
          return prev;
        }
        if (prev.player.gold < catalogItem.cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${catalogItem.cost} Gold to place ${catalogItem.name}.`, 'rose');
          return prev;
        }

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((cell, cIdx) =>
                cIdx === col
                  ? {
                      ...cell,
                      objectType,
                      facing,
                      applianceState: APPLIANCE_TYPES.includes(objectType)
                        ? createApplianceState(1)
                        : null,
                    }
                  : cell
              )
            : r
        );

        playSfx('pop', prev.settings);
        setLastPlacedKey(`${row},${col}`);
        pushToast(`Placed ${catalogItem.name} (-${catalogItem.cost} Gold)`, 'emerald');

        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - catalogItem.cost,
          },
          grid: nextGrid,
        };
      });
    },
    [pushToast]
  );

  const removeTileObject = useCallback(
    (row, col) => {
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
      setState((prev) => {
        const cell = prev.grid[row][col];
        if (!cell.objectType) return prev;
        const catalogItem = PLACEABLE_CATALOG[cell.objectType];
        const refund = catalogItem ? Math.round(catalogItem.cost * 0.5) : 0;

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      objectType: null,
                      facing: 'S',
                      applianceState: null,
                    }
                  : c
              )
            : r
        );

        playSfx('pop', prev.settings);
        pushToast(`Stored ${catalogItem?.name || 'item'} (+${refund} Gold refund)`, 'amber');

        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold + refund,
          },
          grid: nextGrid,
        };
      });
    },
    [pushToast]
  );

  const rotateObject = useCallback((row, col) => {
    setState((prev) => {
      const cell = prev.grid?.[row]?.[col];
      if (!cell || !cell.objectType) return prev;
      const idx = FACING_ORDER.indexOf(cell.facing);
      const nextFacing = FACING_ORDER[(idx + 1) % FACING_ORDER.length];

      const nextGrid = prev.grid.map((r, rIdx) =>
        rIdx === row
          ? r.map((c, cIdx) => (cIdx === col ? { ...c, facing: nextFacing } : c))
          : r
      );

      playSfx('rotate', prev.settings);
      return {
        ...prev,
        grid: nextGrid,
      };
    });
  }, []);

  const setFloorSwatch = useCallback((row, col, swatchId) => {
    setState((prev) => {
      if (prev.grid?.[row]?.[col]?.floorSwatch === swatchId) return prev;
      const nextGrid = prev.grid.map((r, rIdx) =>
        rIdx === row
          ? r.map((c, cIdx) => (cIdx === col ? { ...c, floorSwatch: swatchId } : c))
          : r
      );
      playSfx('pop', prev.settings);
      return {
        ...prev,
        grid: nextGrid,
      };
    });
  }, []);

  const setWallSwatch = useCallback((swatchId) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return {
        ...prev,
        wallSwatch: swatchId,
      };
    });
  }, []);

  const upgradeAppliance = useCallback(
    (row, col) => {
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const currentLevel = cell.applianceState.level;
        if (currentLevel >= 6) {
          pushToast('Appliance is already at Max Level 6!', 'amber');
          return prev;
        }
        const cost = getApplianceUpgradeCost(currentLevel);
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to upgrade!`, 'rose');
          return prev;
        }

        const nextLevel = currentLevel + 1;
        const nextSlots = [
          ...cell.applianceState.slots,
          { recipeId: null, startedAt: null, completesAt: null },
        ];

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        level: nextLevel,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        playSfx('upgrade', prev.settings);
        pushToast(`Upgraded to Lv.${nextLevel} (+1 Slot)!`, 'emerald');

        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          grid: nextGrid,
          stats: {
            ...prev.stats,
            appliancesUpgraded: prev.stats.appliancesUpgraded + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const startApplianceJob = useCallback(
    (row, col, slotIndex, recipeId) => {
      const startTime = Date.now();
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const slot = cell.applianceState.slots[slotIndex];
        if (!slot || slot.recipeId) return prev;

        const recipe = prev.recipes.find((r) => r.id === recipeId && r.unlocked);
        if (!recipe || recipe.appliance !== cell.objectType) return prev;

        // Check ingredient availability
        const missing = Object.entries(recipe.ingredients).find(([ingId, reqQty]) => {
          const item = prev.inventory.ingredients.find((i) => i.id === ingId);
          return !item || item.qty < reqQty;
        });

        if (missing) {
          playSfx('error', prev.settings);
          pushToast('Not enough ingredients in your satchel!', 'rose');
          return prev;
        }

        const nextIngredients = prev.inventory.ingredients.map((item) => {
          const used = recipe.ingredients[item.id] || 0;
          return used > 0 ? { ...item, qty: item.qty - used } : item;
        });

        const cashier = prev.staff.cashier;
        const speedPct = cashier?.hired
          ? Math.min(50, cashier.speedBonusPct + (cashier.level - 1) * 5)
          : 0;
        const effectiveDurationMs = Math.max(
          3000,
          Math.round(recipe.durationSec * 1000 * (1 - speedPct / 100))
        );

        const nextSlots = cell.applianceState.slots.map((s, idx) =>
          idx === slotIndex
            ? {
                recipeId: recipe.id,
                startedAt: startTime,
                completesAt: startTime + effectiveDurationMs,
              }
            : s
        );

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        ...c.applianceState,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        playSfx('cook', prev.settings);

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            ingredients: nextIngredients,
          },
          grid: nextGrid,
          stats: {
            ...prev.stats,
            jobsStarted: prev.stats.jobsStarted + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const collectApplianceJob = useCallback(
    (row, col, slotIndex) => {
      const collectTime = Date.now();
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const slot = cell.applianceState.slots[slotIndex];
        if (!slot?.recipeId || collectTime < slot.completesAt) return prev;

        const recipe = prev.recipes.find((r) => r.id === slot.recipeId);
        if (!recipe) return prev;

        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const cashier = prev.staff.cashier;

        const goldPct =
          (pet?.bonusType === 'gold' ? pet.bonusPct : 0) +
          (cashier?.hired ? cashier.goldBonusPct + (cashier.level - 1) * 6 : 0);
        const repPct = pet?.bonusType === 'rep' ? pet.bonusPct : 0;
        const xpPct = pet?.bonusType === 'xp' ? pet.bonusPct : 0;

        const earnedGold = Math.round(recipe.goldReward * (1 + goldPct / 100));
        const earnedRep = Math.round(recipe.repReward * (1 + repPct / 100));
        const earnedXp = Math.round(recipe.xpReward * (1 + xpPct / 100));

        const nextSlots = cell.applianceState.slots.map((s, idx) =>
          idx === slotIndex ? { recipeId: null, startedAt: null, completesAt: null } : s
        );

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        ...c.applianceState,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        const updatedPlayer = applyProgression(prev.player, earnedGold, earnedXp, earnedRep);
        // Unlock next locked recipe when player levels up
        let unlockedNotice = '';
        let nextRecipes = prev.recipes;
        if (updatedPlayer.level > prev.player.level) {
          const firstLocked = prev.recipes.find((r) => !r.unlocked);
          if (firstLocked) {
            nextRecipes = prev.recipes.map((r) =>
              r.id === firstLocked.id ? { ...r, unlocked: true } : r
            );
            unlockedNotice = ` • Unlocked ${firstLocked.name}!`;
          }
        }

        playSfx('collect', prev.settings);
        pushToast(
          `Served ${recipe.name}! +${earnedGold}G, +${earnedXp} XP, +${earnedRep} Rep${unlockedNotice}`,
          'emerald'
        );

        return {
          ...prev,
          player: updatedPlayer,
          recipes: nextRecipes,
          grid: nextGrid,
          stats: {
            ...prev.stats,
            dishesServed: prev.stats.dishesServed + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const equipPet = useCallback(
    (petId) => {
      setState((prev) => {
        const target = prev.pets.find((p) => p.id === petId);
        if (!target) return prev;

        if (!target.unlocked) {
          if (prev.player.gold < target.cost) {
            playSfx('error', prev.settings);
            pushToast(`Need ${target.cost} Gold to adopt ${target.name}!`, 'rose');
            return prev;
          }
          playSfx('upgrade', prev.settings);
          pushToast(`Adopted & equipped ${target.name} (${target.bonusLabel})!`, 'emerald');
          return {
            ...prev,
            player: {
              ...prev.player,
              gold: prev.player.gold - target.cost,
            },
            pets: prev.pets.map((p) => (p.id === petId ? { ...p, unlocked: true } : p)),
            equippedPetId: petId,
          };
        }

        playSfx('pop', prev.settings);
        pushToast(`${target.name} is now roaming your café!`, 'emerald');
        return {
          ...prev,
          equippedPetId: petId,
        };
      });
    },
    [pushToast]
  );

  const upgradeStaff = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = prev.staff[staffId];
        if (!member) return prev;
        const cost = getStaffUpgradeCost(member);
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to ${member.hired ? 'upgrade' : 'hire'} ${member.name}!`, 'rose');
          return prev;
        }

        const nextLevel = member.hired ? member.level + 1 : 1;
        playSfx('upgrade', prev.settings);
        pushToast(
          member.hired
            ? `${member.name} promoted to Lv.${nextLevel}!`
            : `Hired ${member.name} (${member.role})!`,
          'emerald'
        );

        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          staff: {
            ...prev.staff,
            [staffId]: {
              ...member,
              hired: true,
              level: nextLevel,
            },
          },
        };
      });
    },
    [pushToast]
  );

  const cleanSparkle = useCallback(
    (sparkleId) => {
      setState((prev) => {
        const exists = prev.sparkles.some((s) => s.id === sparkleId);
        if (!exists) return prev;
        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const repMult = pet?.bonusType === 'rep' ? 1 + pet.bonusPct / 100 : 1;
        const gainedRep = Math.max(1, Math.round(4 * repMult));

        playSfx('sparkle', prev.settings);
        pushToast(`Swept floor sparkle! +${gainedRep} Reputation`, 'emerald');

        return {
          ...prev,
          sparkles: prev.sparkles.filter((s) => s.id !== sparkleId),
          player: applyProgression(prev.player, 0, 5, gainedRep),
          stats: {
            ...prev.stats,
            sparklesCleaned: prev.stats.sparklesCleaned + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const claimTaskReward = useCallback(
    (tabKey, taskId) => {
      setState((prev) => {
        const list = prev.tasks[tabKey];
        if (!list) return prev;
        const task = list.find((t) => t.id === taskId);
        if (!task || task.claimed) return prev;

        playSfx('collect', prev.settings);
        pushToast(
          `Claimed "${task.title}"! +${task.rewardGold}G, +${task.rewardXp} XP, +${task.rewardRep} Rep`,
          'amber'
        );

        return {
          ...prev,
          player: applyProgression(
            prev.player,
            task.rewardGold,
            task.rewardXp,
            task.rewardRep
          ),
          tasks: {
            ...prev.tasks,
            [tabKey]: list.map((t) => (t.id === taskId ? { ...t, claimed: true } : t)),
          },
        };
      });
    },
    [pushToast]
  );

  const markMailRead = useCallback((mailId) => {
    setState((prev) => ({
      ...prev,
      mail: prev.mail.map((m) => (m.id === mailId ? { ...m, read: true } : m)),
    }));
  }, []);

  const claimMailGift = useCallback(
    (mailId) => {
      setState((prev) => {
        const letter = prev.mail.find((m) => m.id === mailId);
        if (!letter || letter.giftClaimed) return prev;
        playSfx('collect', prev.settings);
        pushToast(`Claimed mail gift: ${letter.gift.label}!`, 'amber');
        return {
          ...prev,
          player: applyProgression(prev.player, letter.gift.gold, 10, letter.gift.rep),
          mail: prev.mail.map((m) =>
            m.id === mailId ? { ...m, read: true, giftClaimed: true } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const unlockRecipe = useCallback(
    (recipeId) => {
      setState((prev) => {
        const recipe = prev.recipes.find((r) => r.id === recipeId);
        if (!recipe || recipe.unlocked) return prev;
        const cost = 70;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to learn ${recipe.name}!`, 'rose');
          return prev;
        }
        playSfx('upgrade', prev.settings);
        pushToast(`Learned ${recipe.name}!`, 'violet');
        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          recipes: prev.recipes.map((r) => (r.id === recipeId ? { ...r, unlocked: true } : r)),
        };
      });
    },
    [pushToast]
  );

  const restockIngredient = useCallback(
    (ingId) => {
      setState((prev) => {
        const cost = 18;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold for a pantry crate!`, 'rose');
          return prev;
        }
        playSfx('pop', prev.settings);
        pushToast('Restocked +3 ingredients from Market Caravan!', 'emerald');
        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          inventory: {
            ...prev.inventory,
            ingredients: prev.inventory.ingredients.map((i) =>
              i.id === ingId ? { ...i, qty: i.qty + 3 } : i
            ),
          },
        };
      });
    },
    [pushToast]
  );

  const setActiveMode = useCallback((mode) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return { ...prev, activeMode: mode };
    });
  }, []);

  const toggleWallCutaway = useCallback(() => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return { ...prev, wallCutaway: !prev.wallCutaway };
    });
  }, []);

  const toggleCustomize = useCallback((explicitOpen) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      const next = typeof explicitOpen === 'boolean' ? explicitOpen : !prev.customizeOpen;
      return { ...prev, customizeOpen: next };
    });
  }, []);

  const setSelectedTool = useCallback((partial) => {
    setState((prev) => ({
      ...prev,
      selectedTool: {
        ...prev.selectedTool,
        ...partial,
      },
    }));
  }, []);

  const rotateBrushFacing = useCallback(() => {
    setState((prev) => {
      const idx = FACING_ORDER.indexOf(prev.selectedTool.facing);
      const nextFacing = FACING_ORDER[(idx + 1) % FACING_ORDER.length];
      playSfx('rotate', prev.settings);
      return {
        ...prev,
        selectedTool: {
          ...prev.selectedTool,
          facing: nextFacing,
        },
      };
    });
  }, []);

  const updateSettings = useCallback((partial) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const resetDemoState = useCallback(() => {
    const fresh = createInitialGameState();
    setState(fresh);
    setLastPlacedKey(null);
    pushToast('Demo café reset to fresh starter state!', 'amber');
  }, [pushToast]);

  const getTaskProgress = useCallback(
    (task) => {
      switch (task.metric) {
        case 'activeSeats':
          return seating.activeSeats;
        case 'dishesServed':
          return state.stats.dishesServed;
        case 'appliancesUpgraded':
          return state.stats.appliancesUpgraded;
        case 'sparklesCleaned':
          return state.stats.sparklesCleaned;
        case 'jobsStarted':
          return state.stats.jobsStarted;
        case 'reputation':
          return state.player.reputation;
        case 'level':
          return state.player.level;
        default:
          return 0;
      }
    },
    [seating.activeSeats, state.stats, state.player.reputation, state.player.level]
  );

  const value = {
    state,
    now,
    toast,
    lastPlacedKey,
    seating,
    bonuses,
    pushToast,
    placeTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    setWallSwatch,
    upgradeAppliance,
    startApplianceJob,
    collectApplianceJob,
    equipPet,
    upgradeStaff,
    cleanSparkle,
    claimTaskReward,
    markMailRead,
    claimMailGift,
    unlockRecipe,
    restockIngredient,
    setActiveMode,
    toggleWallCutaway,
    toggleCustomize,
    setSelectedTool,
    rotateBrushFacing,
    updateSettings,
    resetDemoState,
    getTaskProgress,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
