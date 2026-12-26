import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gameAudio } from '../game/audio';
import type { LevelDefinition } from '../game/types';
import {
  attachStudioEnvironment,
  createStudioRenderer,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareFrame,
} from './glUtils';
import {
  createDestinationHouse3D,
  createFamilyCharacter3D,
  createGiftBox3D,
  createPineTree3D,
  createRoyalVehicle3D,
  createSnowSystem3D,
} from './models3d';
import { createProceduralTextures } from './textures3d';

interface Delivery3DProps {
  level: LevelDefinition;
  snowIntensity: 'light' | 'medium' | 'heavy';
  onAnimationDone: () => void;
}

const _anchor = new THREE.Vector3(0, 0, 0);

export function Delivery3D({ level, snowIntensity, onAnimationDone }: Delivery3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    doneRef.current = false;
    gameAudio.playGiftDelivery();

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(level.skyTop);
    scene.fog = new THREE.FogExp2(new THREE.Color(level.skyBottom).getHex(), 0.016);

    const envTex = attachStudioEnvironment(renderer, scene);
    const textures = createProceduralTextures(renderer);

    const camera = new THREE.PerspectiveCamera(
      50,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      220
    );
    camera.position.set(1.5, 5.2, 18.5);
    camera.lookAt(0, 2.5, 0);

    scene.add(new THREE.HemisphereLight(0xb6d8ff, 0x263f63, 1.0));
    const key = new THREE.DirectionalLight(0xfff0c8, 1.65);
    key.position.set(16, 26, 20);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: textures.snowGround, color: 0xd9e6f6, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Decorated Boy's House
    const house = createDestinationHouse3D(level.houseColor, level.roofColor);
    house.position.set(4.5, 0, -5.5);
    scene.add(house);

    const treeL = createPineTree3D(true, 1.05);
    treeL.position.set(-10.5, 0, -3.5);
    scene.add(treeL);

    // Boy & Father welcoming Santa Clock
    const boy = createFamilyCharacter3D('boy', level.boyOutfitColor);
    boy.position.set(3.2, 0, 2.4);
    boy.rotation.y = Math.PI * 0.65;
    scene.add(boy);

    const father = createFamilyCharacter3D('father', level.fatherSweaterColor);
    father.position.set(5.8, 0, 1.6);
    father.rotation.y = Math.PI * 0.72;
    scene.add(father);

    // Santa Clock pulling up in his 3D Sleigh-Cruiser
    const vehicle = createRoyalVehicle3D(level.giftType, textures);
    vehicle.group.position.set(-18, 0.06, 3.0);
    vehicle.group.rotation.y = -Math.PI / 2; // facing right (+X) toward boy
    scene.add(vehicle.group);

    // Flying 3D gift box arcing into the boy's hands
    const flyingGift = createGiftBox3D(level.giftType, 1.15);
    flyingGift.visible = false;
    scene.add(flyingGift);

    // Celebratory 3D golden confetti cubes
    interface Confetti {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
    }
    const confetti: Confetti[] = [];
    let confettiSpawned = false;
    const cGeo = new THREE.BoxGeometry(0.28, 0.28, 0.08);
    const cCols = [0xe8b84b, 0xdc2626, 0x38bdf8, 0x4ade80, 0xfef08a];

    const snowCount = snowIntensity === 'light' ? 140 : snowIntensity === 'heavy' ? 380 : 250;
    const snow = createSnowSystem3D(snowCount, textures.snowFlake, 48, 22);
    scene.add(snow.points);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // 0..1.4s: Santa drives in smoothly
      const driveT = Math.min(1, elapsed / 1.4);
      const easedDrive = 1 - Math.pow(1 - driveT, 3);
      vehicle.group.position.x = -18 + 14.5 * easedDrive;
      vehicle.waveArm.rotation.x = elapsed > 1.3 ? -0.8 + Math.sin(elapsed * 6) * 0.25 : 0;

      // 1.35..2.5s: 3D gift arcs gracefully to the Boy
      const giftT = Math.max(0, Math.min(1, (elapsed - 1.35) / 1.15));
      const delivered = elapsed >= 2.5;
      if (elapsed >= 1.35 && !delivered) {
        vehicle.giftMesh.visible = false;
        flyingGift.visible = true;
        flyingGift.position.set(
          -3.5 + 6.7 * giftT,
          2.0 + Math.sin(giftT * Math.PI) * 4.8,
          2.6
        );
        flyingGift.rotation.y += dt * 4;
      } else if (delivered) {
        flyingGift.visible = true;
        const jump = Math.abs(Math.sin(elapsed * 7)) * 1.15;
        boy.position.y = jump;
        father.position.y = jump * 0.45;
        flyingGift.position.set(3.2, 1.35 + jump, 3.2);

        if (!confettiSpawned) {
          confettiSpawned = true;
          gameAudio.playLevelComplete();
          for (let i = 0; i < 42; i++) {
            const m = new THREE.Mesh(
              cGeo,
              new THREE.MeshBasicMaterial({ color: cCols[i % cCols.length] })
            );
            m.position.set(3.2, 2.8, 2.6);
            scene.add(m);
            confetti.push({
              mesh: m,
              vx: (Math.random() - 0.5) * 12,
              vy: 5 + Math.random() * 8,
              vz: (Math.random() - 0.5) * 10,
            });
          }
        }
      }

      for (const c of confetti) {
        c.vy -= 14 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y = Math.max(0.1, c.mesh.position.y + c.vy * dt);
        c.mesh.position.z += c.vz * dt;
        c.mesh.rotation.x += dt * 4;
        c.mesh.rotation.z += dt * 3;
      }

      // Gentle cinematic camera sweep
      camera.position.x = 1.5 + Math.sin(elapsed * 0.55) * 3.8;
      camera.position.z = 18.5 - Math.min(2.5, elapsed * 0.5);
      camera.lookAt(1.2, 2.4, 0.5);

      snow.update(dt, _anchor);
      renderer.render(scene, camera);

      if (elapsed >= 3.8 && !doneRef.current) {
        doneRef.current = true;
        onAnimationDone();
      }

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
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [level, snowIntensity, onAnimationDone]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute top-6 left-1/2 -translate-x-1/2 text-center pointer-events-none z-10">
        <p className="font-display text-2xl sm:text-3xl font-bold text-amber-200 drop-shadow-lg">
          Delivering {level.giftName}
        </p>
        <p className="text-sm text-slate-100 drop-shadow">
          to {level.boyName}&apos;s Home
        </p>
      </div>
    </div>
  );
}
