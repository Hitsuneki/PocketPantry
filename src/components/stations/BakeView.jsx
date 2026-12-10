import { ChevronRight, Croissant } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { BakeOvenStationSvg } from '../assets/IsometricSprites';
import GameIcon from '../assets/GameIcon';
import KitchenCraftStage from './KitchenCraftStage';

export default function BakeView() {
  const { setKitchenSubView } = useGame();

  return (
    <KitchenCraftStage
      stationWing="bake"
      title="Patisserie Bakery Hearth · Oven"
      badgeIcon={<Croissant className="h-3.5 w-3.5" />}
      badgeToneClass="text-[#C86D51]"
      bgClass="bg-[radial-gradient(ellipse_at_top,#fed7aa_0%,#fffbeb_48%,#fde68a_100%)]"
      earAccentClass="bg-[#D99B52]"
      actionBtnClass="bg-[#C86D51] hover:bg-orange-700"
      leftPetId="cinnamon_bun"
      rightCritterId="fox"
      renderVessel={(active) => <BakeOvenStationSvg warm={active} />}
      edgeArrow={
        <button
          type="button"
          onClick={() => setKitchenSubView('cook')}
          aria-label="Switch to Cook Stove Station"
          className="fixed right-4 top-1/2 z-30 flex -translate-y-1/2 cursor-pointer items-center gap-2 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3.5 py-2.5 text-xs font-extrabold text-[#4A3525] shadow-xl transition hover:-translate-y-[52%] hover:bg-[#FDE68A]"
        >
          <GameIcon name="cook" className="h-4 w-4 text-[#C86D51]" />
          <span className="font-display tracking-wide">COOK</span>
          <ChevronRight className="h-4 w-4 text-[#C86D51]" />
        </button>
      }
    />
  );
}
