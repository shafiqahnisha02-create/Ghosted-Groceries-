import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { FRESH_ORDER, RECIPE_SUGGESTIONS } from '../data/markers';
import { formatDuration, getAwardTitle } from '../game/rules';
import type { GameSession } from '../game/types';
import { ghostAudio } from '../utils/audio';
import { MaggiLogo } from './MaggiLogo';
import { VegetableArtwork } from './VegetableArtwork';

interface GrandFinaleProps {
  session: GameSession;
  onPlayAgain: () => void;
  onHome: () => void;
}

export function GrandFinale({ session, onPlayAgain, onHome }: GrandFinaleProps) {
  useEffect(() => {
    ghostAudio.stopAmbience();
    ghostAudio.playVictory();
  }, []);

  const elapsedMs = (session.finishedAt ?? Date.now()) - session.startedAt;
  const awardTitle = getAwardTitle(session.score);

  return (
    <main className="relative min-h-full w-full overflow-y-auto bg-[#FFD100] text-[#1A1300]">
      {/* Subtle warm radial spotlight */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(255, 246, 179, 0.85) 0%, rgba(255, 209, 0, 0) 58%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-5 py-8 sm:px-8 sm:py-12 safe-top safe-bottom">
        <MaggiLogo tone="yellow-bg" />

        <div className="animate-finale-rise mt-5 text-center">
          <p className="font-display text-lg tracking-[0.22em] text-[#B31218]">
            {awardTitle}
          </p>
          <h1 className="font-display mt-1 text-[clamp(3.2rem,12vw,5.6rem)] leading-[0.88] text-[#1A1300]">
            MISSION COMPLETE
          </h1>
          <p className="font-display mt-2 text-[clamp(1.25rem,4vw,1.9rem)] tracking-[0.12em] text-[#E21A22]">
            YOU RESCUED THE FORGOTTEN ONES!
          </p>
        </div>

        {/* All 4 happy vegetable characters reunited */}
        <div
          className="mt-7 grid w-full max-w-xl grid-cols-4 gap-2 sm:gap-5 items-end"
          aria-label="Rescued vegetables celebration"
        >
          {FRESH_ORDER.map((id, idx) => (
            <div
              key={id}
              className="flex flex-col items-center"
              style={{ animationDelay: `${idx * 120}ms` }}
            >
              <div className="aspect-square w-full max-w-[140px]">
                <VegetableArtwork
                  species={id}
                  isFresh
                  victory
                  groundedShadow
                  className="h-full w-full"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Personal stats strip */}
        <section
          className="mt-7 grid w-full grid-cols-2 gap-y-4 gap-x-6 border-y border-[#1A1300]/18 py-5 sm:grid-cols-4 text-center"
          aria-label="Mission summary"
        >
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[#1A1300]/65">
              Player
            </p>
            <p className="font-display mt-1 truncate text-2xl sm:text-3xl text-[#1A1300]">
              {session.playerName}
            </p>
          </div>
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[#1A1300]/65">
              Final Score
            </p>
            <p className="font-display tabular-nums mt-1 text-3xl sm:text-4xl text-[#E21A22]">
              {session.score}
            </p>
          </div>
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[#1A1300]/65">
              Completion Time
            </p>
            <p className="font-display tabular-nums mt-1 text-3xl sm:text-4xl text-[#1A1300]">
              {formatDuration(elapsedMs)}
            </p>
          </div>
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[#1A1300]/65">
              Mistakes · Rescued
            </p>
            <p className="font-display tabular-nums mt-1 text-3xl sm:text-4xl text-[#1A1300]">
              {session.mistakes} · 4/4
            </p>
          </div>
        </section>

        {/* Four short written recipe suggestions */}
        <section className="mt-8 w-full" aria-label="Recipe suggestions">
          <h2 className="font-display text-center text-2xl sm:text-3xl tracking-[0.12em] text-[#1A1300]">
            SIMPLE WAYS TO COOK THEM
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {RECIPE_SUGGESTIONS.map((recipe) => (
              <article
                key={recipe.freshId}
                className="rounded-sm border border-[#1A1300]/16 bg-[#FFF9D6]/75 p-4 text-left"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl tracking-[0.06em] text-[#E21A22]">
                    {recipe.titleMalay}
                  </h3>
                  <span className="font-display text-lg text-[#1A1300]">
                    {recipe.dish}
                  </span>
                </div>
                <p className="font-body mt-2 text-sm leading-relaxed text-[#2D2200]">
                  {recipe.instructions}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Final Campaign Message */}
        <div className="mt-9 text-center">
          <p className="font-display text-2xl sm:text-3xl tracking-[0.08em] text-[#1A1300]">
            FORGOTTEN FOOD DOESN&apos;T HAVE TO BECOME WASTED FOOD.
          </p>
          <p className="font-display mt-1 text-xl sm:text-2xl tracking-[0.14em] text-[#E21A22]">
            WHAT YOU WASTE WILL HAUNT YOU.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-7 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-sm bg-[#E21A22] px-6 font-display text-2xl tracking-[0.12em] text-white transition-colors hover:bg-[#b31218]"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>PLAY AGAIN</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex min-h-[54px] flex-1 items-center justify-center rounded-sm border-2 border-[#1A1300] bg-transparent px-6 font-display text-2xl tracking-[0.12em] text-[#1A1300] transition-colors hover:bg-[#1A1300] hover:text-[#FFD100]"
          >
            HOME
          </button>
        </div>
      </div>
    </main>
  );
}
