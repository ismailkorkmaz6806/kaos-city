import * as THREE from 'three';

/**
 * GTA 6 / Vice Leonida 3D Open World Builder
 * Generates a vibrant Miami/Vice City inspired map:
 * - Grid of wide roads with Ocean Drive boulevard
 * - Pastel Art Deco beachfront hotels with neon strips
 * - Downtown skyscrapers with glowing window textures
 * - Vice Beach (sand, ocean waves, palm trees, umbrellas, lifeguard towers)
 * - Stunt ramps for GTA-style jumps
 * - Streetlights & collision boxes
 */

export const WORLD_CONFIG = {
  blockSize: 90,
  roadWidth: 22,
  gridHalf: 3, // roads from -3 to +3 => 7x7 road grid
  beachStartX: 300,
  oceanStartX: 365,
  mapMinX: -340,
  mapMaxX: 430,
  mapMinZ: -340,
  mapMaxZ: 340,
};

function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Realistic dark weathered asphalt base
  ctx.fillStyle = '#23262e';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle darker tire-wear tracks in the 4 lanes
  const tracks = [68, 128, 178, 224, 288, 334, 384, 444];
  for (const tx of tracks) {
    const g = ctx.createLinearGradient(tx - 16, 0, tx + 16, 0);
    g.addColorStop(0, 'rgba(12,14,18,0)');
    g.addColorStop(0.5, 'rgba(12,14,18,0.28)');
    g.addColorStop(1, 'rgba(12,14,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(tx - 16, 0, 32, 512);
  }

  // Fine asphalt mineral aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 24 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle asphalt tar seams / weathering
  ctx.strokeStyle = 'rgba(14,15,20,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const sy = Math.floor(Math.random() * 512);
    ctx.beginPath();
    ctx.moveTo(20, sy);
    ctx.lineTo(492, sy + (Math.random() - 0.5) * 14);
    ctx.stroke();
  }

  // Gutter concrete strips along curbs
  ctx.fillStyle = '#3d414a';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  // Crisp white shoulder lines
  ctx.fillStyle = 'rgba(242,245,250,0.82)';
  ctx.fillRect(22, 0, 7, 512);
  ctx.fillRect(483, 0, 7, 512);

  // Double yellow centerlines
  ctx.fillStyle = '#f2be35';
  ctx.fillRect(247, 0, 6, 512);
  ctx.fillRect(259, 0, 6, 512);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(238,242,248,0.72)';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(134, y, 5, 48);
    ctx.fillRect(373, y, 5, 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createIntersectionTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#22252d';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const v = 24 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // Realistic zebra crosswalks on all 4 approaches
  ctx.fillStyle = 'rgba(235,238,244,0.78)';
  for (let i = 22; i < 234; i += 20) {
    ctx.fillRect(i, 6, 11, 24);
    ctx.fillRect(i, 226, 11, 24);
    ctx.fillRect(6, i, 24, 11);
    ctx.fillRect(226, i, 24, 11);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSidewalkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7e818a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 105 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Concrete sidewalk paving tile joints
  ctx.strokeStyle = 'rgba(48,50,58,0.55)';
  ctx.lineWidth = 2;
  for (let p = 0; p < 256; p += 64) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createHouseTexture(wallHex, trimHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Warm stucco exterior wall
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  // Stone plinth foundation + mid-floor molding
  ctx.fillStyle = 'rgba(40,36,34,0.32)';
  ctx.fillRect(0, 232, 256, 24);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 124, 256, 8);
  ctx.fillRect(0, 0, 256, 10);

  // Upper floor framed windows with warm interior light & curtains
  for (const wx of [26, 102, 178]) {
    ctx.fillStyle = trimHex;
    ctx.fillRect(wx - 4, 34, 56, 66);
    const lit = Math.random() > 0.3;
    ctx.fillStyle = lit ? '#ffdfa0' : '#263348';
    ctx.fillRect(wx, 38, 48, 58);
    // Window mullions + sill
    ctx.fillStyle = trimHex;
    ctx.fillRect(wx + 22, 38, 4, 58);
    ctx.fillRect(wx, 66, 48, 4);
    ctx.fillRect(wx - 7, 98, 62, 6);
  }

  // Ground floor: garage door on left + entrance doorway + living-room window on right
  ctx.fillStyle = '#d8d4cc';
  ctx.fillRect(20, 152, 86, 88);
  ctx.strokeStyle = 'rgba(60,60,65,0.45)';
  ctx.lineWidth = 2;
  for (let gy = 170; gy < 236; gy += 18) {
    ctx.beginPath(); ctx.moveTo(20, gy); ctx.lineTo(106, gy); ctx.stroke();
  }
  // Entry door
  ctx.fillStyle = '#4a3228';
  ctx.fillRect(126, 162, 36, 78);
  ctx.fillStyle = '#ffd996';
  ctx.fillRect(134, 172, 20, 24);
  // Living-room window
  ctx.fillStyle = trimHex;
  ctx.fillRect(178, 154, 58, 56);
  ctx.fillStyle = '#ffe4a8';
  ctx.fillRect(182, 158, 50, 48);
  ctx.fillStyle = trimHex;
  ctx.fillRect(205, 158, 4, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingTexture(baseColor, accentColor, isGlassTower = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle concrete/stucco surface variation
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
  }

  // Architectural columns & floor ledges
  ctx.fillStyle = isGlassTower ? 'rgba(18,24,36,0.55)' : 'rgba(0,0,0,0.14)';
  for (let x = 0; x < 256; x += 42) {
    ctx.fillRect(x, 0, 5, 512);
  }

  const cols = isGlassTower ? 6 : 5;
  const rows = isGlassTower ? 18 : 12;
  const padX = isGlassTower ? 6 : 12;
  const padY = isGlassTower ? 8 : 14;
  const winW = (256 - padX * (cols + 1)) / cols;
  const winH = (512 - padY * (rows + 1)) / rows;

  for (let r = 0; r < rows; r++) {
    // Horizontal floor slab band
    const rowY = padY + r * (winH + padY);
    if (!isGlassTower) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, rowY + winH + 2, 256, 3);
    }
    for (let c = 0; c < cols; c++) {
      const x = padX + c * (winW + padX);
      const lit = Math.random() > 0.42;
      if (lit) {
        const warm = Math.random() > 0.28;
        ctx.fillStyle = warm ? '#ffe09e' : accentColor;
      } else {
        ctx.fillStyle = isGlassTower ? '#1a2840' : '#242c3d';
      }
      ctx.fillRect(x, rowY, winW, winH);
      // Window frame reflection highlight
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, rowY, winW, 2);
      if (!isGlassTower) {
        // Balcony railing bar
        ctx.fillStyle = 'rgba(30,34,42,0.45)';
        ctx.fillRect(x - 2, rowY + winH - 5, winW + 4, 3);
      }
    }
  }

  // Ground-floor storefront / lobby
  ctx.fillStyle = '#181c26';
  ctx.fillRect(0, 474, 256, 38);
  ctx.fillStyle = 'rgba(255,220,155,0.65)';
  ctx.fillRect(18, 482, 220, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSkyDome(mode = 'sunset') {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, H);

  if (mode === 'sunset') {
    // Deep Synthwave / Outrun starry indigo -> purple -> hot magenta -> golden horizon
    grad.addColorStop(0.0, '#04020e');
    grad.addColorStop(0.20, '#100626');
    grad.addColorStop(0.36, '#2a0d4e');
    grad.addColorStop(0.46, '#8b1b6d');
    grad.addColorStop(0.515, '#ff3595');
    grad.addColorStop(0.555, '#ff9852');
    grad.addColorStop(0.62, '#240f36');
    grad.addColorStop(1.0, '#080512');
  } else if (mode === 'night') {
    grad.addColorStop(0.0, '#020209');
    grad.addColorStop(0.30, '#08051a');
    grad.addColorStop(0.48, '#1a0c38');
    grad.addColorStop(0.54, '#3d135e');
    grad.addColorStop(0.65, '#0b0718');
    grad.addColorStop(1.0, '#04030a');
  } else {
    grad.addColorStop(0.0, '#0b5cc2');
    grad.addColorStop(0.35, '#3aa6ff');
    grad.addColorStop(0.52, '#9ce4ff');
    grad.addColorStop(0.58, '#dff8ff');
    grad.addColorStop(1.0, '#6b9ab8');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (mode !== 'day') {
    // Glowing synthwave nebula wisps (electric blue & vibrant magenta clouds!)
    const nebulae = [
      { x: 160, y: 155, r: 150, col: 'rgba(62, 48, 255, 0.28)' },
      { x: 340, y: 190, r: 140, col: 'rgba(255, 42, 168, 0.24)' },
      { x: 580, y: 165, r: 165, col: 'rgba(130, 44, 255, 0.26)' },
      { x: 820, y: 185, r: 155, col: 'rgba(40, 120, 255, 0.28)' },
      { x: 940, y: 215, r: 120, col: 'rgba(255, 58, 165, 0.24)' },
    ];
    for (const n of nebulae) {
      const ng = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      ng.addColorStop(0, n.col);
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }

    // Crisp starfield across upper sky hemisphere
    let stSeed = 9001;
    const srand = () => {
      stSeed = (stSeed * 16807) % 2147483647;
      return (stSeed - 1) / 2147483646;
    };
    const starColors = ['#ffffff', '#cceeff', '#ffd4f0', '#9ee8ff', '#fff0c8'];
    for (let i = 0; i < 620; i++) {
      const sx = srand() * W;
      const sy = srand() * (H * 0.48);
      const sr = srand() > 0.88 ? 1.8 : (srand() > 0.55 ? 1.2 : 0.8);
      ctx.fillStyle = starColors[Math.floor(srand() * starColors.length)];
      ctx.globalAlpha = 0.45 + srand() * 0.55;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Distant 360-degree synthwave mountain silhouette ridge right along the horizon!
    const horizY = H * 0.525;
    ctx.beginPath();
    ctx.moveTo(0, horizY + 26);
    for (let x = 0; x <= W; x += 12) {
      const t = (x / W) * Math.PI * 2;
      const ridge =
        Math.abs(Math.sin(t * 5.0 + 0.4)) * 22 +
        Math.abs(Math.sin(t * 13.0 + 1.7)) * 11 +
        Math.abs(Math.cos(t * 23.0)) * 5;
      ctx.lineTo(x, horizY - ridge + 6);
    }
    ctx.lineTo(W, horizY + 26);
    ctx.closePath();
    ctx.fillStyle = mode === 'sunset' ? '#140826' : '#080514';
    ctx.fill();
    ctx.strokeStyle = mode === 'sunset' ? 'rgba(255, 78, 178, 0.58)' : 'rgba(90, 210, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSynthwaveSunTexture() {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  const r = S * 0.36;

  // Soft outer sunset aura glow
  const halo = ctx.createRadialGradient(cx, cy, r * 0.75, cx, cy, S * 0.5);
  halo.addColorStop(0, 'rgba(255, 160, 70, 0.55)');
  halo.addColorStop(0.5, 'rgba(255, 46, 154, 0.25)');
  halo.addColorStop(1, 'rgba(255, 46, 154, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, S, S);

  // Main clipped sun circle with iconic Outrun vertical gradient
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const sg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sg.addColorStop(0.0, '#fff7a8');
  sg.addColorStop(0.28, '#ffcf54');
  sg.addColorStop(0.54, '#ff6d4a');
  sg.addColorStop(0.76, '#ff2a94');
  sg.addColorStop(1.0, '#7c1cff');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Classic Outrun horizontal scanline slices across lower half of the sun!
  ctx.globalCompositeOperation = 'destination-out';
  const stripes = [
    { y: 0.08, h: 0.022 },
    { y: 0.20, h: 0.030 },
    { y: 0.33, h: 0.038 },
    { y: 0.47, h: 0.048 },
    { y: 0.62, h: 0.058 },
    { y: 0.78, h: 0.072 },
  ];
  for (const st of stripes) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - r - 2, cy + st.y * r, r * 2 + 4, st.h * r);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Dry golden sand on West (x=0) -> darker wet shoreline sand on East (x=512)!
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, '#dfc092');
  grad.addColorStop(0.55, '#d8b482');
  grad.addColorStop(0.80, '#b58d5e');
  grad.addColorStop(0.92, '#7d5f40');
  grad.addColorStop(1.0, '#5a4430');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Wind-rippled sand dunes & fine mineral sand grain
  for (let y = 0; y < 512; y += 14) {
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < 420; x += 24) {
      const wy = y + Math.sin(x * 0.035 + y * 0.08) * 4;
      if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,244,222,0.16)' : 'rgba(95,68,38,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = 4;
  return tex;
}

function createOceanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich tropical turquoise shallows -> deep Atlantic cobalt/indigo ocean
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, '#1da4b8');
  grad.addColorStop(0.18, '#0f7396');
  grad.addColorStop(0.55, '#0b4570');
  grad.addColorStop(1.0, '#092246');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Layered rolling ocean wave crests & sunset shimmer highlights
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 18 + Math.random() * 44;
    const warm = Math.random() > 0.65;
    ctx.fillStyle = warm ? 'rgba(255, 168, 210, 0.16)' : 'rgba(140, 235, 255, 0.18)';
    ctx.fillRect(x, y, 3, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 10);
  tex.anisotropy = 4;
  return tex;
}

function createPalmTrunkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6e523a';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#4c3624';
    ctx.fillRect(0, y, 128, 4);
    ctx.fillStyle = '#86664b';
    ctx.fillRect(0, y + 4, 128, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPalmFrondTexture() {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Central palm stem (rachis)
  ctx.strokeStyle = '#3f6e28';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2, H);
  ctx.lineTo(W / 2, 8);
  ctx.stroke();

  // Realistic serrated tropical palm leaflets radiating from central stem
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const y = H - 14 - t * (H - 26);
    const span = Math.sin(t * Math.PI * 0.92 + 0.12) * (W * 0.46);
    const droop = 10 + t * 8;
    const gVal = Math.floor(96 + t * 48);
    ctx.fillStyle = `rgb(30, ${gVal}, 36)`;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(W / 2, y);
      ctx.quadraticCurveTo(W / 2 + side * span * 0.55, y - 6, W / 2 + side * span, y - droop);
      ctx.quadraticCurveTo(W / 2 + side * span * 0.55, y + 2, W / 2, y + 5);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene) {
  const colliders = []; // { minX, maxX, minZ, maxZ, type }
  const ramps = [];     // { x, z, width, length, height, dirX, dirZ, angle }
  const mapBuildings = []; // for minimap rendering
  const neonMaterials = [];
  const lampLights = [];
  const palmTrees = [];

  const { blockSize, roadWidth, gridHalf, beachStartX, oceanStartX } = WORLD_CONFIG;
  const step = blockSize; // center-to-center road distance

  // Sky dome
  const skyGeo = new THREE.SphereGeometry(950, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyDome('sunset'),
    side: THREE.BackSide,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Iconic Outrun Striped Synthwave Sun over the ocean!
  const sunGeo = new THREE.PlaneGeometry(290, 290);
  const sunMat = new THREE.MeshBasicMaterial({
    map: createSynthwaveSunTexture(),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sunDisc = new THREE.Mesh(sunGeo, sunMat);
  sunDisc.position.set(620, 125, -180);
  sunDisc.lookAt(0, 35, 0);
  scene.add(sunDisc);

  // Base city ground (sidewalk concrete)
  const cityGroundGeo = new THREE.PlaneGeometry(760, 820);
  const cityGroundMat = new THREE.MeshStandardMaterial({
    color: 0x3b3a47,
    roughness: 0.9,
  });
  const cityGround = new THREE.Mesh(cityGroundGeo, cityGroundMat);
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(-70, -0.05, 0);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // Wooden Beach Boardwalk between Ocean Drive & Sandy Beach
  const boardwalkMat = new THREE.MeshStandardMaterial({ color: 0x7b5c42, roughness: 0.88 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 620), boardwalkMat);
  boardwalk.position.set(beachStartX - 3.5, 0.08, 0);
  boardwalk.receiveShadow = true;
  scene.add(boardwalk);

  // Realistic Textured Sandy Beach with Wet Shoreline Edge
  const beachGeo = new THREE.PlaneGeometry(92, 820);
  const beachMat = new THREE.MeshStandardMaterial({
    map: createSandTexture(),
    roughness: 0.92,
  });
  const beach = new THREE.Mesh(beachGeo, beachMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(beachStartX + 36, -0.02, 0);
  beach.receiveShadow = true;
  scene.add(beach);

  // Animated White Shoreline Surf Foam Strip
  const foamGeo = new THREE.PlaneGeometry(6.5, 820);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe6f9ff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shoreFoam = new THREE.Mesh(foamGeo, foamMat);
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(oceanStartX + 1.5, 0.03, 0);
  scene.add(shoreFoam);

  // Realistic Animated Tropical Ocean Water
  const oceanTex = createOceanTexture();
  const oceanGeo = new THREE.PlaneGeometry(720, 1200, 16, 16);
  const oceanMat = new THREE.MeshStandardMaterial({
    map: oceanTex,
    roughness: 0.18,
    metalness: 0.42,
    emissive: 0x062540,
    emissiveIntensity: 0.45,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(oceanStartX + 356, -0.22, 0);
  scene.add(ocean);

  // Road network
  const roadTex = createRoadTexture();
  const roadCoords = [];
  for (let i = -gridHalf; i <= gridHalf; i++) {
    roadCoords.push(i * step);
  }
  const roadSpan = (gridHalf * 2) * step + roadWidth;

  // North-South roads (along Z)
  for (const rx of roadCoords) {
    const texNS = roadTex.clone();
    texNS.needsUpdate = true;
    texNS.repeat.set(1, roadSpan / 28);
    const mat = new THREE.MeshStandardMaterial({ map: texNS, roughness: 0.8 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadSpan), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(rx, 0.02, 0);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // East-West roads (along X)
  for (const rz of roadCoords) {
    const texEW = roadTex.clone();
    texEW.needsUpdate = true;
    texEW.repeat.set(1, roadSpan / 28);
    const mat = new THREE.MeshStandardMaterial({ map: texEW, roughness: 0.8 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadSpan), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(0, 0.03, rz);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Intersection zebra-crosswalk squares (shared material!)
  const interMat = new THREE.MeshStandardMaterial({ map: createIntersectionTexture(), roughness: 0.78 });
  const interGeo = new THREE.PlaneGeometry(roadWidth + 0.5, roadWidth + 0.5);
  for (const rx of roadCoords) {
    for (const rz of roadCoords) {
      const sq = new THREE.Mesh(interGeo, interMat);
      sq.rotation.x = -Math.PI / 2;
      sq.position.set(rx, 0.04, rz);
      sq.receiveShadow = true;
      scene.add(sq);
    }
  }

  // Shared sidewalk curb & roof materials (low draw-call overhead, high visual realism!)
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: createSidewalkTexture(), roughness: 0.88 });
  const roofTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xa44a32, roughness: 0.82 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x383e4a, roughness: 0.78 });
  const roofFlatMat = new THREE.MeshStandardMaterial({ color: 0x4b4f5a, roughness: 0.85 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x222633, roughness: 0.7 });

  // Realistic Miami / Vice City architectural palettes
  const hotelColors = ['#f0d6c8', '#d7e8ee', '#f2dec2', '#e8d5e8', '#f5e9d6', '#e4cfc6'];
  const downtownColors = ['#263244', '#2e3a4d', '#223142', '#313748', '#27384a'];
  const housePalettes = [
    ['#efe1cc', '#ffffff'],
    ['#e8c7b0', '#f7f3ec'],
    ['#d6e2e8', '#ffffff'],
    ['#f0d8c0', '#eae2d6'],
    ['#dce4d5', '#f8f6f0'],
  ];
  const neonPalette = [0xff2ea6, 0x00f0ff, 0xffb830, 0xb84dff, 0x32ff9e];

  // Deterministic pseudo-random helper so city looks cohesive every run
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Pre-build shared building & house materials (reused across the entire city for 60 FPS!)
  const hotelMaterials = hotelColors.map((c, idx) => new THREE.MeshStandardMaterial({
    map: createBuildingTexture(c, idx % 2 === 0 ? '#78f0ff' : '#ff99cc', false),
    roughness: 0.72,
    metalness: 0.08,
  }));
  const downtownMaterials = downtownColors.map((c, idx) => new THREE.MeshStandardMaterial({
    map: createBuildingTexture(c, idx % 2 === 0 ? '#85e8ff' : '#ffd58a', true),
    roughness: 0.34,
    metalness: 0.52,
  }));
  const houseMaterials = housePalettes.map(([w, t]) => new THREE.MeshStandardMaterial({
    map: createHouseTexture(w, t),
    roughness: 0.82,
    metalness: 0.04,
  }));
  const neonMatsShared = neonPalette.map((nc) => {
    const m = new THREE.MeshStandardMaterial({ color: nc, emissive: nc, emissiveIntensity: 2.0, roughness: 0.2 });
    neonMaterials.push(m);
    return m;
  });

  // Populate city blocks between roads with raised curbs, houses, Art Deco hotels, and skyscrapers
  const curbSize = step - roadWidth - 1.4;
  const curbGeo = new THREE.BoxGeometry(curbSize, 0.22, curbSize);
  const hipRoofGeo = new THREE.ConeGeometry(0.72, 1.0, 4);
  hipRoofGeo.rotateY(Math.PI / 4);

  for (let gx = -gridHalf; gx < gridHalf; gx++) {
    for (let gz = -gridHalf; gz < gridHalf; gz++) {
      const centerX = (gx + 0.5) * step;
      const centerZ = (gz + 0.5) * step;
      const usable = step - roadWidth - 10; // sidewalk margin

      // Raised concrete sidewalk slab with curb around every city block
      const curb = new THREE.Mesh(curbGeo, sidewalkMat);
      curb.position.set(centerX, 0.11, centerZ);
      curb.receiveShadow = true;
      scene.add(curb);

      // Leave one central plaza block open as a Palm Park / Stunt Arena!
      if (gx === 0 && gz === 0) {
        const parkGeo = new THREE.PlaneGeometry(usable + 2, usable + 2);
        const parkMat = new THREE.MeshStandardMaterial({ color: 0x2c6e49, roughness: 0.95 });
        const park = new THREE.Mesh(parkGeo, parkMat);
        park.rotation.x = -Math.PI / 2;
        park.position.set(centerX, 0.24, centerZ);
        scene.add(park);

        for (const ox of [-22, 22]) {
          for (const oz of [-22, 22]) {
            const palm = createPalmTree(centerX + ox, centerZ + oz);
            scene.add(palm);
            palmTrees.push(palm);
          }
        }
        continue;
      }

      const isOceanDrive = gx === gridHalf - 1;
      const isDowntown = gx <= -1 && gz >= -1 && gz <= 1;
      const isResidential = !isOceanDrive && !isDowntown && (gx >= 1 || Math.abs(gz) >= 2);

      const subCount = 2;
      const subSize = usable / subCount - 3;

      for (let sx = 0; sx < subCount; sx++) {
        for (let sz = 0; sz < subCount; sz++) {
          const bx = centerX + (sx - 0.5) * (usable / subCount);
          const bz = centerZ + (sz - 0.5) * (usable / subCount);
          const w = subSize * (0.76 + rand() * 0.20);
          const d = subSize * (0.76 + rand() * 0.20);

          let h;
          let bMat;
          if (isResidential) {
            // Realistic 2-story Miami villas / houses with pitched terracotta/slate roofs!
            h = 7.5 + rand() * 4.5;
            bMat = houseMaterials[Math.floor(rand() * houseMaterials.length)];
          } else if (isOceanDrive) {
            // Iconic Art Deco beachfront hotels
            h = 16 + rand() * 22;
            bMat = hotelMaterials[Math.floor(rand() * hotelMaterials.length)];
          } else if (isDowntown) {
            // Tall reflective glass skyscrapers
            h = 44 + rand() * 64;
            bMat = downtownMaterials[Math.floor(rand() * downtownMaterials.length)];
          } else {
            // Mixed midtown apartments & commercial buildings
            h = 16 + rand() * 28;
            bMat = rand() > 0.45
              ? hotelMaterials[Math.floor(rand() * hotelMaterials.length)]
              : downtownMaterials[Math.floor(rand() * downtownMaterials.length)];
          }

          const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
          building.position.set(bx, h / 2 + 0.2, bz);
          building.castShadow = isOceanDrive || isResidential;
          building.receiveShadow = true;
          scene.add(building);

          if (isResidential) {
            // Pitched 3D hip roof (terracotta or slate)
            const roofH = 3.2 + rand() * 1.4;
            const roof = new THREE.Mesh(hipRoofGeo, rand() > 0.4 ? roofTerracottaMat : roofSlateMat);
            roof.scale.set(w * 1.08, roofH, d * 1.08);
            roof.position.set(bx, h + 0.2 + roofH / 2, bz);
            scene.add(roof);
          } else {
            // Stepped rooftop parapet / penthouse crown for architectural depth
            const crownH = isDowntown ? (4.5 + rand() * 5.0) : (1.6 + rand() * 1.4);
            const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, crownH, d * 0.72), roofFlatMat);
            crown.position.set(bx, h + 0.2 + crownH / 2, bz);
            scene.add(crown);

            // Ground-floor entrance canopy on Ocean Drive hotels
            if (isOceanDrive) {
              const awning = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, d * 0.55), awningMat);
              awning.position.set(bx + w / 2 + 0.8, 3.8, bz);
              scene.add(awning);
            }

            // Neon roof trim on Ocean Drive & selected skyscrapers (shared materials!)
            if (isOceanDrive || rand() > 0.5) {
              const neonMat = neonMatsShared[Math.floor(rand() * neonMatsShared.length)];
              const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), neonMat);
              trim.position.set(bx, h - 0.5, bz);
              scene.add(trim);
            }
          }

          colliders.push({
            minX: bx - w / 2,
            maxX: bx + w / 2,
            minZ: bz - d / 2,
            maxZ: bz + d / 2,
            type: 'building',
          });

          mapBuildings.push({
            x: bx,
            z: bz,
            w,
            d,
            isOceanDrive,
            isDowntown,
          });
        }
      }
    }
  }

  // Palm trees lining Ocean Drive & the Beach!
  for (let z = -280; z <= 280; z += 26) {
    // East edge of Ocean Drive road (x = gridHalf * step = 270)
    const palm1 = createPalmTree(286, z);
    scene.add(palm1);
    palmTrees.push(palm1);

    // Along the sandy beach
    if (Math.abs(z % 52) < 26) {
      const palm2 = createPalmTree(314 + (rand() - 0.5) * 16, z + 8);
      scene.add(palm2);
      palmTrees.push(palm2);
    }
  }

  // Beach umbrellas & lifeguard towers
  const umbrellaColors = [0xff4791, 0x00e5ff, 0xffd166, 0x9b5de5];
  for (let z = -240; z <= 240; z += 45) {
    const umb = createBeachUmbrella(
      332 + (rand() - 0.5) * 14,
      z,
      umbrellaColors[Math.floor(rand() * umbrellaColors.length)]
    );
    scene.add(umb);
  }

  // Street lamps along major boulevards
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a2d3a, metalness: 0.6, roughness: 0.4 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd89b,
    emissive: 0xffb85c,
    emissiveIntensity: 2.0,
  });
  neonMaterials.push(lampBulbMat);

  for (const rx of [-180, 0, 270]) {
    for (let z = -250; z <= 250; z += 60) {
      const side = rx === 270 ? 13 : 13;
      const group = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 8.5, 6), lampPoleMat);
      pole.position.y = 4.25;
      group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.2), lampPoleMat);
      arm.position.set(-1.1, 8.3, 0);
      group.add(arm);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), lampBulbMat);
      bulb.position.set(-2.2, 8.1, 0);
      group.add(bulb);

      group.position.set(rx + side, 0, z);
      scene.add(group);
      lampLights.push(bulb);
    }
  }

  // GTA-style Stunt Ramps!
  const rampSpecs = [
    { x: 270, z: -45, dirX: 0, dirZ: -1, width: 10, length: 18, height: 4.5 },  // Ocean Drive Northbound
    { x: 0, z: 45, dirX: 0, dirZ: 1, width: 10, length: 18, height: 4.2 },      // Central Boulevard
    { x: 45, z: 0, dirX: 1, dirZ: 0, width: 10, length: 18, height: 4.5 },      // Toward Ocean Drive
    { x: -90, z: -135, dirX: 0, dirZ: 1, width: 10, length: 18, height: 4.8 },  // Downtown jump
  ];

  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xffbe3b,
    roughness: 0.45,
    metalness: 0.2,
  });
  const rampStripeMat = new THREE.MeshStandardMaterial({
    color: 0xff2ea6,
    emissive: 0xff2ea6,
    emissiveIntensity: 1.4,
  });
  neonMaterials.push(rampStripeMat);

  for (const r of rampSpecs) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(r.length, 0);
    shape.lineTo(r.length, r.height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: r.width, bevelEnabled: false });
    geo.translate(-r.length / 2, 0, -r.width / 2);

    const mesh = new THREE.Mesh(geo, rampMat);
    const angle = Math.atan2(-r.dirZ, r.dirX);
    mesh.rotation.y = angle;
    mesh.position.set(r.x, 0.03, r.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Neon edge strips so ramps are easy to spot
    const stripGeo = new THREE.BoxGeometry(r.length, 0.3, 0.35);
    const strip = new THREE.Mesh(stripGeo, rampStripeMat);
    strip.position.set(0, r.height * 0.52, r.width / 2 + 0.1);
    strip.rotation.z = Math.atan2(r.height, r.length);
    mesh.add(strip);

    const strip2 = strip.clone();
    strip2.position.z = -r.width / 2 - 0.1;
    mesh.add(strip2);

    ramps.push({ ...r, angle });
  }

  // Lighting setup (dynamic by Time of Day)
  const hemiLight = new THREE.HemisphereLight(0xff99cc, 0x26173d, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffb578, 1.8);
  dirLight.position.set(220, 140, -100);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.bias = -0.00045;
  dirLight.shadow.normalBias = 0.025;
  dirLight.shadow.radius = 3.2;
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 550;
  const dCam = 110;
  dirLight.shadow.camera.left = -dCam;
  dirLight.shadow.camera.right = dCam;
  dirLight.shadow.camera.top = dCam;
  dirLight.shadow.camera.bottom = -dCam;
  scene.add(dirLight);
  scene.add(dirLight.target);

  function setTimeOfDay(mode) {
    skyMat.map = createSkyDome(mode);
    skyMat.needsUpdate = true;

    if (mode === 'sunset') {
      scene.fog = new THREE.FogExp2(0x4b1d4a, 0.0022);
      hemiLight.color.setHex(0xff9ad5);
      hemiLight.groundColor.setHex(0x231438);
      hemiLight.intensity = 0.9;
      dirLight.color.setHex(0xffab66);
      dirLight.intensity = 1.9;
      dirLight.position.set(240, 95, -120);
      sunDisc.visible = true;
      sunMat.color.setHex(0xffffff);
      neonMaterials.forEach((m) => (m.emissiveIntensity = 2.1));
    } else if (mode === 'night') {
      scene.fog = new THREE.FogExp2(0x0b071c, 0.003);
      hemiLight.color.setHex(0x4d3c8a);
      hemiLight.groundColor.setHex(0x090714);
      hemiLight.intensity = 0.55;
      dirLight.color.setHex(0x7c9eff);
      dirLight.intensity = 0.65;
      dirLight.position.set(-120, 180, 100);
      sunDisc.visible = false;
      neonMaterials.forEach((m) => (m.emissiveIntensity = 3.2));
    } else {
      // day
      scene.fog = new THREE.FogExp2(0x9ce3ff, 0.0014);
      hemiLight.color.setHex(0xd6f4ff);
      hemiLight.groundColor.setHex(0x4a5568);
      hemiLight.intensity = 1.1;
      dirLight.color.setHex(0xfff6e0);
      dirLight.intensity = 2.1;
      dirLight.position.set(140, 240, 80);
      sunDisc.visible = false;
      neonMaterials.forEach((m) => (m.emissiveIntensity = 0.6));
    }
  }

  setTimeOfDay('sunset');

  function update(time, carPos) {
    // Keep shadow frustum centered near player car
    dirLight.target.position.set(carPos.x, 0, carPos.z);
    dirLight.position.set(carPos.x + 140, 120, carPos.z - 90);

    // Live rolling ocean waves & shoreline surf foam pulse
    ocean.position.y = -0.22 + Math.sin(time * 1.35) * 0.09;
    oceanTex.offset.x = Math.sin(time * 0.22) * 0.08;
    oceanTex.offset.y = (time * 0.035) % 1;
    shoreFoam.position.x = oceanStartX + 1.4 + Math.sin(time * 1.35) * 1.9;
    foamMat.opacity = 0.36 + (Math.sin(time * 1.35) * 0.5 + 0.5) * 0.32;

    // Gentle tropical breeze on palm fronds
    const sway = Math.sin(time * 1.6) * 0.035;
    for (let i = 0; i < palmTrees.length; i++) {
      palmTrees[i].rotation.z = sway * (i % 2 === 0 ? 1 : -1);
    }
  }

  function getDistrict(x, z) {
    if (x > 295) return { name: 'VICE BEACH', sub: 'ATLANTIC COAST' };
    if (x > 220) return { name: 'OCEAN DRIVE', sub: 'ART DECO STRIP' };
    if (x < -80 && Math.abs(z) < 150) return { name: 'DOWNTOWN LEONIDA', sub: 'FINANCIAL DISTRICT' };
    if (Math.abs(x) < 95 && Math.abs(z) < 95) return { name: 'PALM PLAZA', sub: 'MIDTOWN CENTRAL' };
    if (z < -140) return { name: 'NORTH BAYSIDE', sub: 'VICE METRO' };
    return { name: 'SUNSET BOULEVARD', sub: 'VICE LEONIDA' };
  }

  return {
    colliders,
    ramps,
    roadCoords,
    mapBuildings,
    setTimeOfDay,
    update,
    getDistrict,
  };
}

// Shared realistic palm tree assets (created once, reused across all palms for locked 60 FPS!)
let sharedPalmAssets = null;
function getPalmAssets() {
  if (sharedPalmAssets) return sharedPalmAssets;
  const trunkMat = new THREE.MeshStandardMaterial({
    map: createPalmTrunkTexture(),
    roughness: 0.92,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: createPalmFrondTexture(),
    alphaTest: 0.35,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4b331d, roughness: 0.85 });

  // Custom arched drooping palm frond geometry (6 segments curving gracefully outward & down)
  const frondGeo = new THREE.PlaneGeometry(1.75, 5.2, 1, 6);
  const pos = frondGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i) + 2.6; // 0 at stem base -> 5.2 at tip
    const t = py / 5.2;
    const archZ = -t * t * 1.75;  // natural graceful downward droop
    const liftY = py * 0.88;
    pos.setY(i, liftY);
    pos.setZ(i, archZ);
  }
  frondGeo.computeVertexNormals();

  sharedPalmAssets = {
    trunkMat,
    leafMat,
    coconutMat,
    frondGeo,
    cocoGeo: new THREE.SphereGeometry(0.22, 6, 6),
  };
  return sharedPalmAssets;
}

function createPalmTree(x, z) {
  const { trunkMat, leafMat, coconutMat, frondGeo, cocoGeo } = getPalmAssets();
  const group = new THREE.Group();

  // Gracefully curved ringed trunk (6 tapered segments)
  const segments = 6;
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < segments; i++) {
    const segH = 2.05;
    const rTop = 0.34 - i * 0.036;
    const rBot = 0.41 - i * 0.036;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 7), trunkMat);
    seg.position.set(curX, curY + segH / 2, 0);
    seg.rotation.z = -0.048 * i;
    group.add(seg);
    curY += segH - 0.1;
    curX += 0.105 * i;
  }

  // Cluster of coconuts tucked under the fronds
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.position.set(curX + Math.cos(ca) * 0.24, curY - 0.18, Math.sin(ca) * 0.24);
    group.add(coco);
  }

  // 11 lush arched serrated palm fronds in 2 natural tiers
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2 + (i % 2) * 0.15;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(curX, curY, 0);
    frond.rotation.y = angle;
    frond.rotation.x = i < 5 ? 0.65 : 1.05; // upper crown tier + lower drooping tier
    group.add(frond);
  }

  group.position.set(x, 0, z);
  group.rotation.y = (x * 13 + z * 7) % 6.28;
  return group;
}

function createBeachUmbrella(x, z, colorHex) {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  pole.position.y = 1.6;
  group.add(pole);

  const top = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 })
  );
  top.position.y = 3.2;
  group.add(top);

  group.position.set(x, 0, z);
  return group;
}
