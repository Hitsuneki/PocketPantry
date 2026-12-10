import { ChevronLeft, Flame } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { HearthCookingPotSvg } from '../assets/IsometricSprites';
import GameIcon from '../assets/GameIcon';
import KitchenCraftStage from './KitchenCraftStage';

export default function CookView() {
  const { setKitchenSubView } = useGame();

  return (
    <KitchenCraftStage
      stationWing="cook"
      title="Hearthcraft Savory Range · Stove"
      badgeIcon={<Flame className="h-3.5 w-3.5" />}
      badgeToneClass="text-[#B45309]"
      bgClass="bg-[radial-gradient(ellipse_at_top,#fde68a_0%,#f3ead8_48%,#fed7aa_100%)]"
      earAccentClass="bg-[#8EA276]"
      actionBtnClass="bg-[#D97706] hover:bg-amber-700"
      leftPetId="sprout_cat"
      rightCritterId="fox"
      renderVessel={(active) => <HearthCookingPotSvg simmering={active} />}
      edgeArrow={
        <button
          type="button"
          onClick={() => setKitchenSubView('bake')}
          aria-label="Back to Bake Oven Station"
          className="fixed left-4 top-[calc(50%+64px)] z-30 flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2.5 text-xs font-extrabold text-[#4A3525] shadow-xl transition hover:-translate-y-0.5 hover:bg-[#FDE68A]"
        >
          <ChevronLeft className="h-4 w-4 text-[#C86D51]" />
          <GameIcon name="oven" className="h-4 w-4" />
          <span className="font-display tracking-wide">BAKE</span>
        </button>
      }
    />
  );
}
