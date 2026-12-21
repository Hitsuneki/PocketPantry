import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BookOpen,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import GameIcon from '../assets/GameIcon';
import { useBgm } from '../../context/useBgm';
import { useGame } from '../../context/useGame';
import { useTutorial } from '../../context/useTutorial';
import { deleteMyAccountRpc, signOutAccount } from '../../services/gameApi';
import CozyModal from '../ui/CozyModal';
import { playSfx } from '../../utils/soundFx';

const MailModal = lazy(() => import('../modals/MailModal'));

export default function TopRightBar({ onOpenMarket, onOpenStaff, onLogout, customizationMode = false }) {
  const {
    state,
    bonuses,
    isAdmin,
    updateSettings,
    resetDemoState,
    pushToast,
    saveGameState,
    toggleCustomize,
  } = useGame();
  const { restartTutorial, isSubmitting: tutorialBusy } = useTutorial();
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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    initializeFromLegacySettings(state.settings);
  }, [initializeFromLegacySettings, state.settings]);

  const unreadCount = (state.mail || []).filter(
    (m) => !m.deleted && (!m.read || (m.gift && !m.giftClaimed))
  ).length;
  const tipsReady = (state.staffRoster || []).some((m) => m.tipsEarned > 0);
  const staffOverworked = (bonuses?.overworkedCount || 0) > 0;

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
                playSfx('hud-open', state.settings);
                onOpenMarket?.();
              }}
              aria-label="Open Market"
              title="Open Market"
              className="cozy-hud-btn px-4"
            >
              <GameIcon name="market" className="h-5 w-5" />
              <span className="hidden font-display text-xs font-bold sm:inline">Market</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                onOpenStaff?.();
              }}
              aria-label="Open Staff Management"
              title="Open Staff Management"
              className="cozy-hud-btn relative px-4"
            >
              <GameIcon name="staff" className="h-5 w-5" />
              <span className="hidden font-display text-xs font-bold sm:inline">Staff</span>
              {(staffOverworked || tipsReady) && (
                <span
                  aria-label={staffOverworked ? 'Staff overworked' : 'Tips ready'}
                  className={`absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-cream-light ${
                    staffOverworked ? 'bg-coral' : 'bg-honey'
                  }`}
                />
              )}
            </button>
          </>
        )}

        {customizationMode && (
          <button
            type="button"
            onClick={exitCustomization}
            className="cozy-pill cozy-pill-dark h-12 px-5 shadow-[0_8px_22px_-12px_rgb(62_49_38/0.6)]"
          >
            <GameIcon name="topbar-back" className="h-4 w-4" />
            <span className="font-display">Save &amp; Back to Café</span>
          </button>
        )}

        {/* Mail Button */}
        <button
          type="button"
          onClick={() => {
            if (openPanel !== 'mail') playSfx('hud-open', state.settings);
            setOpenPanel((p) => (p === 'mail' ? null : 'mail'));
          }}
          aria-label="Open PocketPost Box"
          title="PocketPost Box"
          className="cozy-hud-btn relative w-12 px-0"
        >
          <GameIcon name="topbar-mail" className="h-5 w-5" />
          {unreadCount > 0 && <span className="cozy-badge-count">{unreadCount}</span>}
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={() => {
            setConfirmLogout(false);
            setConfirmDelete(false);
            setOpenPanel((p) => (p === 'settings' ? null : 'settings'));
          }}
          aria-label="Open Settings"
          title="Café Settings"
          className="cozy-hud-btn w-12 px-0"
        >
          <GameIcon name="topbar-settings" className="h-5 w-5" />
        </button>
      </div>

      {/* Full-Screen Star-Patterned Postbox */}
      {openPanel === 'mail' && (
        <Suspense fallback={null}>
          <MailModal open onClose={() => setOpenPanel(null)} />
        </Suspense>
      )}

      {/* Settings Modal */}
      <CozyModal
        open={openPanel === 'settings'}
        onClose={() => setOpenPanel(null)}
        title="Café Settings"
        subtitle="Audio, ambience & account"
        icon={<GameIcon name="topbar-settings" className="h-5 w-5" />}
        size="sm"
      >
        <div className="space-y-3.5">
          {/* Lite / Low-RAM Performance Mode */}
          <div className="cozy-card flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 font-bold text-espresso">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-deep">
                <Gauge className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold leading-tight">Lite Mode (Low-RAM)</p>
                <p className="text-[11px] font-bold text-taupe">
                  Disables blur &amp; extra animations for 2 GB devices
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ lowRamMode: !state.settings?.lowRamMode })}
              className={`cozy-pill shrink-0 px-3.5 py-1.5 text-xs ${
                state.settings?.lowRamMode ? 'cozy-pill-sage' : 'cozy-pill-soft'
              }`}
            >
              {state.settings?.lowRamMode ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Onboarding Tutorial Replay */}
          <div className="cozy-card flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 font-bold text-espresso">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-honey-soft text-amber-ink">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold leading-tight">Onboarding Tutorial</p>
                <p className="text-[11px] font-bold text-taupe">Replay Chef Pip&apos;s walkthrough</p>
              </div>
            </div>
            <button
              type="button"
              disabled={tutorialBusy}
              onClick={() => {
                setOpenPanel(null);
                restartTutorial();
              }}
              className="cozy-pill cozy-pill-honey shrink-0 px-3.5 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart Tutorial</span>
            </button>
          </div>

          {/* SFX */}
          <div className="cozy-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 font-bold text-espresso">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream">
                  <GameIcon name="topbar-sfx" className="h-4 w-4" />
                </span>
                <span className="text-sm font-extrabold">Sound Effects (SFX)</span>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ sfxEnabled: !state.settings.sfxEnabled })}
                className={`cozy-pill px-3.5 py-1.5 text-xs ${
                  state.settings.sfxEnabled ? 'cozy-pill-sage' : 'cozy-pill-soft'
                }`}
              >
                {state.settings.sfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="100"
                aria-label="Sound effects volume"
                value={state.settings.sfxVolume}
                disabled={!state.settings.sfxEnabled}
                onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full"
              />
              <span className="w-9 text-right text-xs font-extrabold tabular-nums text-taupe">
                {state.settings.sfxVolume}%
              </span>
            </div>
          </div>

          {/* BGM */}
          <div className="cozy-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 font-bold text-espresso">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream">
                  <GameIcon name="topbar-music" className="h-4 w-4" />
                </span>
                <span className="text-sm font-extrabold">Cozy Ambience (BGM)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const enabled = !bgmEnabled;
                  setBgmEnabled(enabled);
                  updateSettings({ bgmEnabled: enabled });
                }}
                className={`cozy-pill px-3.5 py-1.5 text-xs ${
                  bgmEnabled ? 'cozy-pill-honey' : 'cozy-pill-soft'
                }`}
              >
                {bgmEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="100"
                aria-label="Background music volume"
                value={bgmVolume}
                disabled={!bgmEnabled}
                onChange={(e) => {
                  const volume = Number(e.target.value);
                  setBgmVolume(volume);
                  updateSettings({ bgmVolume: volume });
                }}
                className="w-full"
              />
              <span className="w-9 text-right text-xs font-extrabold tabular-nums text-taupe">
                {bgmVolume}%
              </span>
            </div>
          </div>

          {/* BGM Carousel Player */}
          <section aria-label="Background music player" className="cozy-card p-4">
            <div className="cozy-ruled flex items-start justify-between gap-2 pb-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-taupe">
                  Now Playing
                </p>
                <p className="truncate font-display text-sm font-bold text-espresso">
                  {currentTitle}
                </p>
              </div>
              <span className="cozy-chip shrink-0 tabular-nums">
                Track {trackCount ? currentIndex + 1 : 0} / {trackCount}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={previousTrack}
                  disabled={!trackCount || isTransitioning}
                  aria-label="Previous track"
                  className="cozy-icon-btn h-9 w-9"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayback}
                  disabled={!trackCount || !bgmEnabled || isTransitioning}
                  aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
                  className="cozy-icon-btn h-10 w-10 !bg-cocoa !text-cream-light"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  disabled={!trackCount || isTransitioning}
                  aria-label="Next track"
                  className="cozy-icon-btn h-9 w-9"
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
                className={`cozy-pill px-3.5 py-2 text-xs ${
                  bgmShuffle ? 'cozy-pill-honey' : 'cozy-pill-soft'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>
            </div>
            {playbackError && (
              <p role="status" className="mt-2 text-[11px] font-bold text-coral">
                {playbackError}
              </p>
            )}
          </section>

          {/* Account Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  resetDemoState();
                  setOpenPanel(null);
                }}
                className="cozy-pill cozy-pill-soft py-3"
              >
                <GameIcon name="utility-refresh" className="h-4 w-4" />
                <span>Reset Demo</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => {
                  setConfirmLogout(false);
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                  } else {
                    setDeletingAccount(true);
                    deleteMyAccountRpc()
                      .then(() => {
                        setConfirmDelete(false);
                        setOpenPanel(null);
                        onLogout?.();
                      })
                      .catch((error) => {
                        pushToast(error.message || 'Could not delete account.', 'rose');
                      })
                      .finally(() => {
                        setDeletingAccount(false);
                      });
                  }
                }}
                className={`cozy-pill py-3 ${confirmDelete ? 'cozy-pill-coral' : 'cozy-pill-soft text-coral hover:!bg-coral-soft'}`}
              >
                <Trash2 className="h-4 w-4" strokeWidth={2.4} />
                <span>
                  {deletingAccount
                    ? 'Deleting…'
                    : confirmDelete
                      ? 'Confirm Delete'
                      : 'Delete Account'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                if (!confirmLogout) {
                  setConfirmLogout(true);
                } else {
                  saveGameState()
                    .catch((error) => {
                      pushToast(error.message || 'Could not save game state before logout.', 'rose');
                    })
                    .then(() => signOutAccount())
                    .then(() => {
                      setConfirmLogout(false);
                      setOpenPanel(null);
                      onLogout?.();
                    })
                    .catch((error) => pushToast(error.message || 'Could not log out.', 'rose'));
                }
              }}
              className={`cozy-pill py-3 ${confirmLogout ? 'cozy-pill-coral' : 'cozy-pill-dark'}`}
            >
              <GameIcon name="topbar-logout" className="h-4 w-4 brightness-200" />
              <span>{confirmLogout ? 'Confirm Logout' : 'Logout'}</span>
            </button>
          </div>
          {confirmDelete && !isAdmin && (
            <p className="text-center text-xs font-extrabold text-coral">
              This permanently deletes your account and café save. Click again to confirm.
            </p>
          )}
          {confirmLogout && (
            <p className="text-center text-xs font-extrabold text-coral">
              Click again to save and sign out.
            </p>
          )}
        </div>
      </CozyModal>
    </>
  );
}
