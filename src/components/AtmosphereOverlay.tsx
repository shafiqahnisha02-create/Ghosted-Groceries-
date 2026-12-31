const DUST_PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 23 + 11) % 88}%`,
  size: i % 3 === 0 ? 3 : 2,
  duration: `${8 + (i % 6) * 2.2}s`,
  delay: `${(i % 5) * -1.8}s`,
}));

interface AtmosphereOverlayProps {
  showScanline?: boolean;
  intensity?: 'subtle' | 'heavy';
}

export function AtmosphereOverlay({
  showScanline = false,
  intensity = 'subtle',
}: AtmosphereOverlayProps) {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-10"
      aria-hidden="true"
    >
      {/* Cold mist layers */}
      <div
        className={`animate-mist-drift absolute inset-x-[-18%] bottom-[-10%] h-[42%] rounded-[50%] ${
          intensity === 'heavy' ? 'opacity-55' : 'opacity-35'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(160, 214, 222, 0.22) 0%, rgba(18, 56, 62, 0.14) 48%, transparent 74%)',
        }}
      />
      <div
        className={`animate-mist-drift-slow absolute inset-x-[-20%] bottom-[8%] h-[36%] rounded-[50%] ${
          intensity === 'heavy' ? 'opacity-45' : 'opacity-28'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(190, 228, 232, 0.16) 0%, rgba(13, 42, 47, 0.1) 52%, transparent 76%)',
        }}
      />

      {/* Edge condensation vignette */}
      <div className="condensation-edge absolute inset-0" />

      {/* Subtle condensation droplets in outer corners */}
      <svg
        className="absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <g fill="rgba(210, 238, 242, 0.28)">
          <circle cx="4" cy="14" r="0.35" />
          <circle cx="6.2" cy="18.5" r="0.22" />
          <circle cx="3.1" cy="24" r="0.48" />
          <circle cx="8" cy="9" r="0.26" />
          <circle cx="94" cy="12" r="0.4" />
          <circle cx="96" cy="20" r="0.28" />
          <circle cx="92.5" cy="27" r="0.2" />
          <circle cx="5" cy="78" r="0.42" />
          <circle cx="7.5" cy="84" r="0.24" />
          <circle cx="95" cy="80" r="0.38" />
          <circle cx="91.5" cy="86" r="0.28" />
        </g>
      </svg>

      {/* Floating dust particles */}
      {DUST_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="animate-dust absolute rounded-full bg-[#cfe7ea]/55"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            ['--dust-duration' as string]: p.duration,
            ['--dust-delay' as string]: p.delay,
          }}
        />
      ))}

      {/* Optional paranormal scanline */}
      {showScanline && (
        <div
          className="animate-scanline absolute inset-x-0 h-[2px] opacity-25"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(207, 231, 234, 0.85) 50%, transparent 100%)',
          }}
        />
      )}
    </div>
  );
}
