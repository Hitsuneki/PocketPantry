import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, Clock, HelpCircle, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import CozyModal from '../ui/CozyModal';
import CozySlidingTabs from '../ui/CozySlidingTabs';

const createGameIcon = (name) =>
  function TaskTabIcon({ className }) {
    return <GameIcon name={name} className={className} />;
  };

const TABS = [
  { id: 'daily', label: 'Daily Orders', icon: createGameIcon('effect-leaf') },
  { id: 'missions', label: 'Progression', icon: createGameIcon('hud-tasks') },
  { id: 'rewards', label: 'Discoveries', icon: createGameIcon('effect-sparkle') },
  { id: 'rank', label: 'Café Rank', icon: createGameIcon('reputation') },
];

function getDailyResetLabel(now) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const left = Math.max(0, next.getTime() - now);
  const hours = Math.floor(left / 3600000);
  const minutes = Math.floor((left % 3600000) / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export default function TasksWidget() {
  const { state, now, getTaskProgress, claimTaskReward, claimBoardBonus, pushToast } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('daily');

  const allTasks = useMemo(() => {
    return Object.entries(state.tasks || {}).flatMap(([tabKey, list]) =>
      (list || []).map((task) => {
        const progress = Math.min(task.target, getTaskProgress(task));
        const isReady = !task.claimed && progress >= task.target;
        return { ...task, tabKey, progress, isReady };
      })
    );
  }, [state.tasks, getTaskProgress]);

  const readyTasks = allTasks.filter((t) => t.isReady);
  const readyCount = readyTasks.length;

  // Show up to 3 top priority tasks in the minimalist floating Memo tracker
  const memoRows = useMemo(() => {
    const active = allTasks.filter((t) => !t.claimed);
    const sorted = [...active].sort((a, b) => {
      if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
      return b.progress / b.target - a.progress / a.target;
    });
    return sorted.slice(0, 3);
  }, [allTasks]);

  const tabList =
    activeTab === 'rank'
      ? allTasks.filter((task) => ['level', 'reputation'].includes(task.metric))
      : (state.tasks?.[activeTab] || []).map((task) => ({ ...task, tabKey: activeTab }));

  const tabsWithCounts = TABS.map((tab) => {
    const list =
      tab.id === 'rank'
        ? allTasks.filter((task) => ['level', 'reputation'].includes(task.metric))
        : state.tasks?.[tab.id] || [];
    const count = list.filter((t) => !t.claimed && getTaskProgress(t) >= t.target).length;
    return { ...tab, badge: count || undefined };
  });

  const claimAllInTab = () => {
    for (const task of tabList) {
      if (!task.claimed && getTaskProgress(task) >= task.target) {
        claimTaskReward(task.tabKey || activeTab, task.id);
      }
    }
  };

  const tabReadyCount = tabList.filter(
    (t) => !t.claimed && getTaskProgress(t) >= t.target
  ).length;
  const activeBoardSet = tabList.slice(0, 3);
  const boardSetCompletedCount = activeBoardSet.filter(
    (task) => getTaskProgress(task) >= task.target
  ).length;
  const boardBonusReady =
    activeBoardSet.length === 3 && boardSetCompletedCount === 3;
  const boardBonusClaimed = (state.taskBoardBonuses || []).includes(activeTab);

  return (
    <div className="pointer-events-auto relative flex items-center">
      {/* Minimalist Floating Cream Memo Tracker (Left Edge) */}
      <button
        type="button"
        data-tutorial="hud-memo"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-label="Open Memo & Missions"
        className="group flex max-w-[248px] flex-col items-start gap-1.5 rounded-3xl bg-cream-light/88 px-3.5 py-2.5 text-left shadow-[0_10px_24px_-14px_rgb(62_49_38/0.35)] backdrop-blur-[5px] transition hover:-translate-y-0.5 hover:bg-cream-light"
      >
        <div className="flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-honey text-espresso">
            <GameIcon name="hud-tasks" className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-base font-bold tracking-wide text-espresso">
            Memo
          </span>
          {readyCount > 0 && (
            <span className="rounded-full bg-honey px-2 py-0.5 text-[10px] font-black text-espresso">
              {readyCount} Ready
            </span>
          )}
          <GameIcon
            name="topbar-arrow-right"
            className={`h-4 w-4 text-taupe transition-transform ${
              isOpen ? 'rotate-180' : 'group-hover:translate-x-0.5 group-hover:text-espresso'
            }`}
          />
        </div>

        <ul className="space-y-1 pl-0.5">
          {memoRows.length === 0 ? (
            <li className="flex items-center gap-1.5 text-xs font-bold text-taupe">
              <Check className="h-3.5 w-3.5 text-sage-deep" strokeWidth={3.2} />
              <span>All caught up!</span>
            </li>
          ) : (
            memoRows.map((row) => (
              <li
                key={row.id}
                className="flex items-center gap-1.5 text-xs font-extrabold leading-snug"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    row.isReady
                      ? 'bg-honey text-espresso'
                      : 'bg-slot text-ink-soft'
                  }`}
                >
                  {row.isReady ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-taupe" />
                  )}
                </span>
                <span
                  className={`max-w-[148px] truncate ${
                    row.isReady ? 'text-espresso' : 'text-ink-soft'
                  }`}
                >
                  {row.title}
                </span>
                <span
                  className={`shrink-0 tabular-nums text-[11px] ${
                    row.isReady ? 'text-amber-ink' : 'text-taupe'
                  }`}
                >
                  {row.progress}/{row.target}
                </span>
              </li>
            ))
          )}
        </ul>
      </button>

      {/* Cozy Organic Cream Memo & Tasks Modal (portaled to body so viewport height never clips) */}
      {isOpen &&
        createPortal(
          <CozyModal
            open={isOpen}
            onClose={() => setIsOpen(false)}
            size="xl"
            pattern
            zIndex="z-[45]"
            title="Pantry Memo & Tasks"
            subtitle="Little goals for a cozy, thriving café"
            icon={
              <span className="flex h-full w-full items-center justify-center rounded-full bg-honey text-espresso">
                <GameIcon name="hud-tasks" className="h-5 w-5" />
              </span>
            }
            headerRight={
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-full bg-cream-light px-3.5 py-1.5 text-xs font-extrabold text-ink-soft shadow-[0_4px_12px_-8px_rgb(62_49_38/0.35)] sm:inline-flex">
                  <Clock className="h-3.5 w-3.5 text-amber-ink" />
                  <span className="text-taupe">Resets in</span>
                  <span className="tabular-nums text-espresso">
                    {getDailyResetLabel(now)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    pushToast(
                      'Finish the first three tasks in any category to claim its Gold & Platinum milestone bonus.',
                      'amber'
                    )
                  }
                  aria-label="Memo help"
                  title="How task milestones work"
                  className="cozy-icon-btn h-9 w-9"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
              </div>
            }
            footer={
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream-light px-4 py-3 shadow-[0_8px_20px_-14px_rgb(62_49_38/0.3)] ring-1 ring-slot">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      boardBonusClaimed
                        ? 'bg-sage-soft text-sage-deep'
                        : boardBonusReady
                          ? 'bg-honey text-espresso'
                          : 'bg-cream-deep text-amber-ink'
                    }`}
                  >
                    {boardBonusClaimed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Sparkles className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black uppercase tracking-wider text-taupe">
                        Category Milestone
                      </p>
                      <span className="rounded-full bg-slot px-2 py-0.5 text-[10px] font-black tabular-nums text-ink-soft">
                        {boardSetCompletedCount}/{activeBoardSet.length || 3} Done
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-espresso">
                      Complete 3 tasks in this tab for a cozy bonus
                    </p>
                    <p className="text-[11px] font-extrabold text-amber-ink">
                      +250 Gold · +5 Platinum Coins
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!boardBonusReady || boardBonusClaimed}
                  onClick={() =>
                    claimBoardBonus(
                      activeTab,
                      activeBoardSet.map((task) => task.id)
                    ).catch((error) =>
                      pushToast(error.message || 'Could not claim this bonus.', 'rose')
                    )
                  }
                  className={`cozy-pill px-5 py-2.5 text-xs ${
                    boardBonusClaimed
                      ? 'cozy-pill-sage'
                      : boardBonusReady
                        ? 'cozy-pill-honey'
                        : 'cozy-pill-soft'
                  }`}
                >
                  {boardBonusClaimed ? 'Claimed ✓' : 'Claim Bonus'}
                </button>
              </div>
            }
          >
            {/* Category Switcher + Claim All Ready */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <CozySlidingTabs
                tabs={tabsWithCounts}
                value={activeTab}
                onChange={setActiveTab}
                variant="pill"
                size="sm"
                ariaLabel="Task categories"
                className="w-full sm:w-auto sm:min-w-[440px]"
              />

              {tabReadyCount > 1 && (
                <button
                  type="button"
                  onClick={claimAllInTab}
                  className="cozy-pill cozy-pill-honey px-4 py-2 text-xs"
                >
                  <GameIcon name="effect-sparkle" className="h-3.5 w-3.5" />
                  <span>Claim All Ready ({tabReadyCount})</span>
                </button>
              )}
            </div>

            {/* Mobile reset pill */}
            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-taupe sm:hidden">
              <Clock className="h-3.5 w-3.5 text-amber-ink" />
              <span>Daily reset in</span>
              <span className="tabular-nums text-espresso">{getDailyResetLabel(now)}</span>
            </div>

            {/* Soft Ivory Task Cards Grid */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tabList.length === 0 ? (
                <div className="col-span-full rounded-3xl bg-cream-light/85 px-6 py-10 text-center">
                  <p className="font-display text-base font-bold text-espresso">
                    All tasks complete here!
                  </p>
                  <p className="mt-1 text-xs font-bold text-taupe">
                    Check another category or come back after the daily reset.
                  </p>
                </div>
              ) : (
                tabList.map((task) => {
                  const progress = Math.min(task.target, getTaskProgress(task));
                  const pct = Math.round((progress / task.target) * 100);
                  const isReady = progress >= task.target && !task.claimed;

                  return (
                    <article
                      key={task.id}
                      className={`flex flex-col justify-between rounded-2xl p-4 transition ${
                        task.claimed
                          ? 'bg-cream-deep/75 opacity-75'
                          : isReady
                            ? 'bg-cream-light shadow-[0_10px_24px_-14px_rgb(194_124_30/0.35)] ring-2 ring-honey-ring'
                            : 'bg-cream-light shadow-[0_8px_20px_-14px_rgb(62_49_38/0.24)]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-bold leading-snug text-espresso">
                              {task.title}
                            </h3>
                            <p className="mt-1 text-xs font-semibold leading-relaxed text-taupe">
                              {task.description}
                            </p>
                          </div>
                          <span
                            className={`cozy-chip shrink-0 tabular-nums ${
                              isReady
                                ? '!bg-honey-soft !text-espresso'
                                : task.claimed
                                  ? '!bg-sage-soft !text-sage-deep'
                                  : ''
                            }`}
                          >
                            {progress}/{task.target}
                          </span>
                        </div>

                        <div className="cozy-track mt-3">
                          <span
                            style={{
                              width: `${pct}%`,
                              background:
                                task.claimed || isReady
                                  ? 'var(--color-sage)'
                                  : 'var(--color-honey)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t-2 border-dotted border-dotted-line pt-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="flex items-center gap-1 text-[11px] font-extrabold text-amber-ink">
                            <GameIcon name="effect-sparkle" className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              +{task.rewardGold}G · +{task.rewardXp} XP · +{task.rewardRep} Rep
                            </span>
                          </p>
                          {task.rewardItems?.length > 0 && (
                            <p className="truncate pl-4 text-[10px] font-extrabold text-sage-deep">
                              {task.rewardItems
                                .map((item) => {
                                  const owned = [
                                    ...(state.inventory?.seeds || []),
                                    ...(state.inventory?.runes || []),
                                  ].find((entry) => entry.id === item.id);
                                  return `+${item.qty} ${owned?.name || item.id.replaceAll('_', ' ')}`;
                                })
                                .join(' · ')}
                            </p>
                          )}
                        </div>

                        {task.claimed ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage-soft px-3 py-1 text-[11px] font-extrabold text-sage-deep">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Done
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!isReady}
                            onClick={() => claimTaskReward(task.tabKey || activeTab, task.id)}
                            className={`cozy-pill shrink-0 px-4 py-1.5 text-xs ${
                              isReady ? 'cozy-pill-honey' : 'cozy-pill-soft'
                            }`}
                          >
                            Claim
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </CozyModal>,
          document.body
        )}
    </div>
  );
}
