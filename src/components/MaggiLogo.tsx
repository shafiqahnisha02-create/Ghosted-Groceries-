import { ASSETS } from '../data/assets';

interface MaggiLogoProps {
  compact?: boolean;
  tone?: 'dark-bg' | 'yellow-bg';
}

export function MaggiLogo({ compact = false, tone = 'dark-bg' }: MaggiLogoProps) {
  return (
    <div
      className="inline-flex items-center justify-center select-none"
      aria-label="MAGGI CukupRasa"
    >
      <img
        src={ASSETS.maggiLogo}
        alt="MAGGI CukupRasa"
        draggable={false}
        className={`block object-contain ${
          compact ? 'h-12 w-auto sm:h-14' : 'h-20 w-auto sm:h-24'
        }`}
        style={
          tone === 'dark-bg'
            ? {
                filter:
                  'drop-shadow(0 0 1px rgba(255, 255, 255, 0.9)) drop-shadow(0 0 10px rgba(255, 240, 210, 0.34)) drop-shadow(0 6px 18px rgba(0, 0, 0, 0.85))',
              }
            : {
                filter: 'drop-shadow(0 4px 10px rgba(120, 74, 0, 0.16))',
              }
        }
      />
    </div>
  );
}
