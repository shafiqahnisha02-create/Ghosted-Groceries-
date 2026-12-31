import { useEffect, useRef } from 'react';
import { useState } from 'react';
import type { GameMode } from '../game/types';
import { ghostAudio } from '../utils/audio';

const SEQUENCE_STEPS = [
  {
    text: '“Jangan lupakan kami…”',
    spoken: '', // Triggered synchronously in the tap gesture for iOS Safari compatibility
    style: 'whisper' as const,
    durationMs: 2200,
  },
  {
    text: 'FIND THE FRESH.',
    spoken: 'Find the fresh',
    style: 'headline' as const,
    durationMs: 1250,
  },
  {
    text: 'AVOID THE ROTTEN.',
    spoken: 'Avoid the rotten',
    style: 'alert' as const,
    durationMs: 1250,
  },
  {
    text: 'RESCUE ALL FOUR.',
    spoken: 'Rescue all four',
    style: 'gold' as const,
    durationMs: 1300,
  },
];

interface CinematicOpeningProps {
  mode?: GameMode;
  onComplete: () => void;
}

export function CinematicOpening({ mode = 'darkroom', onComplete }: CinematicOpeningProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const bootedRef = useRef(false);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    ghostAudio.unlock();
    ghostAudio.startAmbience();
  }, []);

  useEffect(() => {
    const current = SEQUENCE_STEPS[stepIdx];
    if (!current) {
      ghostAudio.playScannerBoot();
      onComplete();
      return;
    }

    if (current.spoken) {
      ghostAudio.speakLine(current.spoken, { rate: 0.92, pitch: 0.68, volume: 0.4 });
    }

    if (stepIdx === SEQUENCE_STEPS.length - 1) {
      ghostAudio.playScannerBoot();
    }

    const timer = window.setTimeout(() => {
      if (stepIdx + 1 >= SEQUENCE_STEPS.length) {
        onComplete();
      } else {
        setStepIdx((s) => s + 1);
      }
    }, current.durationMs);

    return () => window.clearTimeout(timer);
  }, [stepIdx, onComplete]);

  const current = SEQUENCE_STEPS[stepIdx] ?? SEQUENCE_STEPS[SEQUENCE_STEPS.length - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020405] px-6 text-center select-none"
      role="dialog"
      aria-label="Opening briefing"
    >
      {/* Subtle pulsing teal vault glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(13, 46, 52, 0.36) 0%, rgba(2, 4, 5, 0.96) 70%)',
        }}
        aria-hidden="true"
      />

      <p className="relative z-10 mb-5 font-display text-sm tracking-[0.26em] text-[#CFE7EA]/55">
        {mode === 'camera' ? 'CAMERA HUNT BRIEFING' : 'DARK ROOM BRIEFING'}
      </p>

      <div key={stepIdx} className="relative z-10 animate-finale-rise">
        {current.style === 'whisper' && (
          <p className="font-body text-2xl sm:text-4xl italic tracking-[0.06em] text-[#CFE7EA]/90">
            {current.text}
          </p>
        )}
        {current.style === 'headline' && (
          <h2 className="font-display text-[clamp(3.2rem,14vw,6.2rem)] leading-none text-[#F4F7F7]">
            {current.text}
          </h2>
        )}
        {current.style === 'alert' && (
          <h2 className="font-display text-[clamp(3.2rem,14vw,6.2rem)] leading-none text-[#E21A22]">
            {current.text}
          </h2>
        )}
        {current.style === 'gold' && (
          <h2 className="font-display text-[clamp(3.2rem,14vw,6.2rem)] leading-none text-[#FFD100]">
            {current.text}
          </h2>
        )}
      </div>

      {/* Progress bars */}
      <div className="relative z-10 mt-10 flex items-center gap-2.5" aria-hidden="true">
        {SEQUENCE_STEPS.map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 w-8 transition-colors duration-300 ${
              idx <= stepIdx ? 'bg-[#FFD100]' : 'bg-[#CFE7EA]/20'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 safe-bottom min-h-[44px] px-5 font-display text-lg tracking-[0.16em] text-[#CFE7EA]/65 transition-colors hover:text-[#FFD100]"
      >
        SKIP INTRO
      </button>
    </div>
  );
}
