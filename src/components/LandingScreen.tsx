import { Camera, Flashlight, QrCode } from 'lucide-react';
import { ASSETS } from '../data/assets';
import type { GameMode } from '../game/types';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { MaggiLogo } from './MaggiLogo';

interface LandingScreenProps {
  nickname: string;
  onNicknameChange: (name: string) => void;
  onStartMode: (mode: GameMode) => void;
  onOpenEntrance: () => void;
  cameraDirectMode?: boolean;
}

export function LandingScreen({
  nickname,
  onNicknameChange,
  onStartMode,
  onOpenEntrance,
  cameraDirectMode = false,
}: LandingScreenProps) {
  return (
    <main className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden bg-[#040708] text-[#F4F7F7]">
      {/* Cinematic refrigerator vault backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={ASSETS.landingBackground}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-65"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4, 7, 8, 0.84) 0%, rgba(7, 24, 27, 0.48) 38%, rgba(4, 7, 8, 0.92) 100%)',
          }}
        />
        {/* Soft flashlight illumination sweep */}
        <div
          className="absolute left-1/2 top-[30%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(207, 231, 234, 0.24) 0%, rgba(13, 42, 47, 0.1) 46%, transparent 72%)',
          }}
        />
      </div>

      <AtmosphereOverlay showScanline />

      {/* Decorative background radar ring anchored behind title */}
      <div
        className="pointer-events-none fixed left-1/2 top-[44%] z-[5] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#CFE7EA]/12 sm:h-[460px] sm:w-[460px]"
        aria-hidden="true"
      >
        <div className="absolute inset-[16%] rounded-full border border-[#CFE7EA]/10" />
        <div className="absolute inset-[34%] rounded-full border border-[#CFE7EA]/10" />
        <div
          className="animate-radar-sweep absolute inset-0 rounded-full opacity-45"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 310deg, rgba(255, 209, 0, 0.18) 358deg, transparent 360deg)',
          }}
        />
      </div>

      {/* Top Brand Zone */}
      <header className="relative z-20 flex w-full flex-col items-center safe-top pt-6 px-6">
        <MaggiLogo />
      </header>

      {/* Main Focal Content */}
      <section className="relative z-20 mx-auto flex w-full max-w-xl flex-col items-center px-6 py-8 text-center">
        <p className="font-body text-xs tracking-[0.26em] uppercase text-[#CFE7EA]/75">
          Ghosted Groceries Campaign
        </p>

        <h1
          className="font-display mt-3 text-[clamp(4.4rem,17vw,7.4rem)] leading-[0.86] text-[#F4F7F7]"
          style={{
            textShadow:
              '0 10px 36px rgba(0, 0, 0, 0.85), 0 0 28px rgba(13, 42, 47, 0.65)',
            textWrap: 'balance',
          }}
        >
          CARI KAMI
        </h1>

        <h2 className="font-display mt-2 text-[clamp(1.6rem,5.4vw,2.5rem)] tracking-[0.2em] text-[#FFD100]">
          THE FORGOTTEN ONES
        </h2>

        <p
          className="font-body mt-4 max-w-md text-[15px] leading-relaxed text-[#CFE7EA]/90 sm:text-base"
          style={{ textWrap: 'balance' }}
        >
          Four fresh vegetables are hiding among the forgotten ones. Can you find them before it is too late?
        </p>

        {/* Optional Nickname Input */}
        <div className="mt-7 w-full max-w-xs text-left">
          <label
            htmlFor="player-nickname"
            className="font-display block text-sm tracking-[0.16em] text-[#CFE7EA]/80 mb-1.5"
          >
            NICKNAME (OPTIONAL)
          </label>
          <input
            id="player-nickname"
            type="text"
            maxLength={24}
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
            placeholder="Enter your name"
            autoComplete="nickname"
            className="font-body w-full rounded-sm border border-[#CFE7EA]/30 bg-[#050D0F]/85 px-4 py-3 text-[15px] text-[#F4F7F7] placeholder-[#CFE7EA]/40 outline-none transition-colors focus:border-[#FFD100]"
          />
        </div>

        {/* Mode Buttons */}
        <div className="mt-6 flex w-full max-w-sm flex-col items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => onStartMode('camera')}
            className="group flex min-h-[54px] w-full max-w-xs items-center justify-center gap-2.5 rounded-sm bg-[#FFD100] px-6 py-3 font-display text-2xl tracking-[0.1em] text-[#050A0B] transition-all hover:bg-[#ffdb33] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD100]"
          >
            <Camera className="h-5 w-5 text-[#E21A22]" aria-hidden="true" />
            <span>{cameraDirectMode ? 'ALLOW CAMERA & ENTER' : 'CAMERA HUNT'}</span>
          </button>
          <p className="font-body -mt-1.5 text-xs text-[#CFE7EA]/70">
            Explore the physical booth with your smartphone camera.
          </p>

          <button
            type="button"
            onClick={() => onStartMode('darkroom')}
            className="mt-1 flex min-h-[52px] w-full max-w-xs items-center justify-center gap-2.5 rounded-sm border border-[#CFE7EA]/38 bg-[#07181B]/75 px-6 py-3 font-display text-[22px] tracking-[0.1em] text-[#F4F7F7] transition-all hover:border-[#FFD100] hover:text-[#FFD100] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD100]"
          >
            <Flashlight className="h-4 w-4 text-[#CFE7EA]" aria-hidden="true" />
            <span>DARK ROOM EXPERIENCE</span>
          </button>
          <p className="font-body -mt-1.5 text-xs text-[#CFE7EA]/70">
            Play the interactive dark-room hunt directly on screen.
          </p>
        </div>
      </section>

      {/* Subtle Campaign Tagline & Entrance Display link */}
      <footer className="relative z-20 flex flex-col items-center gap-2.5 px-6 pb-6 safe-bottom text-center">
        <p className="font-display text-lg tracking-[0.18em] text-[#FF3B40]">
          WHAT YOU WASTE WILL HAUNT YOU.
        </p>
        <button
          type="button"
          onClick={onOpenEntrance}
          className="inline-flex min-h-[40px] items-center gap-1.5 font-body text-xs tracking-[0.06em] text-[#CFE7EA]/65 underline decoration-[#CFE7EA]/30 underline-offset-4 transition-colors hover:text-[#FFD100] hover:decoration-[#FFD100]"
        >
          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Booth Entrance QR Display</span>
        </button>
      </footer>
    </main>
  );
}
