import * as THREE from 'three';

function finalizeCanvasTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  snowGround: THREE.CanvasTexture;
  snowRoad: THREE.CanvasTexture;
  iceRoad: THREE.CanvasTexture;
  bridgeWood: THREE.CanvasTexture;
  cobbleRoad: THREE.CanvasTexture;
  forestRoad: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  snowFlake: THREE.CanvasTexture;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  // 1. Snow Ground (soft sparkling drift variation)
  const sg = document.createElement('canvas');
  sg.width = sg.height = 256;
  const sgCtx = sg.getContext('2d')!;
  sgCtx.fillStyle = '#d5e4f5';
  sgCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 14 + (i % 24);
    const g = sgCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(176,204,234,0.32)');
    g.addColorStop(1, 'rgba(213,228,245,0)');
    sgCtx.fillStyle = g;
    sgCtx.beginPath();
    sgCtx.arc(x, y, r, 0, Math.PI * 2);
    sgCtx.fill();
  }
  const snowGround = finalizeCanvasTexture(sg, maxAniso, 24, 24);

  // 2. Snow Road (packed alpine tracks + subtle gold edge markers)
  const sr = document.createElement('canvas');
  sr.width = sr.height = 256;
  const srCtx = sr.getContext('2d')!;
  srCtx.fillStyle = '#ebf2fb';
  srCtx.fillRect(0, 0, 256, 256);
  // Subtle wheel track bands
  srCtx.fillStyle = 'rgba(155, 180, 212, 0.36)';
  srCtx.fillRect(46, 0, 34, 256);
  srCtx.fillRect(176, 0, 34, 256);
  // Center dashed line
  srCtx.fillStyle = 'rgba(232, 184, 75, 0.72)';
  srCtx.fillRect(123, 24, 10, 84);
  srCtx.fillRect(123, 152, 10, 84);
  // Subtle shoulders
  srCtx.fillStyle = 'rgba(148, 178, 214, 0.45)';
  srCtx.fillRect(0, 0, 14, 256);
  srCtx.fillRect(242, 0, 14, 256);
  const snowRoad = finalizeCanvasTexture(sr, maxAniso, 1, 1);

  // 3. Frozen Ice Road (glossy cyan-blue with fracture veins)
  const ir = document.createElement('canvas');
  ir.width = ir.height = 256;
  const irCtx = ir.getContext('2d')!;
  const ig = irCtx.createLinearGradient(0, 0, 256, 0);
  ig.addColorStop(0, '#5ec2ef');
  ig.addColorStop(0.5, '#b6e6fd');
  ig.addColorStop(1, '#5ec2ef');
  irCtx.fillStyle = ig;
  irCtx.fillRect(0, 0, 256, 256);
  irCtx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  irCtx.lineWidth = 2;
  irCtx.beginPath();
  irCtx.moveTo(20, 40);
  irCtx.lineTo(86, 108);
  irCtx.lineTo(62, 175);
  irCtx.moveTo(190, 24);
  irCtx.lineTo(148, 96);
  irCtx.lineTo(222, 188);
  irCtx.stroke();
  irCtx.fillStyle = 'rgba(254, 249, 195, 0.65)';
  irCtx.fillRect(124, 28, 8, 72);
  irCtx.fillRect(124, 156, 8, 72);
  const iceRoad = finalizeCanvasTexture(ir, maxAniso, 1, 1);

  // 4. Timber Wooden Bridge Planks with snow dusting
  const br = document.createElement('canvas');
  br.width = br.height = 256;
  const brCtx = br.getContext('2d')!;
  brCtx.fillStyle = '#6f4222';
  brCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    brCtx.fillStyle = (y / 32) % 2 === 0 ? '#8a552f' : '#794827';
    brCtx.fillRect(0, y + 2, 256, 28);
    // Subtle wood grain
    brCtx.fillStyle = 'rgba(54, 30, 14, 0.25)';
    brCtx.fillRect(0, y + 12, 256, 2);
    // Snow dusting on edges
    brCtx.fillStyle = 'rgba(241, 245, 249, 0.36)';
    brCtx.fillRect(0, y + 2, 34, 24);
    brCtx.fillRect(222, y + 2, 34, 24);
  }
  brCtx.fillStyle = 'rgba(254, 240, 138, 0.6)';
  brCtx.fillRect(124, 24, 8, 78);
  brCtx.fillRect(124, 150, 8, 78);
  const bridgeWood = finalizeCanvasTexture(br, maxAniso, 1, 1);

  // 5. Cobblestone Village Road
  const cr = document.createElement('canvas');
  cr.width = cr.height = 256;
  const crCtx = cr.getContext('2d')!;
  crCtx.fillStyle = '#64748b';
  crCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col++) {
      crCtx.fillStyle = (row + col) % 3 === 0 ? '#8b9cb2' : '#7c8ea4';
      crCtx.fillRect(col * 32 + offset + 2, row * 32 + 2, 28, 28);
    }
  }
  // Snow drifts along curb
  crCtx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  crCtx.fillRect(0, 0, 22, 256);
  crCtx.fillRect(234, 0, 22, 256);
  crCtx.fillStyle = 'rgba(253, 224, 71, 0.7)';
  crCtx.fillRect(123, 24, 10, 76);
  crCtx.fillRect(123, 152, 10, 76);
  const cobbleRoad = finalizeCanvasTexture(cr, maxAniso, 1, 1);

  // 6. Forest Pinewood Trail
  const fr = document.createElement('canvas');
  fr.width = fr.height = 256;
  const frCtx = fr.getContext('2d')!;
  frCtx.fillStyle = '#cde0d6';
  frCtx.fillRect(0, 0, 256, 256);
  frCtx.fillStyle = 'rgba(72, 114, 96, 0.28)';
  frCtx.fillRect(0, 0, 24, 256);
  frCtx.fillRect(232, 0, 24, 256);
  frCtx.fillStyle = 'rgba(130, 166, 148, 0.34)';
  frCtx.fillRect(46, 0, 32, 256);
  frCtx.fillRect(178, 0, 32, 256);
  frCtx.fillStyle = 'rgba(232, 184, 75, 0.65)';
  frCtx.fillRect(124, 28, 8, 76);
  frCtx.fillRect(124, 156, 8, 76);
  const forestRoad = finalizeCanvasTexture(fr, maxAniso, 1, 1);

  // 7. Antique Royal Clock Dial Texture
  const cd = document.createElement('canvas');
  cd.width = cd.height = 256;
  const cdCtx = cd.getContext('2d')!;
  cdCtx.fillStyle = '#fff9e6';
  cdCtx.beginPath();
  cdCtx.arc(128, 128, 122, 0, Math.PI * 2);
  cdCtx.fill();
  cdCtx.strokeStyle = '#92400e';
  cdCtx.lineWidth = 10;
  cdCtx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cdCtx.strokeStyle = '#7f1d1d';
    cdCtx.lineWidth = i % 3 === 0 ? 8 : 4;
    cdCtx.beginPath();
    cdCtx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
    cdCtx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    cdCtx.stroke();
  }
  cdCtx.strokeStyle = '#1e293b';
  cdCtx.lineWidth = 10;
  cdCtx.lineCap = 'round';
  cdCtx.beginPath();
  cdCtx.moveTo(128, 128);
  cdCtx.lineTo(128, 66);
  cdCtx.stroke();
  cdCtx.strokeStyle = '#b91c34';
  cdCtx.lineWidth = 7;
  cdCtx.beginPath();
  cdCtx.moveTo(128, 128);
  cdCtx.lineTo(182, 108);
  cdCtx.stroke();
  cdCtx.fillStyle = '#e8b84b';
  cdCtx.beginPath();
  cdCtx.arc(128, 128, 11, 0, Math.PI * 2);
  cdCtx.fill();
  const clockDial = finalizeCanvasTexture(cd, maxAniso, 1, 1);

  // 8. Animated Waterfall Texture
  const wf = document.createElement('canvas');
  wf.width = wf.height = 256;
  const wfCtx = wf.getContext('2d')!;
  const wfg = wfCtx.createLinearGradient(0, 0, 256, 0);
  wfg.addColorStop(0, '#0369a1');
  wfg.addColorStop(0.5, '#38bdf8');
  wfg.addColorStop(1, '#0284c7');
  wfCtx.fillStyle = wfg;
  wfCtx.fillRect(0, 0, 256, 256);
  wfCtx.fillStyle = 'rgba(240, 249, 255, 0.58)';
  for (let i = 0; i < 16; i++) {
    wfCtx.fillRect(((i * 37) % 240), ((i * 59) % 210), 8 + (i % 10), 68);
  }
  const waterfall = finalizeCanvasTexture(wf, maxAniso, 1, 2);

  // 9. Soft radial contact shadow decal
  const cs = document.createElement('canvas');
  cs.width = cs.height = 128;
  const csCtx = cs.getContext('2d')!;
  const csg = csCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  csg.addColorStop(0, 'rgba(6, 15, 30, 0.62)');
  csg.addColorStop(0.6, 'rgba(6, 15, 30, 0.25)');
  csg.addColorStop(1, 'rgba(6, 15, 30, 0)');
  csCtx.fillStyle = csg;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeCanvasTexture(cs, 1, 1, 1);

  // 10. Crisp snowflake sprite
  const sf = document.createElement('canvas');
  sf.width = sf.height = 64;
  const sfCtx = sf.getContext('2d')!;
  const sfg = sfCtx.createRadialGradient(32, 32, 2, 32, 32, 28);
  sfg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sfg.addColorStop(0.45, 'rgba(224, 242, 254, 0.85)');
  sfg.addColorStop(1, 'rgba(224, 242, 254, 0)');
  sfCtx.fillStyle = sfg;
  sfCtx.fillRect(0, 0, 64, 64);
  const snowFlake = finalizeCanvasTexture(sf, 1, 1, 1);

  return {
    snowGround,
    snowRoad,
    iceRoad,
    bridgeWood,
    cobbleRoad,
    forestRoad,
    clockDial,
    waterfall,
    contactShadow,
    snowFlake,
  };
}
