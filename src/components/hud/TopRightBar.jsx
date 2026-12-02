import { useState } from 'react';
import { Gift, LogOut, Mail, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { useGame } from '../../context/useGame';

export default function TopRightBar() {
  const {
    state,
    markMailRead,
    claimMailGift,
    updateSettings,
    resetDemoState,
    pushToast,
  } = useGame();

  const [openPanel, setOpenPanel] = useState(null); // 'mail' | 'settings' | null
  const [confirmLogout, setConfirmLogout] = useState(false);

  const unreadCount = state.mail.filter((m) => !m.read || !m.giftClaimed).length;

  return (
    <>
      <div className="pointer-events-auto flex items-center gap-2.5">
        {/* Mail Button (immediately to the left of Settings) */}
        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === 'mail' ? null : 'mail'))}
          aria-label="Open Mail"
          className="relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] text-amber-900 shadow-md transition hover:-translate-y-0.5 hover:bg-[#FEF3C7] active:translate-y-0"
        >
          <Mail className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-amber-950 bg-[#F43F5E] px-1 text-[10px] font-extrabold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Settings Gear Button (rightmost) */}
        <button
          type="button"
          onClick={() => {
            setConfirmLogout(false);
            setOpenPanel((p) => (p === 'settings' ? null : 'settings'));
          }}
          aria-label="Open Settings"
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-b-4 border-amber-900 bg-[#FEF3C7] text-amber-900 shadow-md transition hover:-translate-y-0.5 hover:bg-[#FDE68A] active:translate-y-0"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Mail Drawer */}
      {openPanel === 'mail' && (
        <div className="pointer-events-auto fixed right-4 top-20 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b-2 border-amber-900/15 pb-2.5">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#EA580C]" />
              <h2 className="font-display text-lg font-bold text-amber-950">Pigeon Postbox</h2>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              className="cursor-pointer rounded-xl border border-amber-900/30 bg-[#FEF3C7] p-1 text-amber-900 hover:bg-[#FDE68A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="cozy-scroll mt-3 flex max-h-[360px] flex-col gap-3 overflow-y-auto pr-1">
            {state.mail.map((letter) => (
              <div
                key={letter.id}
                onClick={() => !letter.read && markMailRead(letter.id)}
                className={`rounded-2xl border-2 p-3 transition ${
                  letter.read
                    ? 'border-amber-900/30 bg-[#FEF3C7]/60'
                    : 'border-amber-900 bg-[#FDE68A]/55 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {!letter.read && (
                        <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                      )}
                      <h3 className="font-display text-sm font-bold text-amber-950">
                        {letter.subject}
                      </h3>
                    </div>
                    <p className="text-[11px] font-bold text-amber-800">
                      From {letter.sender} • {letter.timestamp}
                    </p>
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-amber-900/90">{letter.body}</p>

                {letter.gift && (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-amber-900/30 bg-[#FFFBEB] px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                      <Gift className="h-4 w-4 text-[#F59E0B]" />
                      <span>{letter.gift.label}</span>
                    </div>
                    <button
                      type="button"
                      disabled={letter.giftClaimed}
                      onClick={(e) => {
                        e.stopPropagation();
                        claimMailGift(letter.id);
                      }}
                      className={`cursor-pointer rounded-xl border-2 border-amber-900 px-2.5 py-1 text-xs font-extrabold transition ${
                        letter.giftClaimed
                          ? 'cursor-default border-emerald-700/30 bg-emerald-100 text-emerald-800'
                          : 'border-b-4 bg-[#10B981] text-white hover:bg-emerald-600'
                      }`}
                    >
                      {letter.giftClaimed ? 'Claimed' : 'Claim Gift'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {openPanel === 'settings' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-amber-900/15 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-amber-900" />
                <h2 className="font-display text-xl font-bold text-amber-950">Café Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1 text-amber-900 hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* SFX Control */}
              <div className="rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    {state.settings.sfxEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#10B981]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-amber-700" />
                    )}
                    <span className="text-sm">Sound Effects (SFX)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ sfxEnabled: !state.settings.sfxEnabled })
                    }
                    className={`cursor-pointer rounded-full border-2 border-amber-900 px-3 py-0.5 text-xs font-extrabold ${
                      state.settings.sfxEnabled
                        ? 'bg-[#10B981] text-white'
                        : 'bg-[#FFFBEB] text-amber-900'
                    }`}
                  >
                    {state.settings.sfxEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={state.settings.sfxVolume}
                  disabled={!state.settings.sfxEnabled}
                  onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                  className="mt-2.5 w-full accent-[#EA580C]"
                />
              </div>

              {/* BGM Control */}
              <div className="rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    {state.settings.bgmEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#7C3AED]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-amber-700" />
                    )}
                    <span className="text-sm">Cozy Ambience (BGM)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ bgmEnabled: !state.settings.bgmEnabled })
                    }
                    className={`cursor-pointer rounded-full border-2 border-amber-900 px-3 py-0.5 text-xs font-extrabold ${
                      state.settings.bgmEnabled
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#FFFBEB] text-amber-900'
                    }`}
                  >
                    {state.settings.bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={state.settings.bgmVolume}
                  disabled={!state.settings.bgmEnabled}
                  onChange={(e) => updateSettings({ bgmVolume: Number(e.target.value) })}
                  className="mt-2.5 w-full accent-[#7C3AED]"
                />
              </div>

              {/* Reset & Logout */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoState();
                    setOpenPanel(null);
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-amber-900 bg-[#FDE68A] px-3 py-2.5 text-sm font-extrabold text-amber-950 transition hover:bg-[#F59E0B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Demo Data</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!confirmLogout) {
                      setConfirmLogout(true);
                    } else {
                      setConfirmLogout(false);
                      setOpenPanel(null);
                      pushToast('Frontend Prototype Mode: Session stays active locally.', 'violet');
                    }
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-amber-900 bg-[#F43F5E] px-3 py-2.5 text-sm font-extrabold text-white transition hover:bg-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{confirmLogout ? 'Confirm Logout' : 'Logout'}</span>
                </button>
              </div>
              {confirmLogout && (
                <p className="text-center text-xs font-bold text-rose-700">
                  PHP PDO auth arrives in Milestone 3. Click again to test prototype logout toast.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
