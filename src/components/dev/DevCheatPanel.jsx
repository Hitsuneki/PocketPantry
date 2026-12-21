import { useState } from 'react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import CozyCloseButton from '../ui/CozyCloseButton';
import CozyGoldPill from '../ui/CozyGoldPill';
import useEscapeKey from '../ui/useEscapeKey';

const MAX_GOLD = 1_000_000_000;

export default function DevCheatPanel() {
  const {
    state,
    isAdmin,
    hasDevAccess,
    setDevGold,
    setDevLevel,
    setDevIgnoreInventoryLimit,
    runDevCheat,
  } = useGame();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('1000');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEscapeKey(() => setOpen(false), open);

  if (!import.meta.env.DEV || (!isAdmin && !hasDevAccess) || !setDevGold || !setDevLevel || !setDevIgnoreInventoryLimit) {
    return null;
  }

  const applyGold = async (mode) => {
    const parsedAmount = Number(amount);
    if (
      !Number.isSafeInteger(parsedAmount) ||
      parsedAmount < 0 ||
      (mode === 'add' && parsedAmount === 0)
    ) {
      setError('Enter a positive whole number.');
      return;
    }

    const gold = mode === 'add' ? state.player.gold + parsedAmount : parsedAmount;
    if (gold > MAX_GOLD) {
      setError(`Gold cannot exceed ${MAX_GOLD.toLocaleString()}.`);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await setDevGold(gold);
    } catch (saveError) {
      setError(saveError.message || 'Could not save the test balance.');
    } finally {
      setSaving(false);
    }
  };

  const applyCheat = async (action, value = 1) => {
    setSaving(true);
    setError('');
    try {
      await runDevCheat?.(action, value);
    } catch (saveError) {
      setError(saveError.message || 'Could not apply developer action.');
    } finally {
      setSaving(false);
    }
  };

  const levelUp = async () => {
    setSaving(true);
    setError('');
    try {
      await setDevLevel(state.player.level + 1);
    } catch (saveError) {
      setError(saveError.message || 'Could not raise the test level.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pointer-events-auto fixed bottom-24 right-4 z-[25] flex flex-col items-end">
      {open && (
        <section
          aria-label="Developer cheats"
          className="cozy-sheet mb-2.5 w-76 max-w-[calc(100vw-2rem)] animate-pop-in p-4 sm:p-5"
        >
          <div className="cozy-ruled mb-3 flex items-center justify-between gap-2 pb-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-espresso">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-honey-soft">
                <GameIcon name="gold" className="h-4 w-4" />
              </span>
              Developer Cheats
            </h2>
            <CozyCloseButton onClick={() => setOpen(false)} label="Close developer cheats" />
          </div>

          <div className="cozy-well mb-3 flex items-center justify-between px-3.5 py-2">
            <span className="text-xs font-extrabold text-taupe">Current gold</span>
            <CozyGoldPill amount={state.player.gold} />
          </div>

          <label htmlFor="dev-gold-amount" className="mb-1.5 block text-xs font-extrabold text-ink-soft">
            Amount
          </label>
          <input
            id="dev-gold-amount"
            type="number"
            min="0"
            max={MAX_GOLD}
            step="1"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setError('');
            }}
            className="cozy-input mb-3 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => applyGold('add')}
              disabled={saving}
              className="cozy-pill cozy-pill-sage py-2.5 text-xs"
            >
              Add Gold
            </button>
            <button
              type="button"
              onClick={() => applyGold('set')}
              disabled={saving}
              className="cozy-pill cozy-pill-honey py-2.5 text-xs"
            >
              Set Gold
            </button>
          </div>

          <button
            type="button"
            onClick={levelUp}
            disabled={state.player.level >= 100}
            className="cozy-pill cozy-pill-sage mt-2.5 w-full py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            <GameIcon name="xp" className="h-4 w-4" />
            Level Up · Lv.{Math.min(100, state.player.level + 1)}
          </button>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" disabled={saving} onClick={() => applyCheat('add_platinum', 100)} className="cozy-pill cozy-pill-sage py-2 text-[11px]">+100 Platinum</button>
            <button type="button" disabled={saving} onClick={() => applyCheat('unlock_all_themes')} className="cozy-pill cozy-pill-honey py-2 text-[11px]">Unlock Themes</button>
            <button type="button" disabled={saving} onClick={() => applyCheat('unlock_all_appliances')} className={`cozy-pill py-2 text-[11px] ${state.devUnlocksActive ? 'cozy-pill-sage' : 'cozy-pill-honey'}`}>
              {state.devUnlocksActive ? 'Unlocks Active' : 'Unlock Appliances'}
            </button>
            <button type="button" disabled={saving} onClick={() => applyCheat('instant_grow')} className="cozy-pill cozy-pill-sage py-2 text-[11px]">Instant Grow</button>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(state.ignoreInventoryLimit)}
            onClick={() => setDevIgnoreInventoryLimit(!state.ignoreInventoryLimit)}
            className="cozy-well mt-2.5 flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
          >
            <span className="text-xs font-extrabold text-ink-soft">Ignore inventory limit</span>
            <span
              className={`relative h-5 w-9 rounded-full transition ${
                state.ignoreInventoryLimit ? 'bg-sage-deep' : 'bg-taupe/40'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                  state.ignoreInventoryLimit ? 'left-[18px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>

          {error && (
            <p role="alert" className="mt-2.5 rounded-2xl bg-coral-soft px-3 py-2 text-xs font-extrabold text-espresso">
              {error}
            </p>
          )}

          <p className="mt-3 text-[11px] font-semibold text-taupe">
            Saves the test balance to your game account.
          </p>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-expanded={open}
        title="Toggle developer cheats"
        className="cozy-hud-btn h-10 px-3.5 text-xs"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-honey">
          <GameIcon name="gold" className="h-3.5 w-3.5" />
        </span>
        Dev Cheats
      </button>
    </div>
  );
}
