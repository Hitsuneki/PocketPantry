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
      title="Enchanted Cauldron · Brews & Alchemy"
      badgeIcon={<FlaskConical className="h-4 w-4" />}
      actionLabel="Brew"
      renderVessel={(active) => <AlchemyAnvilCauldronSvg brewing={active} />}
      edgeArrow={
        <div className="fixed right-4 top-1/2 z-30 -translate-y-1/2 lg:right-[376px]">
          <button
            type="button"
            data-tutorial="edge-arrow-runes"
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
