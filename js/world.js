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
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (mode === 'sunset') {
    grad.addColorStop(0.0, '#13072e');
    grad.addColorStop(0.28, '#3f145c');
    grad.addColorStop(0.52, '#a82a6b');
    grad.addColorStop(0.72, '#ff5e7e');
    grad.addColorStop(0.88, '#ffb36b');
    grad.addColorStop(1.0, '#ffe29a');
  } else if (mode === 'night') {
    grad.addColorStop(0.0, '#04030d');
    grad.addColorStop(0.45, '#0c0824');
    grad.addColorStop(0.8, '#1e103d');
    grad.addColorStop(1.0, '#36144d');
  } else {
    grad.addColorStop(0.0, '#0c63c9');
    grad.addColorStop(0.45, '#3aa6ff');
    grad.addColorStop(0.82, '#8ce0ff');
    grad.addColorStop(1.0, '#dff7ff');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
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

  // Retro-modern Vice Sun over the ocean (reverted to clean original style)
  const sunGeo = new THREE.CircleGeometry(72, 32);
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xffb366,
    fog: false,
  });
  const sunDisc = new THREE.Mesh(sunGeo, sunMat);
  sunDisc.position.set(620, 130, -180);
  sunDisc.lookAt(0, 20, 0);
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

  // 3D Beach Resort Sets: 3D Striped Umbrellas + Loungers + Sunbathing NPCs + Cocktail/Fruit Side Tables!
  const umbrellaColors = [0xff4791, 0x00c8e8, 0xffbe3b, 0x9b5de5, 0xff6240];
  const swimNPCs = [];
  for (let z = -230; z <= 230; z += 38) {
    const bx = 328 + (rand() - 0.5) * 14;
    const colHex = umbrellaColors[Math.floor(rand() * umbrellaColors.length)];
    const resortSet = createBeachResortSet(bx, z, colHex, rand);
    scene.add(resortSet);
  }

  // Swimming & Floating NPCs in the Ocean!
  for (let i = 0; i < 12; i++) {
    const sx = oceanStartX + 10 + rand() * 32;
    const sz = -220 + i * 40 + (rand() - 0.5) * 16;
    const swimmer = createOceanSwimmerNPC(sx, sz, i, rand);
    scene.add(swimmer.group);
    swimNPCs.push(swimmer);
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
      sunMat.color.setHex(0xffaa5e);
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

    // Animate swimming/floating NPCs in the ocean
    for (const s of swimNPCs) {
      const t = time * 1.7 + s.phase;
      s.group.position.y = -0.22 + Math.sin(t) * 0.11;
      s.group.position.z = s.baseZ + Math.sin(time * 0.35 + s.phase) * 2.4;
      s.armL.rotation.x = -1.2 + Math.sin(t * 1.4) * 0.65;
      s.armR.rotation.x = -1.2 - Math.sin(t * 1.4) * 0.65;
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

// Shared 3D Beach Resort Assets (3D striped umbrellas, loungers, cocktail/fruit tables, beach & ocean NPCs!)
let sharedBeachAssets = null;
function getBeachAssets() {
  if (sharedBeachAssets) return sharedBeachAssets;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x161820, metalness: 0.7, roughness: 0.15 });
  const skinTones = [0xe4b692, 0xc98c63, 0xf0c7a8, 0x8d583a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
  const swimColors = [0xff3e9d, 0x00c8e8, 0xffbe3b, 0x2ec4b6, 0xff5a36, 0x7b4dff].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  const cocktailMats = [0xff4d88, 0x38e4ff, 0xffc43d, 0x56f07e].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.2 }));
  const fruitBowlMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.5 });
  const melonMat = new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.55 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff8c24, roughness: 0.6 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.7 });

  sharedBeachAssets = {
    woodMat, whiteMat, glassMat, skinTones, swimColors, cocktailMats,
    fruitBowlMat, melonMat, orangeMat, pineMat,
    poleGeo: new THREE.CylinderGeometry(0.055, 0.065, 3.1, 8),
    canopyGeo: new THREE.ConeGeometry(2.35, 0.78, 8, 1, true),
    valanceGeo: new THREE.CylinderGeometry(2.35, 2.35, 0.24, 8, 1, true),
    finialGeo: new THREE.SphereGeometry(0.11, 6, 6),
    loungerBaseGeo: new THREE.BoxGeometry(0.86, 0.12, 2.05),
    loungerBackGeo: new THREE.BoxGeometry(0.82, 0.10, 0.85),
    loungerLegGeo: new THREE.BoxGeometry(0.07, 0.34, 0.07),
    tableTopGeo: new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12),
    tableLegGeo: new THREE.CylinderGeometry(0.045, 0.06, 0.56, 8),
    cupGeo: new THREE.CylinderGeometry(0.065, 0.042, 0.17, 8),
    strawGeo: new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4),
    bowlGeo: new THREE.CylinderGeometry(0.19, 0.12, 0.09, 10),
    fruitGeo: new THREE.SphereGeometry(0.058, 6, 6),
    ringGeo: new THREE.TorusGeometry(0.46, 0.14, 8, 16),
  };
  return sharedBeachAssets;
}

function createStripedUmbrellaTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const hex = '#' + colorHex.toString(16).padStart(6, '0');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? hex : '#ffffff';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeachResortSet(x, z, colorHex, rand) {
  const A = getBeachAssets();
  const group = new THREE.Group();

  // 1. 3D Octagonal Striped Beach Umbrella (with ribbed canopy, valance, tilted wooden pole & finial!)
  const umb = new THREE.Group();
  const pole = new THREE.Mesh(A.poleGeo, A.woodMat);
  pole.position.y = 1.5;
  umb.add(pole);

  const canopyMat = new THREE.MeshStandardMaterial({
    map: createStripedUmbrellaTexture(colorHex),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(A.canopyGeo, canopyMat);
  canopy.position.y = 2.95;
  umb.add(canopy);

  const valance = new THREE.Mesh(A.valanceGeo, canopyMat);
  valance.position.y = 2.46;
  umb.add(valance);

  const finial = new THREE.Mesh(A.finialGeo, A.woodMat);
  finial.position.y = 3.36;
  umb.add(finial);

  umb.rotation.z = -0.10;
  group.add(umb);

  // 2. Two 3D Beach Loungers (Şezlong) flanking the umbrella facing the ocean!
  const towelMat = A.swimColors[Math.floor(rand() * A.swimColors.length)];
  for (const side of [-1, 1]) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(A.loungerBaseGeo, A.whiteMat);
    base.position.y = 0.36;
    lg.add(base);

    // Striped towel/mattress pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 1.92), towelMat);
    pad.position.y = 0.44;
    lg.add(pad);

    // Reclined backrest
    const back = new THREE.Mesh(A.loungerBackGeo, A.whiteMat);
    back.position.set(0, 0.65, -0.68);
    back.rotation.x = 0.58;
    lg.add(back);

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.78), towelMat);
    backPad.position.set(0, 0.70, -0.64);
    backPad.rotation.x = 0.58;
    lg.add(backPad);

    // 4 frame legs
    for (const lx of [-0.36, 0.36]) {
      for (const lz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(A.loungerLegGeo, A.woodMat);
        leg.position.set(lx, 0.18, lz);
        lg.add(leg);
      }
    }

    // Put a Sunbathing NPC on the loungers!
    if (side === 1 || rand() > 0.35) {
      const skin = A.skinTones[Math.floor(rand() * A.skinTones.length)];
      const swim = A.swimColors[Math.floor(rand() * A.swimColors.length)];
      const npc = new THREE.Group();

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.56), swim);
      torso.position.set(0, 0.66, -0.25);
      torso.rotation.x = 0.45;
      npc.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skin);
      head.position.set(0, 0.90, -0.58);
      npc.add(head);

      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), A.glassMat);
      shades.position.set(0, 0.94, -0.49);
      npc.add(shades);

      // Legs stretched along the lounger
      for (const lx of [-0.10, 0.10]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.82, 6), skin);
        leg.rotation.x = Math.PI / 2;
        leg.position.set(lx, 0.52, 0.42);
        npc.add(leg);
      }
      // Relaxed arms
      for (const ax of [-0.24, 0.24]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.48, 6), skin);
        arm.rotation.x = 1.25;
        arm.position.set(ax, 0.62, -0.15);
        npc.add(arm);
      }
      lg.add(npc);
    }

    lg.position.set(0.35, 0, side * 1.45);
    lg.rotation.y = Math.PI / 2; // Facing East toward the ocean!
    group.add(lg);
  }

  // 3. Small Cocktail & Fruit Side Table between the two loungers!
  const tbl = new THREE.Group();
  const tLeg = new THREE.Mesh(A.tableLegGeo, A.woodMat);
  tLeg.position.y = 0.28;
  tbl.add(tLeg);
  const tTop = new THREE.Mesh(A.tableTopGeo, A.woodMat);
  tTop.position.y = 0.57;
  tbl.add(tTop);

  // Two tropical cocktail glasses with tiny straws!
  for (let c = 0; c < 2; c++) {
    const cMat = A.cocktailMats[Math.floor(rand() * A.cocktailMats.length)];
    const cup = new THREE.Mesh(A.cupGeo, cMat);
    cup.position.set(-0.14 + c * 0.26, 0.68, -0.12 + c * 0.08);
    tbl.add(cup);
    const straw = new THREE.Mesh(A.strawGeo, A.whiteMat);
    straw.position.set(-0.12 + c * 0.26, 0.79, -0.12 + c * 0.08);
    straw.rotation.z = 0.25;
    tbl.add(straw);
  }

  // Fruit platter bowl (watermelon, oranges, pineapple!)
  const bowl = new THREE.Mesh(A.bowlGeo, A.fruitBowlMat);
  bowl.position.set(0.04, 0.64, 0.14);
  tbl.add(bowl);
  const f1 = new THREE.Mesh(A.fruitGeo, A.melonMat);
  f1.position.set(-0.02, 0.70, 0.14);
  tbl.add(f1);
  const f2 = new THREE.Mesh(A.fruitGeo, A.orangeMat);
  f2.position.set(0.09, 0.70, 0.16);
  tbl.add(f2);
  const f3 = new THREE.Mesh(A.fruitGeo, A.pineMat);
  f3.position.set(0.04, 0.72, 0.09);
  tbl.add(f3);

  tbl.position.set(0.85, 0, 0);
  group.add(tbl);

  group.position.set(x, 0, z);
  return group;
}

function createOceanSwimmerNPC(x, z, idx, rand) {
  const A = getBeachAssets();
  const group = new THREE.Group();
  const skin = A.skinTones[idx % A.skinTones.length];
  const swim = A.swimColors[idx % A.swimColors.length];

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.22), swim);
  torso.position.y = -0.02;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 8), skin);
  head.position.y = 0.28;
  group.add(head);

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.05, 0.06), A.glassMat);
  shades.position.set(0, 0.29, 0.12);
  group.add(shades);

  const armGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.44, 6);
  armGeo.translate(0, -0.2, 0);
  const armL = new THREE.Mesh(armGeo, skin);
  armL.position.set(0.24, 0.12, 0);
  group.add(armL);
  const armR = new THREE.Mesh(armGeo, skin);
  armR.position.set(-0.24, 0.12, 0);
  group.add(armR);

  // Colorful inflatable swim ring on half the ocean NPCs!
  if (idx % 2 === 0) {
    const ringMat = A.cocktailMats[idx % A.cocktailMats.length];
    const ring = new THREE.Mesh(A.ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);
  }

  group.position.set(x, -0.22, z);
  group.rotation.y = rand() * Math.PI * 2;
  return { group, armL, armR, baseZ: z, phase: rand() * Math.PI * 2 };
}
