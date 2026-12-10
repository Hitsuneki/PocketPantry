import { ChevronLeft, FlaskConical, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { RuneAltarVesselSvg } from '../assets/IsometricSprites';
import AlchemyCraftStage from './AlchemyCraftStage';

export default function RuneAltarView() {
  const { setAlchemySubView } = useGame();

  return (
    <AlchemyCraftStage
      mode="runes"
      slotCount={4}
      minRequired={4}
      slotLabel="Sigil"
      title="Arcane Rune Inscription Altar · Combine 4 Reagents"
      badgeIcon={<Sparkles className="h-3.5 w-3.5" />}
      bgClass="bg-[radial-gradient(ellipse_at_top,#c7d2fe_0%,#ede9fe_48%,#fde68a_100%)]"
      earClass="bg-indigo-400"
      actionLabel="Inscribe"
      actionBtnClass="bg-[#4F46E5] hover:bg-indigo-700"
      renderVessel={(active) => <RuneAltarVesselSvg active={active} />}
      edgeArrow={
        <button
          type="button"
          onClick={() => setAlchemySubView('cauldron')}
          aria-label="Back to Enchanted Cauldron"
          className="fixed left-4 top-[calc(50%+64px)] z-30 flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2.5 text-xs font-extrabold text-[#4A3525] shadow-xl transition hover:-translate-y-0.5 hover:bg-violet-100"
        >
          <ChevronLeft className="h-4 w-4 text-[#7C3AED]" />
          <FlaskConical className="h-4 w-4 text-[#7C3AED]" />
          <span className="font-display tracking-wide">CAULDRON</span>
        </button>
      }
    />
  );
}
