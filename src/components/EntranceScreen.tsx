import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft } from 'lucide-react';
import { ASSETS } from '../data/assets';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { MaggiLogo } from './MaggiLogo';

interface EntranceScreenProps {
  onBack: () => void;
}

export function EntranceScreen({ onBack }: EntranceScreenProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [targetUrl, setTargetUrl] = useState<string>('');

  useEffect(() => {
    const origin = window.location.origin;
    const entryUrl = `${origin}/?mode=camera`;
    setTargetUrl(entryUrl);

    QRCode.toDataURL(entryUrl, {
      width: 560,
      margin: 2,
      color: {
        dark: '#040708',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrUrl(url))
      .catch(() => {});
  }, []);

  return (
    <main className="relative flex min-h-full w-full flex-col items-center justify-between overflow-hidden bg-[#040708] px-6 py-8 text-center text-[#F4F7F7]">
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={ASSETS.landingBackground}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(7, 24, 27, 0.55) 0%, rgba(4, 7, 8, 0.94) 80%)',
          }}
        />
      </div>

      <AtmosphereOverlay showScanline />

      {/* Top row: subtle back button + logo */}
      <header className="relative z-20 flex w-full max-w-5xl items-center justify-between safe-top">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to game"
          className="flex min-h-[44px] items-center gap-1.5 font-display text-lg tracking-[0.14em] text-[#CFE7EA]/75 transition-colors hover:text-[#FFD100]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>BACK</span>
        </button>
        <MaggiLogo compact />
        <span className="w-16" aria-hidden="true" />
      </header>

      {/* Center QR Display */}
      <section className="relative z-20 my-auto flex flex-col items-center py-6">
        <h1 className="font-display text-[clamp(3.8rem,12vw,6.8rem)] leading-[0.86] text-[#F4F7F7]">
          CARI KAMI
        </h1>
        <p className="font-display mt-2 text-[clamp(1.6rem,4.6vw,2.6rem)] tracking-[0.24em] text-[#FFD100]">
          SCAN TO ENTER
        </p>

        {/* Large scannable QR code */}
        <div
          className="mt-7 rounded-sm border-4 border-[#FFD100] bg-white p-4 shadow-2xl"
          style={{ boxShadow: '0 0 60px rgba(255, 209, 0, 0.22)' }}
        >
          {qrUrl ? (
            <img
              src={qrUrl}
              alt="Scan this QR code to enter the CARI KAMI camera hunt"
              className="h-[240px] w-[240px] sm:h-[300px] sm:w-[300px] block"
            />
          ) : (
            <div className="flex h-[240px] w-[240px] sm:h-[300px] sm:w-[300px] items-center justify-center font-display text-2xl text-[#040708]">
              GENERATING...
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-col items-center gap-1">
          <p className="font-display text-3xl sm:text-4xl tracking-[0.12em] text-[#F4F7F7]">
            FIND THE FRESH.
          </p>
          <p className="font-display text-3xl sm:text-4xl tracking-[0.12em] text-[#E21A22]">
            AVOID THE ROTTEN.
          </p>
        </div>

        {targetUrl && (
          <p className="font-body mt-4 text-xs tracking-[0.04em] text-[#CFE7EA]/60">
            {targetUrl}
          </p>
        )}
      </section>

      <footer className="relative z-20 safe-bottom pb-2">
        <p className="font-display text-lg tracking-[0.2em] text-[#CFE7EA]/75">
          WHAT YOU WASTE WILL HAUNT YOU.
        </p>
      </footer>
    </main>
  );
}
