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
      badgeIcon={<Sparkles className="h-4 w-4" />}
      bgClass="bg-[radial-gradient(ellipse_at_top,#e5e2f3_0%,#efead9_52%,#e8e1cf_100%)]"
      earClass="bg-lilac"
      actionLabel="Inscribe"
      actionBtnClass="cozy-pill-dark"
      renderVessel={(active) => <RuneAltarVesselSvg active={active} />}
      edgeArrow={
        <div className="fixed left-4 top-[calc(50%+64px)] z-30">
          <button
            type="button"
            onClick={() => setAlchemySubView('cauldron')}
            aria-label="Back to Enchanted Cauldron"
            title="Back to Enchanted Cauldron"
            className="cozy-hud-btn px-4 text-xs"
          >
            <ChevronLeft className="h-4 w-4 text-lilac" />
            <FlaskConical className="h-4 w-4 text-lilac" />
            <span className="font-display tracking-wide">CAULDRON</span>
          </button>
        </div>
      }
    />
  );
}
