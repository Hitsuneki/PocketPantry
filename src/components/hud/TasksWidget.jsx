import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2 } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import CozyCloseButton from '../ui/CozyCloseButton';
import CozySlidingTabs from '../ui/CozySlidingTabs';
import useEscapeKey from '../ui/useEscapeKey';

const createGameIcon = (name) => function TaskTabIcon({ className }) {
  return <GameIcon name={name} className={className} />;
};

const TABS = [
  { id: 'missions', label: 'Missions', icon: createGameIcon('hud-tasks') },
  { id: 'daily', label: 'Daily', icon: createGameIcon('effect-leaf') },
  { id: 'rewards', label: 'Rewards', icon: createGameIcon('reputation') },
];

export default function TasksWidget() {
  const { state, getTaskProgress, claimTaskReward } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('missions');

  useEscapeKey(() => setIsOpen(false), isOpen);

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

  // Show up to 3 top priority tasks in the minimalist borderless Memo tracker
  const memoRows = useMemo(() => {
    const active = allTasks.filter((t) => !t.claimed);
    const sorted = [...active].sort((a, b) => {
      if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
      return b.progress / b.target - a.progress / a.target;
    });
    return sorted.slice(0, 3);
  }, [allTasks]);

  const tabList = state.tasks?.[activeTab] || [];

  const tabsWithCounts = TABS.map((tab) => {
    const count = (state.tasks?.[tab.id] || []).filter(
      (t) => !t.claimed && getTaskProgress(t) >= t.target
    ).length;
    return { ...tab, badge: count || undefined };
  });

  const claimAllInTab = () => {
    for (const task of tabList) {
      if (!task.claimed && getTaskProgress(task) >= task.target) {
        claimTaskReward(activeTab, task.id);
      }
    }
  };

  const tabReadyCount = tabList.filter(
    (t) => !t.claimed && getTaskProgress(t) >= t.target
  ).length;

  return (
    <div className="pointer-events-auto relative flex items-center">
      {/* Minimalist Borderless Floating Memo Tracker (Image 1 Left Edge) */}
      <button
        type="button"
        data-tutorial="hud-memo"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-label="Open Memo & Missions"
        className="group flex max-w-[244px] flex-col items-start gap-1.5 rounded-3xl bg-cream-light/82 px-3.5 py-2.5 text-left backdrop-blur-[4px] transition hover:bg-cream-light/95"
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

      {/* Full Cream & Honey Missions / Daily / Rewards Drawer (portaled to body so fixed height never clips) */}
      {isOpen &&
        createPortal(
          <div
            className="cozy-backdrop pointer-events-auto fixed inset-0 z-[45] animate-fade-in"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setIsOpen(false);
            }}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Storybook Memo & Tasks"
              className="cozy-sheet fixed bottom-6 left-4 top-20 z-50 flex w-[368px] max-w-[calc(100vw-2rem)] animate-drawer-in-left flex-col overflow-hidden p-5 sm:top-24"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-honey text-espresso">
                    <GameIcon name="hud-tasks" className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold leading-tight text-espresso">
                      Pantry Memo
                    </h2>
                    <p className="text-[11px] font-bold text-taupe">
                      {readyCount > 0
                        ? `${readyCount} reward${readyCount > 1 ? 's' : ''} ready to claim`
                        : 'Cozy goals & daily checklists'}
                    </p>
                  </div>
                </div>
                <CozyCloseButton onClick={() => setIsOpen(false)} label="Close Memo" />
              </div>

              <CozySlidingTabs
                tabs={tabsWithCounts}
                value={activeTab}
                onChange={setActiveTab}
                variant="pill"
                size="sm"
                ariaLabel="Task categories"
              />

              {tabReadyCount > 1 && (
                <button
                  type="button"
                  onClick={claimAllInTab}
                  className="cozy-pill cozy-pill-honey mt-3 w-full py-2.5"
                >
                  <GameIcon name="effect-sparkle" className="h-4 w-4" />
                  <span>Claim All Ready ({tabReadyCount})</span>
                </button>
              )}

              <div className="cozy-scroll mt-3 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {tabList.map((task) => {
                  const progress = Math.min(task.target, getTaskProgress(task));
                  const pct = Math.round((progress / task.target) * 100);
                  const isReady = progress >= task.target && !task.claimed;

                  return (
                    <div
                      key={task.id}
                      className={`rounded-[22px] p-3.5 transition ${
                        task.claimed
                          ? 'bg-cream-deep/70 opacity-70'
                          : isReady
                            ? 'bg-cream-light ring-[2.5px] ring-honey-ring'
                            : 'bg-cream-light'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-espresso">
                            {task.title}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-taupe">
                            {task.description}
                          </p>
                        </div>
                        <span className="cozy-chip shrink-0 tabular-nums">
                          {progress}/{task.target}
                        </span>
                      </div>

                      <div className="cozy-track mt-2.5">
                        <span
                          style={{
                            width: `${pct}%`,
                            background: task.claimed || isReady ? 'var(--color-sage)' : 'var(--color-honey)',
                          }}
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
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
                            onClick={() => claimTaskReward(activeTab, task.id)}
                            className={`cozy-pill shrink-0 px-4 py-1.5 text-xs ${
                              isReady ? 'cozy-pill-honey' : 'cozy-pill-soft'
                            }`}
                          >
                            Claim
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>,
          document.body
        )}
    </div>
  );
}
