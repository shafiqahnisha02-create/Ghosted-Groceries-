export type FreshId = 'onion' | 'cucumber' | 'ginger' | 'potato';

export type VegetableSpecies =
  | 'onion'
  | 'cucumber'
  | 'ginger'
  | 'potato'
  | 'carrot'
  | 'tomato'
  | 'chilli'
  | 'eggplant'
  | 'garlic'
  | 'broccoli'
  | 'leek'
  | 'mushroom';

export type GameMode = 'camera' | 'darkroom';

export type AppScreen =
  | 'landing'
  | 'opening'
  | 'camera'
  | 'darkroom'
  | 'finale'
  | 'entrance';

export type AwardTitle = 'MASTER RESCUER' | 'FRIDGE HERO' | 'FOOD SAVER';

export interface MarkerDefinition {
  id: string;
  /** Canonical QR payload string; swap values here if importing Treasure-Tags.pdf payloads. */
  payload: string;
  /** Alternate accepted payloads for backward compatibility. */
  aliases?: string[];
  species: VegetableSpecies;
  nameEn: string;
  nameMy: string;
  isFresh: boolean;
  freshId?: FreshId;
  /** Visual decay variant index (0-2) to give rotten decoys distinct appearances. */
  variant?: number;
}

export interface RecipeSuggestion {
  freshId: FreshId;
  titleMalay: string;
  dish: string;
  instructions: string;
}

export interface GameSession {
  playerName: string;
  mode: GameMode;
  score: number;
  collected: FreshId[];
  mistakes: number;
  startedAt: number;
  finishedAt: number | null;
}

export interface DarkRoomItem {
  id: string;
  species: VegetableSpecies;
  nameEn: string;
  nameMy: string;
  isFresh: boolean;
  freshId?: FreshId;
  /** Zone index: 0 = top shelf, 1 = middle shelf, 2 = lower shelf, 3 = left drawer, 4 = right drawer */
  zone: number;
  /** Horizontal percentage within the fridge interior (0..100). */
  xPct: number;
  /** Vertical percentage within the fridge interior (0..100). */
  yPct: number;
  /** Display scale multiplier (0.78..1.16) for depth variation. */
  scale: number;
  /** Subtle rotation in degrees. */
  rotationDeg: number;
  /** Whether a fresh item has already been rescued. */
  collected: boolean;
  /** Variant index for rotten decoys. */
  variant: number;
}

export interface QrPoint {
  x: number;
  y: number;
}

export interface QrLocation {
  topLeftCorner: QrPoint;
  topRightCorner: QrPoint;
  bottomRightCorner: QrPoint;
  bottomLeftCorner: QrPoint;
}

export interface TrackedMarker {
  marker: MarkerDefinition;
  /** Center position in viewport CSS pixels. */
  screenX: number;
  screenY: number;
  /** Apparent width in viewport CSS pixels. */
  sizePx: number;
  /** Normalized radar coordinates (-1..1, where 0,0 is screen center). */
  radarX: number;
  radarY: number;
  /** Estimated proximity signal strength (0..1). */
  signalStrength: number;
  /** Timestamp of the most recent raw detection. */
  lastSeenAt: number;
  /** Whether the marker is actively visible in the latest scan frame. */
  active: boolean;
}

export type CameraHuntMode = 'live' | 'qr';

export interface LiveCameraEntity {
  id: string;
  species: VegetableSpecies;
  nameEn: string;
  nameMy: string;
  isFresh: boolean;
  freshId?: FreshId;
  /** Horizontal virtual world angle in degrees (-52..52). */
  panDeg: number;
  /** Vertical virtual world angle in degrees (-28..28). */
  tiltDeg: number;
  /** Depth scale multiplier for AR parallax feel. */
  scale: number;
  /** Whether a fresh entity has been rescued. */
  collected: boolean;
  /** Decay appearance variant for rotten decoys. */
  variant: number;
}

