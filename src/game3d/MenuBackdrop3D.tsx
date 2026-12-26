import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  attachStudioEnvironment,
  createStudioRenderer,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareFrame,
} from './glUtils';
import {
  createCottage3D,
  createMountainPeak3D,
  createPineTree3D,
  createRoyalVehicle3D,
  createSnowSystem3D,
} from './models3d';
import { createProceduralTextures } from './textures3d';

interface MenuBackdrop3DProps {
  snowIntensity: 'light' | 'medium' | 'heavy';
}

const _anchor = new THREE.Vector3(0, 0, 0);

export function MenuBackdrop3D({ snowIntensity }: MenuBackdrop3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x091830);
    scene.fog = new THREE.FogExp2(0x132b4f, 0.015);

    const envTex = attachStudioEnvironment(renderer, scene);
    const textures = createProceduralTextures(renderer);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      260
    );
    camera.position.set(10.5, 4.6, 13.5);
    camera.lookAt(0, 1.8, 0);

    // Warm/cool studio night lighting
    scene.add(new THREE.HemisphereLight(0xa5d0ff, 0x1c3152, 1.0));
    const key = new THREE.DirectionalLight(0xfff0c8, 1.7);
    key.position.set(18, 28, 16);
    key.castShadow = !isSoftwareGl;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.85);
    rim.position.set(-16, 12, -16);
    scene.add(rim);

    // Snowy ground plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: textures.snowGround,
        color: 0xd0e1f5,
        roughness: 0.9,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Circular snowy royal showcase road ring
    const roadRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 8.8, 48),
      new THREE.MeshStandardMaterial({
        map: textures.snowRoad,
        roughness: 0.82,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    roadRing.rotation.x = -Math.PI / 2;
    roadRing.position.y = 0.04;
    roadRing.receiveShadow = true;
    scene.add(roadRing);

    // Heroic 3D Santa Clock & Royal Sleigh-Cruiser on turntable
    const vehicle = createRoyalVehicle3D('train', textures);
    vehicle.group.position.set(0, 0.05, 0);
    scene.add(vehicle.group);

    // Moonlit mountain ring & festive pines
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pk = createMountainPeak3D(24 + (i % 3) * 8, 15);
      pk.position.set(Math.cos(a) * 58, -1, Math.sin(a) * 58);
      scene.add(pk);
    }

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const tr = createPineTree3D(i % 2 === 0, 1.0 + (i % 3) * 0.2);
      tr.position.set(Math.cos(a) * 16.5, 0, Math.sin(a) * 16.5);
      scene.add(tr);
    }

    const cottageL = createCottage3D(0);
    cottageL.position.set(-19, 0, -14);
    cottageL.rotation.y = 0.7;
    scene.add(cottageL);

    const cottageR = createCottage3D(1);
    cottageR.position.set(19, 0, -18);
    cottageR.rotation.y = -0.6;
    scene.add(cottageR);

    // Full winter moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(8, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(-34, 34, -76);
    scene.add(moon);

    const snowCount = snowIntensity === 'light' ? 160 : snowIntensity === 'heavy' ? 420 : 280;
    const snow = createSnowSystem3D(snowCount, textures.snowFlake, 54, 24);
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

      // Gentle turntable showcase orbit & Santa waving
      vehicle.group.rotation.y = elapsed * 0.28 + 0.65;
      vehicle.waveArm.rotation.x = -0.75 + Math.sin(elapsed * 4.5) * 0.22;
      vehicle.scarf.rotation.y = Math.sin(elapsed * 5.2) * 0.2;
      vehicle.giftMesh.rotation.y = Math.sin(elapsed * 1.8) * 0.14;
      snow.update(dt, _anchor);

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
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [snowIntensity]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 h-full w-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
