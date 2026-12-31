import { useEffect, useMemo, useRef, useState } from 'react';
import { ASSETS } from '../data/assets';
import { generateDarkRoomLayout } from '../game/rules';
import type { DarkRoomItem, FreshId, GameSession } from '../game/types';
import { ghostAudio, triggerHaptic } from '../utils/audio';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { DetectorHUD } from './DetectorHUD';
import { RadarWidget } from './RadarWidget';
import { VegetableArtwork } from './VegetableArtwork';

interface DarkRoomExperienceProps {
  session: GameSession;
  muted: boolean;
  onToggleMute: () => void;
  onCollectFresh: (freshId: FreshId) => { accepted: boolean; isComplete: boolean };
  onTapRotten: () => void;
  onExit: () => void;
}

interface FeedbackState {
  id: number;
  kind: 'fresh' | 'rotten';
  title: string;
  subtitle: string;
}

interface FlyingGhost {
  id: number;
  freshId: FreshId;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export function DarkRoomExperience({
  session,
  muted,
  onToggleMute,
  onCollectFresh,
  onTapRotten,
  onExit,
}: DarkRoomExperienceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastPingRef = useRef<number>(0);
  const seqRef = useRef<number>(0);
  const nextId = () => {
    seqRef.current += 1;
    return seqRef.current;
  };

  const [items, setItems] = useState<DarkRoomItem[]>(() => generateDarkRoomLayout());
  const [lightPos, setLightPos] = useState<{ x: number; y: number }>({ x: 50, y: 46 });
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [glitchKey, setGlitchKey] = useState<number>(0);
  const [flying, setFlying] = useState<FlyingGhost | null>(null);

  useEffect(() => {
    ghostAudio.startAmbience();
  }, []);

  // Compute nearest unrescued fresh vegetable relative to flashlight for live radar feedback
  const radarInfo = useMemo(() => {
    const remaining = items.filter((item) => item.isFresh && !item.collected);
    if (remaining.length === 0) {
      return { blipX: null, blipY: null, strength: 0, label: 'ALL RESCUED' };
    }
    let nearest = remaining[0];
    let minDist = Infinity;
    for (const item of remaining) {
      const d = Math.hypot(item.xPct - lightPos.x, item.yPct - lightPos.y);
      if (d < minDist) {
        minDist = d;
        nearest = item;
      }
    }
    const strength = Math.max(0.08, Math.min(1, 1 - minDist / 72));
    const dx = Math.max(-1, Math.min(1, (nearest.xPct - lightPos.x) / 48));
    const dy = Math.max(-1, Math.min(1, (nearest.yPct - lightPos.y) / 48));
    const label =
      minDist < 15
        ? 'SUBJECT DETECTED'
        : minDist < 28
          ? 'THEY ARE NEAR...'
          : minDist < 48
            ? 'SIGNAL DETECTED'
            : 'SEARCHING FOR SIGNAL...';
    return { blipX: dx, blipY: dy, strength, label };
  }, [items, lightPos]);

  useEffect(() => {
    if (radarInfo.strength < 0.35) return;
    const now = Date.now();
    const minInterval = Math.round(1250 - radarInfo.strength * 880);
    if (now - lastPingRef.current >= minInterval) {
      lastPingRef.current = now;
      ghostAudio.playRadarPing(radarInfo.strength);
    }
  }, [radarInfo.strength]);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setLightPos({ x, y });
  };

  const handleTapItem = (
    item: DarkRoomItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    updatePointer(cx, cy);

    if (item.isFresh && item.freshId) {
      if (item.collected) return;
      const result = onCollectFresh(item.freshId);
      if (result.accepted) {
        setItems((prev) =>
          prev.map((entry) => (entry.id === item.id ? { ...entry, collected: true } : entry))
        );
        ghostAudio.playFreshCollect();
        triggerHaptic([40, 30, 80]);

        const slotEl = document.querySelector(`[data-slot="${item.freshId}"]`);
        const slotRect = slotEl?.getBoundingClientRect();
        const flyId = nextId();
        const fbId = nextId();
        setFlying({
          id: flyId,
          freshId: item.freshId,
          startX: cx,
          startY: cy,
          endX: slotRect ? slotRect.left + slotRect.width / 2 : window.innerWidth / 2,
          endY: slotRect ? slotRect.top + slotRect.height / 2 : 42,
        });
        window.setTimeout(() => setFlying(null), 700);

        setFeedback({
          id: fbId,
          kind: 'fresh',
          title: '+100 POINTS',
          subtitle: `${item.nameMy} RESCUED`,
        });
        window.setTimeout(() => setFeedback(null), 1300);
      }
      return;
    }

    // Rotten decoy tapped
    onTapRotten();
    ghostAudio.playRottenHaunt();
    triggerHaptic([120, 40, 120]);
    setGlitchKey(nextId());
    setFeedback({
      id: nextId(),
      kind: 'rotten',
      title: '-20 POINTS',
      subtitle: 'THAT ONE IS ALREADY GHOSTED!',
    });
    window.setTimeout(() => setFeedback(null), 1450);
  };

  return (
    <div
      ref={containerRef}
      data-testid="darkroom-stage"
      className="relative h-[100dvh] w-full overflow-hidden bg-[#020506] text-[#F4F7F7] touch-none select-none cursor-crosshair"
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || e.buttons > 0 || e.pressure > 0) {
          updatePointer(e.clientX, e.clientY);
        }
      }}
      onPointerDown={(e) => {
        updatePointer(e.clientX, e.clientY);
      }}
    >
      {/* Realistic dark refrigerator interior with 3 glass shelves & crisper drawers */}
      <img
        src={ASSETS.darkRoomInterior}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* 36 Randomly positioned vegetables across shelves and vegetable drawers */}
      <div className="absolute inset-0 z-[5]">
        {items.map((item) => {
          if (item.collected) return null;
          const dist = Math.hypot(item.xPct - lightPos.x, item.yPct - lightPos.y);
          // Only clearly reveal vegetables inside the flashlight cone
          const visibility = Math.max(0.11, Math.min(1, 1 - (dist - 12) / 26));

          return (
            <button
              key={item.id}
              type="button"
              data-veg-type={item.isFresh ? 'fresh' : 'rotten'}
              data-fresh-id={item.freshId ?? ''}
              aria-label={`Inspect ${item.nameEn}`}
              onClick={(e) => handleTapItem(item, e)}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex h-[62px] w-[62px] sm:h-[84px] sm:w-[84px] items-center justify-center rounded-full border-0 bg-transparent p-0.5 transition-opacity duration-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100]"
              style={{
                left: `${item.xPct}%`,
                top: `${item.yPct}%`,
                opacity: visibility,
                transform: `translate(-50%, -50%) scale(${item.scale * (0.9 + item.zone * 0.045)}) rotate(${item.rotationDeg}deg)`,
                zIndex: item.zone + 1,
              }}
            >
              <VegetableArtwork
                species={item.species}
                isFresh={item.isFresh}
                variant={item.variant}
                groundedShadow
                className="h-full w-full"
              />
            </button>
          );
        })}
      </div>

      {/* Interactive volumetric darkroom flashlight mask */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background: `radial-gradient(circle clamp(165px, 23vw, 255px) at ${lightPos.x}% ${lightPos.y}%, rgba(255, 246, 208, 0.14) 0%, rgba(255, 234, 168, 0.06) 28%, rgba(12, 38, 42, 0.22) 48%, rgba(2, 5, 6, 0.84) 76%, rgba(1, 3, 4, 0.96) 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Cold mist and condensation around screen edges */}
      <AtmosphereOverlay intensity="subtle" />

      {/* Rotten glitch flash */}
      {glitchKey > 0 && (
        <div
          key={`glitch-${glitchKey}`}
          className="animate-glitch-flash pointer-events-none fixed inset-0 z-40"
          style={{
            background:
              'repeating-linear-gradient(0deg, rgba(226, 26, 34, 0.34) 0px, rgba(226, 26, 34, 0.34) 3px, rgba(10, 20, 12, 0.25) 3px, rgba(10, 20, 12, 0.25) 7px)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Flying rescue animation */}
      {flying && (
        <div
          key={`fly-${flying.id}`}
          className="animate-fly-to-slot pointer-events-none fixed left-0 top-0 z-40 h-16 w-16 -ml-8 -mt-8"
          style={{
            ['--fly-start-x' as string]: `${flying.startX}px`,
            ['--fly-start-y' as string]: `${flying.startY}px`,
            ['--fly-end-x' as string]: `${flying.endX}px`,
            ['--fly-end-y' as string]: `${flying.endY}px`,
          }}
          aria-hidden="true"
        >
          <VegetableArtwork species={flying.freshId} isFresh animate={false} className="h-full w-full" />
        </div>
      )}

      {/* Feedback popup */}
      {feedback && (
        <div
          key={`fb-${feedback.id}`}
          className="animate-score-pop pointer-events-none fixed left-1/2 top-[30%] z-50 text-center"
          role="status"
          aria-live="assertive"
        >
          <p
            className={`font-display text-5xl sm:text-6xl leading-none ${
              feedback.kind === 'fresh' ? 'text-[#FFD100]' : 'text-[#E21A22]'
            }`}
            style={{ textShadow: '0 4px 20px rgba(0, 0, 0, 0.95)' }}
          >
            {feedback.title}
          </p>
          <p
            className="font-display mt-1 text-xl tracking-[0.12em] text-[#F4F7F7]"
            style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.95)' }}
          >
            {feedback.subtitle}
          </p>
        </div>
      )}

      <DetectorHUD
        playerName={session.playerName}
        score={session.score}
        collected={session.collected}
        muted={muted}
        onToggleMute={onToggleMute}
        onExit={onExit}
      />

      {/* Bottom radar + subtle interaction hint */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom px-4 pb-2 flex flex-col items-center">
        <RadarWidget
          blipX={radarInfo.blipX}
          blipY={radarInfo.blipY}
          signalStrength={radarInfo.strength}
          statusLabel={radarInfo.label}
          size="sm"
        />
        <p className="font-body mt-1 text-[11px] tracking-[0.06em] text-[#CFE7EA]/60">
          Move your finger to aim the flashlight. Tap the four fresh vegetables.
        </p>
      </footer>
    </div>
  );
}
