import { useState } from 'react';
import { X } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const MAX_GOLD = 1_000_000_000;

export default function DevCheatPanel() {
  const { state, setDevGold } = useGame();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('1000');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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

  return (
    <div className="pointer-events-auto fixed bottom-24 right-4 z-[60]">
      {open && (
        <section
          aria-label="Developer cheats"
          className="mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-4 text-[#4A3525] shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display font-extrabold">
              <GameIcon name="gold" className="h-5 w-5" />
              Developer Cheats
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close developer cheats"
              className="rounded-lg p-1 hover:bg-[#F3EAD8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mb-3 text-xs font-bold">
            Current gold: {state.player.gold.toLocaleString()}
          </p>
          <label htmlFor="dev-gold-amount" className="mb-1 block text-xs font-extrabold">
            Amount
          </label>
          <input
            id="dev-gold-amount"
            type="number"
            min="0"
            max={MAX_GOLD}
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="mb-3 w-full rounded-xl border-2 border-[#4A3525]/30 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#4F6D4E]"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => applyGold('add')}
              disabled={saving}
              className="rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#A7F3D0] px-2 py-2 text-xs font-extrabold disabled:opacity-50"
            >
              Add Gold
            </button>
            <button
              type="button"
              onClick={() => applyGold('set')}
              disabled={saving}
              className="rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#FDE68A] px-2 py-2 text-xs font-extrabold disabled:opacity-50"
            >
              Set Gold
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-xs font-bold text-rose-700">
              {error}
            </p>
          )}
          <p className="mt-3 text-[10px] font-semibold text-[#4A3525]/70">
            Saves the test balance to your game account.
          </p>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-expanded={open}
        className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#FDE68A] px-3 py-2 text-xs font-extrabold text-[#4A3525] shadow-lg hover:bg-amber-300"
      >
        <GameIcon name="gold" className="h-4 w-4" />
        Dev Cheats
      </button>
    </div>
  );
}
