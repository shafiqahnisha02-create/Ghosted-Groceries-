import { ASSETS } from '../data/assets';
import type { FreshId, VegetableSpecies } from '../game/types';

const CORE_FRESH_IDS: FreshId[] = ['onion', 'cucumber', 'ginger', 'potato'];

function isCoreFresh(species: VegetableSpecies): species is FreshId {
  return CORE_FRESH_IDS.includes(species as FreshId);
}

/**
 * Custom silhouette icons for the top-center HUD slots matching the official character silhouettes.
 */
export function VegetableSilhouette({
  freshId,
  collected,
}: {
  freshId: FreshId;
  collected: boolean;
}) {
  const fill = collected ? '#FFD100' : 'rgba(207, 231, 234, 0.14)';
  const stroke = collected ? '#E21A22' : 'rgba(207, 231, 234, 0.55)';

  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="transition-transform duration-300"
      style={{
        filter: collected ? 'drop-shadow(0 0 8px rgba(255, 209, 0, 0.65))' : 'none',
        transform: collected ? 'scale(1.1)' : 'scale(1)',
      }}
    >
      {freshId === 'onion' && (
        <path
          d="M19.5 3.5C18.5 5.2 17.6 6.8 17.2 8.8C13.6 11.4 8.5 15.2 8.5 21.8C8.5 26.8 12.2 29.4 14.5 29.8L13.6 32.5H22.4L21.5 29.8C23.8 29.4 27.5 26.8 27.5 21.8C27.5 15.2 22.4 11.4 19.6 8.8C20.1 6.8 20.4 5 19.5 3.5Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      )}
      {freshId === 'cucumber' && (
        <path
          d="M18 4.5C22.4 4.5 25.2 10.6 25.2 19.2C25.2 25.4 23.6 29.2 21.4 30.2L22 32.5H14L14.6 30.2C12.4 29.2 10.8 25.4 10.8 19.2C10.8 10.6 13.6 4.5 18 4.5Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      )}
      {freshId === 'ginger' && (
        <path
          d="M14.5 5C17.2 4.4 19.5 6.8 19.2 9.4C21.6 8.8 23.6 10.6 23.4 12.6C25.6 11 28.4 12.8 27.8 15.6C27.3 17.5 25.4 18.2 24.4 19.2C26.4 21.2 27.2 24.2 24.8 26.6C23.8 27.6 22.6 28 21.6 28.2L22.6 32.2H13.4L14.4 28.2C11.4 27.4 9.2 25.2 9.8 22C10.2 20.2 11.4 19.2 11.8 18C9.2 17.2 7.8 14.8 8.8 12.2C9.8 10 12.2 10.4 13.6 11.4C12.6 8.4 12.6 5.4 14.5 5Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {freshId === 'potato' && (
        <path
          d="M18.2 5.2C23.6 5.2 27.8 11.4 28 19.4C28.2 25.6 25.2 29.2 21.8 30.1L22.5 32.5H13.5L14.2 30.1C10.8 29.2 7.8 25.6 8 19.4C8.2 11.6 12.6 5.2 18.2 5.2Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/**
 * Illustrated rotten decoy characters styled to belong to the exact same bold-outlined
 * character universe as the official Onion, Ginger, Potato, and Cucumber artwork.
 */
function RottenDecoySvg({
  species,
  variant = 0,
}: {
  species: VegetableSpecies;
  variant?: number;
}) {
  const outline = '#33180C';
  const peelShadow = '#2B140A';
  const eyeTint = variant === 1 ? '#8C0F1E' : '#7D141F';

  const evilFace = (cx: number, cy: number, scale = 1) => (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {/* Rosy decoy cheeks */}
      <ellipse cx="-14" cy="4" rx="4.2" ry="2.8" fill="#E8657F" opacity="0.82" />
      <ellipse cx="14" cy="4" rx="4.2" ry="2.8" fill="#E8657F" opacity="0.82" />
      {/* Menacing angled eyes matching official peeled characters */}
      <path d="M-11 -4L-3 -1C-3.5 3.2 -9.5 3.8 -11 -4Z" fill={eyeTint} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M11 -4L3 -1C3.5 3.2 9.5 3.8 11 -4Z" fill={eyeTint} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />
      {/* Eye glints */}
      <circle cx="-8" cy="-1.2" r="1.2" fill="#FFFFFF" />
      <circle cx="8" cy="-1.2" r="1.2" fill="#FFFFFF" />
      {/* Evil fang smirk */}
      <path d="M-6 6.5Q0 10.5 7 5.5" stroke={outline} strokeWidth="2.1" strokeLinecap="round" fill="none" />
      <path d="M2.2 7.8L4.2 12.2L6.2 6.8" fill="#FFFDF5" stroke={outline} strokeWidth="1.25" strokeLinejoin="round" />
    </g>
  );

  const feetAndHands = (bodyColor: string, handY: number, footY: number) => (
    <>
      <circle cx="24" cy={handY} r="7.5" fill={bodyColor} stroke={outline} strokeWidth="2.8" />
      <circle cx="76" cy={handY} r="7.5" fill={bodyColor} stroke={outline} strokeWidth="2.8" />
      <ellipse cx="40" cy={footY} rx="10" ry="6.5" fill={bodyColor} stroke={outline} strokeWidth="2.8" />
      <ellipse cx="60" cy={footY} rx="10" ry="6.5" fill={bodyColor} stroke={outline} strokeWidth="2.8" />
    </>
  );

  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`decoy-mold-${species}-${variant}`} cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#6E7C44" stopOpacity="0.44" />
          <stop offset="100%" stopColor="#262C1A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`decoy-shade-${species}-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="65%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {species === 'carrot' && (
        <g>
          {/* Leaves */}
          <path d="M50 20C44 10 38 7 36 12M50 18C50 6 54 4 56 10M52 20C58 9 65 10 64 16" stroke="#3D6B2A" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M50 20C44 10 38 7 36 12M50 18C50 6 54 4 56 10M52 20C58 9 65 10 64 16" stroke="#223618" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          {feetAndHands('#A65A26', 56, 87)}
          <path d="M29 28C29 19 71 19 71 28L60 80C56 85 44 85 40 80L29 28Z" fill="#B86426" stroke={outline} strokeWidth="3" strokeLinejoin="round" />
          <path d="M29 28C29 19 71 19 71 28L60 80C56 85 44 85 40 80L29 28Z" fill={`url(#decoy-shade-${species}-${variant})`} />
          {/* Peeled inner flesh face */}
          <ellipse cx="50" cy="49" rx="18" ry="15.5" fill="#E8A96B" stroke={outline} strokeWidth="2.2" />
          <path d="M32 45C36 33 64 33 68 45C60 39 40 39 32 45Z" fill={peelShadow} opacity="0.65" />
          <ellipse cx="42" cy="68" rx="7" ry="5" fill={`url(#decoy-mold-${species}-${variant})`} />
          {evilFace(50, 50, 0.92)}
        </g>
      )}

      {species === 'tomato' && (
        <g>
          {feetAndHands('#8E2626', 60, 86)}
          <path d="M20 53C20 31 35 22 50 22C65 22 80 31 80 53C80 74 65 82 50 82C35 82 20 74 20 53Z" fill="#9E2B2A" stroke={outline} strokeWidth="3" />
          <path d="M20 53C20 31 35 22 50 22C65 22 80 31 80 53C80 74 65 82 50 82C35 82 20 74 20 53Z" fill={`url(#decoy-shade-${species}-${variant})`} />
          {/* Stem cap */}
          <path d="M50 24L36 16L43 27M50 24L64 16L57 27M50 22L50 11" stroke="#365924" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M50 22L50 11" stroke="#223618" strokeWidth="1.8" strokeLinecap="round" />
          {/* Peeled slice face */}
          <circle cx="50" cy="54" r="20" fill="#DF7868" stroke={outline} strokeWidth="2.4" />
          <circle cx="50" cy="54" r="14" fill="#B84336" opacity="0.28" />
          <path d="M30 50C36 33 64 33 70 50C62 41 38 41 30 50Z" fill="#6F1B1B" />
          <ellipse cx="64" cy="36" rx="9" ry="7" fill={`url(#decoy-mold-${species}-${variant})`} />
          {evilFace(50, 55, 0.96)}
        </g>
      )}

      {species === 'chilli' && (
        <g>
          <path d="M54 19C59 10 66 9 69 14" stroke="#385B26" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {feetAndHands('#961D22', 58, 86)}
          <path d="M59 20C42 22 28 38 25 60C23 76 34 84 52 82C70 80 78 64 76 44C74 28 68 19 59 20Z" fill="#A62226" stroke={outline} strokeWidth="3" strokeLinejoin="round" />
          <path d="M59 20C42 22 28 38 25 60C23 76 34 84 52 82C70 80 78 64 76 44C74 28 68 19 59 20Z" fill={`url(#decoy-shade-${species}-${variant})`} />
          <ellipse cx="52" cy="54" rx="18" ry="16" fill="#E87A56" stroke={outline} strokeWidth="2.2" />
          <path d="M34 48C40 36 62 35 69 47C60 41 42 42 34 48Z" fill="#6C1518" />
          {evilFace(52, 55, 0.88)}
        </g>
      )}

      {species === 'eggplant' && (
        <g>
          {feetAndHands('#4B3057', 61, 86)}
          <path d="M35 28C25 41 21 59 27 72C33 84 67 84 73 72C79 59 75 41 65 28Z" fill="#5A3969" stroke={outline} strokeWidth="3" strokeLinejoin="round" />
          <path d="M35 28C25 41 21 59 27 72C33 84 67 84 73 72C79 59 75 41 65 28Z" fill={`url(#decoy-shade-${species}-${variant})`} />
          {/* Calyx hat */}
          <path d="M32 31C33 17 44 12 50 16C56 12 67 17 68 31L59 26L50 32L41 26L32 31Z" fill="#3B612C" stroke={outline} strokeWidth="2.8" strokeLinejoin="round" />
          {/* Peeled inner flesh */}
          <ellipse cx="50" cy="56" rx="19" ry="17" fill="#E9E0BA" stroke={outline} strokeWidth="2.4" />
          <path d="M31 52C38 38 62 38 69 52C60 44 40 44 31 52Z" fill="#3C2348" />
          {evilFace(50, 57, 0.94)}
        </g>
      )}

      {species === 'garlic' && (
        <g>
          {feetAndHands('#B4AE96', 61, 86)}
          <path d="M50 12C54 20 62 26 70 33C81 44 82 64 72 75C62 84 38 84 28 75C18 64 19 44 30 33C38 26 46 20 50 12Z" fill="#CBC5AD" stroke={outline} strokeWidth="3" strokeLinejoin="round" />
          <path d="M37 32C32 48 33 66 40 78M63 32C68 48 67 66 60 78" stroke="#857E65" strokeWidth="2.2" fill="none" />
          <circle cx="50" cy="55" r="19" fill="#F2EEDC" stroke={outline} strokeWidth="2.4" />
          <path d="M32 51C39 36 61 36 68 51C60 43 40 43 32 51Z" fill="#928B72" />
          {evilFace(50, 56, 0.92)}
        </g>
      )}

      {species === 'broccoli' && (
        <g>
          {feetAndHands('#587638', 63, 87)}
          <rect x="37" y="54" width="26" height="29" rx="7" fill="#6F8C46" stroke={outline} strokeWidth="3" />
          <circle cx="31" cy="40" r="17" fill="#46692B" stroke={outline} strokeWidth="3" />
          <circle cx="50" cy="28" r="19" fill="#4E7531" stroke={outline} strokeWidth="3" />
          <circle cx="69" cy="40" r="17" fill="#3E5E26" stroke={outline} strokeWidth="3" />
          <ellipse cx="50" cy="51" rx="18" ry="15" fill="#B6CE78" stroke={outline} strokeWidth="2.4" />
          <path d="M32 47C39 34 61 34 68 47C60 41 40 41 32 47Z" fill="#344F1E" />
          {evilFace(50, 52, 0.92)}
        </g>
      )}

      {species === 'leek' && (
        <g>
          <path d="M39 50C34 32 24 20 18 14M50 48V12M61 50C66 32 76 20 82 14" stroke="#3F6B2D" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M39 50C34 32 24 20 18 14M50 48V12M61 50C66 32 76 20 82 14" stroke={outline} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          {feetAndHands('#8CA266', 64, 87)}
          <rect x="34" y="42" width="32" height="40" rx="12" fill="#D9DEC0" stroke={outline} strokeWidth="3" />
          <ellipse cx="50" cy="60" rx="16" ry="14" fill="#EFF2DC" stroke={outline} strokeWidth="2.2" />
          <path d="M34 55C41 44 59 44 66 55C59 49 41 49 34 55Z" fill="#708A47" />
          {evilFace(50, 61, 0.84)}
        </g>
      )}

      {species === 'mushroom' && (
        <g>
          {feetAndHands('#A6967D', 64, 86)}
          <rect x="33" y="48" width="34" height="34" rx="11" fill="#C4B69F" stroke={outline} strokeWidth="3" />
          <path d="M14 48C14 23 32 14 50 14C68 14 86 23 86 48C86 54 74 56 50 56C26 56 14 54 14 48Z" fill="#6D5742" stroke={outline} strokeWidth="3" />
          <circle cx="32" cy="34" r="5" fill="#C9BC9E" opacity="0.65" />
          <circle cx="67" cy="31" r="4" fill="#C9BC9E" opacity="0.6" />
          <ellipse cx="50" cy="59" rx="18" ry="15" fill="#E8DCC5" stroke={outline} strokeWidth="2.4" />
          <path d="M32 54C40 44 60 44 68 54C59 48 41 48 32 54Z" fill="#4E3D2D" />
          {evilFace(50, 60, 0.9)}
        </g>
      )}
    </svg>
  );
}

interface VegetableArtworkProps {
  species: VegetableSpecies;
  isFresh: boolean;
  variant?: number;
  className?: string;
  animate?: boolean;
  victory?: boolean;
  groundedShadow?: boolean;
}

export function VegetableArtwork({
  species,
  isFresh,
  variant = 0,
  className = '',
  animate = true,
  victory = false,
  groundedShadow = false,
}: VegetableArtworkProps) {
  const core = isCoreFresh(species);
  const imgSrc = core
    ? isFresh
      ? ASSETS.freshSprites[species]
      : ASSETS.rottenSprites[species]
    : null;

  const idleClass = !animate
    ? ''
    : victory
      ? 'animate-victory-hop'
      : isFresh
        ? 'animate-fresh-idle'
        : 'animate-rotten-idle';

  const shadowEl = groundedShadow ? (
    <span
      className="pointer-events-none absolute -bottom-[4%] left-1/2 h-[14%] w-[64%] -translate-x-1/2 rounded-[50%]"
      style={{
        background: victory
          ? 'radial-gradient(ellipse at center, rgba(66, 40, 0, 0.34) 0%, rgba(66, 40, 0, 0) 74%)'
          : 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0) 76%)',
      }}
      aria-hidden="true"
    />
  ) : null;

  if (imgSrc) {
    return (
      <div className={`relative flex items-center justify-center select-none ${idleClass} ${className}`}>
        {shadowEl}
        <img
          src={imgSrc}
          alt={isFresh ? `Fresh ${species}` : `Haunted ${species}`}
          draggable={false}
          referrerPolicy="no-referrer"
          className="relative z-10 h-full w-full object-contain pointer-events-none"
          style={
            isFresh
              ? {
                  filter: victory
                    ? 'drop-shadow(0 12px 14px rgba(82, 48, 0, 0.24)) saturate(1.06)'
                    : 'saturate(1.06) brightness(1.05)',
                }
              : {
                  // Subtle haunted fridge grading keeping the creator's peeled evil face razor sharp
                  filter: 'brightness(0.82) contrast(1.08) saturate(0.84)',
                  transform: variant === 1 ? 'scaleX(-1)' : undefined,
                }
          }
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center select-none ${idleClass} ${className}`}
    >
      {shadowEl}
      <div
        className="relative z-10 h-full w-full"
        style={{
          filter: 'brightness(0.82) contrast(1.08) saturate(0.84)',
        }}
      >
        <RottenDecoySvg species={species} variant={variant} />
      </div>
    </div>
  );
}
