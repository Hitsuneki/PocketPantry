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
      badgeIcon={<Croissant className="h-4 w-4" />}
      badgeToneClass="text-amber-ink"
      bgClass="bg-[radial-gradient(ellipse_at_top,#fbf2dc_0%,#f2ede0_52%,#ebe1cc_100%)]"
      earAccentClass="bg-tan"
      actionBtnClass="cozy-pill-dark"
      leftPetId="cinnamon_bun"
      rightCritterId="fox"
      renderVessel={(active) => <BakeOvenStationSvg warm={active} />}
      edgeArrow={
        <div className="fixed right-4 top-1/2 z-30 -translate-y-1/2 lg:right-[376px]">
          <button
            type="button"
            data-tutorial="edge-arrow-cook"
            onClick={() => setKitchenSubView('cook')}
            aria-label="Switch to Cook Stove Station"
            title="Switch to Cook Stove Station"
            className="cozy-hud-btn px-4 text-xs"
          >
            <GameIcon name="cook" className="h-4 w-4 text-amber-ink" />
            <span className="font-display tracking-wide">COOK</span>
            <ChevronRight className="h-4 w-4 text-amber-ink" />
          </button>
        </div>
      }
    />
  );
}
