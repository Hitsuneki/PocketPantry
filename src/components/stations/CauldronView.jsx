import { ChevronRight, FlaskConical, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { AlchemyAnvilCauldronSvg } from '../assets/IsometricSprites';
import AlchemyCraftStage from './AlchemyCraftStage';

export default function CauldronView() {
  const { setAlchemySubView } = useGame();

  return (
    <AlchemyCraftStage
      mode="cauldron"
      slotCount={6}
      minRequired={2}
      slotLabel="Ingredient"
      title="Enchanted Cauldron · Coffee, Elixirs & Flora Evolution"
      badgeIcon={<FlaskConical className="h-3.5 w-3.5" />}
      bgClass="bg-[radial-gradient(ellipse_at_top,#ddd6fe_0%,#f3ead8_50%,#fde68a_100%)]"
      earClass="bg-violet-400"
      actionLabel="Brew"
      actionBtnClass="bg-[#7C3AED] hover:bg-violet-700"
      renderVessel={(active) => <AlchemyAnvilCauldronSvg brewing={active} />}
      edgeArrow={
        <button
          type="button"
          onClick={() => setAlchemySubView('runes')}
          aria-label="Switch to Rune Inscription Altar"
          className="fixed right-4 top-1/2 z-30 flex -translate-y-1/2 cursor-pointer items-center gap-2 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3.5 py-2.5 text-xs font-extrabold text-[#4A3525] shadow-xl transition hover:-translate-y-[52%] hover:bg-violet-100"
        >
          <Sparkles className="h-4 w-4 text-[#7C3AED]" />
          <span className="font-display tracking-wide">RUNES</span>
          <ChevronRight className="h-4 w-4 text-[#7C3AED]" />
        </button>
      }
    />
  );
}
