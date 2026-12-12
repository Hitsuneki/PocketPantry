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
      badgeIcon={<FlaskConical className="h-4 w-4" />}
      bgClass="bg-[radial-gradient(ellipse_at_top,#ede7f5_0%,#f2ede0_52%,#eae3d2_100%)]"
      earClass="bg-lilac"
      actionLabel="Brew"
      actionBtnClass="cozy-pill-dark"
      renderVessel={(active) => <AlchemyAnvilCauldronSvg brewing={active} />}
      edgeArrow={
        <div className="fixed right-4 top-1/2 z-30 -translate-y-1/2">
          <button
            type="button"
            onClick={() => setAlchemySubView('runes')}
            aria-label="Switch to Rune Inscription Altar"
            title="Switch to Rune Inscription Altar"
            className="cozy-hud-btn px-4 text-xs"
          >
            <Sparkles className="h-4 w-4 text-lilac" />
            <span className="font-display tracking-wide">RUNES</span>
            <ChevronRight className="h-4 w-4 text-lilac" />
          </button>
        </div>
      }
    />
  );
}
