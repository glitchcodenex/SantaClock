import * as THREE from 'three';
import type { GiftType, ObstacleItem } from '../game/types';
import type { ProceduralTexturePack } from './textures3d';

export interface Vehicle3DRig {
  group: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheels: THREE.Object3D[];
  boostFlames: THREE.Mesh[];
  brakeLights: THREE.MeshStandardMaterial[];
  scarf: THREE.Mesh;
  waveArm: THREE.Group;
  giftMesh: THREE.Group;
  headlightSpot: THREE.SpotLight;
  headlightTarget: THREE.Object3D;
}

export function createGiftBox3D(giftType: GiftType, size = 0.9): THREE.Group {
  const palette: Record<GiftType, { body: number; ribbon: number; lid: number }> = {
    train: { body: 0xb91c34, ribbon: 0xe8b84b, lid: 0xdc2626 },
    telescope: { body: 0x1e3a8a, ribbon: 0x7dd3fc, lid: 0x2563eb },
    musicbox: { body: 0x0f766e, ribbon: 0xf5d061, lid: 0x14b8a6 },
  };
  const col = palette[giftType];
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: col.body,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.4,
  });
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: col.lid,
    roughness: 0.35,
    metalness: 0.08,
    clearcoat: 0.5,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: col.ribbon,
    roughness: 0.25,
    metalness: 0.82,
    emissive: col.ribbon,
    emissiveIntensity: 0.18,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.72, size), bodyMat);
  base.position.y = size * 0.36;
  base.castShadow = true;
  group.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.08, size * 0.22, size * 1.08), lidMat);
  lid.position.y = size * 0.76;
  lid.castShadow = true;
  group.add(lid);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.18, size * 0.9, size * 1.1), ribbonMat);
  r1.position.y = size * 0.45;
  group.add(r1);

  const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.1, size * 0.9, size * 0.18), ribbonMat);
  r2.position.y = size * 0.45;
  group.add(r2);

  // Ribbon bow loops
  const bowGeo = new THREE.TorusGeometry(size * 0.18, size * 0.05, 8, 16);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(bowGeo, ribbonMat);
    loop.position.set(side * size * 0.18, size * 0.98, 0);
    loop.rotation.set(0.2, 0, side * -0.45);
    group.add(loop);
  }

  return group;
}

export function createSantaClockDriver3D(): { group: THREE.Group; waveArm: THREE.Group } {
  const group = new THREE.Group();

  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: 0xa6152f,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xffd7d7),
  });
  const royalTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.6,
    metalness: 0.1,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.92,
    metalness: 0.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8b84b,
    roughness: 0.22,
    metalness: 0.92,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdca075,
    roughness: 0.58,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1f1b24,
    roughness: 0.78,
    metalness: 0.05,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f7,
    roughness: 0.88,
    metalness: 0.02,
  });

  // Broad royal coat torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 1.05, 16), velvetMat);
  torso.position.y = 0.52;
  torso.castShadow = true;
  group.add(torso);

  // Royal blue sash across chest
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.98), royalTrimMat);
  sash.position.set(0, 0.54, 0.04);
  sash.rotation.z = 0.42;
  group.add(sash);

  // White fur collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.13, 10, 18), furMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.0;
  group.add(collar);

  // Gold shoulder epaulets
  for (const side of [-1, 1]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.34), goldMat);
    ep.position.set(side * 0.58, 0.96, 0);
    ep.rotation.z = side * -0.18;
    group.add(ep);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), skinMat);
  head.position.set(0, 1.38, 0.02);
  head.castShadow = true;
  group.add(head);

  // Swept heroic dark hair
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.435, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 1.44, 0.05);
  hair.rotation.x = -0.3;
  group.add(hair);

  // Stylish frost-tipped royal beard & sculpted mustache
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.6, 14), beardMat);
  beard.rotation.x = Math.PI + 0.18;
  beard.position.set(0, 1.08, -0.22);
  group.add(beard);

  const stacheGeo = new THREE.CapsuleGeometry(0.065, 0.24, 6, 8);
  for (const side of [-1, 1]) {
    const st = new THREE.Mesh(stacheGeo, beardMat);
    st.rotation.z = Math.PI / 2 + side * -0.28;
    st.position.set(side * 0.14, 1.24, -0.37);
    group.add(st);
  }

  // Eyes (facing vehicle forward = -Z)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), eyeMat);
    eye.position.set(side * 0.15, 1.43, -0.35);
    group.add(eye);
  }

  // Royal crown-trimmed Santa hat
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 10, 18), furMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.set(0, 1.66, 0.03);
  group.add(hatBand);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 6), goldMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, 1.72, -0.02);
  group.add(crown);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.78, 16), velvetMat);
  hatCone.position.set(0.06, 2.02, 0.12);
  hatCone.rotation.set(0.32, 0, -0.18);
  hatCone.castShadow = true;
  group.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), furMat);
  pom.position.set(0.16, 2.34, 0.27);
  group.add(pom);

  // Left arm gripping steering wheel
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.52, 6, 10), velvetMat);
  armL.position.set(-0.56, 0.72, -0.32);
  armL.rotation.x = Math.PI / 2.6;
  group.add(armL);

  // Right arm (pivots for joyful waving on reveal & delivery!)
  const waveArm = new THREE.Group();
  waveArm.position.set(0.56, 0.9, -0.06);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.5, 6, 10), velvetMat);
  armR.position.set(0.08, -0.22, -0.24);
  armR.rotation.x = Math.PI / 2.6;
  waveArm.add(armR);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 12), furMat);
  cuff.position.set(0.12, -0.34, -0.48);
  cuff.rotation.x = Math.PI / 2.4;
  waveArm.add(cuff);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
  hand.position.set(0.13, -0.38, -0.56);
  waveArm.add(hand);
  group.add(waveArm);

  return { group, waveArm };
}

export function createRoyalVehicle3D(
  giftType: GiftType,
  textures: ProceduralTexturePack
): Vehicle3DRig {
  const group = new THREE.Group(); // faces -Z forward

  const crimsonPaint = new THREE.MeshPhysicalMaterial({
    color: 0xb91c34,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const royalBlueTrim = new THREE.MeshPhysicalMaterial({
    color: 0x162f59,
    roughness: 0.32,
    metalness: 0.4,
    clearcoat: 0.8,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8b84b,
    roughness: 0.18,
    metalness: 0.95,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.38,
    metalness: 0.12,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.05,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8c5,
    emissive: 0xfef08a,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // Soft contact shadow directly under the vehicle
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 6.8),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  group.add(shadowPlane);

  // Main chassis body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.82, 4.9), crimsonPaint);
  chassis.position.set(0, 0.95, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Ivory royal racing stripe down hood
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 2.1), ivoryMat);
  hoodStripe.position.set(0, 1.38, -1.35);
  group.add(hoodStripe);

  // Tapered front nose / engine hood
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.74, 1.45), crimsonPaint);
  nose.position.set(0, 0.9, -2.55);
  nose.castShadow = true;
  group.add(nose);

  // Antique gold front radiator grille & glowing Clock Dial Medallion
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.16), goldMat);
  grille.position.set(0, 0.9, -3.28);
  group.add(grille);

  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24),
    new THREE.MeshStandardMaterial({
      map: textures.clockDial,
      roughness: 0.35,
      emissive: 0xffe4a0,
      emissiveIntensity: 0.25,
    })
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 0.94, -3.38);
  group.add(dial);

  // Royal side running boards & golden sleigh-runner curls
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 4.8), goldMat);
    rail.position.set(side * 1.32, 0.58, 0);
    rail.castShadow = true;
    group.add(rail);

    const curl = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI * 0.95),
      goldMat
    );
    curl.position.set(side * 1.32, 0.95, -2.65);
    curl.rotation.y = Math.PI / 2;
    curl.rotation.z = Math.PI * 0.5;
    group.add(curl);

    // Side royal blue trim stripe
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 4.4), royalBlueTrim);
    sideTrim.position.set(side * 1.19, 1.0, 0.05);
    group.add(sideTrim);

    // Rear golden spoiler wing fin
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.82), goldMat);
    fin.position.set(side * 1.08, 1.62, 2.15);
    fin.rotation.x = -0.36;
    fin.castShadow = true;
    group.add(fin);
  }

  // Interior cockpit floor & dashboard
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
  cockpit.position.set(0, 1.32, 0.25);
  group.add(cockpit);

  // Frosted curved windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.08), glassMat);
  windshield.position.set(0, 1.64, -0.78);
  windshield.rotation.x = 0.42;
  group.add(windshield);
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.09, 0.12), goldMat);
  wsFrame.position.set(0, 1.98, -0.64);
  group.add(wsFrame);

  // Headlights + real SpotLight beam forward
  for (const side of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.24, 16), goldMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(side * 0.82, 1.08, -3.18);
    group.add(housing);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), headlightMat);
    bulb.position.set(side * 0.82, 1.08, -3.26);
    group.add(bulb);
  }

  const headlightSpot = new THREE.SpotLight(0xfff1c4, 12, 42, Math.PI / 4.2, 0.55, 1.4);
  headlightSpot.position.set(0, 1.4, -3.2);
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(0, 0.2, -18);
  group.add(headlightSpot);
  group.add(headlightTarget);
  headlightSpot.target = headlightTarget;

  // Brake / tail lights
  const brakeLights: THREE.MeshStandardMaterial[] = [];
  for (const side of [-1, 1]) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xdc2626,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    brakeLights.push(mat);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.1), mat);
    tl.position.set(side * 0.82, 1.06, 2.48);
    group.add(tl);
  }

  // Twin Boost exhaust pipes & glowing flame cones
  const boostFlames: THREE.Mesh[] = [];
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, metalness: 0.9, roughness: 0.22 });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.9,
  });
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.55, 12), pipeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.56, 0.65, 2.65);
    group.add(pipe);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 10), flameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side * 0.56, 0.65, 3.55);
    flame.visible = false;
    group.add(flame);
    boostFlames.push(flame);
  }

  // Four rotating wheels (front pair inside pivot groups for steering!)
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.36, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const frontWheelPivots: THREE.Group[] = [];
  const wheels: THREE.Object3D[] = [];
  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-1.24, 0.56, -1.75, true],
    [1.24, 0.56, -1.75, true],
    [-1.28, 0.56, 1.55, false],
    [1.28, 0.56, 1.55, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, goldMat);
    wheelGroup.add(tire);
    wheelGroup.add(rim);
    wheels.push(wheelGroup);

    if (isFront) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      pivot.add(wheelGroup);
      group.add(pivot);
      frontWheelPivots.push(pivot);
    } else {
      wheelGroup.position.set(wx, wy, wz);
      group.add(wheelGroup);
    }
  }

  // Santa Clock seated inside cockpit
  const { group: santa, waveArm } = createSantaClockDriver3D();
  santa.position.set(0, 1.02, 0.08);
  group.add(santa);

  // Fluttering royal crimson scarf
  const scarf = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.12, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72 })
  );
  scarf.position.set(-0.28, 1.98, 0.78);
  group.add(scarf);

  // Glowing requested gift box tucked cleanly in the back velvet cargo bed!
  const giftMesh = createGiftBox3D(giftType, 0.98);
  giftMesh.position.set(0, 1.34, 1.62);
  group.add(giftMesh);

  return {
    group,
    frontWheelPivots,
    wheels,
    boostFlames,
    brakeLights,
    scarf,
    waveArm,
    giftMesh,
    headlightSpot,
    headlightTarget,
  };
}

export function createFamilyCharacter3D(
  role: 'boy' | 'father',
  outfitHex: string
): THREE.Group {
  const group = new THREE.Group();
  const isBoy = role === 'boy';
  const scale = isBoy ? 0.78 : 1.08;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3a87d, roughness: 0.62 });
  const sweaterMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(outfitHex), roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1f1b24, roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b84b, metalness: 0.8, roughness: 0.3 });

  // Legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 6, 8), pantsMat);
    leg.position.set(side * 0.18, 0.42, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.85, 14), sweaterMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  // Festive belt stripe
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.1, 14), goldMat);
  stripe.position.y = 1.1;
  group.add(stripe);

  // Arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 6, 8), sweaterMat);
    arm.position.set(side * 0.44, 1.28, 0);
    arm.rotation.z = side * -0.45;
    group.add(arm);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
  head.position.y = 1.9;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.94;
  group.add(hair);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
    eye.position.set(side * 0.11, 1.92, -0.28);
    group.add(eye);
  }

  group.scale.setScalar(scale);
  return group;
}

export function createPineTree3D(decorated: boolean, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x145a40, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.5, 8), trunkMat);
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = [
    { y: 2.2, r: 2.2, h: 2.6 },
    { y: 3.7, r: 1.72, h: 2.2 },
    { y: 5.0, r: 1.2, h: 1.9 },
  ];
  tiers.forEach((t, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 10), leafMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    // Snow frosting cap
    const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.65, t.h * 0.42, 10), snowMat);
    cap.position.y = t.y + t.h * 0.3;
    group.add(cap);

    if (decorated) {
      const cols = [0xfde047, 0xef4444, 0x38bdf8, 0xfb923c];
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + i * 0.7;
        const c = cols[(b + i) % cols.length];
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 8, 8),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.15, roughness: 0.25 })
        );
        bulb.position.set(Math.cos(a) * t.r * 0.76, t.y - t.h * 0.24, Math.sin(a) * t.r * 0.76);
        group.add(bulb);
      }
    }
  });

  if (decorated) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 1.6,
        metalness: 0.8,
        roughness: 0.18,
      })
    );
    star.position.y = 6.2;
    group.add(star);
  }

  group.scale.setScalar(scale);
  return group;
}

export function createDestinationHouse3D(houseHex: string, roofHex: string): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(houseHex), roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(roofHex), roughness: 0.72 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });

  // Foundation plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.5, 8.8), snowMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  group.add(base);

  // Main house walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.4, 7.6), wallMat);
  walls.position.y = 3.0;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Pitched pyramid-style roof + thick snow layer
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.4, 4.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.82);
  roof.position.y = 7.7;
  roof.castShadow = true;
  group.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(7.9, 2.2, 4), snowMat);
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.scale.set(1.05, 1, 0.81);
  roofSnow.position.y = 8.95;
  group.add(roofSnow);

  // Stone chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 3.2, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 })
  );
  chimney.position.set(3.2, 7.8, -1.6);
  group.add(chimney);

  // Front wooden door facing road (+Z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 0.24), doorMat);
  door.position.set(0, 1.9, 3.82);
  group.add(door);

  // Glowing front windows
  for (const wx of [-3.0, 3.0]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 0.2), winMat);
    win.position.set(wx, 3.2, 3.82);
    group.add(win);
  }

  // Twinkling string lights around front eaves
  const bulbCols = [0xfde047, 0xef4444, 0x38bdf8, 0x4ade80];
  for (let i = -5; i <= 5; i++) {
    const c = bulbCols[Math.abs(i) % bulbCols.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 })
    );
    bulb.position.set(i * 0.96, 5.55, 3.92);
    group.add(bulb);
  }

  // Flanking decorated porch Christmas trees
  const treeL = createPineTree3D(true, 0.72);
  treeL.position.set(-6.4, 0, 3.8);
  group.add(treeL);
  const treeR = createPineTree3D(true, 0.72);
  treeR.position.set(6.4, 0, 3.8);
  group.add(treeR);

  // Warm welcoming porch point light
  const porchLight = new THREE.PointLight(0xffd27d, 18, 28, 1.4);
  porchLight.position.set(0, 3.4, 6.2);
  group.add(porchLight);

  return group;
}

export function createClockArch3D(
  halfSpan: number,
  textures: ProceduralTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b84b, roughness: 0.22, metalness: 0.9 });

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.6, 0.95), pillarMat);
    pillar.position.set(side * halfSpan, 3.8, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), goldMat);
    cap.position.set(side * halfSpan, 7.8, 0);
    group.add(cap);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1.4, 0.7, 0.72), goldMat);
  beam.position.set(0, 7.2, 0);
  beam.castShadow = true;
  group.add(beam);

  // Center giant clock emblem facing oncoming driver
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 0.28, 24),
    new THREE.MeshStandardMaterial({
      map: textures.clockDial,
      emissive: 0xffe4a0,
      emissiveIntensity: 0.32,
      roughness: 0.3,
    })
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 7.35, 0);
  group.add(dial);

  // Hanging lights across arch
  const bulbCols = [0xfde047, 0xef4444, 0x38bdf8, 0x4ade80];
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const c = bulbCols[Math.abs(i) % bulbCols.length];
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6 })
    );
    b.position.set((i / 4.5) * halfSpan, 6.65, 0);
    group.add(b);
  }

  return group;
}

export function createLanternPost3D(tintHex = 0xfde047): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.2, 8), postMat);
  post.position.y = 2.1;
  group.add(post);

  const lamp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 1),
    new THREE.MeshStandardMaterial({
      color: tintHex,
      emissive: tintHex,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  lamp.position.y = 4.45;
  group.add(lamp);
  return group;
}

export function createMountainPeak3D(height = 24, radius = 14): THREE.Group {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 7),
    new THREE.MeshStandardMaterial({ color: 0x334e6f, roughness: 0.92, flatShading: true })
  );
  rock.position.y = height / 2;
  group.add(rock);

  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.48, height * 0.48, 7),
    new THREE.MeshStandardMaterial({ color: 0xeaf2fc, roughness: 0.85, flatShading: true })
  );
  snowCap.position.y = height * 0.76;
  group.add(snowCap);
  return group;
}

export function createFrozenWaterfall3D(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  // Rocky cliff wall
  const cliff = new THREE.Mesh(
    new THREE.BoxGeometry(10, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0x2c4868, roughness: 0.9, flatShading: true })
  );
  cliff.position.set(4, 10, 0);
  group.add(cliff);

  // Shimmering cascading waterfall ribbon
  const fall = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 20),
    new THREE.MeshPhysicalMaterial({
      map: textures.waterfall,
      color: 0xbae6fd,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })
  );
  fall.rotation.y = -Math.PI / 2;
  fall.position.set(-1.1, 9.5, 0);
  group.add(fall);

  // Frosted pool at base
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 0.4, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.14, metalness: 0.1, clearcoat: 1.0 })
  );
  pool.position.set(-3.2, 0.12, 0);
  group.add(pool);

  return group;
}

export function createCottage3D(variant = 0): THREE.Group {
  const group = new THREE.Group();
  const wallColor = variant % 2 === 0 ? 0x7f1d1d : 0x1e3a5f;
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 3.6, 5.2),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 })
  );
  walls.position.y = 1.8;
  walls.castShadow = true;
  group.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.2, 2.8, 4),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.86 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.9;
  group.add(roof);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.2,
  });
  for (const side of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.2), winMat);
    win.position.set(side * 1.5, 1.9, 2.62);
    group.add(win);
  }
  return group;
}

export function createObstacle3D(kind: ObstacleItem['kind'], scale = 1): THREE.Group {
  const group = new THREE.Group();
  switch (kind) {
    case 'snowdrift': {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1.75, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
      );
      m.scale.set(1.2, 0.52, 0.95);
      m.position.y = 0.45;
      m.castShadow = true;
      group.add(m);
      break;
    }
    case 'iceCrystal': {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.22,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1.0,
      });
      for (const [ox, h, rz] of [
        [0, 3.0, 0.08],
        [-0.7, 2.1, 0.35],
        [0.65, 1.8, -0.32],
      ]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.65, h, 5), mat);
        sp.position.set(ox, h / 2 - 0.1, 0);
        sp.rotation.z = rz;
        sp.castShadow = true;
        group.add(sp);
      }
      break;
    }
    case 'rock': {
      const mat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, flatShading: true });
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), mat);
      r.scale.set(1.15, 0.85, 1.0);
      r.position.y = 0.9;
      r.castShadow = true;
      group.add(r);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
      );
      cap.position.y = 1.2;
      group.add(cap);
      break;
    }
    case 'snowman': {
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), snowMat);
      b1.position.y = 0.9;
      b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), snowMat);
      b2.position.y = 2.25;
      const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), snowMat);
      b3.position.y = 3.25;
      const scarf = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.14, 8, 14),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })
      );
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 2.82;
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.58, 8),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 })
      );
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 3.26, 0.62);
      const hat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.65, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      hat.position.y = 3.9;
      group.add(b1, b2, b3, scarf, nose, hat);
      break;
    }
    case 'rollingSnowball': {
      const ball = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.55, 1),
        new THREE.MeshStandardMaterial({ color: 0xeef4fc, roughness: 0.85 })
      );
      ball.position.y = 1.5;
      ball.castShadow = true;
      group.add(ball);
      break;
    }
    case 'log': {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.64, 3.8, 10),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
      );
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.55;
      log.castShadow = true;
      group.add(log);
      break;
    }
    case 'crate': {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 2.0, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 })
      );
      crate.position.y = 1.0;
      crate.castShadow = true;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.28, 0.25, 2.28),
        new THREE.MeshStandardMaterial({ color: 0xe8b84b, metalness: 0.85, roughness: 0.25 })
      );
      trim.position.y = 1.0;
      group.add(crate, trim);
      break;
    }
  }
  group.scale.setScalar(scale);
  return group;
}

export function createClockStar3D(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    metalness: 0.9,
    roughness: 0.16,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), mat);
  core.position.y = 2.0;
  group.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.1, 8, 24), mat);
  ring.position.y = 2.0;
  group.add(ring);
  return group;
}

export interface SnowSystem3D {
  points: THREE.Points;
  update: (dt: number, anchor: THREE.Vector3) => void;
}

export function createSnowSystem3D(
  count: number,
  texture: THREE.Texture,
  spread = 95,
  height = 46
): SnowSystem3D {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    speeds[i] = 4.2 + Math.random() * 6.5;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: texture,
    color: 0xf0f8ff,
    size: 0.95,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  let elapsed = 0;
  return {
    points,
    update(dt: number, anchor: THREE.Vector3) {
      elapsed += dt;
      const arr = geo.attributes.position.array as Float32Array;
      const half = spread / 2;
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        arr[ix + 1] -= speeds[i] * dt;
        arr[ix] += Math.sin(elapsed * 0.9 + phases[i]) * 1.4 * dt;

        // Wrap around moving camera anchor
        if (arr[ix + 1] < 0) arr[ix + 1] = height;
        if (arr[ix] < anchor.x - half) arr[ix] += spread;
        if (arr[ix] > anchor.x + half) arr[ix] -= spread;
        if (arr[ix + 2] < anchor.z - half) arr[ix + 2] += spread;
        if (arr[ix + 2] > anchor.z + half) arr[ix + 2] -= spread;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
