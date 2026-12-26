import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gameAudio } from '../game/audio';
import { findNearestRoadSample } from '../game/levels';
import type {
  DrivingInput,
  HudSnapshot,
  LevelDefinition,
  LevelResult,
  SurfaceType,
} from '../game/types';
import {
  attachStudioEnvironment,
  createStudioRenderer,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareFrame,
  WORLD_SCALE,
} from './glUtils';
import {
  createClockArch3D,
  createClockStar3D,
  createCottage3D,
  createDestinationHouse3D,
  createFrozenWaterfall3D,
  createLanternPost3D,
  createMountainPeak3D,
  createObstacle3D,
  createPineTree3D,
  createRoyalVehicle3D,
  createSnowSystem3D,
} from './models3d';
import { createProceduralTextures } from './textures3d';

export type CameraMode = 'chase' | 'close' | 'overhead';

interface Driving3DProps {
  level: LevelDefinition;
  paused: boolean;
  restartKey: number;
  snowIntensity: 'light' | 'medium' | 'heavy';
  cameraMode: CameraMode;
  inputRef: React.MutableRefObject<DrivingInput>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onStageChange: (stageIndex: number, stageName: string) => void;
  onReachedDestination: (result: LevelResult) => void;
}

const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookAtPt = new THREE.Vector3();
const _anchorPos = new THREE.Vector3();

function buildSurfaceRoadMesh(
  samples: LevelDefinition['samples'],
  surface: SurfaceType,
  material: THREE.Material,
  yOffset = 0.08
): THREE.Mesh | null {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let vIdx = 0;
  let runningV = 0;

  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (a.surface !== surface) continue;

    const hwA = a.halfWidth * WORLD_SCALE;
    const hwB = b.halfWidth * WORLD_SCALE;
    const ax = a.x * WORLD_SCALE;
    const az = a.y * WORLD_SCALE;
    const bx = b.x * WORLD_SCALE;
    const bz = b.y * WORLD_SCALE;

    const segLen = Math.hypot(bx - ax, bz - az);
    const nextV = runningV + segLen / 12;

    const aLeftX = ax - a.nx * hwA;
    const aLeftZ = az - a.ny * hwA;
    const aRightX = ax + a.nx * hwA;
    const aRightZ = az + a.ny * hwA;

    const bLeftX = bx - b.nx * hwB;
    const bLeftZ = bz - b.ny * hwB;
    const bRightX = bx + b.nx * hwB;
    const bRightZ = bz + b.ny * hwB;

    positions.push(
      aLeftX, yOffset, aLeftZ,
      aRightX, yOffset, aRightZ,
      bLeftX, yOffset, bLeftZ,
      bRightX, yOffset, bRightZ
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(0, runningV, 1, runningV, 0, nextV, 1, nextV);
    indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx + 1, vIdx + 3, vIdx + 2);

    vIdx += 4;
    runningV = nextV;
  }

  if (indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function Driving3D({
  level,
  paused,
  restartKey,
  snowIntensity,
  cameraMode,
  inputRef,
  onHudUpdate,
  onStageChange,
  onReachedDestination,
}: Driving3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const callbacksRef = useRef({ onHudUpdate, onStageChange, onReachedDestination });
  callbacksRef.current = { onHudUpdate, onStageChange, onReachedDestination };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();

    const fogColor = new THREE.Color(level.skyBottom);
    scene.background = new THREE.Color(level.skyTop);
    scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.0068);

    const envTex = attachStudioEnvironment(renderer, scene);
    const textures = createProceduralTextures(renderer);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 420);

    // Three-point warm/cool winter lighting rig
    const hemi = new THREE.HemisphereLight(0xb6d8ff, 0x263f63, 1.05);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xfff1cc, 1.55);
    moonKey.position.set(35, 58, 28);
    moonKey.castShadow = !isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.near = 5;
    moonKey.shadow.camera.far = 160;
    const sd = 42;
    moonKey.shadow.camera.left = -sd;
    moonKey.shadow.camera.right = sd;
    moonKey.shadow.camera.top = sd;
    moonKey.shadow.camera.bottom = -sd;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    scene.add(moonKey);
    scene.add(moonKey.target);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-40, 26, -50);
    scene.add(rimLight);

    // Expansive snowy terrain extending seamlessly into horizon fog
    const terrainColor =
      level.biome === 'forest' ? 0xc2d8ce : level.biome === 'valley' ? 0xc5d4e6 : 0xd5e4f5;
    const groundMat = new THREE.MeshStandardMaterial({
      map: textures.snowGround,
      color: terrainColor,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -level.roadLength * WORLD_SCALE * 0.48);
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant starry sky dome + glowing full moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(16, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(95, 118, -level.roadLength * WORLD_SCALE - 140);
    scene.add(moon);

    const starPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 650;
      starPos[i * 3 + 1] = 45 + Math.random() * 140;
      starPos[i * 3 + 2] = -Math.random() * 680 + 120;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xfff8dc, size: 1.6, sizeAttenuation: true })
      )
    );

    // Build 3D Spline Road surfaces per stage material
    const roadMats: Record<SurfaceType, THREE.Material> = {
      snow: new THREE.MeshStandardMaterial({
        map: textures.snowRoad,
        roughness: 0.85,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
      ice: new THREE.MeshPhysicalMaterial({
        map: textures.iceRoad,
        roughness: 0.14,
        metalness: 0.12,
        clearcoat: 1.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
      bridge: new THREE.MeshStandardMaterial({
        map: textures.bridgeWood,
        roughness: 0.78,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
      cobble: new THREE.MeshStandardMaterial({
        map: textures.cobbleRoad,
        roughness: 0.82,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
      forest: new THREE.MeshStandardMaterial({
        map: textures.forestRoad,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    };

    for (const sType of ['snow', 'ice', 'bridge', 'cobble', 'forest'] as SurfaceType[]) {
      const m = buildSurfaceRoadMesh(level.samples, sType, roadMats[sType], sType === 'bridge' ? 0.45 : 0.08);
      if (m) scene.add(m);
    }

    // Bridge side guardrails & chasm icy river plane beneath bridge sections
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6f4222, roughness: 0.75 });
    const goldRailMat = new THREE.MeshStandardMaterial({ color: 0xe8b84b, metalness: 0.85, roughness: 0.25 });
    const riverMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.16,
      metalness: 0.1,
      clearcoat: 1.0,
    });

    for (let i = 0; i < level.samples.length - 1; i += 2) {
      const a = level.samples[i];
      if (a.surface !== 'bridge') continue;
      const b = level.samples[Math.min(level.samples.length - 1, i + 2)];
      const ax = a.x * WORLD_SCALE;
      const az = a.y * WORLD_SCALE;
      const bx = b.x * WORLD_SCALE;
      const bz = b.y * WORLD_SCALE;
      const segLen = Math.hypot(bx - ax, bz - az);
      const yaw = Math.atan2(bx - ax, bz - az);
      const hw = a.halfWidth * WORLD_SCALE + 0.55;

      // Icy river below bridge
      const river = new THREE.Mesh(new THREE.PlaneGeometry(hw * 4.8, segLen + 1.5), riverMat);
      river.rotation.x = -Math.PI / 2;
      river.rotation.z = -yaw;
      river.position.set((ax + bx) / 2, 0.01, (az + bz) / 2);
      scene.add(river);

      for (const side of [-1, 1]) {
        const rx = (ax + bx) / 2 + a.nx * side * hw;
        const rz = (az + bz) / 2 + a.ny * side * hw;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, segLen + 0.4), railMat);
        rail.position.set(rx, 1.05, rz);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        scene.add(rail);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, segLen + 0.4), goldRailMat);
        cap.position.set(rx, 1.75, rz);
        cap.rotation.y = yaw;
        scene.add(cap);
      }
    }

    // Place 3D scenery props along route (trees, peaks, frozen waterfalls, cottages, lanterns, arches)
    const waterfallMeshes: THREE.Object3D[] = [];
    for (let i = 0; i < level.props.length; i++) {
      const p = level.props[i];
      const px = p.x * WORLD_SCALE;
      const pz = p.y * WORLD_SCALE;

      if (p.kind === 'pine' && i % 2 === 0) {
        const tree = createPineTree3D(false, 0.9 + (p.scale - 0.8) * 0.65);
        tree.position.set(px, 0, pz);
        scene.add(tree);
      } else if (p.kind === 'decoratedTree') {
        const tree = createPineTree3D(true, 1.0 + (p.scale - 0.8) * 0.55);
        tree.position.set(px, 0, pz);
        scene.add(tree);
      } else if (p.kind === 'lantern') {
        const tint = p.variant === 1 ? 0x7dd3fc : p.variant === 2 ? 0x6ee7b7 : 0xfde047;
        const lp = createLanternPost3D(tint);
        lp.position.set(px, 0, pz);
        scene.add(lp);
      } else if (p.kind === 'candyBeacon') {
        const bp = createLanternPost3D(0xf87171);
        bp.position.set(px, 0, pz);
        scene.add(bp);
      } else if (p.kind === 'waterfallPool') {
        const wf = createFrozenWaterfall3D(textures);
        wf.position.set(px + (p.side === 1 ? 7 : -7), 0, pz);
        if (p.side === -1) wf.rotation.y = Math.PI;
        scene.add(wf);
        waterfallMeshes.push(wf);
      } else if (p.kind === 'cottage') {
        const cot = createCottage3D(p.variant);
        cot.position.set(px, 0, pz);
        cot.rotation.y = p.side === 1 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(cot);
      } else if (p.kind === 'icePeak') {
        const pk = createMountainPeak3D(18 + p.scale * 12, 10 + p.scale * 6);
        pk.position.set(px, -0.5, pz);
        scene.add(pk);
      } else if (p.kind === 'clockArch') {
        const arch = createClockArch3D(11 * p.scale, textures);
        arch.position.set(px, 0, pz);
        arch.rotation.y = -p.rotation;
        scene.add(arch);
      }
    }

    // Dramatic horizon mountain ring framing both sides of the route
    for (let m = 0; m < 18; m++) {
      const z = 25 - (m / 17) * (level.roadLength * WORLD_SCALE + 90);
      for (const side of [-1, 1]) {
        const peak = createMountainPeak3D(34 + ((m * 17) % 24), 22 + ((m * 11) % 14));
        peak.position.set(side * (62 + ((m * 19) % 34)), -1, z);
        scene.add(peak);
      }
    }

    // Destination Boy's Glowing House + Delivery Beacon Ring
    const destX = level.destination.x * WORLD_SCALE;
    const destZ = level.destination.y * WORLD_SCALE;
    const destHouse = createDestinationHouse3D(level.houseColor, level.roofColor);
    destHouse.position.set(destX, 0, destZ - 8.5);
    scene.add(destHouse);

    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.6, 0.25, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
    );
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.set(destX, 0.22, destZ + 5.0);
    scene.add(beaconRing);

    // Obstacles
    const obsRecords = level.obstacles.map((o) => {
      const mesh = createObstacle3D(o.kind, 1.0);
      mesh.position.set(o.x * WORLD_SCALE, o.kind === 'crate' ? 0.45 : 0.08, o.y * WORLD_SCALE);
      scene.add(mesh);
      return { data: { ...o }, mesh };
    });

    // Collectible Golden Clock-Stars
    const starRecords = level.collectibles.map((c) => {
      const mesh = createClockStar3D();
      mesh.position.set(c.x * WORLD_SCALE, 0.4, c.y * WORLD_SCALE);
      scene.add(mesh);
      return { data: { ...c, collected: false }, mesh };
    });

    // Heroic 3D Vehicle + Santa Clock Driver
    const vehicle = createRoyalVehicle3D(level.giftType, textures);
    vehicle.group.position.set(level.start.x * WORLD_SCALE, 0.08, level.start.y * WORLD_SCALE);
    scene.add(vehicle.group);

    // 3D Snowfall particle system wrapping around vehicle
    const snowCount = snowIntensity === 'light' ? 240 : snowIntensity === 'heavy' ? 680 : 420;
    const snowSystem = createSnowSystem3D(snowCount, textures.snowFlake, 86, 38);
    scene.add(snowSystem.points);

    // Expanding 3D golden horn rings
    const hornRings: Array<{ mesh: THREE.Mesh; life: number }> = [];
    const hornGeo = new THREE.TorusGeometry(1.1, 0.14, 8, 28);

    // 3D Burst particles (snow puffs / boost / stars)
    interface Spark {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
    }
    const sparks: Spark[] = [];
    const sparkGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const spawnSparks = (x: number, y: number, z: number, color: number, count: number, speed = 8) => {
      const mat = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sparkGeo, mat);
        m.position.set(x, y, z);
        scene.add(m);
        const a = Math.random() * Math.PI * 2;
        sparks.push({
          mesh: m,
          vx: Math.cos(a) * (speed * 0.5 + Math.random() * speed),
          vy: 2 + Math.random() * 6,
          vz: Math.sin(a) * (speed * 0.5 + Math.random() * speed),
          life: 0.45 + Math.random() * 0.35,
        });
      }
    };

    // Physics state (matching 2D logical coordinates * WORLD_SCALE so spline math stays 100% consistent)
    const car = {
      x: level.start.x,
      y: level.start.y,
      angle: level.start.angle, // -PI/2 faces -Z in 3D!
      vx: 0,
      vy: 0,
      speed: 0,
      steerVisual: 0,
      boostEnergy: 1.0,
      isBoosting: false,
      braking: false,
      surface: level.samples[0].surface as SurfaceType,
      roadHintIndex: 0,
      hornCooldown: 0,
      bumpCooldown: 0,
      bumps: 0,
      starsCollected: 0,
      elapsedSeconds: 0,
      lastStageIndex: 0,
      finished: false,
      wheelSpin: 0,
    };

    // Minimap bounds
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const s of level.samples) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }

    const drawMiniMap = () => {
      const c = miniCanvasRef.current;
      if (!c) return;
      const mctx = c.getContext('2d');
      if (!mctx) return;
      const mw = c.width;
      const mh = c.height;
      mctx.clearRect(0, 0, mw, mh);

      const pad = 10;
      const s = Math.min((mw - pad * 2) / Math.max(280, maxX - minX), (mh - pad * 2) / Math.max(600, maxY - minY));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const toM = (wx: number, wy: number) => ({
        x: mw / 2 + (wx - midX) * s,
        y: mh / 2 + (wy - midY) * s,
      });

      mctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      mctx.lineWidth = 4;
      mctx.lineCap = 'round';
      mctx.beginPath();
      for (let i = 0; i < level.samples.length; i += 4) {
        const pt = toM(level.samples[i].x, level.samples[i].y);
        if (i === 0) mctx.moveTo(pt.x, pt.y);
        else mctx.lineTo(pt.x, pt.y);
      }
      mctx.stroke();

      mctx.strokeStyle = '#e8b84b';
      mctx.lineWidth = 4;
      mctx.beginPath();
      for (let i = 0; i <= car.roadHintIndex; i += 3) {
        const pt = toM(level.samples[i].x, level.samples[i].y);
        if (i === 0) mctx.moveTo(pt.x, pt.y);
        else mctx.lineTo(pt.x, pt.y);
      }
      mctx.stroke();

      const dPt = toM(level.destination.x, level.destination.y);
      mctx.fillStyle = '#4ade80';
      mctx.beginPath();
      mctx.arc(dPt.x, dPt.y, 4.5, 0, Math.PI * 2);
      mctx.fill();

      const pPt = toM(car.x, car.y);
      mctx.fillStyle = '#ef4444';
      mctx.beginPath();
      mctx.arc(pPt.x, pPt.y, 5, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = '#fef9c3';
      mctx.lineWidth = 1.6;
      mctx.stroke();
    };

    // Place camera immediately at initial behind-car position
    camera.position.set(0, 8.2, 16.5);
    _camTarget.set(0, 2.0, -6);
    camera.lookAt(_camTarget);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    callbacksRef.current.onStageChange(0, level.stages[0].name);
    gameAudio.setDrivingState(true);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudTimer = 0;
    let hornHeldPrev = false;
    let boostStartedPrev = false;
    let shakeTime = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && !car.finished) {
        elapsed += dt;
        car.elapsedSeconds += dt;
        const inp = inputRef.current;

        // Animate waterfall texture scroll
        textures.waterfall.offset.y -= dt * 0.65;

        // Horn
        if (car.hornCooldown > 0) car.hornCooldown -= dt;
        if (inp.horn && !hornHeldPrev && car.hornCooldown <= 0) {
          gameAudio.playHorn();
          car.hornCooldown = 0.5;
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.9,
          });
          const ring = new THREE.Mesh(hornGeo, ringMat);
          ring.position.set(
            car.x * WORLD_SCALE + Math.cos(car.angle) * 3.8,
            1.6,
            car.y * WORLD_SCALE + Math.sin(car.angle) * 3.8
          );
          ring.rotation.y = -(car.angle + Math.PI / 2);
          scene.add(ring);
          hornRings.push({ mesh: ring, life: 0.65 });
        }
        hornHeldPrev = inp.horn;

        // Boost (hold button/Shift OR double-tap burst!)
        const burstActive = inp.boostBurstUntil > now;
        const wantsBoost = (inp.boost || burstActive) && car.boostEnergy > 0.05 && !inp.brake;
        if (wantsBoost) {
          if (!boostStartedPrev) gameAudio.playBoost();
          car.isBoosting = true;
          car.boostEnergy = Math.max(0, car.boostEnergy - dt * 0.42);
        } else {
          if (burstActive && car.boostEnergy <= 0.05) {
            inp.boostBurstUntil = 0;
          }
          car.isBoosting = false;
          car.boostEnergy = Math.min(1, car.boostEnergy + dt * 0.22);
        }
        boostStartedPrev = wantsBoost;

        // Physics per road surface
        const isIce = car.surface === 'ice';
        const maxFwd = car.isBoosting ? 580 : 390;
        const maxRev = -180;
        const accel = car.isBoosting ? 660 : 410;
        const brakeDecel = isIce ? 420 : 680;
        const drag = isIce ? 0.52 : 1.1;

        car.braking = inp.brake;
        let throttle = 0;
        if (inp.forward || car.isBoosting) throttle += 1;
        if (inp.reverse) throttle -= 1;

        if (inp.brake) {
          if (Math.abs(car.speed) < 12) car.speed = 0;
          else car.speed -= Math.sign(car.speed) * brakeDecel * dt;
        } else if (throttle !== 0) {
          car.speed += throttle * accel * dt;
        } else {
          car.speed *= Math.max(0, 1 - drag * dt);
          if (Math.abs(car.speed) < 6) car.speed = 0;
        }
        if (car.speed > maxFwd) car.speed += (maxFwd - car.speed) * Math.min(1, dt * 6);
        if (car.speed < maxRev) car.speed = maxRev;

        const keySteer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        const steerDir = Math.abs(inp.steer) > 0.02 ? inp.steer : keySteer;
        car.steerVisual += (steerDir - car.steerVisual) * Math.min(1, dt * 12);
        const speedFactor = Math.min(1, Math.abs(car.speed) / 140);
        const reverseFlip = car.speed < -5 ? -1 : 1;
        const turnRate = (isIce ? 2.5 : 2.85) * (0.18 + 0.82 * speedFactor);
        if (Math.abs(car.speed) > 4 || Math.abs(steerDir) > 0.02) {
          car.angle += steerDir * turnRate * reverseFlip * dt;
        }

        const desiredVx = Math.cos(car.angle) * car.speed;
        const desiredVy = Math.sin(car.angle) * car.speed;
        const grip = isIce ? 2.5 : car.braking ? 7.5 : 8.2;
        car.vx += (desiredVx - car.vx) * Math.min(1, grip * dt);
        car.vy += (desiredVy - car.vy) * Math.min(1, grip * dt);
        car.x += car.vx * dt;
        car.y += car.vy * dt;

        // Road constraint & surface detection
        const nearest = findNearestRoadSample(level, car.x, car.y, car.roadHintIndex);
        car.roadHintIndex = nearest.index;
        car.surface = nearest.sample.surface;

        const maxLateral = nearest.sample.halfWidth - 22;
        if (Math.abs(nearest.lateralDist) > maxLateral) {
          const sign = Math.sign(nearest.lateralDist);
          const overflow = Math.abs(nearest.lateralDist) - maxLateral;
          car.x -= nearest.sample.nx * sign * overflow;
          car.y -= nearest.sample.ny * sign * overflow;
          car.speed *= car.surface === 'bridge' ? 0.72 : 0.84;
          car.vx *= 0.8;
          car.vy *= 0.8;
          if (car.bumpCooldown <= 0 && Math.abs(car.speed) > 65) {
            car.bumpCooldown = 0.25;
            shakeTime = 0.14;
            spawnSparks(
              car.x * WORLD_SCALE,
              1.1,
              car.y * WORLD_SCALE,
              car.surface === 'bridge' ? 0xfde047 : 0xf1f5f9,
              6
            );
          }
        }
        if (car.y > level.start.y + 40) {
          car.y = level.start.y + 40;
          car.speed = Math.max(0, car.speed);
        }

        // Stage change trigger
        const curStageIdx = nearest.sample.stageIndex;
        if (curStageIdx > car.lastStageIndex) {
          car.lastStageIndex = curStageIdx;
          const st = level.stages[curStageIdx];
          if (st) {
            gameAudio.playStageAdvance();
            callbacksRef.current.onStageChange(st.index, st.name);
          }
        }

        // Obstacle collisions & rolling snowballs
        if (car.bumpCooldown > 0) car.bumpCooldown -= dt;
        const carRadius = 21;
        for (const rec of obsRecords) {
          const obs = rec.data;
          if (obs.kind === 'rollingSnowball' && obs.swayRange && obs.swaySpeed) {
            const sway = Math.sin(elapsed * obs.swaySpeed + obs.phase) * obs.swayRange;
            obs.x = obs.baseX + obs.nx * sway;
            obs.y = obs.baseY + obs.ny * sway;
            rec.mesh.position.x = obs.x * WORLD_SCALE;
            rec.mesh.position.z = obs.y * WORLD_SCALE;
            rec.mesh.rotation.z += dt * 3.5;
          }

          const dx = car.x - obs.x;
          const dy = car.y - obs.y;
          const minDist = carRadius + obs.radius;
          const d2 = dx * dx + dy * dy;
          if (d2 < minDist * minDist && d2 > 0.001) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const push = minDist - d + 3;
            car.x += nx * push;
            car.y += ny * push;
            car.speed *= -0.25;
            car.vx = nx * 95;
            car.vy = ny * 95;

            if (car.bumpCooldown <= 0) {
              car.bumpCooldown = 0.45;
              car.bumps += 1;
              gameAudio.playBump();
              shakeTime = 0.24;
              spawnSparks(obs.x * WORLD_SCALE, 1.4, obs.y * WORLD_SCALE, 0xf1f5f9, 10, 10);
            }
          }
        }

        // Collect golden clock-stars
        for (const rec of starRecords) {
          if (rec.data.collected) continue;
          rec.mesh.rotation.y += dt * 2.2;
          rec.mesh.position.y = 0.45 + Math.sin(elapsed * 3.2 + rec.data.phase) * 0.42;

          const dx = car.x - rec.data.x;
          const dy = car.y - rec.data.y;
          if (dx * dx + dy * dy < (carRadius + rec.data.radius + 10) ** 2) {
            rec.data.collected = true;
            rec.mesh.visible = false;
            car.starsCollected += 1;
            car.boostEnergy = Math.min(1, car.boostEnergy + 0.28);
            gameAudio.playStarCollect();
            spawnSparks(rec.data.x * WORLD_SCALE, 2.0, rec.data.y * WORLD_SCALE, 0xfde047, 12, 12);
          }
        }

        // Update 3D Vehicle rig transforms & animations
        const wx = car.x * WORLD_SCALE;
        const wz = car.y * WORLD_SCALE;
        const wy = car.surface === 'bridge' ? 0.45 : 0.08;
        vehicle.group.position.set(wx, wy, wz);
        // Align vehicle nose (-Z) with angle (-PI/2 faces -Z)
        const yaw3d = -(car.angle + Math.PI / 2);
        vehicle.group.rotation.y = yaw3d;
        vehicle.group.rotation.z = THREE.MathUtils.damp(
          vehicle.group.rotation.z,
          -car.steerVisual * 0.065 * speedFactor,
          8,
          dt
        );

        // Steering front wheels & spinning tires
        car.wheelSpin += (car.speed * WORLD_SCALE) * dt * 1.4;
        for (const pivot of vehicle.frontWheelPivots) {
          pivot.rotation.y = -car.steerVisual * 0.45;
        }
        for (const wMesh of vehicle.wheels) {
          wMesh.rotation.x = -car.wheelSpin;
        }

        // Scarf flutter, boost flames, brake lights
        vehicle.scarf.rotation.y = Math.sin(elapsed * (7 + Math.abs(car.speed) * 0.03)) * 0.28;
        for (const flame of vehicle.boostFlames) {
          flame.visible = car.isBoosting;
          if (car.isBoosting) {
            flame.scale.set(1, 0.8 + Math.random() * 0.65, 1);
          }
        }
        for (const mat of vehicle.brakeLights) {
          mat.emissiveIntensity = car.braking ? 3.2 : 0.65;
        }
        vehicle.giftMesh.rotation.y = Math.sin(elapsed * 2) * 0.12;
        beaconRing.scale.setScalar(0.92 + 0.1 * Math.sin(elapsed * 4));

        // Update horn rings
        for (let i = hornRings.length - 1; i >= 0; i--) {
          const hr = hornRings[i];
          hr.life -= dt;
          if (hr.life <= 0) {
            scene.remove(hr.mesh);
            (hr.mesh.material as THREE.Material).dispose();
            hornRings.splice(i, 1);
          } else {
            const s = 1 + (0.65 - hr.life) * 14;
            hr.mesh.scale.setScalar(s);
            (hr.mesh.material as THREE.MeshBasicMaterial).opacity = hr.life / 0.65;
          }
        }

        // Update sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            scene.remove(sp.mesh);
            sparks.splice(i, 1);
          } else {
            sp.vy -= 14 * dt;
            sp.mesh.position.x += sp.vx * dt;
            sp.mesh.position.y += sp.vy * dt;
            sp.mesh.position.z += sp.vz * dt;
            sp.mesh.scale.setScalar(Math.max(0.05, sp.life * 1.4));
          }
        }

        // Keep shadow frustum tight around player car
        moonKey.position.set(wx + 35, 58, wz + 28);
        moonKey.target.position.set(wx, 0, wz);

        // Smooth camera follow (3 selectable angles!)
        const fwdX = Math.cos(car.angle);
        const fwdZ = Math.sin(car.angle);
        const mode = cameraModeRef.current;
        const backDist = mode === 'close' ? 10.5 : mode === 'overhead' ? 16 : 15.8;
        const camH = mode === 'close' ? 5.2 : mode === 'overhead' ? 24 : 7.8;

        _desiredCamPos.set(wx - fwdX * backDist, wy + camH, wz - fwdZ * backDist);
        if (shakeTime > 0) {
          shakeTime = Math.max(0, shakeTime - dt);
          _desiredCamPos.x += (Math.random() - 0.5) * 0.55;
          _desiredCamPos.y += (Math.random() - 0.5) * 0.35;
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 6.5, dt);

        _lookAtPt.set(wx + fwdX * 10, wy + 1.8, wz + fwdZ * 10);
        _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _lookAtPt.x, 9, dt);
        _camTarget.y = THREE.MathUtils.damp(_camTarget.y, _lookAtPt.y, 9, dt);
        _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _lookAtPt.z, 9, dt);
        camera.lookAt(_camTarget);

        // Dynamic FOV widening during Boost
        const targetFov = car.isBoosting ? 67 : mode === 'overhead' ? 52 : 58;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
          camera.updateProjectionMatrix();
        }

        // Snowfall tracks camera anchor
        _anchorPos.set(wx, 0, wz - 10);
        snowSystem.update(dt, _anchorPos);

        // Engine audio sync
        gameAudio.updateEngine(car.speed / 390, car.isBoosting, car.surface === 'bridge', dt);

        // Arrival check at Boy's House beacon!
        const distToHome = Math.hypot(car.x - level.destination.x, car.y - (level.destination.y + 62));
        if (distToHome < 105) {
          car.finished = true;
          gameAudio.setDrivingState(false);
          callbacksRef.current.onReachedDestination({
            levelId: level.id,
            elapsedSeconds: car.elapsedSeconds,
            starsCollected: car.starsCollected,
            totalStars: starRecords.length,
            bumps: car.bumps,
          });
        }

        // Throttled HUD updates
        hudTimer += dt;
        if (hudTimer >= 0.065) {
          hudTimer = 0;
          const progress = Math.max(0, Math.min(1, nearest.sample.dist / (level.roadLength || 1)));
          const distLeft = Math.max(0, Math.round((level.roadLength - nearest.sample.dist) / 10));
          callbacksRef.current.onHudUpdate({
            speedKmh: Math.round(Math.abs(car.speed) * 0.24),
            progress,
            stageIndex: curStageIdx,
            stageName: level.stages[curStageIdx]?.name ?? level.stages[0].name,
            boostEnergy: car.boostEnergy,
            isBoosting: car.isBoosting,
            starsCollected: car.starsCollected,
            totalStars: starRecords.length,
            elapsedSeconds: car.elapsedSeconds,
            surface: car.surface,
            distanceLeftMeters: distLeft,
          });
          drawMiniMap();
        }
      } else {
        gameAudio.updateEngine(0, false, false, dt);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      gameAudio.setDrivingState(false);
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [level, restartKey, snowIntensity, inputRef]);

  const lastCanvasTapRef = useRef<number>(0);

  const handleViewportPointerDown = () => {
    const now = performance.now();
    if (now - lastCanvasTapRef.current <= 320) {
      inputRef.current.boostBurstUntil = now + 1600;
      lastCanvasTapRef.current = 0;
    } else {
      lastCanvasTapRef.current = now;
    }
  };

  return (
    <div
      className="fixed inset-0 h-full w-full overflow-hidden touch-none"
      onPointerDown={handleViewportPointerDown}
    >
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Lightweight corner route minimap overlay (solid translucent, no backdrop-filter) */}
      <div className="fixed right-3.5 top-16 sm:right-5 sm:top-[72px] z-20 pointer-events-none rounded-xl border border-amber-300/40 bg-[#081529]/80 p-1">
        <canvas
          ref={miniCanvasRef}
          width={76}
          height={122}
          className="block w-[66px] h-[106px] sm:w-[76px] sm:h-[122px]"
          aria-label="Route mini-map"
        />
      </div>
    </div>
  );
}
