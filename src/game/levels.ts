import type {
  CollectibleItem,
  LevelDefinition,
  ObstacleItem,
  RoadSample,
  SceneryProp,
  StageDefinition,
} from './types';

// Deterministic pseudo-random helper so every level map is consistent
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function buildRoadSamples(
  waypoints: Array<{ x: number; y: number; halfWidth?: number }>,
  stages: StageDefinition[],
  subdivisions = 18
): { samples: RoadSample[]; roadLength: number } {
  const rawPoints: Array<{ x: number; y: number; halfWidth: number }> = [];
  const n = waypoints.length;

  for (let i = 0; i < n - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(n - 1, i + 2)];
    const steps = i === n - 2 ? subdivisions + 1 : subdivisions;
    for (let s = 0; s < steps; s++) {
      const t = s / subdivisions;
      const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
      const y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
      const hw = catmullRom(
        p0.halfWidth ?? 116,
        p1.halfWidth ?? 116,
        p2.halfWidth ?? 116,
        p3.halfWidth ?? 116,
        t
      );
      rawPoints.push({ x, y, halfWidth: Math.max(88, Math.min(155, hw)) });
    }
  }

  let totalLen = 0;
  const dists: number[] = [0];
  for (let i = 1; i < rawPoints.length; i++) {
    const dx = rawPoints[i].x - rawPoints[i - 1].x;
    const dy = rawPoints[i].y - rawPoints[i - 1].y;
    totalLen += Math.hypot(dx, dy);
    dists.push(totalLen);
  }

  const samples: RoadSample[] = rawPoints.map((pt, i) => {
    const prev = rawPoints[Math.max(0, i - 1)];
    const next = rawPoints[Math.min(rawPoints.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;
    const frac = dists[i] / (totalLen || 1);

    let stage = stages[0];
    for (const s of stages) {
      if (frac >= s.startFrac && frac <= s.endFrac) {
        stage = s;
        break;
      }
    }
    if (frac >= stages[stages.length - 1].startFrac) {
      stage = stages[stages.length - 1];
    }

    return {
      x: pt.x,
      y: pt.y,
      tx,
      ty,
      nx,
      ny,
      halfWidth: pt.halfWidth,
      dist: dists[i],
      stageIndex: stage.index,
      surface: stage.surface,
    };
  });

  return { samples, roadLength: totalLen };
}

function buildLevel1(): LevelDefinition {
  const rng = createRng(20261224);
  const stages: StageDefinition[] = [
    {
      index: 0,
      name: 'Snow Mountains',
      shortName: 'Mountains',
      description: 'Winding alpine peaks, snowy pines & glowing ice crystals.',
      surface: 'snow',
      startFrac: 0,
      endFrac: 0.36,
      accentColor: '#7dd3fc',
    },
    {
      index: 1,
      name: 'Frozen Waterfall',
      shortName: 'Waterfall',
      description: 'Shimmering frozen cascades and slick glacier roads.',
      surface: 'ice',
      startFrac: 0.36,
      endFrac: 0.68,
      accentColor: '#38bdf8',
    },
    {
      index: 2,
      name: 'Mountain Bridge',
      shortName: 'Bridge',
      description: 'Snow-dusted timber bridge leading to Aarav’s glowing home.',
      surface: 'bridge',
      startFrac: 0.68,
      endFrac: 1.0,
      accentColor: '#e8b84b',
    },
  ];

  const waypoints = [
    { x: 0, y: 0, halfWidth: 124 },
    { x: 0, y: -420, halfWidth: 118 },
    { x: -180, y: -880, halfWidth: 114 },
    { x: -240, y: -1360, halfWidth: 116 },
    { x: 60, y: -1840, halfWidth: 120 },
    { x: 260, y: -2320, halfWidth: 120 }, // Stage 2 begins (Waterfall)
    { x: 210, y: -2820, halfWidth: 126 },
    { x: -90, y: -3280, halfWidth: 124 },
    { x: -160, y: -3760, halfWidth: 118 },
    { x: 20, y: -4200, halfWidth: 108 }, // Stage 3 begins (Bridge)
    { x: 30, y: -4680, halfWidth: 104 },
    { x: 0, y: -5160, halfWidth: 106 },
    { x: 0, y: -5580, halfWidth: 138 }, // Arrival plaza
  ];

  const { samples, roadLength } = buildRoadSamples(waypoints, stages, 18);
  const obstacles: ObstacleItem[] = [];
  const collectibles: CollectibleItem[] = [];
  const props: SceneryProp[] = [];

  // Obstacles along the drive (clear of start and destination)
  let obsId = 1;
  for (let i = 20; i < samples.length - 18; i += 14) {
    const s = samples[i];
    const side = rng() > 0.5 ? 1 : -1;
    const offset = side * (s.halfWidth * (0.36 + rng() * 0.25));
    const kind =
      s.surface === 'ice'
        ? rng() > 0.45
          ? 'iceCrystal'
          : 'snowdrift'
        : s.surface === 'bridge'
        ? rng() > 0.5
          ? 'crate'
          : 'snowdrift'
        : rng() > 0.5
        ? 'snowdrift'
        : 'rock';
    obstacles.push({
      id: obsId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      baseX: s.x + s.nx * offset,
      baseY: s.y + s.ny * offset,
      nx: s.nx,
      ny: s.ny,
      radius: kind === 'snowdrift' ? 22 : kind === 'crate' ? 20 : 21,
      kind,
      phase: rng() * Math.PI * 2,
      angle: rng() * Math.PI * 2,
    });
  }

  // Collectible golden clock-stars (12 per level)
  let starId = 1;
  for (let k = 0; k < 12; k++) {
    const idx = Math.floor(14 + (k / 11) * (samples.length - 32));
    const s = samples[idx];
    const offset = Math.sin(k * 1.7) * (s.halfWidth * 0.34);
    collectibles.push({
      id: starId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      radius: 20,
      collected: false,
      phase: k * 0.65,
    });
  }

  // Scenery props flanking the road
  for (let i = 0; i < samples.length; i += 4) {
    const s = samples[i];
    for (const side of [-1, 1] as const) {
      if (s.surface === 'bridge') {
        if (i % 8 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 24),
            y: s.y + s.ny * side * (s.halfWidth + 24),
            scale: 0.95,
            rotation: 0,
            kind: 'lantern',
            variant: 0,
            side,
          });
        }
        continue;
      }

      const distOut = s.halfWidth + 72 + rng() * 165;
      const px = s.x + s.nx * side * distOut;
      const py = s.y + s.ny * side * distOut;

      if (s.surface === 'ice' && side === 1 && i % 8 === 0) {
        props.push({
          x: s.x + s.nx * side * (s.halfWidth + 140),
          y: s.y + s.ny * side * (s.halfWidth + 140),
          scale: 1.0 + rng() * 0.35,
          rotation: 0,
          kind: 'waterfallPool',
          variant: Math.floor(rng() * 3),
          side,
        });
      }

      if (i % 12 === 0) {
        props.push({
          x: s.x + s.nx * side * (s.halfWidth + 32),
          y: s.y + s.ny * side * (s.halfWidth + 32),
          scale: 1,
          rotation: 0,
          kind: 'lantern',
          variant: 0,
          side,
        });
      }

      const roll = rng();
      if (s.surface === 'snow') {
        props.push({
          x: px,
          y: py,
          scale: 0.78 + rng() * 0.55,
          rotation: 0,
          kind: roll > 0.78 ? 'decoratedTree' : roll > 0.58 ? 'icePeak' : roll > 0.48 ? 'snowRock' : 'pine',
          variant: Math.floor(rng() * 3),
          side,
        });
      } else {
        props.push({
          x: px,
          y: py,
          scale: 0.8 + rng() * 0.55,
          rotation: 0,
          kind: roll > 0.5 ? 'icePeak' : roll > 0.25 ? 'pine' : 'snowRock',
          variant: Math.floor(rng() * 3),
          side,
        });
      }
    }

    // Scenic clock arch at stage boundaries
    if (i === 2 || Math.abs(s.dist - roadLength * 0.36) < 28 || Math.abs(s.dist - roadLength * 0.68) < 28) {
      props.push({
        x: s.x,
        y: s.y,
        scale: s.halfWidth / 110,
        rotation: Math.atan2(s.ny, s.nx),
        kind: 'clockArch',
        variant: 0,
        side: 1,
      });
    }
  }

  const last = samples[samples.length - 1];
  return {
    id: 1,
    title: 'Snow Mountain Adventure',
    subtitle: 'Snow Mountains · Frozen Waterfall · Mountain Bridge',
    biome: 'mountain',
    giftType: 'train',
    giftName: 'Golden Clockwork Train',
    boyName: 'Aarav',
    boyOutfitColor: '#2563eb',
    fatherSweaterColor: '#7f1d1d',
    houseColor: '#7c2d12',
    roofColor: '#1e3a5f',
    difficultyLabel: 'Classic',
    totalSamples: samples.length,
    roadLength,
    stages,
    storyLines: [
      {
        speaker: 'boy',
        name: 'Aarav',
        text: 'Dad, will Santa Clock cross the snowy mountains and frozen waterfall tonight?',
      },
      {
        speaker: 'boy',
        name: 'Aarav',
        text: 'I wished for the Golden Clockwork Train this Christmas!',
      },
      {
        speaker: 'father',
        name: 'Father',
        text: 'When the royal chimes ring over the valley, Santa Clock never misses a wish.',
      },
    ],
    samples,
    obstacles,
    collectibles,
    props,
    start: { x: 0, y: 0, angle: -Math.PI / 2 },
    destination: { x: last.x, y: last.y - 12, angle: -Math.PI / 2 },
    skyTop: '#0b1930',
    skyBottom: '#1c3a63',
    terrainColor: '#183252',
    terrainAltColor: '#203f66',
    roadColor: '#e2ecfa',
    roadEdgeColor: '#b7cde8',
  };
}

function buildLevel2(): LevelDefinition {
  const rng = createRng(778899);
  const stages: StageDefinition[] = [
    {
      index: 0,
      name: 'Lantern Village Lane',
      shortName: 'Village',
      description: 'Festive snow-roofed cottages, glowing garlands & cheerful snowmen.',
      surface: 'cobble',
      startFrac: 0,
      endFrac: 0.35,
      accentColor: '#f59e0b',
    },
    {
      index: 1,
      name: 'Glacier Ice Lake',
      shortName: 'Ice Lake',
      description: 'Glossy frozen lake crossing with drifting snowballs.',
      surface: 'ice',
      startFrac: 0.35,
      endFrac: 0.70,
      accentColor: '#67e8f9',
    },
    {
      index: 2,
      name: 'Royal Arch Bridge',
      shortName: 'Arch Bridge',
      description: 'Grand royal bridge climbing to Meera’s hilltop house.',
      surface: 'bridge',
      startFrac: 0.70,
      endFrac: 1.0,
      accentColor: '#e8b84b',
    },
  ];

  const waypoints = [
    { x: 0, y: 0, halfWidth: 124 },
    { x: 200, y: -480, halfWidth: 112 },
    { x: 320, y: -980, halfWidth: 110 },
    { x: 40, y: -1460, halfWidth: 112 },
    { x: -240, y: -1940, halfWidth: 118 },
    { x: -300, y: -2480, halfWidth: 136 }, // Ice lake begins (wider for drifting!)
    { x: 40, y: -2980, halfWidth: 142 },
    { x: 320, y: -3480, halfWidth: 138 },
    { x: 180, y: -4040, halfWidth: 122 },
    { x: -20, y: -4540, halfWidth: 102 }, // Royal arch bridge begins
    { x: -160, y: -5040, halfWidth: 98 },
    { x: -120, y: -5560, halfWidth: 100 },
    { x: 0, y: -6080, halfWidth: 136 }, // Arrival plaza
  ];

  const { samples, roadLength } = buildRoadSamples(waypoints, stages, 18);
  const obstacles: ObstacleItem[] = [];
  const collectibles: CollectibleItem[] = [];
  const props: SceneryProp[] = [];

  let obsId = 1;
  for (let i = 18; i < samples.length - 18; i += 12) {
    const s = samples[i];
    const side = rng() > 0.5 ? 1 : -1;
    const offset = side * (s.halfWidth * (0.28 + rng() * 0.3));
    const isMoving = s.surface === 'ice' && i % 24 === 0;
    const kind = isMoving
      ? 'rollingSnowball'
      : s.surface === 'cobble'
      ? rng() > 0.45
        ? 'snowman'
        : 'crate'
      : s.surface === 'ice'
      ? 'iceCrystal'
      : rng() > 0.5
      ? 'crate'
      : 'snowdrift';

    obstacles.push({
      id: obsId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      baseX: s.x,
      baseY: s.y,
      nx: s.nx,
      ny: s.ny,
      radius: isMoving ? 20 : kind === 'snowman' ? 21 : 20,
      kind,
      phase: rng() * Math.PI * 2,
      swayRange: isMoving ? s.halfWidth * 0.62 : undefined,
      swaySpeed: isMoving ? 1.55 + rng() * 0.45 : undefined,
      angle: rng() * Math.PI * 2,
    });
  }

  let starId = 1;
  for (let k = 0; k < 12; k++) {
    const idx = Math.floor(14 + (k / 11) * (samples.length - 32));
    const s = samples[idx];
    const offset = Math.cos(k * 1.45) * (s.halfWidth * 0.38);
    collectibles.push({
      id: starId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      radius: 20,
      collected: false,
      phase: k * 0.7,
    });
  }

  for (let i = 0; i < samples.length; i += 4) {
    const s = samples[i];
    for (const side of [-1, 1] as const) {
      if (s.surface === 'bridge') {
        if (i % 8 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 24),
            y: s.y + s.ny * side * (s.halfWidth + 24),
            scale: 1,
            rotation: 0,
            kind: 'lantern',
            variant: 1,
            side,
          });
        }
        continue;
      }

      if (s.surface === 'ice') {
        if (i % 8 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 22),
            y: s.y + s.ny * side * (s.halfWidth + 22),
            scale: 1,
            rotation: 0,
            kind: 'candyBeacon',
            variant: 0,
            side,
          });
        }
        if (i % 12 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 115 + rng() * 90),
            y: s.y + s.ny * side * (s.halfWidth + 115 + rng() * 90),
            scale: 0.9 + rng() * 0.5,
            rotation: 0,
            kind: 'icePeak',
            variant: Math.floor(rng() * 3),
            side,
          });
        }
        continue;
      }

      // Village cottages and stalls
      const distOut = s.halfWidth + 95 + rng() * 120;
      const roll = rng();
      props.push({
        x: s.x + s.nx * side * distOut,
        y: s.y + s.ny * side * distOut,
        scale: 0.88 + rng() * 0.28,
        rotation: 0,
        kind: roll > 0.58 ? 'cottage' : roll > 0.4 ? 'stall' : roll > 0.2 ? 'decoratedTree' : 'pine',
        variant: Math.floor(rng() * 3),
        side,
      });

      if (i % 10 === 0) {
        props.push({
          x: s.x + s.nx * side * (s.halfWidth + 28),
          y: s.y + s.ny * side * (s.halfWidth + 28),
          scale: 1,
          rotation: 0,
          kind: 'lantern',
          variant: 0,
          side,
        });
      }
    }

    if (i === 2 || Math.abs(s.dist - roadLength * 0.35) < 30 || Math.abs(s.dist - roadLength * 0.7) < 30) {
      props.push({
        x: s.x,
        y: s.y,
        scale: s.halfWidth / 110,
        rotation: Math.atan2(s.ny, s.nx),
        kind: 'clockArch',
        variant: 1,
        side: 1,
      });
    }
  }

  const last = samples[samples.length - 1];
  return {
    id: 2,
    title: 'Frost Valley Village',
    subtitle: 'Lantern Village · Glacier Ice Lake · Royal Arch Bridge',
    biome: 'valley',
    giftType: 'telescope',
    giftName: 'Starlight Telescope',
    boyName: 'Rohan',
    boyOutfitColor: '#0f766e',
    fatherSweaterColor: '#1d4ed8',
    houseColor: '#1e3a5f',
    roofColor: '#7f1d1d',
    difficultyLabel: 'Spirited',
    totalSamples: samples.length,
    roadLength,
    stages,
    storyLines: [
      {
        speaker: 'boy',
        name: 'Rohan',
        text: 'Dad, the stars over Frost Valley look so bright tonight!',
      },
      {
        speaker: 'boy',
        name: 'Rohan',
        text: 'I asked Santa Clock for a Starlight Telescope to watch them all year.',
      },
      {
        speaker: 'father',
        name: 'Father',
        text: 'Listen closely — his royal sleigh bells are already echoing across the glacier lake.',
      },
    ],
    samples,
    obstacles,
    collectibles,
    props,
    start: { x: 0, y: 0, angle: -Math.PI / 2 },
    destination: { x: last.x, y: last.y - 12, angle: -Math.PI / 2 },
    skyTop: '#0d152b',
    skyBottom: '#1c2f57',
    terrainColor: '#162844',
    terrainAltColor: '#1f365a',
    roadColor: '#cbd5e1',
    roadEdgeColor: '#94a3b8',
  };
}

function buildLevel3(): LevelDefinition {
  const rng = createRng(904512);
  const stages: StageDefinition[] = [
    {
      index: 0,
      name: 'Emerald Pinewood Trail',
      shortName: 'Pinewood',
      description: 'Dense snow-laden evergreens, glowing ornaments & fallen logs.',
      surface: 'forest',
      startFrac: 0,
      endFrac: 0.36,
      accentColor: '#34d399',
    },
    {
      index: 1,
      name: 'Twin Brook Bridges',
      shortName: 'Brook Bridges',
      description: 'Charming forest bridges spanning shimmering icy streams.',
      surface: 'bridge',
      startFrac: 0.36,
      endFrac: 0.68,
      accentColor: '#7dd3fc',
    },
    {
      index: 2,
      name: 'Starlight Clearing',
      shortName: 'Clearing',
      description: 'Lantern-lit Christmas sanctuary leading to Kabir’s manor.',
      surface: 'snow',
      startFrac: 0.68,
      endFrac: 1.0,
      accentColor: '#e8b84b',
    },
  ];

  const waypoints = [
    { x: 0, y: 0, halfWidth: 118 },
    { x: -180, y: -460, halfWidth: 110 },
    { x: 110, y: -960, halfWidth: 108 },
    { x: 310, y: -1460, halfWidth: 108 },
    { x: 80, y: -1980, halfWidth: 110 },
    { x: -200, y: -2480, halfWidth: 100 }, // Twin brook bridges start
    { x: -250, y: -3020, halfWidth: 96 },
    { x: 60, y: -3520, halfWidth: 98 },
    { x: 240, y: -4040, halfWidth: 96 },
    { x: 80, y: -4580, halfWidth: 118 }, // Starlight clearing begins
    { x: -120, y: -5120, halfWidth: 122 },
    { x: -40, y: -5680, halfWidth: 124 },
    { x: 0, y: -6260, halfWidth: 142 }, // Arrival plaza
  ];

  const { samples, roadLength } = buildRoadSamples(waypoints, stages, 18);
  const obstacles: ObstacleItem[] = [];
  const collectibles: CollectibleItem[] = [];
  const props: SceneryProp[] = [];

  let obsId = 1;
  for (let i = 16; i < samples.length - 18; i += 11) {
    const s = samples[i];
    const side = rng() > 0.5 ? 1 : -1;
    const offset = side * (s.halfWidth * (0.28 + rng() * 0.28));
    const isMoving = s.stageIndex === 2 && i % 22 === 0;
    const kind = isMoving
      ? 'rollingSnowball'
      : s.surface === 'forest'
      ? rng() > 0.4
        ? 'log'
        : 'snowdrift'
      : s.surface === 'bridge'
      ? rng() > 0.5
        ? 'crate'
        : 'snowdrift'
      : rng() > 0.5
      ? 'snowman'
      : 'iceCrystal';
    obstacles.push({
      id: obsId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      baseX: s.x,
      baseY: s.y,
      nx: s.nx,
      ny: s.ny,
      radius: kind === 'log' ? 23 : 20,
      kind,
      phase: rng() * Math.PI * 2,
      swayRange: isMoving ? s.halfWidth * 0.58 : undefined,
      swaySpeed: isMoving ? 1.7 + rng() * 0.35 : undefined,
      angle: kind === 'log' ? Math.atan2(s.ny, s.nx) + (rng() - 0.5) * 0.4 : rng() * Math.PI * 2,
    });
  }

  let starId = 1;
  for (let k = 0; k < 12; k++) {
    const idx = Math.floor(14 + (k / 11) * (samples.length - 32));
    const s = samples[idx];
    const offset = Math.sin(k * 1.9 + 0.4) * (s.halfWidth * 0.36);
    collectibles.push({
      id: starId++,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
      radius: 20,
      collected: false,
      phase: k * 0.55,
    });
  }

  for (let i = 0; i < samples.length; i += 3) {
    const s = samples[i];
    for (const side of [-1, 1] as const) {
      if (s.surface === 'bridge') {
        if (i % 6 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 24),
            y: s.y + s.ny * side * (s.halfWidth + 24),
            scale: 1,
            rotation: 0,
            kind: 'lantern',
            variant: 2,
            side,
          });
        }
        if (i % 15 === 0) {
          props.push({
            x: s.x + s.nx * side * (s.halfWidth + 130),
            y: s.y + s.ny * side * (s.halfWidth + 130),
            scale: 1.0,
            rotation: 0,
            kind: 'decoratedTree',
            variant: Math.floor(rng() * 3),
            side,
          });
        }
        continue;
      }

      const distOut = s.halfWidth + 62 + rng() * 165;
      const roll = rng();
      if (roll > 0.9 && s.stageIndex === 0) {
        props.push({
          x: s.x + s.nx * side * (s.halfWidth + 72),
          y: s.y + s.ny * side * (s.halfWidth + 72),
          scale: 0.95,
          rotation: 0,
          kind: 'deer',
          variant: 0,
          side,
        });
      } else {
        props.push({
          x: s.x + s.nx * side * distOut,
          y: s.y + s.ny * side * distOut,
          scale: 0.8 + rng() * 0.62,
          rotation: 0,
          kind: roll > 0.56 ? 'decoratedTree' : 'pine',
          variant: Math.floor(rng() * 3),
          side,
        });
      }

      if (i % 12 === 0) {
        props.push({
          x: s.x + s.nx * side * (s.halfWidth + 28),
          y: s.y + s.ny * side * (s.halfWidth + 28),
          scale: 1,
          rotation: 0,
          kind: 'lantern',
          variant: 2,
          side,
        });
      }
    }

    if (i === 2 || Math.abs(s.dist - roadLength * 0.36) < 30 || Math.abs(s.dist - roadLength * 0.68) < 30) {
      props.push({
        x: s.x,
        y: s.y,
        scale: s.halfWidth / 110,
        rotation: Math.atan2(s.ny, s.nx),
        kind: 'clockArch',
        variant: 2,
        side: 1,
      });
    }
  }

  const last = samples[samples.length - 1];
  return {
    id: 3,
    title: 'Pinewood Forest Adventure',
    subtitle: 'Emerald Pinewood · Twin Brook Bridges · Starlight Clearing',
    biome: 'forest',
    giftType: 'musicbox',
    giftName: 'Crystal Music Box',
    boyName: 'Kabir',
    boyOutfitColor: '#9333ea',
    fatherSweaterColor: '#14532d',
    houseColor: '#5c2d1b',
    roofColor: '#14532d',
    difficultyLabel: 'Royal Finale',
    totalSamples: samples.length,
    roadLength,
    stages,
    storyLines: [
      {
        speaker: 'boy',
        name: 'Kabir',
        text: 'Dad, the pinewood forest sparkles like gold when the snow falls!',
      },
      {
        speaker: 'boy',
        name: 'Kabir',
        text: 'Do you think Santa Clock saved a Crystal Music Box for our home?',
      },
      {
        speaker: 'father',
        name: 'Father',
        text: 'Look toward the brook bridges — a royal glow is already moving through the trees.',
      },
    ],
    samples,
    obstacles,
    collectibles,
    props,
    start: { x: 0, y: 0, angle: -Math.PI / 2 },
    destination: { x: last.x, y: last.y - 12, angle: -Math.PI / 2 },
    skyTop: '#071a18',
    skyBottom: '#133a33',
    terrainColor: '#0e2c26',
    terrainAltColor: '#153d35',
    roadColor: '#d9e7df',
    roadEdgeColor: '#9bbab0',
  };
}

let cachedLevels: LevelDefinition[] | null = null;

export function getLevels(): LevelDefinition[] {
  if (!cachedLevels) {
    cachedLevels = [buildLevel1(), buildLevel2(), buildLevel3()];
  }
  return cachedLevels;
}

export function getLevelById(id: number): LevelDefinition {
  const levels = getLevels();
  return levels.find((l) => l.id === id) ?? levels[0];
}

export function findNearestRoadSample(
  level: LevelDefinition,
  x: number,
  y: number,
  hintIndex?: number
): { sample: RoadSample; index: number; lateralDist: number; absDist: number } {
  const samples = level.samples;
  let start = 0;
  let end = samples.length - 1;
  if (hintIndex !== undefined && hintIndex >= 0 && hintIndex < samples.length) {
    start = Math.max(0, hintIndex - 22);
    end = Math.min(samples.length - 1, hintIndex + 26);
  }

  let bestIdx = start;
  let bestD2 = Infinity;
  for (let i = start; i <= end; i++) {
    const dx = x - samples[i].x;
    const dy = y - samples[i].y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }

  const s = samples[bestIdx];
  const dx = x - s.x;
  const dy = y - s.y;
  const lateralDist = dx * s.nx + dy * s.ny;
  return {
    sample: s,
    index: bestIdx,
    lateralDist,
    absDist: Math.sqrt(bestD2),
  };
}
