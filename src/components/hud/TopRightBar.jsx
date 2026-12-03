import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Gift,
  LogOut,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useBgm } from '../../context/useBgm';
import { useGame } from '../../context/useGame';
import { api } from '../../services/api';

export default function TopRightBar({ onOpenMarket, onOpenStaff, onLogout, customizationMode = false }) {
  const {
    state,
    markMailRead,
    claimMailAttachment,
    updateSettings,
    resetDemoState,
    pushToast,
    saveGameState,
    toggleCustomize,
  } = useGame();
  const {
    enabled: bgmEnabled,
    volume: bgmVolume,
    shuffle: bgmShuffle,
    currentTitle,
    currentIndex,
    trackCount,
    isPlaying,
    isTransitioning,
    playbackError,
    setEnabled: setBgmEnabled,
    setVolume: setBgmVolume,
    setShuffle: setBgmShuffle,
    togglePlayback,
    nextTrack,
    previousTrack,
    initializeFromLegacySettings,
  } = useBgm();

  const [openPanel, setOpenPanel] = useState(null); // 'mail' | 'settings' | null
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    initializeFromLegacySettings(state.settings);
  }, [initializeFromLegacySettings, state.settings]);

  const unreadCount = state.mail.filter((m) => !m.read || !m.giftClaimed).length;
  const tipsReady = (state.staffRoster || []).some((m) => m.tipsEarned > 0);

  const exitCustomization = () => {
    saveGameState()
      .then(() => toggleCustomize(false))
      .catch((error) => {
        pushToast(error.message || 'Could not save your café layout.', 'rose');
        toggleCustomize(false);
      });
  };

  return (
    <>
      <div className="pointer-events-auto flex items-center gap-2">
        {!customizationMode && (
          <>
            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                onOpenMarket?.();
              }}
              aria-label="Open Market"
              className="flex h-12 cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] px-3 text-[#4A3525] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FDE68A]"
            >
              <Store className="h-5 w-5 text-[#C86D51]" />
              <span className="hidden font-display text-xs font-bold sm:inline">Market</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                onOpenStaff?.();
              }}
              aria-label="Open Staff Management"
              className="relative flex h-12 cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] px-3 text-[#4A3525] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FDE68A]"
            >
              <Briefcase className="h-5 w-5 text-[#4F6D4E]" />
              <span className="hidden font-display text-xs font-bold sm:inline">Staff</span>
              {tipsReady && (
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#4A3525] bg-[#D99B52]" />
              )}
            </button>
          </>
        )}

        {customizationMode && (
          <button
            type="button"
            onClick={exitCustomization}
            className="flex h-12 cursor-pointer items-center gap-1 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#4F6D4E] px-3 text-xs font-extrabold text-white shadow-md transition hover:bg-[#36513B]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Café</span>
          </button>
        )}

        {/* Mail Button (positioned immediately to the left of Settings) */}
        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === 'mail' ? null : 'mail'))}
          aria-label="Open Mail"
          className="relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] text-[#4A3525] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FEF3C7] active:translate-y-0"
        >
          <Mail className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#4A3525] bg-[#F43F5E] px-1 text-[10px] font-extrabold text-white">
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
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#F3EAD8] text-[#4A3525] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FDE68A] active:translate-y-0"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Mail Drawer */}
      {openPanel === 'mail' && (
        <div className="pointer-events-auto fixed right-4 top-20 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-2.5">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#C86D51]" />
              <h2 className="font-display text-lg font-bold text-[#4A3525]">Pigeon Postbox</h2>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              className="cursor-pointer rounded-xl border border-[#4A3525]/30 bg-[#F3EAD8] p-1 text-[#4A3525] hover:bg-[#FDE68A]"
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
                    ? 'border-[#4A3525]/30 bg-[#F3EAD8]/60'
                    : 'border-[#4A3525] bg-[#FDE68A]/55 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {!letter.read && (
                        <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                      )}
                      <h3 className="font-display text-sm font-bold text-[#4A3525]">
                        {letter.subject}
                      </h3>
                    </div>
                    <p className="text-[11px] font-bold text-amber-800">
                      From {letter.sender} • {letter.timestamp}
                    </p>
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#4A3525]/90">{letter.body}</p>

                {letter.gift && (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#4A3525]/30 bg-[#FFFBEB] px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#4A3525]">
                      <Gift className="h-4 w-4 text-[#D99B52]" />
                      <span>{letter.gift.label}</span>
                    </div>
                    <button
                      type="button"
                      disabled={letter.giftClaimed}
                      onClick={(e) => {
                        e.stopPropagation();
                        claimMailAttachment(letter.id);
                      }}
                      className={`cursor-pointer rounded-xl border-2 border-[#4A3525] px-2.5 py-1 text-xs font-extrabold transition ${
                        letter.giftClaimed
                          ? 'cursor-default border-emerald-700/30 bg-emerald-100 text-emerald-800'
                          : 'border-b-4 bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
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
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#4A3525]" />
                <h2 className="font-display text-xl font-bold text-[#4A3525]">Café Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#F3EAD8] p-1 text-[#4A3525] hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border-2 border-[#4A3525]/40 bg-[#F3EAD8] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-[#4A3525]">
                    {state.settings.sfxEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#4F6D4E]" />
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
                    className={`cursor-pointer rounded-full border-2 border-[#4A3525] px-3 py-0.5 text-xs font-extrabold ${
                      state.settings.sfxEnabled
                        ? 'bg-[#8EA276] text-white'
                        : 'bg-[#FFFBEB] text-[#4A3525]'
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
                  className="mt-2.5 w-full accent-[#C86D51]"
                />
              </div>

              <div className="rounded-2xl border-2 border-[#4A3525]/40 bg-[#F3EAD8] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-[#4A3525]">
                    {bgmEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#7C3AED]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-amber-700" />
                    )}
                    <span className="text-sm">Cozy Ambience (BGM)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const enabled = !bgmEnabled;
                      setBgmEnabled(enabled);
                      updateSettings({ bgmEnabled: enabled });
                    }}
                    className={`cursor-pointer rounded-full border-2 border-[#4A3525] px-3 py-0.5 text-xs font-extrabold ${
                      bgmEnabled
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#FFFBEB] text-[#4A3525]'
                    }`}
                  >
                    {bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bgmVolume}
                  disabled={!bgmEnabled}
                  onChange={(e) => {
                    const volume = Number(e.target.value);
                    setBgmVolume(volume);
                    updateSettings({ bgmVolume: volume });
                  }}
                  className="mt-2.5 w-full accent-[#7C3AED]"
                />
              </div>

              <section
                aria-label="Background music player"
                className="rounded-2xl border-2 border-[#4A3525]/40 bg-[#FEF3C7] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wide text-violet-800">
                      Now Playing
                    </p>
                    <p className="truncate font-display text-sm font-bold text-[#4A3525]">
                      {currentTitle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#4A3525]/25 bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3525]">
                    Track {trackCount ? currentIndex + 1 : 0} / {trackCount}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={previousTrack}
                      disabled={!trackCount || isTransitioning}
                      aria-label="Previous track"
                      className="cursor-pointer rounded-xl border border-[#4A3525]/30 bg-[#FFFBEB] p-1.5 text-[#4A3525] hover:bg-[#FDE68A] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlayback}
                      disabled={!trackCount || !bgmEnabled || isTransitioning}
                      aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
                      className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#8EA276] p-1.5 text-white hover:bg-[#4F6D4E] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={nextTrack}
                      disabled={!trackCount || isTransitioning}
                      aria-label="Next track"
                      className="cursor-pointer rounded-xl border border-[#4A3525]/30 bg-[#FFFBEB] p-1.5 text-[#4A3525] hover:bg-[#FDE68A] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const shuffle = !bgmShuffle;
                      setBgmShuffle(shuffle);
                      updateSettings({ bgmShuffle: shuffle });
                    }}
                    aria-pressed={bgmShuffle}
                    aria-label={bgmShuffle ? 'Disable shuffle' : 'Enable shuffle'}
                    className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-extrabold ${
                      bgmShuffle
                        ? 'border-violet-900 bg-violet-200 text-violet-950'
                        : 'border-[#4A3525]/30 bg-[#FFFBEB] text-[#4A3525] hover:bg-[#FDE68A]'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>Shuffle</span>
                  </button>
                </div>
                {playbackError && (
                  <p role="status" className="mt-2 text-[11px] font-bold text-rose-700">
                    {playbackError}
                  </p>
                )}
              </section>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoState();
                    setOpenPanel(null);
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FDE68A] px-3 py-2.5 text-sm font-extrabold text-[#4A3525] transition hover:bg-[#D99B52]"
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
                      saveGameState()
                        .catch((error) => {
                          pushToast(error.message || 'Could not save game state before logout.', 'rose');
                        })
                        .then(() => api.post('/auth/logout.php'))
                        .then(() => {
                          setConfirmLogout(false);
                          setOpenPanel(null);
                          onLogout?.();
                        })
                        .catch((error) => pushToast(error.message || 'Could not log out.', 'rose'));
                    }
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#F43F5E] px-3 py-2.5 text-sm font-extrabold text-white transition hover:bg-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{confirmLogout ? 'Confirm Logout' : 'Logout'}</span>
                </button>
              </div>
              {confirmLogout && (
                <p className="text-center text-xs font-bold text-rose-700">
                  Click again to securely sign out.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
