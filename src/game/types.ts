export type GameScreen =
  | 'MENU'
  | 'LEVEL_SELECT'
  | 'SETTINGS'
  | 'STORY_INTRO'
  | 'LEVEL_MAP'
  | 'PLAYING'
  | 'PAUSED'
  | 'GIFT_DELIVERY'
  | 'LEVEL_COMPLETE';

export type SurfaceType = 'snow' | 'ice' | 'bridge' | 'cobble' | 'forest';

export type GiftType = 'train' | 'telescope' | 'musicbox';

export type BiomeId = 'mountain' | 'valley' | 'forest';

export interface RoadSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit right normal x
  ny: number; // unit right normal y
  halfWidth: number;
  dist: number; // cumulative arc length from start
  stageIndex: number;
  surface: SurfaceType;
}

export interface StageDefinition {
  index: number;
  name: string;
  shortName: string;
  description: string;
  surface: SurfaceType;
  startFrac: number;
  endFrac: number;
  accentColor: string;
}

export interface ObstacleItem {
  id: number;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  nx: number;
  ny: number;
  radius: number;
  kind: 'snowdrift' | 'iceCrystal' | 'log' | 'snowman' | 'rock' | 'rollingSnowball' | 'crate';
  phase: number;
  swayRange?: number;
  swaySpeed?: number;
  angle: number;
}

export interface CollectibleItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  phase: number;
}

export interface SceneryProp {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  kind:
    | 'pine'
    | 'decoratedTree'
    | 'cottage'
    | 'lantern'
    | 'icePeak'
    | 'waterfallPool'
    | 'snowRock'
    | 'candyBeacon'
    | 'signpost'
    | 'archPost'
    | 'deer'
    | 'clockArch'
    | 'stall';
  variant: number;
  side: -1 | 1;
}

export interface StoryLine {
  speaker: 'boy' | 'father';
  name: string;
  text: string;
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  biome: BiomeId;
  giftType: GiftType;
  giftName: string;
  boyName: string;
  boyOutfitColor: string;
  fatherSweaterColor: string;
  houseColor: string;
  roofColor: string;
  difficultyLabel: string;
  totalSamples: number;
  roadLength: number;
  stages: StageDefinition[];
  storyLines: StoryLine[];
  samples: RoadSample[];
  obstacles: ObstacleItem[];
  collectibles: CollectibleItem[];
  props: SceneryProp[];
  destination: { x: number; y: number; angle: number };
  start: { x: number; y: number; angle: number };
  skyTop: string;
  skyBottom: string;
  terrainColor: string;
  terrainAltColor: string;
  roadColor: string;
  roadEdgeColor: string;
}

export interface DrivingInput {
  forward: boolean;
  reverse: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  boost: boolean;
  horn: boolean;
  steer: number; // -1 (full left) to +1 (full right) from joystick
  boostBurstUntil: number; // performance.now() timestamp until double-tap boost burst ends
}

export interface HudSnapshot {
  speedKmh: number;
  progress: number; // 0..1
  stageIndex: number;
  stageName: string;
  boostEnergy: number; // 0..1
  isBoosting: boolean;
  starsCollected: number;
  totalStars: number;
  elapsedSeconds: number;
  surface: SurfaceType;
  distanceLeftMeters: number;
}

export interface LevelResult {
  levelId: number;
  elapsedSeconds: number;
  starsCollected: number;
  totalStars: number;
  bumps: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  snowIntensity: 'light' | 'medium' | 'heavy';
  showTouchControls: 'auto' | 'always' | 'hidden';
}

export interface SaveData {
  unlockedLevel: number;
  bestTimes: Record<number, number>;
  bestStars: Record<number, number>;
  settings: GameSettings;
}
