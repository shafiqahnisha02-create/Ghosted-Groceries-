import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  CameraOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Flashlight,
  QrCode,
  RefreshCw,
  ScanEye,
  Sun,
} from 'lucide-react';
import {
  calculateMarkerGeometry,
  computeEntityScreenPos,
  generateLiveCameraEntities,
  getBearingDirection,
  getBeepIntervalMs,
  getSignalStatusLabel,
  parseMarkerPayload,
  shortestAngleDelta,
  stabilizeTracking,
} from '../game/rules';
import type {
  CameraHuntMode,
  FreshId,
  GameSession,
  LiveCameraEntity,
  TrackedMarker,
} from '../game/types';
import { ghostAudio, triggerHaptic } from '../utils/audio';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { DetectorHUD } from './DetectorHUD';
import { RadarWidget } from './RadarWidget';
import { VegetableArtwork } from './VegetableArtwork';

interface CameraHuntProps {
  session: GameSession;
  muted: boolean;
  initialMotionGranted?: boolean;
  onToggleMute: () => void;
  onCollectFresh: (freshId: FreshId) => { accepted: boolean; isComplete: boolean };
  onTapRotten: () => void;
  onSwitchToDarkRoom: () => void;
  onExit: () => void;
}

type CameraStatus = 'requesting' | 'active' | 'denied' | 'unsupported';
type BeamMode = 'focused' | 'bright' | 'dark';

interface FeedbackState {
  id: number;
  kind: 'fresh' | 'rotten' | 'duplicate';
  title: string;
  subtitle?: string;
}

interface FlyingGhost {
  id: number;
  freshId: FreshId;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface BurstEffect {
  id: number;
  x: number;
  y: number;
}

function headingLabel(deg: number): string {
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(norm / 45) % 8];
  return `${String(norm).padStart(3, '0')}° ${cardinal}`;
}

export function CameraHunt({
  session,
  muted,
  initialMotionGranted = false,
  onToggleMute,
  onCollectFresh,
  onTapRotten,
  onSwitchToDarkRoom,
  onExit,
}: CameraHuntProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackedRef = useRef<TrackedMarker | null>(null);
  const collectedRef = useRef<FreshId[]>(session.collected);
  const lastBeepRef = useRef<number>(0);
  const gyroBaseRef = useRef<{ alpha: number; beta: number } | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; pan: number; tilt: number } | null>(null);
  const targetAnglesRef = useRef<{ pan: number; tilt: number }>({ pan: 0, tilt: 0 });
  const renderAnglesRef = useRef<{ pan: number; tilt: number }>({ pan: 0, tilt: 0 });
  const seqRef = useRef<number>(0);
  const nextId = () => {
    seqRef.current += 1;
    return seqRef.current;
  };

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('requesting');
  const [errorDetail, setErrorDetail] = useState<string>('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [beamMode, setBeamMode] = useState<BeamMode>('focused');
  const [huntMode, setHuntMode] = useState<CameraHuntMode>('live');
  const [brightnessBoost, setBrightnessBoost] = useState(1.06);
  const [tracked, setTracked] = useState<TrackedMarker | null>(null);
  const [entities, setEntities] = useState<LiveCameraEntity[]>(() =>
    generateLiveCameraEntities()
  );
  const [lightPos, setLightPos] = useState<{ x: number; y: number }>({ x: 50, y: 47 });
  const [viewAngles, setViewAngles] = useState<{ pan: number; tilt: number }>({
    pan: 0,
    tilt: 0,
  });
  const [gyroState, setGyroState] = useState<'idle' | 'active' | 'prompt'>(
    initialMotionGranted ? 'active' : 'idle'
  );
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [glitchKey, setGlitchKey] = useState<number>(0);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [flying, setFlying] = useState<FlyingGhost | null>(null);
  const [burst, setBurst] = useState<BurstEffect | null>(null);
  const [showOpeningCue, setShowOpeningCue] = useState<boolean>(true);

  useEffect(() => {
    collectedRef.current = session.collected;
  }, [session.collected]);

  useEffect(() => {
    const t = window.setTimeout(() => setShowOpeningCue(false), 2600);
    return () => window.clearTimeout(t);
  }, []);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchSupported(false);
  }, []);

  const applyHardwareTorch = useCallback(
    async (enable: boolean) => {
      const videoTrack = streamRef.current?.getVideoTracks()[0];
      if (!videoTrack || !torchSupported) return;
      try {
        await videoTrack.applyConstraints({
          advanced: [{ torch: enable } as MediaTrackConstraintSet],
        });
      } catch {
        setTorchSupported(false);
      }
    },
    [torchSupported]
  );

  const startCamera = useCallback(async () => {
    stopCameraTracks();
    setCameraStatus('requesting');
    setErrorDetail('');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraStatus('unsupported');
      setErrorDetail('This browser does not support live camera access.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        try {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps?.torch));
        } catch {
          setTorchSupported(false);
        }
      }

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.muted = true;
        await video.play().catch(() => {});
      }

      setCameraStatus('active');
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setErrorDetail(
          'Camera access was blocked. Allow camera permission in your browser settings and tap Retry.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraStatus('unsupported');
        setErrorDetail('No rear camera was detected on this device.');
      } else {
        setCameraStatus('denied');
        setErrorDetail(
          'Unable to start the live camera feed. Check permissions or try Dark Room Experience.'
        );
      }
    }
  }, [stopCameraTracks]);

  useEffect(() => {
    ghostAudio.startAmbience();
    startCamera();
    return () => {
      stopCameraTracks();
    };
  }, [startCamera, stopCameraTracks]);

  // Determine gyro state if not already granted inside start gesture
  useEffect(() => {
    if (initialMotionGranted) {
      setGyroState('active');
      return;
    }
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }
    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      setGyroState('prompt');
    } else {
      setGyroState('active');
    }
  }, [initialMotionGranted]);

  // Smooth rAF damping loop so turning feels weighted and cinematic like a real AR viewfinder
  useEffect(() => {
    if (cameraStatus !== 'active' || huntMode !== 'live') return;
    let rafId = 0;
    const step = () => {
      rafId = window.requestAnimationFrame(step);
      const cur = renderAnglesRef.current;
      const tgt = targetAnglesRef.current;
      const dPan = shortestAngleDelta(tgt.pan, cur.pan);
      const dTilt = tgt.tilt - cur.tilt;
      if (Math.abs(dPan) < 0.04 && Math.abs(dTilt) < 0.04) return;
      const nextPan = ((cur.pan + dPan * 0.18) % 360 + 360) % 360;
      const nextTilt = cur.tilt + dTilt * 0.18;
      renderAnglesRef.current = { pan: nextPan, tilt: nextTilt };
      setViewAngles({ pan: nextPan, tilt: nextTilt });
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [cameraStatus, huntMode]);

  // True 360-degree gyroscope AR tracking (compass yaw + phone tilt pitch)
  useEffect(() => {
    if (gyroState !== 'active' || cameraStatus !== 'active') return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const rawAlpha =
        (e as DeviceOrientationEvent & { webkitCompassHeading?: number })
          .webkitCompassHeading ?? (e.alpha !== null ? 360 - e.alpha : null);
      if (rawAlpha === null || e.beta === null) return;

      if (!gyroBaseRef.current) {
        gyroBaseRef.current = { alpha: rawAlpha, beta: e.beta };
      }

      const yaw = ((rawAlpha - gyroBaseRef.current.alpha) % 360 + 360) % 360;
      const pitch = Math.max(-28, Math.min(28, (e.beta - gyroBaseRef.current.beta) * -0.85));

      targetAnglesRef.current = { pan: yaw, tilt: pitch };
    };
    window.addEventListener('deviceorientation', onOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', onOrientation, true);
    };
  }, [gyroState, cameraStatus]);

  const handleEnableMotion = async () => {
    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          gyroBaseRef.current = null;
          setGyroState('active');
        } else {
          setGyroState('idle');
        }
      } catch {
        setGyroState('idle');
      }
    }
  };

  // Real jsQR physical marker detection loop (~15 Hz) running in BOTH modes
  useEffect(() => {
    if (cameraStatus !== 'active') return;
    let rafId = 0;
    let lastScan = 0;

    const canvas = scanCanvasRef.current ?? document.createElement('canvas');
    scanCanvasRef.current = canvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const tick = (ts: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (ts - lastScan < 66) return;
      lastScan = ts;

      const video = videoRef.current;
      if (!video || !ctx || video.readyState < 2 || video.videoWidth === 0) {
        return;
      }

      const maxDim = 540;
      const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
      const scanW = Math.max(160, Math.round(video.videoWidth * scale));
      const scanH = Math.max(160, Math.round(video.videoHeight * scale));
      if (canvas.width !== scanW || canvas.height !== scanH) {
        canvas.width = scanW;
        canvas.height = scanH;
      }

      ctx.drawImage(video, 0, 0, scanW, scanH);
      const imageData = ctx.getImageData(0, 0, scanW, scanH);
      const qr = jsQR(imageData.data, scanW, scanH, {
        inversionAttempts: 'attemptBoth',
      });

      let rawDetection: TrackedMarker | null = null;
      if (qr && qr.data) {
        const markerDef = parseMarkerPayload(qr.data);
        if (markerDef) {
          const geom = calculateMarkerGeometry(
            qr.location,
            scanW,
            scanH,
            window.innerWidth,
            window.innerHeight
          );
          rawDetection = {
            marker: markerDef,
            ...geom,
            lastSeenAt: ts,
            active: true,
          };
        }
      }

      const stabilized = stabilizeTracking(trackedRef.current, rawDetection, ts);
      const prev = trackedRef.current;
      trackedRef.current = stabilized;

      if (stabilized || prev) {
        setTracked(stabilized);
      }

      if (stabilized && stabilized.active) {
        const interval = getBeepIntervalMs(stabilized.signalStrength);
        if (ts - lastBeepRef.current >= interval) {
          lastBeepRef.current = ts;
          ghostAudio.playRadarPing(stabilized.signalStrength);
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraStatus]);

  // Compute 360-degree radar bearing, directional turn hint, and suspenseful signal strength
  const liveRadar = useMemo(() => {
    if (tracked && tracked.active) {
      return {
        blipX: tracked.radarX,
        blipY: tracked.radarY,
        strength: tracked.signalStrength,
        label: getSignalStatusLabel(tracked),
        direction: 'LOCKED' as const,
        nearestAngle: 0,
      };
    }

    if (huntMode === 'qr') {
      return {
        blipX: tracked ? tracked.radarX : null,
        blipY: tracked ? tracked.radarY : null,
        strength: tracked ? tracked.signalStrength : 0,
        label: getSignalStatusLabel(tracked),
        direction: 'LOCKED' as const,
        nearestAngle: 0,
      };
    }

    const remaining = entities.filter((e) => e.isFresh && !e.collected);
    if (remaining.length === 0) {
      return {
        blipX: null,
        blipY: null,
        strength: 0,
        label: 'ALL RESCUED',
        direction: 'LOCKED' as const,
        nearestAngle: 0,
      };
    }

    let bestAngularDist = Infinity;
    let bestDeltaPan = 0;
    let bestDeltaTilt = 0;
    for (const ent of remaining) {
      const dPan = shortestAngleDelta(ent.panDeg, viewAngles.pan);
      const dTilt = ent.tiltDeg - viewAngles.tilt;
      const dist = Math.hypot(dPan, dTilt * 1.1);
      if (dist < bestAngularDist) {
        bestAngularDist = dist;
        bestDeltaPan = dPan;
        bestDeltaTilt = dTilt;
      }
    }

    // Suspenseful radar: quiet far away, builds steadily as player turns toward target
    const strength = Math.max(0.08, Math.min(1, 1 - bestAngularDist / 115));
    const blipX = Math.max(-0.92, Math.min(0.92, bestDeltaPan / 90));
    const blipY = Math.max(-0.92, Math.min(0.92, bestDeltaTilt / 45));
    const label =
      bestAngularDist < 16
        ? 'SUBJECT DETECTED'
        : bestAngularDist < 34
          ? 'THEY ARE NEAR...'
          : bestAngularDist < 68
            ? 'SIGNAL DETECTED'
            : 'SEARCHING FOR SIGNAL...';

    return {
      blipX,
      blipY,
      strength,
      label,
      direction: getBearingDirection(bestDeltaPan, bestDeltaTilt),
      nearestAngle: Math.round(Math.abs(bestDeltaPan)),
    };
  }, [tracked, huntMode, entities, viewAngles]);

  // Suspenseful ping cadence — quiet while searching, speeds up only when actually near a target!
  useEffect(() => {
    if (cameraStatus !== 'active' || huntMode !== 'live' || tracked?.active) return;
    if (liveRadar.strength < 0.52) return;
    const interval = getBeepIntervalMs(liveRadar.strength);
    const id = window.setInterval(() => {
      ghostAudio.playRadarPing(liveRadar.strength);
    }, interval);
    return () => window.clearInterval(id);
  }, [cameraStatus, huntMode, tracked?.active, liveRadar.strength]);

  const handleCycleBeam = async () => {
    const order: BeamMode[] = ['focused', 'bright', 'dark'];
    const next = order[(order.indexOf(beamMode) + 1) % order.length];
    setBeamMode(next);

    if (next === 'bright') {
      setBrightnessBoost(1.28);
      await applyHardwareTorch(true);
    } else if (next === 'focused') {
      setBrightnessBoost(1.06);
      await applyHardwareTorch(false);
    } else {
      setBrightnessBoost(0.84);
      await applyHardwareTorch(false);
    }
    triggerHaptic(22);
  };

  const triggerFreshFeedback = (
    freshId: FreshId,
    nameMy: string,
    cx: number,
    cy: number
  ) => {
    const result = onCollectFresh(freshId);
    if (!result.accepted) return;

    ghostAudio.playFreshCollect();
    triggerHaptic([40, 30, 80]);

    setBurst({ id: nextId(), x: cx, y: cy });
    window.setTimeout(() => setBurst(null), 580);

    const slotEl = document.querySelector(`[data-slot="${freshId}"]`);
    const slotRect = slotEl?.getBoundingClientRect();
    setFlying({
      id: nextId(),
      freshId,
      startX: cx,
      startY: cy,
      endX: slotRect ? slotRect.left + slotRect.width / 2 : window.innerWidth / 2,
      endY: slotRect ? slotRect.top + slotRect.height / 2 : 42,
    });
    window.setTimeout(() => setFlying(null), 700);

    setFeedback({
      id: nextId(),
      kind: 'fresh',
      title: '+100 POINTS',
      subtitle: `${nameMy} RESCUED`,
    });
    window.setTimeout(() => setFeedback(null), 1300);

    if (result.isComplete) {
      stopCameraTracks();
    }
  };

  const triggerRottenFeedback = () => {
    onTapRotten();
    ghostAudio.playRottenHaunt();
    triggerHaptic([120, 40, 120]);
    setGlitchKey(nextId());
    setShakeKey(nextId());
    setFeedback({
      id: nextId(),
      kind: 'rotten',
      title: '-20 POINTS',
      subtitle: 'THAT ONE IS ALREADY GHOSTED!',
    });
    window.setTimeout(() => setFeedback(null), 1500);
  };

  const handleTapQrMarker = (t: TrackedMarker) => {
    const { marker } = t;
    if (marker.isFresh && marker.freshId) {
      if (collectedRef.current.includes(marker.freshId)) {
        setFeedback({
          id: nextId(),
          kind: 'duplicate',
          title: 'ALREADY RESCUED',
          subtitle: marker.nameMy,
        });
        window.setTimeout(() => setFeedback(null), 1100);
        return;
      }
      triggerFreshFeedback(marker.freshId, marker.nameMy, t.screenX, t.screenY);
      return;
    }
    triggerRottenFeedback();
  };

  const handleTapLiveEntity = (
    ent: LiveCameraEntity,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    if (ent.isFresh && ent.freshId) {
      if (collectedRef.current.includes(ent.freshId)) return;
      setEntities((prev) =>
        prev.map((item) => (item.id === ent.id ? { ...item, collected: true } : item))
      );
      triggerFreshFeedback(ent.freshId, ent.nameMy, cx, cy);
      return;
    }
    triggerRottenFeedback();
  };

  // Smooth touch/mouse flashlight sweep + 360° panoramic drag fallback
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setLightPos({
      x: Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(14, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100)),
    });
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      pan: targetAnglesRef.current.pan,
      tilt: targetAnglesRef.current.tilt,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (e.pointerType === 'mouse' || e.buttons > 0 || e.pressure > 0) {
      setLightPos({
        x: Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100)),
        y: Math.max(14, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100)),
      });
    }
    if (dragStartRef.current && e.buttons > 0 && huntMode === 'live') {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      targetAnglesRef.current = {
        pan: ((dragStartRef.current.pan - dx * 0.24) % 360 + 360) % 360,
        tilt: Math.max(-28, Math.min(28, dragStartRef.current.tilt - dy * 0.12)),
      };
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const alreadyCollectedQr = Boolean(
    tracked?.marker.isFresh &&
      tracked.marker.freshId &&
      session.collected.includes(tracked.marker.freshId)
  );

  const beamRadius =
    beamMode === 'bright'
      ? 'clamp(220px, 34vw, 360px)'
      : beamMode === 'dark'
        ? 'clamp(124px, 19vw, 195px)'
        : 'clamp(165px, 26vw, 260px)';

  const maskOuterAlpha =
    beamMode === 'bright' ? 0.48 : beamMode === 'dark' ? 0.94 : 0.82;

  const isTargetLocked = liveRadar.label === 'SUBJECT DETECTED';

  return (
    <div
      ref={containerRef}
      key={shakeKey > 0 ? `shake-${shakeKey}` : 'cam-root'}
      className={`relative h-[100dvh] w-full overflow-hidden bg-[#030708] text-[#F4F7F7] touch-none select-none ${
        shakeKey > 0 ? 'animate-screen-shake' : ''
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Real rear smartphone camera feed */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="fixed inset-0 h-full w-full object-cover transition-[filter] duration-200"
        style={{
          filter: `brightness(${brightnessBoost}) contrast(1.08) saturate(0.84)`,
        }}
      />

      {/* Supernatural dark-room flashlight mask layered over real camera */}
      {cameraStatus === 'active' && (
        <>
          <div className="night-vision-grade pointer-events-none fixed inset-0 z-[2]" aria-hidden="true" />
          {/* Primary volumetric dark-room flashlight mask */}
          <div
            className="pointer-events-none fixed inset-0 z-[3] transition-[background] duration-150"
            style={{
              background: `radial-gradient(circle ${beamRadius} at ${lightPos.x}% ${lightPos.y}%, rgba(255, 244, 198, ${
                beamMode === 'bright' ? 0.22 : 0.13
              }) 0%, rgba(255, 232, 164, ${
                beamMode === 'bright' ? 0.08 : 0.04
              }) 26%, rgba(16, 48, 52, 0.2) 44%, rgba(2, 7, 9, ${maskOuterAlpha}) 75%, rgba(1, 3, 4, ${Math.min(
                0.97,
                maskOuterAlpha + 0.15
              )}) 100%)`,
            }}
            aria-hidden="true"
          />
          <AtmosphereOverlay showScanline intensity={beamMode === 'dark' ? 'heavy' : 'subtle'} />
        </>
      )}

      {/* Full 360-degree AR spectral vegetables anchored around the room */}
      {cameraStatus === 'active' && huntMode === 'live' && !tracked?.active && (
        <div className="fixed inset-0 z-[8] pointer-events-none">
          {entities.map((ent) => {
            if (ent.collected) return null;
            const proj = computeEntityScreenPos(
              ent.panDeg,
              ent.tiltDeg,
              viewAngles.pan,
              viewAngles.tilt
            );
            if (!proj.inView) return null;

            const distToLight = Math.hypot(proj.xPct - lightPos.x, proj.yPct - lightPos.y);
            const revealRadius = beamMode === 'bright' ? 44 : beamMode === 'dark' ? 22 : 31;
            const visibility = Math.max(
              beamMode === 'bright' ? 0.24 : 0.05,
              Math.min(1, 1 - (distToLight - 10) / revealRadius)
            );
            // Smooth depth zoom as target approaches center lens
            const focusScale = 0.88 + visibility * 0.28;

            return (
              <button
                key={ent.id}
                type="button"
                data-live-veg={ent.isFresh ? 'fresh' : 'rotten'}
                aria-label={`Inspect ${ent.nameEn}`}
                onClick={(e) => handleTapLiveEntity(ent, e)}
                className="pointer-events-auto absolute flex h-[112px] w-[112px] sm:h-[132px] sm:w-[132px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent p-1 transition-[opacity,transform] duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100]"
                style={{
                  left: `${proj.xPct}%`,
                  top: `${proj.yPct}%`,
                  opacity: visibility,
                  transform: `translate(-50%, -50%) scale(${ent.scale * focusScale})`,
                  pointerEvents: visibility > 0.22 ? 'auto' : 'none',
                  filter: visibility > 0.65 ? 'none' : 'blur(1.2px)',
                }}
              >
                {/* Grounded cold-mist shadow ring behind each AR spirit */}
                <span
                  className="pointer-events-none absolute inset-[10%] rounded-full"
                  style={{
                    background: ent.isFresh
                      ? 'radial-gradient(circle, rgba(255, 209, 0, 0.22) 0%, transparent 72%)'
                      : 'radial-gradient(circle, rgba(16, 36, 18, 0.44) 0%, transparent 72%)',
                  }}
                  aria-hidden="true"
                />
                <VegetableArtwork
                  species={ent.species}
                  isFresh={ent.isFresh}
                  variant={ent.variant}
                  groundedShadow
                  className="relative z-10 h-full w-full"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Real physical QR marker AR character overlay */}
      {cameraStatus === 'active' && tracked && (
        <button
          type="button"
          onClick={() => handleTapQrMarker(tracked)}
          aria-label={`Inspect ${tracked.marker.nameEn}`}
          className="fixed z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100]"
          style={{
            left: tracked.screenX,
            top: tracked.screenY,
            width: Math.min(260, Math.max(108, tracked.sizePx * 1.45)),
            height: Math.min(260, Math.max(108, tracked.sizePx * 1.45)),
            opacity: tracked.active ? 1 : 0.72,
          }}
        >
          <VegetableArtwork
            species={tracked.marker.species}
            isFresh={tracked.marker.isFresh}
            variant={tracked.marker.variant}
            groundedShadow
            className="h-full w-full"
          />
          {alreadyCollectedQr && (
            <span className="pointer-events-none absolute inset-x-0 -bottom-5 font-display text-sm tracking-[0.14em] text-[#FFD100]">
              RESCUED
            </span>
          )}
        </button>
      )}

      {/* Minimal live compass bearing strip above reticle */}
      {cameraStatus === 'active' && huntMode === 'live' && (
        <div
          className="pointer-events-none fixed left-1/2 top-[96px] z-20 -translate-x-1/2 flex flex-col items-center gap-0.5"
          aria-hidden="true"
        >
          <span className="font-display tabular-nums text-base tracking-[0.2em] text-[#CFE7EA]/80">
            {headingLabel(viewAngles.pan)}
          </span>
          <span className="h-[1px] w-28 bg-gradient-to-r from-transparent via-[#FFD100]/55 to-transparent" />
        </div>
      )}

      {/* Center scanning lens reticle + directional turn arrows pointing toward nearest fresh target */}
      {cameraStatus === 'active' && (
        <div
          className="pointer-events-none fixed left-1/2 top-[47%] z-10 h-[212px] w-[212px] -translate-x-1/2 -translate-y-1/2 sm:h-[256px] sm:w-[256px]"
          aria-hidden="true"
        >
          <div className="animate-bracket-breathe relative h-full w-full">
            <span
              className={`absolute left-0 top-0 h-8 w-8 border-l-2 border-t-2 transition-colors duration-150 ${
                isTargetLocked ? 'border-[#FFD100]' : 'border-[#CFE7EA]/65'
              }`}
            />
            <span
              className={`absolute right-0 top-0 h-8 w-8 border-r-2 border-t-2 transition-colors duration-150 ${
                isTargetLocked ? 'border-[#FFD100]' : 'border-[#CFE7EA]/65'
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 h-8 w-8 border-b-2 border-l-2 transition-colors duration-150 ${
                isTargetLocked ? 'border-[#FFD100]' : 'border-[#CFE7EA]/65'
              }`}
            />
            <span
              className={`absolute bottom-0 right-0 h-8 w-8 border-b-2 border-r-2 transition-colors duration-150 ${
                isTargetLocked ? 'border-[#FFD100]' : 'border-[#CFE7EA]/65'
              }`}
            />
            {/* Fine lens crosshair center dot & horizontal ticks */}
            <span
              className={`absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150 ${
                isTargetLocked ? 'bg-[#FFD100]' : 'bg-[#CFE7EA]/45'
              }`}
            />
            <span className="absolute left-3 top-1/2 h-px w-3 -translate-y-1/2 bg-[#CFE7EA]/30" />
            <span className="absolute right-3 top-1/2 h-px w-3 -translate-y-1/2 bg-[#CFE7EA]/30" />
            {huntMode === 'live' && liveRadar.strength > 0.35 && (
              <span
                className={`absolute -bottom-5 left-1/2 -translate-x-1/2 font-display tabular-nums text-xs tracking-[0.18em] ${
                  isTargetLocked ? 'text-[#FFD100]' : 'text-[#CFE7EA]/65'
                }`}
              >
                {`${Math.max(0.6, (1 - liveRadar.strength) * 4.2).toFixed(1)}M`}
              </span>
            )}
          </div>

          {/* Directional bearing chevron inviting player to turn & hunt */}
          {huntMode === 'live' && liveRadar.direction === 'LEFT' && (
            <div className="absolute -left-11 top-1/2 -translate-y-1/2 flex flex-col items-center text-[#FFD100]">
              <ChevronLeft className="h-9 w-9 animate-pulse" />
              <span className="font-display text-xs tracking-[0.12em]">
                {liveRadar.nearestAngle}°
              </span>
            </div>
          )}
          {huntMode === 'live' && liveRadar.direction === 'RIGHT' && (
            <div className="absolute -right-11 top-1/2 -translate-y-1/2 flex flex-col items-center text-[#FFD100]">
              <ChevronRight className="h-9 w-9 animate-pulse" />
              <span className="font-display text-xs tracking-[0.12em]">
                {liveRadar.nearestAngle}°
              </span>
            </div>
          )}
          {huntMode === 'live' && liveRadar.direction === 'UP' && (
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 text-[#FFD100]">
              <ChevronUp className="h-8 w-8 animate-pulse" />
            </div>
          )}
          {huntMode === 'live' && liveRadar.direction === 'DOWN' && (
            <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 text-[#FFD100]">
              <ChevronDown className="h-8 w-8 animate-pulse" />
            </div>
          )}
        </div>
      )}

      {/* Brief cinematic AR entry cue */}
      {cameraStatus === 'active' && showOpeningCue && (
        <div className="pointer-events-none fixed left-1/2 top-[28%] z-30 -translate-x-1/2 text-center animate-score-pop">
          <p
            className="font-display text-3xl sm:text-4xl tracking-[0.16em] text-[#FFD100]"
            style={{ textShadow: '0 4px 18px rgba(0,0,0,0.9)' }}
          >
            TURN AROUND &amp; SEARCH
          </p>
        </div>
      )}

      {/* Golden burst ring on fresh rescue */}
      {burst && (
        <div
          key={`cam-burst-${burst.id}`}
          className="animate-rescue-burst pointer-events-none fixed z-40 h-28 w-28 rounded-full border-4 border-[#FFD100]"
          style={{ left: burst.x, top: burst.y }}
          aria-hidden="true"
        />
      )}

      {/* Supernatural red/static glitch flash on rotten tap */}
      {glitchKey > 0 && (
        <div
          key={`cam-glitch-${glitchKey}`}
          className="animate-glitch-flash pointer-events-none fixed inset-0 z-40"
          style={{
            background:
              'repeating-linear-gradient(0deg, rgba(226, 26, 34, 0.38) 0px, rgba(226, 26, 34, 0.38) 3px, rgba(10, 20, 12, 0.25) 3px, rgba(10, 20, 12, 0.25) 7px)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Flying rescue animation */}
      {flying && (
        <div
          key={`cam-fly-${flying.id}`}
          className="animate-fly-to-slot pointer-events-none fixed left-0 top-0 z-40 h-20 w-20 -ml-10 -mt-10"
          style={{
            ['--fly-start-x' as string]: `${flying.startX}px`,
            ['--fly-start-y' as string]: `${flying.startY}px`,
            ['--fly-end-x' as string]: `${flying.endX}px`,
            ['--fly-end-y' as string]: `${flying.endY}px`,
          }}
          aria-hidden="true"
        >
          <VegetableArtwork
            species={flying.freshId}
            isFresh
            animate={false}
            className="h-full w-full"
          />
        </div>
      )}

      {/* Score & status toast feedback */}
      {feedback && (
        <div
          key={`cam-fb-${feedback.id}`}
          className="animate-score-pop pointer-events-none fixed left-1/2 top-[30%] z-50 text-center"
          role="status"
          aria-live="assertive"
        >
          <p
            className={`font-display text-5xl sm:text-6xl leading-none ${
              feedback.kind === 'fresh'
                ? 'text-[#FFD100]'
                : feedback.kind === 'rotten'
                  ? 'text-[#E21A22]'
                  : 'text-[#CFE7EA]'
            }`}
            style={{ textShadow: '0 4px 20px rgba(0, 0, 0, 0.95)' }}
          >
            {feedback.title}
          </p>
          {feedback.subtitle && (
            <p
              className="font-display mt-1 text-xl tracking-[0.12em] text-[#F4F7F7]"
              style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.95)' }}
            >
              {feedback.subtitle}
            </p>
          )}
        </div>
      )}

      {/* Shared HUD */}
      <DetectorHUD
        playerName={session.playerName}
        score={session.score}
        collected={session.collected}
        muted={muted}
        onToggleMute={onToggleMute}
        onExit={() => {
          stopCameraTracks();
          onExit();
        }}
      />

      {/* Bottom Controls + Real Circular Radar */}
      {cameraStatus === 'active' && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom px-3 pb-3 sm:px-5">
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-1.5">
            <div className="relative flex w-full items-end justify-between gap-2">
              {/* Left: LIVE HUNT / QR TAGS mode switch + subtle motion icon fallback if needed */}
              <div className="pointer-events-auto flex items-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setHuntMode((m) => (m === 'live' ? 'qr' : 'live'))}
                  aria-label={
                    huntMode === 'live'
                      ? 'Switch to QR marker scan mode'
                      : 'Switch to live camera hunt mode'
                  }
                  className="flex min-h-[52px] min-w-[66px] flex-col items-center justify-center gap-0.5 rounded-sm border border-[#CFE7EA]/35 bg-[#051012]/88 px-2.5 py-1.5 text-[#CFE7EA] transition-colors hover:border-[#FFD100] hover:text-[#FFD100]"
                >
                  {huntMode === 'live' ? (
                    <>
                      <ScanEye className="h-4 w-4 text-[#FFD100]" aria-hidden="true" />
                      <span className="font-display text-xs tracking-[0.1em] text-[#FFD100]">
                        LIVE HUNT
                      </span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4 text-[#CFE7EA]" aria-hidden="true" />
                      <span className="font-display text-xs tracking-[0.1em]">QR TAGS</span>
                    </>
                  )}
                </button>
                {huntMode === 'live' && gyroState === 'prompt' && (
                  <button
                    type="button"
                    onClick={handleEnableMotion}
                    aria-label="Enable motion tracking"
                    className="flex h-[52px] w-11 items-center justify-center rounded-sm border border-[#FFD100]/55 bg-[#051012]/88 text-[#FFD100]"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Center: Animated radar */}
              <RadarWidget
                blipX={liveRadar.blipX}
                blipY={liveRadar.blipY}
                signalStrength={liveRadar.strength}
                statusLabel={liveRadar.label}
                size="sm"
              />

              {/* Right: Flashlight / Torch beam cycle */}
              <button
                type="button"
                onClick={handleCycleBeam}
                aria-label="Cycle camera flashlight beam"
                className={`pointer-events-auto flex min-h-[52px] min-w-[66px] flex-col items-center justify-center gap-0.5 rounded-sm border px-2.5 py-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD100] ${
                  beamMode === 'bright'
                    ? 'border-[#FFD100] bg-[#FFD100] text-[#050A0B]'
                    : beamMode === 'dark'
                      ? 'border-[#E21A22]/70 bg-[#051012]/90 text-[#CFE7EA]'
                      : 'border-[#CFE7EA]/35 bg-[#051012]/88 text-[#CFE7EA] hover:border-[#FFD100] hover:text-[#FFD100]'
                }`}
              >
                {beamMode === 'bright' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Flashlight className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="font-display text-xs tracking-[0.1em]">
                  {beamMode === 'bright'
                    ? torchSupported
                      ? 'TORCH'
                      : 'BRIGHT'
                    : beamMode === 'dark'
                      ? 'DARK'
                      : 'BEAM'}
                </span>
              </button>
            </div>

            <p className="font-body text-[11px] tracking-[0.04em] text-[#CFE7EA]/65 text-center">
              {huntMode === 'live'
                ? 'Follow the arrow & radar around your room. Tap the four fresh ones.'
                : 'Point the camera directly at printed QR vegetable markers.'}
            </p>
          </div>
        </footer>
      )}

      {/* Camera Requesting / Permission Blocked / Unsupported Overlay */}
      {cameraStatus !== 'active' && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#040708]/95 px-6 text-center">
          <div className="mx-auto flex w-full max-w-sm flex-col items-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#CFE7EA]/28 bg-[#07181B]">
              {cameraStatus === 'requesting' ? (
                <RefreshCw className="h-7 w-7 animate-spin text-[#FFD100]" aria-hidden="true" />
              ) : (
                <CameraOff className="h-7 w-7 text-[#E21A22]" aria-hidden="true" />
              )}
            </div>

            <h2 className="font-display text-4xl leading-none text-[#F4F7F7]">
              {cameraStatus === 'requesting'
                ? 'ACTIVATING CAMERA...'
                : 'CAMERA ACCESS REQUIRED'}
            </h2>

            <p className="font-body mt-3 text-[15px] leading-relaxed text-[#CFE7EA]/80">
              {cameraStatus === 'requesting'
                ? 'Allow rear camera access when prompted so you can hunt inside the dark room.'
                : errorDetail}
            </p>

            {cameraStatus !== 'requesting' && (
              <>
                <p className="font-body mt-3 text-xs leading-relaxed text-[#CFE7EA]/55">
                  On iPhone Safari, tap the AA or lock icon beside the address bar, open Website Settings, and set Camera to Allow. On Android Chrome, tap the lock icon and enable Camera.
                </p>

                <div className="mt-6 flex w-full flex-col gap-3">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-sm bg-[#FFD100] px-5 font-display text-2xl tracking-[0.1em] text-[#050A0B] hover:bg-[#ffdb33]"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>TRY CAMERA AGAIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraTracks();
                      onSwitchToDarkRoom();
                    }}
                    className="flex min-h-[50px] w-full items-center justify-center rounded-sm border border-[#CFE7EA]/35 bg-[#07181B] px-5 font-display text-xl tracking-[0.1em] text-[#F4F7F7] hover:border-[#FFD100] hover:text-[#FFD100]"
                  >
                    DARK ROOM EXPERIENCE
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
