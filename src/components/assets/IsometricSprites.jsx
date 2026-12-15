import { WALL_HEIGHT } from '../../data/seedData';
import { getCustomerAssetUrl, getStaffAssetUrl } from '../../data/cafeAssetManifest';

export const TILE_W = 84;
export const TILE_H = 42;
export const WALL_UNIT_H = 21; // 7 units = 147px tall

function getFloorBevelSvgPath(showLeftBevel, showRightBevel) {
  if (showLeftBevel && showRightBevel) return 'M42 0 84 21 84 27 42 48 0 27 0 21Z';
  if (showLeftBevel) return 'M42 0 84 21 42 42 42 48 0 27 0 21Z';
  if (showRightBevel) return 'M42 0 84 21 84 27 42 48 42 42 0 21Z';
  return 'M42 0 84 21 42 42 0 21Z';
}

export function IsoFloorTile({
  swatch,
  assetKey = 'default',
  isHovered,
  isSelected,
  validChair,
  invalidChair,
  customizeMode,
  showLeftBevel = false,
  showRightBevel = false,
}) {
  const light = swatch?.light || '#FDE68A';
  const mid = swatch?.mid || '#F59E0B';
  const dark = swatch?.dark || '#D97706';
  const grout = swatch?.grout || '#B45309';
  const clipId = `floor-asset-${assetKey}`;
  const clipPathD = getFloorBevelSvgPath(showLeftBevel, showRightBevel);

  return (
    <svg width={TILE_W} height={TILE_H + 8} viewBox="0 0 84 50" className="overflow-visible block">
      {swatch?.assetUrl ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d={clipPathD} />
            </clipPath>
          </defs>
          <image
            href={swatch.assetUrl}
            x="-3.5"
            y="-11"
            width="91"
            height="70"
            preserveAspectRatio="none"
            clipPath={`url(#${clipId})`}
          />
        </>
      ) : (
        <>
          {showLeftBevel && (
            <polygon points="0,21 42,42 42,48 0,27" fill={dark} stroke="#78350F" strokeWidth="1" />
          )}
          {showRightBevel && (
            <polygon points="42,42 84,21 84,27 42,48" fill={grout} stroke="#78350F" strokeWidth="1" />
          )}
          <polygon
            points="42,0 84,21 42,42 0,21"
            fill={light}
            stroke={isHovered ? '#F59E0B' : '#92400E'}
            strokeWidth={isHovered ? '2' : '1'}
          />
          {swatch?.pattern === 'plank' && (
            <g stroke={mid} strokeWidth="1.2" opacity="0.65">
              <line x1="21" y1="10.5" x2="63" y2="31.5" />
              <line x1="10.5" y1="15.75" x2="52.5" y2="36.75" />
              <line x1="31.5" y1="5.25" x2="73.5" y2="26.25" />
            </g>
          )}
          {swatch?.pattern === 'checker' && (
            <g>
              <polygon points="42,0 63,10.5 42,21 21,10.5" fill={mid} opacity="0.85" />
              <polygon points="42,21 63,31.5 42,42 21,31.5" fill={mid} opacity="0.85" />
            </g>
          )}
          {swatch?.pattern === 'stone' && (
            <g fill={mid} opacity="0.55" stroke={grout} strokeWidth="0.7">
              <polygon points="42,4 58,12 42,20 26,12" />
              <polygon points="22,15 38,23 22,31 6,23" />
              <polygon points="62,15 76,22 62,29 48,22" />
            </g>
          )}
        </>
      )}

      {/* Valid / Invalid Chair Floor Ring */}
      {validChair && (
        <ellipse
          cx="42"
          cy="22"
          rx="27"
          ry="13.5"
          fill="#10B981"
          fillOpacity="0.24"
          stroke="#10B981"
          strokeWidth="2.5"
        />
      )}
      {invalidChair && (
        <ellipse
          cx="42"
          cy="22"
          rx="27"
          ry="13.5"
          fill="#F43F5E"
          fillOpacity="0.22"
          stroke="#F43F5E"
          strokeWidth="2.2"
          strokeDasharray="4 3"
        />
      )}

      {/* Hover / Selected Highlight */}
      {(isHovered || isSelected) && (
        <polygon
          points="42,1.5 81.5,21 42,40.5 2.5,21"
          fill={customizeMode ? '#10B981' : '#F59E0B'}
          fillOpacity={isSelected ? '0.26' : '0.18'}
          stroke={isSelected ? '#059669' : '#F59E0B'}
          strokeWidth="2.2"
        />
      )}
    </svg>
  );
}

/**
 * Renders one column of the 7-tile-high isometric back wall.
 * side = 'left' (along col=0, stepping down-left) or 'right' (along row=0, stepping down-right)
 */
export function IsoWallSegment({ side, index, swatch }) {
  const totalH = WALL_HEIGHT * WALL_UNIT_H; // 147px
  const w = TILE_W / 2; // 42
  const h = TILE_H / 2; // 21
  const svgH = totalH + h + 8;

  const topColor = swatch?.top || '#FEF3C7';
  const bottomColor = swatch?.bottom || '#D97706';
  const trimColor = swatch?.trim || '#78350F';
  const accentColor = swatch?.accent || '#FDE68A';

  // Left wall runs from top-right (42,0) down-left to (0,21)
  // Right wall runs from top-left (0,0) down-right to (42,21)
  const pTop =
    side === 'left'
      ? `0,${h} ${w},0 ${w},${totalH} 0,${totalH + h}`
      : `0,0 ${w},${h} ${w},${totalH + h} 0,${totalH}`;

  const wainscotY = WALL_UNIT_H * 4.5; // Bottom 2.5 units are wood wainscoting
  const pWainscot =
    side === 'left'
      ? `0,${wainscotY + h} ${w},${wainscotY} ${w},${totalH} 0,${totalH + h}`
      : `0,${wainscotY} ${w},${wainscotY + h} ${w},${totalH + h} 0,${totalH}`;

  const hasWindow = swatch?.variant_id === 'window' || (!swatch?.variant_id && (index === 3 || index === 8));
  const hasDoor = swatch?.variant_id === 'door';
  const hasPillar = swatch?.variant_id === 'pillar';
  const hasGarland = !swatch?.variant_id && (index === 2 || index === 5 || index === 9);

  return (
    <svg width={w + 2} height={svgH} viewBox={`0 0 ${w} ${svgH}`} className="overflow-visible block">
      {/* Main Wall Face */}
      <polygon points={pTop} fill={topColor} stroke={trimColor} strokeWidth="1.2" />

      {/* 7-tile horizontal courses */}
      {Array.from({ length: WALL_HEIGHT }).map((_, tier) => {
        const yOff = tier * WALL_UNIT_H;
        return side === 'left' ? (
          <line
            key={tier}
            x1="0"
            y1={yOff + h}
            x2={w}
            y2={yOff}
            stroke={trimColor}
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        ) : (
          <line
            key={tier}
            x1="0"
            y1={yOff}
            x2={w}
            y2={yOff + h}
            stroke={trimColor}
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        );
      })}

      {/* Wooden Wainscoting */}
      <polygon points={pWainscot} fill={bottomColor} stroke={trimColor} strokeWidth="1.2" />

      {/* Top Crown Molding */}
      {side === 'left' ? (
        <polygon points={`0,${h} ${w},0 ${w},6 0,${h + 6}`} fill={trimColor} />
      ) : (
        <polygon points={`0,0 ${w},${h} ${w},${h + 6} 0,6`} fill={trimColor} />
      )}

      {/* Wainscot Rail */}
      {side === 'left' ? (
        <line x1="0" y1={wainscotY + h} x2={w} y2={wainscotY} stroke={trimColor} strokeWidth="3" />
      ) : (
        <line x1="0" y1={wainscotY} x2={w} y2={wainscotY + h} stroke={trimColor} strokeWidth="3" />
      )}

      {/* Cozy Cottage Window */}
      {hasWindow && (
        <g transform={side === 'left' ? 'skewY(-26.565) translate(9, 48)' : 'skewY(26.565) translate(9, 27)'}>
          <rect x="0" y="0" width="24" height="36" rx="12" fill="#BAE6FD" stroke={trimColor} strokeWidth="2.4" />
          <line x1="12" y1="2" x2="12" y2="34" stroke={trimColor} strokeWidth="1.8" />
          <line x1="2" y1="18" x2="22" y2="18" stroke={trimColor} strokeWidth="1.8" />
          <circle cx="7" cy="9" r="2.2" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}

      {hasDoor && (
        <g>
          <polygon
            points={side === 'left' ? '7,87 27,76 27,135 7,146' : '15,76 35,87 35,146 15,135'}
            fill="#8B5E3C"
            stroke={trimColor}
            strokeWidth="2"
          />
          <circle cx={side === 'left' ? '23' : '19'} cy="116" r="2" fill={accentColor} />
        </g>
      )}

      {hasPillar && (
        <g>
          <polygon
            points={side === 'left' ? '4,0 13,5 13,151 4,156' : '29,5 38,0 38,156 29,151'}
            fill={trimColor}
            stroke={accentColor}
            strokeWidth="1.2"
          />
          <polygon
            points={side === 'left' ? '2,5 15,0 15,5 2,10' : '27,0 40,5 40,10 27,5'}
            fill={accentColor}
          />
        </g>
      )}

      {/* Hanging Bunting / Leaf Garland */}
      {hasGarland && (
        <g transform={side === 'left' ? 'skewY(-26.565) translate(4, 24)' : 'skewY(26.565) translate(4, 5)'}>
          <path d="M 0 2 Q 17 14 34 2" fill="none" stroke="#15803D" strokeWidth="2" />
          <circle cx="9" cy="7" r="3.2" fill="#10B981" stroke="#064E3B" strokeWidth="1" />
          <circle cx="17" cy="9" r="3.5" fill={accentColor} stroke={trimColor} strokeWidth="1" />
          <circle cx="25" cy="7" r="3.2" fill="#10B981" stroke="#064E3B" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}

export function FacingBadgeArrow({ facing, type }) {
  const defaultVectors = {
    N: { x2: 64, y2: 11 },
    E: { x2: 64, y2: 33 },
    S: { x2: 20, y2: 33 },
    W: { x2: 20, y2: 11 },
  };
  const chairVectors = {
    N: { x2: 20, y2: 11 },
    W: { x2: 64, y2: 11 },
    E: { x2: 20, y2: 33 },
    S: { x2: 64, y2: 33 },
  };
  const vectors = type === 'chair' ? chairVectors : defaultVectors;
  const v = vectors[facing] || vectors.S;
  return (
    <svg width="84" height="44" viewBox="0 0 84 44" className="pointer-events-none">
      <line
        x1="42"
        y1="22"
        x2={v.x2}
        y2={v.y2}
        stroke="#F59E0B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx={v.x2} cy={v.y2} r="4.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * Isometric Cartoon Objects (Chairs, Tables, Counters, Appliances, Pets, Staff)
 */
export function IsoObjectSprite({
  type,
  facing = 'S',
  isCooking = false,
  isReady = false,
  assetUrl,
}) {
  const smallerObject = ['oven', 'coffee_machine', 'microwave', 'refrigerator', 'table', 'chair'].includes(type);
  const spriteScale = !assetUrl && smallerObject ? 0.8 : 1;
  let sprite;
  if (assetUrl) {
    sprite = (
      <img
        src={assetUrl}
        alt=""
        draggable="false"
        className="pointer-events-none block max-w-none"
      />
    );
  } else {
    switch (type) {
      case 'table':
        sprite = <TableSprite />;
        break;
      case 'chair':
        sprite = <ChairSprite facing={facing} />;
        break;
      case 'counter':
        sprite = <CounterSprite facing={facing} />;
        break;
      case 'refrigerator':
        sprite = <RefrigeratorSprite facing={facing} />;
        break;
      case 'woven_basket':
        sprite = <WovenBasketSprite />;
        break;
      case 'pantry_crate':
        sprite = <PantryCrateSprite facing={facing} />;
        break;
      case 'decor':
        sprite = <DecorSprite />;
        break;
      case 'oven':
        sprite = <OvenSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
        break;
      case 'stove':
        sprite = <StoveSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
        break;
      case 'coffee_machine':
        sprite = <CoffeeMachineSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
        break;
      case 'microwave':
        sprite = <MicrowaveSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
        break;
      default:
        sprite = null;
    }
  }

  if (spriteScale === 1) return sprite;
  return (
    <div style={{ transform: `scale(${spriteScale})`, transformOrigin: 'bottom center' }}>
      {sprite}
    </div>
  );
}

function TableSprite() {
  return (
    <svg width="88" height="84" viewBox="0 0 88 84" className="overflow-visible pointer-events-none">
      {/* Ground shadow */}
      <ellipse cx="44" cy="66" rx="26" ry="12" fill="#78350F" fillOpacity="0.2" />
      {/* Pedestal legs */}
      <path d="M40 42 L40 65 L48 65 L48 42 Z" fill="#92400E" stroke="#451A03" strokeWidth="2" />
      <ellipse cx="44" cy="65" rx="14" ry="7" fill="#B45309" stroke="#451A03" strokeWidth="2" />
      {/* Round Tabletop */}
      <ellipse cx="44" cy="40" rx="28" ry="15" fill="#B45309" stroke="#451A03" strokeWidth="2.2" />
      <ellipse cx="44" cy="36" rx="28" ry="14" fill="#F59E0B" stroke="#451A03" strokeWidth="2.2" />
      {/* Lacy Cloth Runner */}
      <ellipse cx="44" cy="36" rx="18" ry="9" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
      {/* Tiny Vase & Flower */}
      <rect x="40" y="27" width="8" height="9" rx="3" fill="#34D399" stroke="#065F46" strokeWidth="1.5" />
      <circle cx="44" cy="24" r="4" fill="#FB7185" stroke="#881337" strokeWidth="1.4" />
      <circle cx="44" cy="24" r="1.5" fill="#FDE047" />
    </svg>
  );
}

function ChairBackrest({ facing }) {
  if (facing === 'S') {
    // Backrest on top-right edge
    return (
      <g>
        <polygon points="44,30 62,39 62,18 44,9" fill="#B45309" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="47,26 59,32 59,19 47,13" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
      </g>
    );
  }
  if (facing === 'E') {
    // Backrest on top-left edge
    return (
      <g>
        <polygon points="26,39 44,30 44,9 26,18" fill="#D97706" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="29,32 41,26 41,13 29,19" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
      </g>
    );
  }
  if (facing === 'N') {
    // Backrest on bottom-left edge (foreground)
    return (
      <g>
        <polygon points="26,42 44,51 44,29 26,20" fill="#B45309" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="29,38 41,44 41,31 29,25" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
      </g>
    );
  }
  // W: Backrest on bottom-right edge (foreground)
  return (
    <g>
      <polygon points="44,51 62,42 62,20 44,29" fill="#D97706" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="47,44 59,38 59,25 47,31" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
    </g>
  );
}

function ChairSprite({ facing }) {
  const renderFacing = { N: 'W', W: 'N', E: 'S', S: 'E' }[facing] || 'E';
  const backrestInFront = renderFacing === 'N' || renderFacing === 'W';

  return (
    <svg width="88" height="84" viewBox="0 0 88 84" className="overflow-visible pointer-events-none">
      {/* Shadow */}
      <ellipse cx="44" cy="64" rx="18" ry="9" fill="#78350F" fillOpacity="0.2" />
      {/* 4 Wooden Legs */}
      <line x1="29" y1="44" x2="29" y2="60" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="59" y1="44" x2="59" y2="60" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="44" y1="51" x2="44" y2="66" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />

      {!backrestInFront && <ChairBackrest facing={renderFacing} />}

      {/* Wooden Seat Base + Cushion */}
      <polygon points="44,32 62,41 44,50 26,41" fill="#D97706" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,34 58,41 44,48 30,41" fill="#FB7185" stroke="#881337" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Cushion Stitch */}
      <ellipse cx="44" cy="41" rx="5" ry="2.5" fill="#FECDD3" opacity="0.8" />

      {backrestInFront && <ChairBackrest facing={renderFacing} />}
    </svg>
  );
}

function CounterSprite({ facing }) {
  const showFrontTop = facing === 'S' || facing === 'E';
  return (
    <svg width="88" height="86" viewBox="0 0 88 86" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="66" rx="28" ry="14" fill="#78350F" fillOpacity="0.22" />
      {/* Left Cabinet Face */}
      <polygon points="14,35 44,50 44,72 14,57" fill="#D97706" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      {/* Right Cabinet Face */}
      <polygon points="44,50 74,35 74,57 44,72" fill="#B45309" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      {/* Cream Countertop */}
      <polygon points="44,18 75,33.5 44,49 13,33.5" fill="#FFFBEB" stroke="#451A03" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Pastry Cloche Display */}
      <ellipse cx="44" cy="31" rx="11" ry="5.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
      <path d="M34 31 C34 19, 54 19, 54 31 Z" fill="#E0F2FE" fillOpacity="0.72" stroke="#0369A1" strokeWidth="1.5" />
      <circle cx="44" cy="20" r="2.3" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
      {showFrontTop && (
        <circle cx="29" cy="54" r="2.2" fill="#FDE68A" stroke="#451A03" strokeWidth="1.2" />
      )}
    </svg>
  );
}

function RefrigeratorSprite({ facing }) {
  const doorRight = facing === 'E' || facing === 'N';
  return (
    <svg width="88" height="96" viewBox="0 0 88 96" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="72" rx="26" ry="13" fill="#4A3525" fillOpacity="0.22" />
      {/* Tall Chilled Cream-Mint Refrigerator Body */}
      <polygon points="18,22 44,35 44,74 18,61" fill="#E0F2FE" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,35 70,22 70,61 44,74" fill="#BAE6FD" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,9 70,22 44,35 18,22" fill="#FFFBEB" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Freezer Seam & Door Handles */}
      {doorRight ? (
        <>
          <line x1="44" y1="50" x2="70" y2="37" stroke="#4A3525" strokeWidth="1.8" />
          <line x1="50" y1="35" x2="50" y2="42" stroke="#D99B52" strokeWidth="3" strokeLinecap="round" />
          <line x1="50" y1="52" x2="50" y2="62" stroke="#D99B52" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="18" y1="37" x2="44" y2="50" stroke="#4A3525" strokeWidth="1.8" />
          <line x1="38" y1="35" x2="38" y2="42" stroke="#D99B52" strokeWidth="3" strokeLinecap="round" />
          <line x1="38" y1="52" x2="38" y2="62" stroke="#D99B52" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {/* Snowflake Badge */}
      <circle cx="44" cy="22" r="4.5" fill="#38BDF8" stroke="#4A3525" strokeWidth="1.4" />
    </svg>
  );
}

function WovenBasketSprite() {
  return (
    <svg width="88" height="84" viewBox="0 0 88 84" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="65" rx="23" ry="11.5" fill="#4A3525" fillOpacity="0.22" />
      {/* Woven Basket Tub */}
      <path d="M22 44 C22 64, 66 64, 66 44 Z" fill="#D99B52" stroke="#4A3525" strokeWidth="2.2" />
      <ellipse cx="44" cy="44" rx="22" ry="10.5" fill="#FDE68A" stroke="#4A3525" strokeWidth="2.2" />
      {/* Weave Lines */}
      <path d="M26 51 Q44 59 62 51" fill="none" stroke="#92400E" strokeWidth="1.6" />
      <path d="M29 56 Q44 63 59 56" fill="none" stroke="#92400E" strokeWidth="1.5" />
      {/* Cozy Fresh Goods Peeking Out */}
      <circle cx="37" cy="43" r="5" fill="#FB7185" stroke="#4A3525" strokeWidth="1.5" />
      <circle cx="48" cy="41" r="5.5" fill="#8EA276" stroke="#4A3525" strokeWidth="1.5" />
      <circle cx="43" cy="46" r="4.5" fill="#F59E0B" stroke="#4A3525" strokeWidth="1.5" />
      {/* Arch Handle */}
      <path d="M24 43 C24 22, 64 22, 64 43" fill="none" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

function PantryCrateSprite({ facing }) {
  const labelRight = facing === 'E' || facing === 'N';
  return (
    <svg width="88" height="86" viewBox="0 0 88 86" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="66" rx="25" ry="12.5" fill="#4A3525" fillOpacity="0.22" />
      {/* Wooden Dry Crate */}
      <polygon points="18,38 44,51 44,71 18,58" fill="#D99B52" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,51 70,38 70,58 44,71" fill="#B45309" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,25 70,38 44,51 18,38" fill="#FDE68A" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Slat Braces */}
      <line x1="18" y1="48" x2="44" y2="61" stroke="#78350F" strokeWidth="2" />
      <line x1="44" y1="61" x2="70" y2="48" stroke="#78350F" strokeWidth="2" />
      {/* Flour / Herb Jars on Top */}
      <rect x={labelRight ? '46' : '32'} y="28" width="9" height="10" rx="3" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.6" />
      <circle cx={labelRight ? '50.5' : '36.5'} cy="28" r="3" fill="#8EA276" stroke="#4A3525" strokeWidth="1.4" />
    </svg>
  );
}

function DecorSprite() {
  return (
    <svg width="88" height="84" viewBox="0 0 88 84" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="67" rx="20" ry="9" fill="#4A3525" fillOpacity="0.2" />
      <path d="M31 49 L57 49 L53 67 Q44 73 35 67 Z" fill="#C86D51" stroke="#4A3525" strokeWidth="2" />
      <ellipse cx="44" cy="49" rx="13" ry="5" fill="#D99B52" stroke="#4A3525" strokeWidth="1.8" />
      <path d="M44 50 C42 35 34 31 30 28 C29 39 34 46 44 50Z" fill="#8EA276" stroke="#4F6D4E" strokeWidth="1.7" />
      <path d="M44 50 C45 35 54 30 59 28 C60 39 54 47 44 50Z" fill="#A3B77E" stroke="#4F6D4E" strokeWidth="1.7" />
      <path d="M44 50 C39 37 41 28 44 23 C50 33 49 43 44 50Z" fill="#4F6D4E" stroke="#36513B" strokeWidth="1.7" />
    </svg>
  );
}

function OvenSprite({ facing, isCooking, isReady }) {
  const faceRight = facing === 'E' || facing === 'N';
  return (
    <svg width="88" height="92" viewBox="0 0 88 92" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="70" rx="28" ry="14" fill="#78350F" fillOpacity="0.24" />
      {/* Chimney Pipe */}
      <rect x="38" y="4" width="12" height="22" rx="3" fill="#78350F" stroke="#451A03" strokeWidth="2" />
      <ellipse cx="44" cy="4" rx="7" ry="3.2" fill="#92400E" stroke="#451A03" strokeWidth="1.8" />
      {/* Oven Body */}
      <polygon points="15,38 44,53 44,76 15,61" fill="#EA580C" stroke="#451A03" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,53 73,38 73,61 44,76" fill="#C2410C" stroke="#451A03" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,21 73,36 44,51 15,36" fill="#FDBA74" stroke="#451A03" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Oven Glass Window */}
      {faceRight ? (
        <polygon points="50,55 68,46 68,58 50,67" fill={isCooking || isReady ? '#FDE047' : '#451A03'} stroke="#451A03" strokeWidth="1.8" />
      ) : (
        <polygon points="20,46 38,55 38,67 20,58" fill={isCooking || isReady ? '#FDE047' : '#451A03'} stroke="#451A03" strokeWidth="1.8" />
      )}
      {/* Burner Ring on Top */}
      <ellipse cx="44" cy="36" rx="11" ry="5.5" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
      {isCooking && (
        <g className="animate-float-slow">
          <circle cx="41" cy="-2" r="4" fill="#FFFBEB" opacity="0.8" />
          <circle cx="48" cy="-8" r="5" fill="#FFFBEB" opacity="0.65" />
        </g>
      )}
    </svg>
  );
}

function StoveSprite({ facing, isCooking, isReady }) {
  const faceRight = facing === 'E' || facing === 'N';
  return (
    <svg width="88" height="92" viewBox="0 0 88 92" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="70" rx="28" ry="14" fill="#78350F" fillOpacity="0.24" />
      {/* Cast-Iron Stove Body */}
      <polygon points="14,39 44,54 44,74 14,59" fill="#57534E" stroke="#292524" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="44,54 74,39 74,59 44,74" fill="#44403C" stroke="#292524" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Top Range Plate */}
      <polygon points="44,24 74,39 44,54 14,39" fill="#78716C" stroke="#292524" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Control Knobs & Hearth Trim */}
      {faceRight ? (
        <g>
          <polygon points="49,56 69,46 69,57 49,67" fill="#D97706" stroke="#292524" strokeWidth="1.6" />
          <circle cx="54" cy="52" r="1.9" fill="#FDE68A" />
          <circle cx="62" cy="48" r="1.9" fill="#FDE68A" />
        </g>
      ) : (
        <g>
          <polygon points="19,46 39,56 39,67 19,57" fill="#D97706" stroke="#292524" strokeWidth="1.6" />
          <circle cx="26" cy="48" r="1.9" fill="#FDE68A" />
          <circle cx="34" cy="52" r="1.9" fill="#FDE68A" />
        </g>
      )}
      {/* Twin Iron Burners */}
      <ellipse cx="35" cy="39" rx="7" ry="3.8" fill={isCooking ? '#FB923C' : '#292524'} stroke="#292524" strokeWidth="1.5" />
      <ellipse cx="53" cy="39" rx="7" ry="3.8" fill={isCooking || isReady ? '#F59E0B' : '#292524'} stroke="#292524" strokeWidth="1.5" />
      {/* Simmering Copper Skillet / Pot */}
      <ellipse cx="53" cy="37" rx="7.5" ry="4" fill="#C86D51" stroke="#451A03" strokeWidth="1.6" />
      <path d="M45.5 31 L45.5 37 A7.5 4 0 0 0 60.5 37 L60.5 31 Z" fill="#EA580C" stroke="#451A03" strokeWidth="1.6" />
      <ellipse cx="53" cy="31" rx="7.5" ry="3.8" fill={isCooking || isReady ? '#FDE68A' : '#9A3412'} stroke="#451A03" strokeWidth="1.5" />
      {(isCooking || isReady) && (
        <g className="animate-float-slow">
          <circle cx="50" cy="18" r="3.2" fill="#FFFBEB" opacity="0.85" />
          <circle cx="56" cy="11" r="4" fill="#FDE68A" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}

function CoffeeMachineSprite({ facing, isCooking, isReady }) {
  const spoutLeft = facing === 'S' || facing === 'W';
  return (
    <svg width="88" height="90" viewBox="0 0 88 90" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="68" rx="25" ry="12" fill="#78350F" fillOpacity="0.22" />
      {/* Base */}
      <polygon points="18,43 44,56 44,72 18,59" fill="#92400E" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,56 70,43 70,59 44,72" fill="#78350F" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,30 70,43 44,56 18,43" fill="#FDE68A" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      {/* Brass Boiler Tank */}
      <rect x="33" y="16" width="22" height="24" rx="7" fill="#F59E0B" stroke="#451A03" strokeWidth="2" />
      <ellipse cx="44" cy="16" rx="11" ry="5" fill="#FDE68A" stroke="#451A03" strokeWidth="2" />
      {/* Gauge */}
      <circle cx={spoutLeft ? '39' : '49'} cy="27" r="4" fill="#FFFBEB" stroke="#451A03" strokeWidth="1.4" />
      {/* Cute Mug */}
      <rect x={spoutLeft ? '26' : '54'} y="40" width="8" height="8" rx="2" fill="#FFFBEB" stroke="#451A03" strokeWidth="1.5" />
      {(isCooking || isReady) && (
        <path d="M40 9 Q44 3 40 -2 M47 9 Q51 3 47 -2" stroke="#FFFBEB" strokeWidth="2.5" fill="none" strokeLinecap="round" className="animate-float-slow" />
      )}
    </svg>
  );
}

function MicrowaveSprite({ facing, isCooking, isReady }) {
  const faceRight = facing === 'E' || facing === 'N';
  return (
    <svg width="88" height="86" viewBox="0 0 88 86" className="overflow-visible pointer-events-none">
      <ellipse cx="44" cy="66" rx="26" ry="12.5" fill="#78350F" fillOpacity="0.22" />
      {/* Side Table Stand */}
      <polygon points="16,44 44,58 44,70 16,56" fill="#D97706" stroke="#451A03" strokeWidth="2" />
      <polygon points="44,58 72,44 72,56 44,70" fill="#B45309" stroke="#451A03" strokeWidth="2" />
      {/* Microwave Box */}
      <polygon points="18,30 44,43 44,59 18,46" fill="#FFFBEB" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,43 70,30 70,46 44,59" fill="#FEF3C7" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,18 70,30 44,43 18,30" fill="#FDE68A" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      {/* Glowing Window */}
      {faceRight ? (
        <polygon points="48,45 64,37 64,46 48,54" fill={isCooking || isReady ? '#FB923C' : '#334155'} stroke="#451A03" strokeWidth="1.6" />
      ) : (
        <polygon points="22,37 38,45 38,54 22,46" fill={isCooking || isReady ? '#FB923C' : '#334155'} stroke="#451A03" strokeWidth="1.6" />
      )}
      {isReady && (
        <circle cx="44" cy="12" r="4.5" fill="#10B981" stroke="#FFFBEB" strokeWidth="1.8" className="animate-bounce" />
      )}
    </svg>
  );
}

export function PetSprite({ petId }) {
  if (petId === 'honey_pup') {
    return (
      <svg width="56" height="56" viewBox="0 0 56 56" className="overflow-visible animate-float-slow">
        <ellipse cx="28" cy="48" rx="14" ry="6" fill="#78350F" fillOpacity="0.22" />
        {/* Body */}
        <ellipse cx="28" cy="37" rx="13" ry="9" fill="#F59E0B" stroke="#451A03" strokeWidth="2" />
        {/* Head */}
        <circle cx="28" cy="24" r="10.5" fill="#FBBF24" stroke="#451A03" strokeWidth="2" />
        {/* Ears */}
        <polygon points="18,19 15,8 24,14" fill="#D97706" stroke="#451A03" strokeWidth="1.8" />
        <polygon points="38,19 41,8 32,14" fill="#D97706" stroke="#451A03" strokeWidth="1.8" />
        {/* Snout */}
        <ellipse cx="28" cy="27" rx="5" ry="3.5" fill="#FFFBEB" />
        <circle cx="24" cy="23" r="1.6" fill="#451A03" />
        <circle cx="32" cy="23" r="1.6" fill="#451A03" />
        <circle cx="28" cy="26" r="1.6" fill="#451A03" />
      </svg>
    );
  }
  if (petId === 'cinnamon_bun') {
    return (
      <svg width="56" height="56" viewBox="0 0 56 56" className="overflow-visible animate-float-slow">
        <ellipse cx="28" cy="48" rx="13" ry="6" fill="#78350F" fillOpacity="0.22" />
        <ellipse cx="28" cy="38" rx="11" ry="9" fill="#FEF3C7" stroke="#451A03" strokeWidth="2" />
        <circle cx="28" cy="26" r="9.5" fill="#FFFBEB" stroke="#451A03" strokeWidth="2" />
        {/* Lop Ears */}
        <ellipse cx="18" cy="26" rx="3.8" ry="8" transform="rotate(14 18 26)" fill="#FDE68A" stroke="#451A03" strokeWidth="1.8" />
        <ellipse cx="38" cy="26" rx="3.8" ry="8" transform="rotate(-14 38 26)" fill="#FDE68A" stroke="#451A03" strokeWidth="1.8" />
        <circle cx="24.5" cy="25" r="1.6" fill="#451A03" />
        <circle cx="31.5" cy="25" r="1.6" fill="#451A03" />
        <ellipse cx="28" cy="28" rx="1.6" ry="1.1" fill="#FB7185" />
      </svg>
    );
  }
  // Default: Sprout Cat
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="overflow-visible animate-float-slow">
      <ellipse cx="28" cy="48" rx="13" ry="6" fill="#78350F" fillOpacity="0.22" />
      <ellipse cx="28" cy="38" rx="11" ry="9" fill="#FFFBEB" stroke="#451A03" strokeWidth="2" />
      <circle cx="28" cy="25" r="10" fill="#FFFBEB" stroke="#451A03" strokeWidth="2" />
      <polygon points="19,19 18,10 25,15" fill="#F59E0B" stroke="#451A03" strokeWidth="1.8" />
      <polygon points="37,19 38,10 31,15" fill="#78350F" stroke="#451A03" strokeWidth="1.8" />
      {/* Sprout Leaf */}
      <path d="M28 15 L28 9" stroke="#059669" strokeWidth="2" />
      <ellipse cx="31.5" cy="9" rx="4" ry="2.2" transform="rotate(-20 31.5 9)" fill="#10B981" stroke="#064E3B" strokeWidth="1.2" />
      <circle cx="24.5" cy="24.5" r="1.6" fill="#451A03" />
      <circle cx="31.5" cy="24.5" r="1.6" fill="#451A03" />
      <circle cx="28" cy="26.5" r="1.2" fill="#FB7185" />
    </svg>
  );
}

export function StaffSprite({ role, fur, staffId }) {
  const staffAssetUrl = getStaffAssetUrl(role, staffId);
  if (staffAssetUrl) {
    return (
      <div className="relative h-[74px] w-[64px] select-none animate-float-slow">
        <div className="pointer-events-none absolute bottom-[3px] left-1/2 h-[12px] w-[28px] -translate-x-1/2 rounded-full bg-[#4A3525]/24" />
        <img
          src={staffAssetUrl}
          alt={role}
          width={64}
          height={74}
          draggable={false}
          className="relative h-full w-full object-contain drop-shadow-sm"
        />
      </div>
    );
  }

  const isMaid = role === 'Maid';
  const isWaiter = role === 'Waiter';
  const isChef = role === 'Chef';
  const tunicFill = isMaid ? '#4F6D4E' : isWaiter ? '#C86D51' : isChef ? '#D99B52' : '#7C3AED';
  const headFill = fur || (isMaid ? '#FDE68A' : isWaiter ? '#D99B52' : '#D6D3D1');

  return (
    <svg width="64" height="74" viewBox="0 0 64 74" className="overflow-visible animate-float-slow">
      <ellipse cx="32" cy="66" rx="14" ry="6" fill="#4A3525" fillOpacity="0.24" />
      {/* Apron / Tunic */}
      <path
        d="M20 43 C20 35, 44 35, 44 43 L46 62 L18 62 Z"
        fill={tunicFill}
        stroke="#4A3525"
        strokeWidth="2.2"
      />
      <rect x="26" y="43" width="12" height="17" rx="3" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.5" />
      {/* Critter Head */}
      <circle cx="32" cy="27" r="11" fill={headFill} stroke="#4A3525" strokeWidth="2.2" />
      {/* Ears */}
      <circle cx="23" cy="18" r="4" fill={headFill} stroke="#4A3525" strokeWidth="1.8" />
      <circle cx="41" cy="18" r="4" fill={headFill} stroke="#4A3525" strokeWidth="1.8" />
      {/* Eyes & Smile */}
      <circle cx="28" cy="27" r="1.7" fill="#4A3525" />
      <circle cx="36" cy="27" r="1.7" fill="#4A3525" />
      <path d="M30 30 Q32 32 34 30" fill="none" stroke="#4A3525" strokeWidth="1.4" strokeLinecap="round" />

      {/* Role Hat & Prop */}
      {isMaid && (
        <g>
          <path d="M23 18 Q32 10 41 18 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.8" />
          {/* Feather Duster */}
          <line x1="47" y1="36" x2="54" y2="54" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="46" cy="34" rx="5.5" ry="4" fill="#FDE68A" stroke="#4A3525" strokeWidth="1.5" />
        </g>
      )}
      {isWaiter && (
        <g>
          <path d="M29 36 L35 36 L32 39 Z" fill="#C86D51" stroke="#4A3525" strokeWidth="1.2" />
          {/* Serving Tray + Cloche */}
          <ellipse cx="50" cy="43" rx="10" ry="4" fill="#D99B52" stroke="#4A3525" strokeWidth="1.8" />
          <path d="M44 43 C44 35, 56 35, 56 43 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.5" />
        </g>
      )}
      {isChef && (
        <g>
          {/* Tall Chef Toque */}
          <path d="M23 18 C20 8, 44 8, 41 18 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.8" />
          <rect x="24" y="15" width="16" height="4" rx="1.5" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.4" />
          {/* Wooden Spoon */}
          <line x1="48" y1="36" x2="53" y2="54" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="48" cy="34" rx="4" ry="5" fill="#D99B52" stroke="#4A3525" strokeWidth="1.4" />
        </g>
      )}
      {!isMaid && !isWaiter && !isChef && (
        <rect x="24" y="12" width="16" height="6" rx="2" fill="#D99B52" stroke="#4A3525" strokeWidth="1.8" />
      )}
    </svg>
  );
}

export function CustomerCritterSprite({ critterId = 'squirrel', isSeated = false }) {
  const customerAssetUrl = getCustomerAssetUrl(critterId);
  if (customerAssetUrl) {
    return (
      <img
        src={customerAssetUrl}
        width="64"
        height="74"
        alt=""
        draggable="false"
        className={`h-[74px] w-[64px] shrink-0 object-contain overflow-visible ${isSeated ? '' : 'animate-float-slow'}`}
      />
    );
  }

  const palette = {
    squirrel: { fur: '#D97706', belly: '#FEF3C7', ears: 'round' },
    owl: { fur: '#78716C', belly: '#FFFBEB', ears: 'tuft' },
    hedgehog: { fur: '#92400E', belly: '#FDE68A', ears: 'round' },
    fox: { fur: '#EA580C', belly: '#FFFBEB', ears: 'pointed' },
    doe: { fur: '#B45309', belly: '#FEF3C7', ears: 'long' },
  }[critterId] || { fur: '#D97706', belly: '#FEF3C7', ears: 'round' };

  return (
    <svg
      width="56"
      height="64"
      viewBox="0 0 56 64"
      className={`overflow-visible ${isSeated ? '' : 'animate-float-slow'}`}
    >
      <ellipse cx="28" cy="56" rx="13" ry="5.5" fill="#4A3525" fillOpacity="0.22" />
      {/* Body */}
      <ellipse cx="28" cy="44" rx="11" ry="10" fill={palette.fur} stroke="#4A3525" strokeWidth="2" />
      <ellipse cx="28" cy="46" rx="6.5" ry="6.5" fill={palette.belly} />
      {/* Ears */}
      {palette.ears === 'pointed' ? (
        <>
          <polygon points="18,22 15,9 24,17" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
          <polygon points="38,22 41,9 32,17" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
        </>
      ) : palette.ears === 'long' ? (
        <>
          <ellipse cx="18" cy="15" rx="3.5" ry="7" transform="rotate(-18 18 15)" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
          <ellipse cx="38" cy="15" rx="3.5" ry="7" transform="rotate(18 38 15)" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <circle cx="19" cy="18" r="4.2" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
          <circle cx="37" cy="18" r="4.2" fill={palette.fur} stroke="#4A3525" strokeWidth="1.8" />
        </>
      )}
      {/* Head */}
      <circle cx="28" cy="27" r="10.5" fill={palette.fur} stroke="#4A3525" strokeWidth="2" />
      <ellipse cx="28" cy="30" rx="6.5" ry="4.5" fill={palette.belly} />
      <circle cx="24" cy="25.5" r="1.7" fill="#4A3525" />
      <circle cx="32" cy="25.5" r="1.7" fill="#4A3525" />
      <circle cx="28" cy="28.5" r="1.5" fill="#4A3525" />
      <ellipse cx="21.5" cy="28.5" rx="2" ry="1.1" fill="#FB7185" opacity="0.65" />
      <ellipse cx="34.5" cy="28.5" rx="2" ry="1.1" fill="#FB7185" opacity="0.65" />
    </svg>
  );
}

const STAFF_PROFILE_PORTRAITS = {
  staff_pip: { role: 'Maid', viewBox: '0 0 64 56' },
  staff_sage: { role: 'Chef', viewBox: '12 0 64 56' },
  staff_oatmeal: { role: 'Cashier', viewBox: '0 0 64 46', imageHeight: 79 },
  staff_maple: {
    role: 'Waiter',
    viewBox: '200 180 650 650',
    imageWidth: 1056,
    imageHeight: 1404,
  },
};

export function StaffPortrait({ member, size = 56 }) {
  const portrait = STAFF_PROFILE_PORTRAITS[member?.id];
  const portraitAsset = portrait ? getStaffAssetUrl(portrait.role, member?.id) : null;
  if (portrait && portraitAsset) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={portrait.viewBox}
        role="img"
        aria-label={`${member.name} profile picture`}
        className="shrink-0 rounded-full bg-[#F3EAD8] ring-2 ring-[#4A3525]"
        style={{ clipPath: 'circle(50%)' }}
      >
        <image
          href={portraitAsset}
          x="0"
          y="0"
          width={portrait.imageWidth || 64}
          height={portrait.imageHeight || 74}
        />
      </svg>
    );
  }

  const role = member?.role || 'Maid';
  const fur = member?.fur || '#FDE68A';
  const badgeColor =
    role === 'Maid' ? '#4F6D4E' : role === 'Waiter' ? '#C86D51' : role === 'Chef' ? '#D99B52' : '#7C3AED';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
      <circle cx="32" cy="32" r="29" fill="#F3EAD8" stroke="#4A3525" strokeWidth="3" />
      <path d="M16 56 C18 42, 46 42, 48 56 Z" fill={badgeColor} stroke="#4A3525" strokeWidth="2.2" />
      <circle cx="21" cy="22" r="5" fill={fur} stroke="#4A3525" strokeWidth="2.2" />
      <circle cx="43" cy="22" r="5" fill={fur} stroke="#4A3525" strokeWidth="2.2" />
      <circle cx="32" cy="31" r="13" fill={fur} stroke="#4A3525" strokeWidth="2.4" />
      <circle cx="27" cy="30" r="2" fill="#4A3525" />
      <circle cx="37" cy="30" r="2" fill="#4A3525" />
      <ellipse cx="24" cy="34" rx="2.3" ry="1.3" fill="#FB7185" opacity="0.7" />
      <ellipse cx="40" cy="34" rx="2.3" ry="1.3" fill="#FB7185" opacity="0.7" />
      <path d="M29 35 Q32 38 35 35" fill="none" stroke="#4A3525" strokeWidth="1.8" strokeLinecap="round" />
      {role === 'Maid' && (
        <path d="M21 20 Q32 10 43 20 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="2" />
      )}
      {role === 'Chef' && (
        <g>
          <path d="M21 20 C18 8, 46 8, 43 20 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="2" />
          <rect x="22" y="17" width="20" height="4" rx="1.5" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.6" />
        </g>
      )}
      {role === 'Cashier' && (
        <rect x="23" y="13" width="18" height="7" rx="3" fill="#D99B52" stroke="#4A3525" strokeWidth="2" />
      )}
      {role === 'Waiter' && (
        <path d="M28 45 L36 45 L32 49 Z" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.6" />
      )}
    </svg>
  );
}

export function MarketKeeperMascot() {
  return (
    <svg width="108" height="114" viewBox="0 0 108 114" className="overflow-visible animate-float-slow">
      <ellipse cx="54" cy="105" rx="30" ry="7" fill="#4A3525" fillOpacity="0.2" />
      {/* Merchant Apron Body */}
      <path d="M30 62 C30 48, 78 48, 78 62 L82 100 L26 100 Z" fill="#8EA276" stroke="#4A3525" strokeWidth="3" />
      <rect x="38" y="64" width="32" height="34" rx="6" fill="#FFFBEB" stroke="#4A3525" strokeWidth="2.2" />
      {/* Raccoon Ears */}
      <polygon points="32,32 25,14 43,23" fill="#92400E" stroke="#4A3525" strokeWidth="2.6" />
      <polygon points="76,32 83,14 65,23" fill="#92400E" stroke="#4A3525" strokeWidth="2.6" />
      {/* Head */}
      <ellipse cx="54" cy="40" rx="23" ry="19" fill="#D99B52" stroke="#4A3525" strokeWidth="2.8" />
      {/* Bandit Mask */}
      <ellipse cx="43" cy="39" rx="7" ry="5.5" fill="#4A3525" opacity="0.82" />
      <ellipse cx="65" cy="39" rx="7" ry="5.5" fill="#4A3525" opacity="0.82" />
      <circle cx="43" cy="39" r="2.2" fill="#FFFBEB" />
      <circle cx="65" cy="39" r="2.2" fill="#FFFBEB" />
      {/* Snout */}
      <ellipse cx="54" cy="47" rx="9" ry="6" fill="#FFFBEB" stroke="#4A3525" strokeWidth="1.8" />
      <circle cx="54" cy="45" r="2.4" fill="#4A3525" />
      {/* Merchant Straw Hat */}
      <ellipse cx="54" cy="22" rx="26" ry="6" fill="#FDE68A" stroke="#4A3525" strokeWidth="2.4" />
      <path d="M38 22 C39 10, 69 10, 70 22 Z" fill="#F59E0B" stroke="#4A3525" strokeWidth="2.4" />
      {/* Coin Pouch */}
      <circle cx="80" cy="78" r="10" fill="#F59E0B" stroke="#4A3525" strokeWidth="2.2" />
      <text x="76" y="82" fontSize="11" fontWeight="bold" fill="#4A3525">G</text>
    </svg>
  );
}

export function HearthCookingPotSvg({ simmering = false }) {
  return (
    <svg width="210" height="190" viewBox="0 0 210 190" className="overflow-visible">
      {/* Warm Hearth Shadow & Glow */}
      <ellipse cx="105" cy="166" rx="74" ry="16" fill="#4A3525" fillOpacity="0.22" />
      <ellipse cx="105" cy="152" rx="54" ry="14" fill="#EA580C" fillOpacity={simmering ? '0.45' : '0.28'} />

      {/* Wooden Hearth Logs */}
      <g>
        <rect x="44" y="144" width="122" height="18" rx="8" fill="#78350F" stroke="#4A3525" strokeWidth="2.8" />
        <rect x="60" y="136" width="90" height="16" rx="7" fill="#92400E" stroke="#4A3525" strokeWidth="2.6" />
        <circle cx="48" cy="153" r="7" fill="#D99B52" stroke="#4A3525" strokeWidth="2.2" />
        <circle cx="162" cy="153" r="7" fill="#D99B52" stroke="#4A3525" strokeWidth="2.2" />
        {/* Ember Flames */}
        <path
          d="M80 144 Q86 124 94 142 Q104 118 114 142 Q122 124 130 144 Z"
          fill="#F59E0B"
          stroke="#C86D51"
          strokeWidth="2"
        />
      </g>

      {/* Clay Cooking Pot */}
      <ellipse cx="62" cy="96" rx="10" ry="7" fill="#C86D51" stroke="#4A3525" strokeWidth="2.8" />
      <ellipse cx="148" cy="96" rx="10" ry="7" fill="#C86D51" stroke="#4A3525" strokeWidth="2.8" />
      <path
        d="M54 78 C50 132, 74 146, 105 146 C136 146, 160 132, 156 78 Z"
        fill="#C86D51"
        stroke="#4A3525"
        strokeWidth="3.2"
      />
      {/* Highlight Stripe */}
      <path d="M68 92 C68 118, 80 132, 92 136" fill="none" stroke="#FDBA74" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      {/* Pot Rim & Broth */}
      <ellipse cx="105" cy="78" rx="52" ry="15" fill="#9A3412" stroke="#4A3525" strokeWidth="3" />
      <ellipse cx="105" cy="79" rx="44" ry="10.5" fill="#FDE68A" />
      <circle cx="92" cy="78" r="4" fill="#F59E0B" />
      <circle cx="116" cy="81" r="3.5" fill="#FB7185" />
      <circle cx="106" cy="75" r="2.8" fill="#FFFBEB" />

      {/* Floating Wooden Lid */}
      <g className="animate-float-slow">
        <ellipse cx="105" cy="48" rx="46" ry="12" fill="#D99B52" stroke="#4A3525" strokeWidth="2.8" />
        <path d="M64 46 C72 26, 138 26, 146 46 Z" fill="#F59E0B" stroke="#4A3525" strokeWidth="2.8" />
        <circle cx="105" cy="24" r="7" fill="#78350F" stroke="#4A3525" strokeWidth="2.4" />
      </g>
    </svg>
  );
}

export function AlchemyAnvilCauldronSvg({ brewing = false }) {
  return (
    <svg width="210" height="190" viewBox="0 0 210 190" className="overflow-visible">
      {/* Arcane Stone Base & Aura */}
      <ellipse cx="105" cy="166" rx="74" ry="16" fill="#4A3525" fillOpacity="0.22" />
      <ellipse cx="105" cy="150" rx="56" ry="14" fill="#7C3AED" fillOpacity={brewing ? '0.35' : '0.18'} />

      {/* Heavy Forge Anvil Pedestal */}
      <path d="M70 156 L78 128 L132 128 L140 156 Z" fill="#57534E" stroke="#4A3525" strokeWidth="3" strokeLinejoin="round" />
      <path
        d="M44 106 L166 106 L152 130 L58 130 Z"
        fill="#78716C"
        stroke="#4A3525"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Glowing Carved Rune on Anvil */}
      <text x="98" y="123" fontSize="14" fontWeight="bold" fill="#DDD6FE">
        ᛟ
      </text>

      {/* Alchemy Cauldron Perched on Anvil */}
      <path
        d="M64 62 C60 104, 78 114, 105 114 C132 114, 150 104, 146 62 Z"
        fill="#4C1D95"
        stroke="#4A3525"
        strokeWidth="3.2"
      />
      <ellipse cx="105" cy="62" rx="42" ry="12" fill="#6D28D9" stroke="#4A3525" strokeWidth="3" />
      <ellipse cx="105" cy="63" rx="34" ry="8.5" fill="#A78BFA" />
      {/* Floating Arcane Sparks */}
      <g className="animate-float-slow">
        <circle cx="88" cy="40" r="5" fill="#C4B5FD" stroke="#4C1D95" strokeWidth="1.5" />
        <circle cx="118" cy="30" r="6.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
        <circle cx="104" cy="46" r="3.8" fill="#34D399" />
      </g>
    </svg>
  );
}

export function BakeOvenStationSvg({ warm = false }) {
  return (
    <svg width="210" height="190" viewBox="0 0 210 190" className="overflow-visible">
      <ellipse cx="105" cy="166" rx="74" ry="16" fill="#4A3525" fillOpacity="0.22" />
      {/* Stone Chimney */}
      <rect x="86" y="16" width="38" height="36" rx="6" fill="#C86D51" stroke="#4A3525" strokeWidth="3" />
      <rect x="80" y="12" width="50" height="11" rx="5" fill="#9A3412" stroke="#4A3525" strokeWidth="2.8" />
      {/* Dome Brick Oven Body */}
      <path
        d="M42 152 L42 98 C42 52, 168 52, 168 98 L168 152 Z"
        fill="#EA580C"
        stroke="#4A3525"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <rect x="34" y="144" width="142" height="18" rx="8" fill="#D99B52" stroke="#4A3525" strokeWidth="3" />
      {/* Arched Hearth Door */}
      <path
        d="M72 144 L72 104 C72 80, 138 80, 138 104 L138 144 Z"
        fill={warm ? '#FDE047' : '#78350F'}
        stroke="#4A3525"
        strokeWidth="3"
      />
      <ellipse cx="105" cy="128" rx="22" ry="8" fill="#F59E0B" opacity={warm ? '0.9' : '0.45'} />
      {/* Golden Croissant Motif */}
      <path d="M90 128 Q105 114 120 128 Q105 134 90 128 Z" fill="#FDBA74" stroke="#4A3525" strokeWidth="2" />
      {/* Rising Steam & Sparkles */}
      <g className="animate-float-slow">
        <circle cx="96" cy="4" r="5" fill="#FFFBEB" opacity="0.8" />
        <circle cx="114" cy="-5" r="6" fill="#FDE68A" opacity="0.7" />
      </g>
    </svg>
  );
}

export function RuneAltarVesselSvg({ active = false }) {
  return (
    <svg width="210" height="190" viewBox="0 0 210 190" className="overflow-visible">
      <ellipse cx="105" cy="166" rx="74" ry="16" fill="#4A3525" fillOpacity="0.22" />
      <ellipse cx="105" cy="148" rx="56" ry="14" fill="#6366F1" fillOpacity={active ? '0.42' : '0.2'} />
      {/* Carved Mossy Pedestal */}
      <path d="M64 156 L74 112 L136 112 L146 156 Z" fill="#64748B" stroke="#4A3525" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="105" cy="112" rx="48" ry="13" fill="#94A3B8" stroke="#4A3525" strokeWidth="3" />
      <ellipse cx="105" cy="112" rx="34" ry="8.5" fill="#312E81" />
      {/* Engraved Rune Ring */}
      <text x="82" y="138" fontSize="14" fontWeight="bold" fill="#C4B5FD">ᚠ  ᚱ  ᛟ</text>
      {/* Levitating Crystal Focus */}
      <g className="animate-float-slow">
        <polygon
          points="105,28 128,64 105,100 82,64"
          fill={active ? '#A78BFA' : '#818CF8'}
          stroke="#312E81"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polygon points="105,28 128,64 105,64" fill="#DDD6FE" opacity="0.7" />
        <circle cx="72" cy="52" r="4" fill="#FDE68A" />
        <circle cx="138" cy="48" r="4.5" fill="#34D399" />
      </g>
    </svg>
  );
}
