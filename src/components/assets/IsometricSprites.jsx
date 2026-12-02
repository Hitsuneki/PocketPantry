import { WALL_HEIGHT } from '../../data/seedData';

export const TILE_W = 84;
export const TILE_H = 42;
export const WALL_UNIT_H = 21; // 7 units = 147px tall

export function IsoFloorTile({ swatch, isHovered, isSelected, validChair, invalidChair, customizeMode }) {
  const light = swatch?.light || '#FDE68A';
  const mid = swatch?.mid || '#F59E0B';
  const dark = swatch?.dark || '#D97706';
  const grout = swatch?.grout || '#B45309';

  return (
    <svg width={TILE_W} height={TILE_H + 8} viewBox="0 0 84 50" className="overflow-visible block">
      {/* Tile Side Thickness */}
      <polygon points="0,21 42,42 42,48 0,27" fill={dark} stroke="#78350F" strokeWidth="1" />
      <polygon points="42,42 84,21 84,27 42,48" fill={grout} stroke="#78350F" strokeWidth="1" />

      {/* Top 2:1 Diamond Face */}
      <polygon
        points="42,0 84,21 42,42 0,21"
        fill={light}
        stroke={isHovered ? '#F59E0B' : '#92400E'}
        strokeWidth={isHovered ? '2' : '1'}
      />

      {/* Pattern Detail */}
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

  const hasWindow = index === 3 || index === 8;
  const hasGarland = index === 2 || index === 5 || index === 9;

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

export function FacingBadgeArrow({ facing }) {
  const vectors = {
    N: { x2: 64, y2: 11 },
    E: { x2: 64, y2: 33 },
    S: { x2: 20, y2: 33 },
    W: { x2: 20, y2: 11 },
  };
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
export function IsoObjectSprite({ type, facing = 'S', isCooking = false, isReady = false }) {
  switch (type) {
    case 'table':
      return <TableSprite />;
    case 'chair':
      return <ChairSprite facing={facing} />;
    case 'counter':
      return <CounterSprite facing={facing} />;
    case 'oven':
      return <OvenSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
    case 'coffee_machine':
      return <CoffeeMachineSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
    case 'microwave':
      return <MicrowaveSprite facing={facing} isCooking={isCooking} isReady={isReady} />;
    default:
      return null;
  }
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
  // Backrest position based on facing direction:
  // N (up-right) -> backrest at S (down-left)
  // S (down-left) -> backrest at N (up-right)
  // E (down-right) -> backrest at W (up-left)
  // W (up-left) -> backrest at E (down-right)
  const backrestInFront = facing === 'N' || facing === 'W';

  return (
    <svg width="88" height="84" viewBox="0 0 88 84" className="overflow-visible pointer-events-none">
      {/* Shadow */}
      <ellipse cx="44" cy="64" rx="18" ry="9" fill="#78350F" fillOpacity="0.2" />
      {/* 4 Wooden Legs */}
      <line x1="29" y1="44" x2="29" y2="60" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="59" y1="44" x2="59" y2="60" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="44" y1="51" x2="44" y2="66" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />

      {!backrestInFront && <ChairBackrest facing={facing} />}

      {/* Wooden Seat Base + Cushion */}
      <polygon points="44,32 62,41 44,50 26,41" fill="#D97706" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="44,34 58,41 44,48 30,41" fill="#FB7185" stroke="#881337" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Cushion Stitch */}
      <ellipse cx="44" cy="41" rx="5" ry="2.5" fill="#FECDD3" opacity="0.8" />

      {backrestInFront && <ChairBackrest facing={facing} />}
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

export function StaffSprite({ role }) {
  const isMaid = role === 'Maid';
  return (
    <svg width="60" height="72" viewBox="0 0 60 72" className="overflow-visible animate-float-slow">
      <ellipse cx="30" cy="64" rx="14" ry="6" fill="#78350F" fillOpacity="0.22" />
      {/* Apron / Tunic */}
      <path
        d="M19 42 C19 34, 41 34, 41 42 L43 60 L17 60 Z"
        fill={isMaid ? '#10B981' : '#7C3AED'}
        stroke="#451A03"
        strokeWidth="2"
      />
      <rect x="24" y="42" width="12" height="16" rx="3" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.4" />
      {/* Critter Head */}
      <circle cx="30" cy="26" r="11" fill={isMaid ? '#FDE68A' : '#D6D3D1'} stroke="#451A03" strokeWidth="2" />
      {/* Ears */}
      <circle cx="21" cy="17" r="4" fill={isMaid ? '#F59E0B' : '#78716C'} stroke="#451A03" strokeWidth="1.8" />
      <circle cx="39" cy="17" r="4" fill={isMaid ? '#F59E0B' : '#78716C'} stroke="#451A03" strokeWidth="1.8" />
      {/* Eyes */}
      <circle cx="26" cy="26" r="1.7" fill="#451A03" />
      <circle cx="34" cy="26" r="1.7" fill="#451A03" />
      {/* Hat / Headpiece */}
      {isMaid ? (
        <path d="M21 17 Q30 10 39 17 Z" fill="#FFFBEB" stroke="#451A03" strokeWidth="1.6" />
      ) : (
        <rect x="23" y="11" width="14" height="6" rx="2" fill="#F59E0B" stroke="#451A03" strokeWidth="1.6" />
      )}
    </svg>
  );
}
