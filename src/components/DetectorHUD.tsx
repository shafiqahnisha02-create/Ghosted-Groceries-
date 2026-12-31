import { Volume2, VolumeX, X } from 'lucide-react';
import { FRESH_ORDER } from '../data/markers';
import type { FreshId } from '../game/types';
import { VegetableSilhouette } from './VegetableArtwork';

interface DetectorHUDProps {
  playerName: string;
  score: number;
  collected: FreshId[];
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
}

export function DetectorHUD({
  playerName,
  score,
  collected,
  muted,
  onToggleMute,
  onExit,
}: DetectorHUDProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 safe-top px-3 sm:px-5">
      <div
        className="mx-auto flex max-w-5xl items-center justify-between gap-2 pb-2"
        style={{
          background:
            'linear-gradient(180deg, rgba(4, 9, 10, 0.88) 0%, rgba(4, 9, 10, 0.45) 70%, transparent 100%)',
        }}
      >
        {/* TOP LEFT: Player nickname + minimal icon controls */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit game"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#CFE7EA]/28 bg-[#051012]/80 text-[#CFE7EA] transition-colors hover:border-[#FFD100] hover:text-[#FFD100] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100]"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#CFE7EA]/28 bg-[#051012]/80 text-[#CFE7EA] transition-colors hover:border-[#FFD100] hover:text-[#FFD100] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <div className="hidden sm:flex min-w-0 flex-col leading-none pl-1">
            <span className="font-body text-[10px] uppercase tracking-[0.14em] text-[#CFE7EA]/60">
              Investigator
            </span>
            <span className="font-display truncate text-xl text-[#F4F7F7]">
              {playerName}
            </span>
          </div>
        </div>

        {/* TOP CENTER: Four vegetable collection silhouettes */}
        <div
          className="flex items-center gap-1.5 sm:gap-3"
          aria-label={`Collected ${collected.length} of 4 fresh vegetables`}
        >
          {FRESH_ORDER.map((id) => (
            <div key={id} data-slot={id} className="flex items-center justify-center">
              <VegetableSilhouette freshId={id} collected={collected.includes(id)} />
            </div>
          ))}
        </div>

        {/* TOP RIGHT: Live personal score and progress */}
        <div className="flex shrink-0 flex-col items-end leading-none text-right">
          <span
            className="font-display tabular-nums text-[28px] sm:text-[34px] text-[#FFD100]"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
          >
            {score}
          </span>
          <span className="font-display tabular-nums text-xs sm:text-sm tracking-[0.12em] text-[#CFE7EA]">
            {collected.length}/4 RESCUED
          </span>
        </div>
      </div>

      {/* Mobile player name whisper line */}
      <div className="sm:hidden text-center leading-none -mt-1">
        <span className="font-display text-sm tracking-[0.14em] text-[#CFE7EA]/75">
          {playerName}
        </span>
      </div>
    </header>
  );
}
