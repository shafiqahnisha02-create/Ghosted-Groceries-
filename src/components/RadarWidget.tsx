interface RadarWidgetProps {
  /** Normalized horizontal offset (-1..1). */
  blipX: number | null;
  /** Normalized vertical offset (-1..1). */
  blipY: number | null;
  /** Signal strength (0..1). */
  signalStrength: number;
  /** Status readout beneath or above radar. */
  statusLabel: string;
  size?: 'sm' | 'md' | 'lg';
}

export function RadarWidget({
  blipX,
  blipY,
  signalStrength,
  statusLabel,
  size = 'md',
}: RadarWidgetProps) {
  const dim = size === 'sm' ? 96 : size === 'lg' ? 168 : 118;
  const hasBlip = blipX !== null && blipY !== null;
  const clampedStrength = Math.max(0, Math.min(1, signalStrength));
  const dotLeft = hasBlip ? 50 + blipX * 36 : 50;
  const dotTop = hasBlip ? 50 + blipY * 36 : 50;
  const bars = [0.18, 0.36, 0.56, 0.78, 0.94];

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div className="flex items-center gap-2.5">
        <span
          className={`font-display text-base tracking-[0.14em] leading-none ${
            hasBlip && clampedStrength >= 0.48
              ? 'text-[#FFD100]'
              : hasBlip
                ? 'text-[#CFE7EA]'
                : 'text-[#CFE7EA]/75'
          }`}
        >
          {statusLabel}
        </span>

        {/* Compact real signal strength bars */}
        <div className="flex items-end gap-[2px] h-3.5" aria-label={`Signal ${Math.round(clampedStrength * 100)}%`}>
          {bars.map((threshold, idx) => {
            const lit = hasBlip && clampedStrength >= threshold * 0.85;
            return (
              <span
                key={idx}
                className="w-[3px] transition-colors duration-150"
                style={{
                  height: `${35 + idx * 16}%`,
                  backgroundColor: lit
                    ? clampedStrength >= 0.55
                      ? '#FFD100'
                      : '#CFE7EA'
                    : 'rgba(207, 231, 234, 0.2)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Circular Paranormal Radar */}
      <div
        className="relative rounded-full border border-[#CFE7EA]/35 overflow-hidden"
        style={{
          width: dim,
          height: dim,
          background:
            'radial-gradient(circle, rgba(13, 48, 52, 0.78) 0%, rgba(5, 16, 18, 0.9) 70%, rgba(3, 8, 10, 0.96) 100%)',
          boxShadow: hasBlip
            ? '0 0 24px rgba(255, 209, 0, 0.16), inset 0 0 22px rgba(0, 0, 0, 0.65)'
            : 'inset 0 0 22px rgba(0, 0, 0, 0.65)',
        }}
        aria-hidden="true"
      >
        {/* Concentric rings and crosshairs */}
        <div className="absolute inset-[18%] rounded-full border border-[#CFE7EA]/18" />
        <div className="absolute inset-[36%] rounded-full border border-[#CFE7EA]/18" />
        <div className="absolute inset-x-0 top-1/2 h-[1px] bg-[#CFE7EA]/16" />
        <div className="absolute inset-y-0 left-1/2 w-[1px] bg-[#CFE7EA]/16" />

        {/* Rotating sweep cone */}
        <div
          className="animate-radar-sweep absolute inset-0 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 288deg, rgba(207, 231, 234, 0.08) 325deg, rgba(255, 209, 0, 0.42) 359deg, transparent 360deg)',
          }}
        />

        {/* Real detected blip position */}
        {hasBlip && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150"
            style={{ left: `${dotLeft}%`, top: `${dotTop}%` }}
          >
            <span
              className="block rounded-full bg-[#FFD100]"
              style={{
                width: 7 + clampedStrength * 6,
                height: 7 + clampedStrength * 6,
                boxShadow: '0 0 12px rgba(255, 209, 0, 0.9)',
              }}
            />
            <span
              className="absolute inset-[-5px] rounded-full border border-[#FFD100]/65"
            />
          </div>
        )}

        {/* Center emitter */}
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#CFE7EA]/80" />
      </div>
    </div>
  );
}
