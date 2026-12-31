import { FRESH_ORDER, MARKER_DEFINITIONS } from '../data/markers';
import type {
  AwardTitle,
  DarkRoomItem,
  FreshId,
  GameMode,
  GameSession,
  MarkerDefinition,
  QrLocation,
  TrackedMarker,
  VegetableSpecies,
} from './types';

export const FRESH_POINTS = 100;
export const ROTTEN_PENALTY = 20;
export const MAX_SCORE = 400;
export const MIN_SCORE = 0;
export const TOTAL_FRESH_COUNT = 4;
export const DARK_ROOM_TOTAL_ITEMS = 36;
export const TRACKING_HOLD_MS = 650;

export function createNewSession(playerName: string, mode: GameMode, now = Date.now()): GameSession {
  const cleaned = playerName.trim().slice(0, 24);
  return {
    playerName: cleaned || 'GUEST HUNTER',
    mode,
    score: 0,
    collected: [],
    mistakes: 0,
    startedAt: now,
    finishedAt: null,
  };
}

export interface CollectionResult {
  session: GameSession;
  accepted: boolean;
  deltaPoints: number;
  isComplete: boolean;
}

export function applyFreshCollection(
  session: GameSession,
  freshId: FreshId,
  now = Date.now()
): CollectionResult {
  if (session.collected.includes(freshId)) {
    return {
      session,
      accepted: false,
      deltaPoints: 0,
      isComplete: session.collected.length >= TOTAL_FRESH_COUNT,
    };
  }

  const nextCollected = [...session.collected, freshId];
  const nextScore = Math.min(MAX_SCORE, session.score + FRESH_POINTS);
  const isComplete = nextCollected.length >= TOTAL_FRESH_COUNT;

  return {
    session: {
      ...session,
      score: nextScore,
      collected: nextCollected,
      finishedAt: isComplete ? now : session.finishedAt,
    },
    accepted: true,
    deltaPoints: FRESH_POINTS,
    isComplete,
  };
}

export function applyRottenTap(session: GameSession): { session: GameSession; deltaPoints: number } {
  const nextScore = Math.max(MIN_SCORE, session.score - ROTTEN_PENALTY);
  return {
    session: {
      ...session,
      score: nextScore,
      mistakes: session.mistakes + 1,
    },
    deltaPoints: -ROTTEN_PENALTY,
  };
}

export function getAwardTitle(score: number): AwardTitle {
  if (score >= 400) return 'MASTER RESCUER';
  if (score >= 300) return 'FRIDGE HERO';
  return 'FOOD SAVER';
}

export function formatDuration(ms: number): string {
  const safeSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseMarkerPayload(rawPayload: string): MarkerDefinition | null {
  const normalized = rawPayload.trim().toUpperCase();
  if (!normalized) return null;

  for (const def of MARKER_DEFINITIONS) {
    if (def.payload.toUpperCase() === normalized) {
      return def;
    }
    if (def.aliases?.some((alias) => alias.toUpperCase() === normalized)) {
      return def;
    }
  }
  return null;
}

/**
 * Projects a jsQR quad measured in source video frame pixels onto a full-bleed
 * object-fit: cover viewport so characters align directly over the physical marker.
 */
export function calculateMarkerGeometry(
  location: QrLocation,
  videoWidth: number,
  videoHeight: number,
  viewWidth: number,
  viewHeight: number
): Pick<TrackedMarker, 'screenX' | 'screenY' | 'sizePx' | 'radarX' | 'radarY' | 'signalStrength'> {
  const safeVW = Math.max(1, videoWidth);
  const safeVH = Math.max(1, videoHeight);
  const safeViewW = Math.max(1, viewWidth);
  const safeViewH = Math.max(1, viewHeight);

  const scale = Math.max(safeViewW / safeVW, safeViewH / safeVH);
  const renderedW = safeVW * scale;
  const renderedH = safeVH * scale;
  const offsetX = (safeViewW - renderedW) / 2;
  const offsetY = (safeViewH - renderedH) / 2;

  const corners = [
    location.topLeftCorner,
    location.topRightCorner,
    location.bottomRightCorner,
    location.bottomLeftCorner,
  ];

  const centerRawX = corners.reduce((sum, p) => sum + p.x, 0) / 4;
  const centerRawY = corners.reduce((sum, p) => sum + p.y, 0) / 4;

  const screenX = centerRawX * scale + offsetX;
  const screenY = centerRawY * scale + offsetY;

  const topEdge = Math.hypot(
    location.topRightCorner.x - location.topLeftCorner.x,
    location.topRightCorner.y - location.topLeftCorner.y
  );
  const rightEdge = Math.hypot(
    location.bottomRightCorner.x - location.topRightCorner.x,
    location.bottomRightCorner.y - location.topRightCorner.y
  );
  const rawSize = (topEdge + rightEdge) / 2;
  const sizePx = Math.max(48, rawSize * scale);

  const minViewDim = Math.min(safeViewW, safeViewH);
  const signalStrength = Math.max(0.12, Math.min(1, sizePx / (minViewDim * 0.42)));

  const radarX = Math.max(-1, Math.min(1, (screenX - safeViewW / 2) / (safeViewW / 2)));
  const radarY = Math.max(-1, Math.min(1, (screenY - safeViewH / 2) / (safeViewH / 2)));

  return {
    screenX,
    screenY,
    sizePx,
    radarX,
    radarY,
    signalStrength,
  };
}

/**
 * Exponential smoothing + grace-frame persistence to prevent AR marker flicker.
 */
export function stabilizeTracking(
  prev: TrackedMarker | null,
  detected: TrackedMarker | null,
  now: number,
  holdMs = TRACKING_HOLD_MS
): TrackedMarker | null {
  if (detected) {
    if (!prev || prev.marker.id !== detected.marker.id) {
      return { ...detected, active: true, lastSeenAt: now };
    }
    const alpha = 0.36;
    return {
      marker: detected.marker,
      screenX: prev.screenX + (detected.screenX - prev.screenX) * alpha,
      screenY: prev.screenY + (detected.screenY - prev.screenY) * alpha,
      sizePx: prev.sizePx + (detected.sizePx - prev.sizePx) * alpha,
      radarX: prev.radarX + (detected.radarX - prev.radarX) * alpha,
      radarY: prev.radarY + (detected.radarY - prev.radarY) * alpha,
      signalStrength: prev.signalStrength + (detected.signalStrength - prev.signalStrength) * alpha,
      lastSeenAt: now,
      active: true,
    };
  }

  if (prev && now - prev.lastSeenAt <= holdMs) {
    return { ...prev, active: false };
  }
  return null;
}

export function getSignalStatusLabel(tracked: TrackedMarker | null): string {
  if (!tracked) return 'SEARCHING FOR SIGNAL...';
  if (tracked.active && tracked.signalStrength >= 0.48) return 'SUBJECT DETECTED';
  if (tracked.signalStrength >= 0.34) return 'THEY ARE NEAR...';
  return 'SIGNAL DETECTED';
}

/**
 * Shelf/drawer anchor zones matching the straight-on dark refrigerator interior image:
 * - Zone 0: Top shelf
 * - Zone 1: Middle shelf
 * - Zone 2: Bottom glass shelf above drawers
 * - Zone 3: Left vegetable crisper drawer
 * - Zone 4: Right vegetable crisper drawer
 */
const FRIDGE_ZONES: Array<{ count: number; xMin: number; xMax: number; yMin: number; yMax: number }> = [
  { count: 8, xMin: 17, xMax: 83, yMin: 24, yMax: 29 },
  { count: 9, xMin: 16, xMax: 84, yMin: 43, yMax: 48 },
  { count: 9, xMin: 16, xMax: 84, yMin: 61, yMax: 66 },
  { count: 5, xMin: 19, xMax: 46, yMin: 76, yMax: 85 },
  { count: 5, xMin: 54, xMax: 81, yMin: 76, yMax: 85 },
];

const ROTTEN_POOL: Array<{ species: VegetableSpecies; nameMy: string; nameEn: string }> = [
  { species: 'onion', nameMy: 'BAWANG MERAH', nameEn: 'ONION' },
  { species: 'cucumber', nameMy: 'TIMUN', nameEn: 'CUCUMBER' },
  { species: 'ginger', nameMy: 'HALIA', nameEn: 'GINGER' },
  { species: 'potato', nameMy: 'KENTANG', nameEn: 'POTATO' },
  { species: 'carrot', nameMy: 'LOBAK MERAH', nameEn: 'CARROT' },
  { species: 'tomato', nameMy: 'TOMATO', nameEn: 'TOMATO' },
  { species: 'chilli', nameMy: 'CILI MERAH', nameEn: 'CHILLI' },
  { species: 'eggplant', nameMy: 'TERUNG', nameEn: 'EGGPLANT' },
  { species: 'garlic', nameMy: 'BAWANG PUTIH', nameEn: 'GARLIC' },
  { species: 'broccoli', nameMy: 'BROKOLI', nameEn: 'BROCCOLI' },
  { species: 'leek', nameMy: 'DAUN BAWANG', nameEn: 'LEEK' },
  { species: 'mushroom', nameMy: 'CENDAWAN', nameEn: 'MUSHROOM' },
];

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateDarkRoomLayout(rng: () => number = Math.random): DarkRoomItem[] {
  const slots: Array<{ zone: number; xPct: number; yPct: number }> = [];

  FRIDGE_ZONES.forEach((z, zoneIdx) => {
    const cols = z.count;
    const spanX = z.xMax - z.xMin;
    for (let i = 0; i < cols; i++) {
      const base = z.xMin + (spanX * (i + 0.5)) / cols;
      const jitterX = (rng() - 0.5) * Math.min(3.4, (spanX / cols) * 0.42);
      const yPct = z.yMin + rng() * (z.yMax - z.yMin);
      slots.push({
        zone: zoneIdx,
        xPct: Math.max(z.xMin - 1, Math.min(z.xMax + 1, base + jitterX)),
        yPct,
      });
    }
  });

  // Total slots = 8 + 9 + 9 + 5 + 5 = 36
  const indices = shuffleInPlace(
    slots.map((_, idx) => idx),
    rng
  );

  // Pick 4 well-separated slots across distinct shelves/drawers whenever possible
  const freshSlotSet = new Map<number, FreshId>();
  const usedZones = new Set<number>();
  const shuffledFresh = shuffleInPlace([...FRESH_ORDER], rng);

  for (const freshId of shuffledFresh) {
    const pickIdx = indices.find(
      (slotIdx) => !freshSlotSet.has(slotIdx) && !usedZones.has(slots[slotIdx].zone)
    );
    const chosen = pickIdx ?? indices.find((slotIdx) => !freshSlotSet.has(slotIdx))!;
    freshSlotSet.set(chosen, freshId);
    usedZones.add(slots[chosen].zone);
  }

  return slots.map((slot, idx) => {
    const freshId = freshSlotSet.get(idx);
    if (freshId) {
      const meta = ROTTEN_POOL.find((item) => item.species === freshId)!;
      return {
        id: `dr-fresh-${freshId}`,
        species: freshId,
        nameMy: meta.nameMy,
        nameEn: meta.nameEn,
        isFresh: true,
        freshId,
        zone: slot.zone,
        xPct: slot.xPct,
        yPct: slot.yPct,
        scale: 0.94 + rng() * 0.14,
        rotationDeg: (rng() - 0.5) * 6,
        collected: false,
        variant: 0,
      };
    }

    const decoy = ROTTEN_POOL[Math.floor(rng() * ROTTEN_POOL.length)];
    return {
      id: `dr-rotten-${idx}`,
      species: decoy.species,
      nameMy: decoy.nameMy,
      nameEn: decoy.nameEn,
      isFresh: false,
      zone: slot.zone,
      xPct: slot.xPct,
      yPct: slot.yPct,
      scale: 0.8 + rng() * 0.24,
      rotationDeg: (rng() - 0.5) * 18,
      collected: false,
      variant: Math.floor(rng() * 3),
    };
  });
}

export function getBeepIntervalMs(signalStrength: number): number {
  const clamped = Math.max(0, Math.min(1, signalStrength));
  return Math.round(1350 - clamped * 1020);
}

/**
 * Returns the shortest signed angle difference in degrees (-180..180)
 * so 360-degree camera panning wraps cleanly past 0°/360°.
 */
export function shortestAngleDelta(targetDeg: number, currentDeg: number): number {
  let diff = ((targetDeg - currentDeg + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

/**
 * Generates 16 well-separated AR entities (exactly 4 unique fresh + 12 rotten decoys)
 * anchored across a full 360-degree room (yaw 0..360°, pitch -24..+26°) so visitors
 * physically turn around the dark room to hunt instead of seeing everything at once.
 */
export function generateLiveCameraEntities(
  rng: () => number = Math.random
): import('./types').LiveCameraEntity[] {
  // 16 distinct bearings spaced evenly around the full 360° room (22.5° steps)
  const slots: Array<{ panDeg: number; tiltDeg: number; scale: number }> = [];
  const tiltPattern = [-16, 4, 20, -6];

  for (let i = 0; i < 16; i++) {
    const baseYaw = i * 22.5 + 14;
    const jitterYaw = (rng() - 0.5) * 10;
    const baseTilt = tiltPattern[i % tiltPattern.length];
    const jitterTilt = (rng() - 0.5) * 8;
    slots.push({
      panDeg: ((baseYaw + jitterYaw) % 360 + 360) % 360,
      tiltDeg: Math.max(-24, Math.min(26, baseTilt + jitterTilt)),
      scale: 0.92 + rng() * 0.24,
    });
  }

  // Pick 4 fresh slots spaced far around the room (every 4th quadrant)
  // so players turn through all 4 directions, with one nearby starting hint (~36–58°).
  const startOffset = Math.floor(rng() * 2); // slot index 1 or 2 (~36°–59°)
  const freshIndices = [
    1 + startOffset,
    (5 + startOffset) % 16,
    (9 + startOffset) % 16,
    (13 + startOffset) % 16,
  ];

  const shuffledFresh = shuffleInPlace([...FRESH_ORDER], rng);
  const freshMap = new Map<number, FreshId>();
  freshIndices.forEach((slotIdx, i) => {
    freshMap.set(slotIdx, shuffledFresh[i]);
  });

  // Guarantee rotten versions of all 4 core vegetables plus 8 other forgotten veggies
  const coreDecoys: VegetableSpecies[] = ['onion', 'cucumber', 'ginger', 'potato'];
  const otherDecoys = ROTTEN_POOL.filter((item) => !coreDecoys.includes(item.species));
  const rottenList = shuffleInPlace(
    [
      ...coreDecoys.map((s) => ROTTEN_POOL.find((r) => r.species === s)!),
      ...otherDecoys,
    ],
    rng
  );

  let rottenCursor = 0;
  return slots.map((slot, idx) => {
    const freshId = freshMap.get(idx);
    if (freshId) {
      const meta = ROTTEN_POOL.find((item) => item.species === freshId)!;
      return {
        id: `cam-fresh-${freshId}`,
        species: freshId,
        nameMy: meta.nameMy,
        nameEn: meta.nameEn,
        isFresh: true,
        freshId,
        panDeg: slot.panDeg,
        tiltDeg: slot.tiltDeg,
        scale: slot.scale,
        collected: false,
        variant: 0,
      };
    }

    const decoy = rottenList[rottenCursor++ % rottenList.length];
    return {
      id: `cam-rotten-${idx}`,
      species: decoy.species,
      nameMy: decoy.nameMy,
      nameEn: decoy.nameEn,
      isFresh: false,
      panDeg: slot.panDeg,
      tiltDeg: slot.tiltDeg,
      scale: slot.scale * 0.94,
      collected: false,
      variant: Math.floor(rng() * 3),
    };
  });
}

/**
 * Projects a 360-degree AR entity bearing into screen viewport percentages (0..100)
 * using realistic smartphone camera FOV so only 1–2 targets appear in frame at a time.
 */
export function computeEntityScreenPos(
  entityPanDeg: number,
  entityTiltDeg: number,
  viewPanDeg: number,
  viewTiltDeg: number
): { xPct: number; yPct: number; inView: boolean; deltaPan: number; deltaTilt: number } {
  const fovH = 38;
  const fovV = 34;
  const deltaPan = shortestAngleDelta(entityPanDeg, viewPanDeg);
  const deltaTilt = entityTiltDeg - viewTiltDeg;
  const xPct = 50 + (deltaPan / fovH) * 50;
  const yPct = 47 + (deltaTilt / fovV) * 50;
  const inView = xPct >= -14 && xPct <= 114 && yPct >= -10 && yPct <= 108;
  return { xPct, yPct, inView, deltaPan, deltaTilt };
}

export type BearingDirection = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'LOCKED';

export function getBearingDirection(deltaPan: number, deltaTilt: number): BearingDirection {
  if (Math.abs(deltaPan) < 12 && Math.abs(deltaTilt) < 11) {
    return 'LOCKED';
  }
  if (Math.abs(deltaPan) >= Math.abs(deltaTilt) * 1.15) {
    return deltaPan < 0 ? 'LEFT' : 'RIGHT';
  }
  return deltaTilt < 0 ? 'UP' : 'DOWN';
}

