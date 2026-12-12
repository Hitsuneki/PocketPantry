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
      badgeIcon={<Flame className="h-4 w-4" />}
      badgeToneClass="text-sage-deep"
      bgClass="bg-[radial-gradient(ellipse_at_top,#f6eedb_0%,#f2ede0_52%,#e7e3d1_100%)]"
      earAccentClass="bg-sage"
      actionBtnClass="cozy-pill-dark"
      leftPetId="sprout_cat"
      rightCritterId="fox"
      renderVessel={(active) => <HearthCookingPotSvg simmering={active} />}
      edgeArrow={
        <div className="fixed left-4 top-[calc(50%+88px)] z-30">
          <button
            type="button"
            onClick={() => setKitchenSubView('bake')}
            aria-label="Back to Bake Oven Station"
            title="Back to Bake Oven Station"
            className="cozy-hud-btn px-4 text-xs"
          >
            <ChevronLeft className="h-4 w-4 text-amber-ink" />
            <GameIcon name="oven" className="h-4 w-4" />
            <span className="font-display tracking-wide">BAKE</span>
          </button>
        </div>
      }
    />
  );
}
