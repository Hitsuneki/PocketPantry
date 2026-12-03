import { useState } from 'react';
import { Award, CheckCircle2, Sparkles, Sun, X } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const TABS = [
  { key: 'missions', label: 'Missions', icon: 'tasks' },
  { key: 'daily', label: 'Daily', icon: Sun },
  { key: 'rewards', label: 'Rewards', icon: Award },
];

export default function TasksDrawer() {
  const { state, getTaskProgress, claimTaskReward } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('missions');

  const readyCount = Object.values(state.tasks)
    .flat()
    .filter((t) => !t.claimed && getTaskProgress(t) >= t.target).length;

  const list = state.tasks[activeTab] || [];

  return (
    <div className="pointer-events-auto relative flex items-center">
      {/* Floating Middle-Left Tasks Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] px-3 py-3 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-[#FEF3C7]"
      >
        <GameIcon name="tasks" className="h-6 w-6" />
        <span className="font-display text-xs font-bold">Tasks</span>
        {readyCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-amber-950 bg-[#10B981] px-1 text-[10px] font-extrabold text-white">
            {readyCount}
          </span>
        )}
      </button>

      {/* Tabbed Tasks Panel */}
      {isOpen && (
        <div className="ml-3 w-[340px] max-w-[calc(100vw-6rem)] rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-4 shadow-2xl">
          <div className="flex items-center justify-between pb-2.5">
            <h2 className="font-display text-lg font-bold text-amber-950">Storybook Tasks</h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="cursor-pointer rounded-xl border border-amber-900/30 bg-[#FEF3C7] p-1 text-amber-900 hover:bg-[#FDE68A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs: Missions | Daily | Rewards */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-amber-900/30 bg-[#FEF3C7] p-1">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'border-2 border-amber-900 bg-[#FDE68A] text-amber-950 shadow-sm'
                      : 'text-amber-800 hover:bg-[#FFFBEB]/60'
                  }`}
                >
                  {typeof Icon === 'string' ? (
                    <GameIcon name={Icon} className="h-3.5 w-3.5" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="cozy-scroll mt-3 flex max-h-[300px] flex-col gap-2.5 overflow-y-auto pr-1">
            {list.map((task) => {
              const progress = Math.min(task.target, getTaskProgress(task));
              const pct = Math.round((progress / task.target) * 100);
              const isReady = progress >= task.target && !task.claimed;

              return (
                <div
                  key={task.id}
                  className={`rounded-2xl border-2 p-3 ${
                    task.claimed
                      ? 'border-emerald-700/30 bg-emerald-50/70 opacity-75'
                      : isReady
                        ? 'border-emerald-700 bg-emerald-50'
                        : 'border-amber-900/40 bg-[#FEF3C7]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-amber-950">
                        {task.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-amber-900/85">{task.description}</p>
                    </div>
                    <span className="shrink-0 rounded-lg border border-amber-900/30 bg-[#FFFBEB] px-1.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                      {progress}/{task.target}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-amber-900/40 bg-[#FFFBEB]">
                    <div
                      className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="flex flex-col gap-0.5 text-[11px] font-extrabold text-amber-900">
                      <span className="flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                        +{task.rewardGold}G • +{task.rewardXp} XP • +{task.rewardRep} Rep
                      </span>
                      {task.rewardItems?.length > 0 && (
                        <span className="pl-4 text-[10px] font-bold text-emerald-800">
                          {task.rewardItems.map((item) => {
                            const owned = [...state.inventory.seeds, ...state.inventory.runes].find(
                              (entry) => entry.id === item.id
                            );
                            return `+${item.qty} ${owned?.name || item.id.replaceAll('_', ' ')}`;
                          }).join(' • ')}
                        </span>
                      )}
                    </span>

                    {task.claimed ? (
                      <span className="flex items-center gap-1 text-xs font-extrabold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => claimTaskReward(activeTab, task.id)}
                        className={`rounded-xl border-2 px-2.5 py-1 text-xs font-extrabold transition ${
                          isReady
                            ? 'cursor-pointer border-b-4 border-amber-900 bg-[#10B981] text-white hover:bg-emerald-600'
                            : 'cursor-not-allowed border-amber-900/20 bg-[#FFFBEB] text-amber-800/60'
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
        </div>
      )}
    </div>
  );
}
