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

  // Sloped Underwater Sandy Seabed (visible through shallow turquoise water for wading!)
  const seabedGeo = new THREE.PlaneGeometry(46, 820);
  const seabedMat = new THREE.MeshStandardMaterial({ color: 0xb99a6b, roughness: 0.95 });
  const seabed = new THREE.Mesh(seabedGeo, seabedMat);
  seabed.rotation.x = -Math.PI / 2;
  seabed.rotation.y = 0;
  seabed.rotation.z = 0;
  // Tilt seabed gently downward toward East (+X) so shallows smoothly deepen
  seabed.rotation.order = 'YXZ';
  seabed.rotation.set(-Math.PI / 2, 0, 0);
  const sbPos = seabedGeo.attributes.position;
  for (let i = 0; i < sbPos.count; i++) {
    const lx = sbPos.getX(i); // -23 (west, shore) .. +23 (east, deep)
    const t = (lx + 23) / 46; // 0..1
    sbPos.setZ(i, -t * 3.4); // becomes world -Y after -PI/2 X rotation
  }
  seabedGeo.computeVertexNormals();
  seabed.position.set(oceanStartX + 20, -0.04, 0);
  seabed.receiveShadow = true;
  scene.add(seabed);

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
  shoreFoam.position.set(oceanStartX + 1.5, -0.15, 0);
  scene.add(shoreFoam);

  // Realistic Animated Tropical Ocean Water (semi-transparent in shallows!)
  const oceanTex = createOceanTexture();
  const oceanGeo = new THREE.PlaneGeometry(720, 1200, 16, 16);
  const oceanMat = new THREE.MeshStandardMaterial({
    map: oceanTex,
    roughness: 0.16,
    metalness: 0.35,
    emissive: 0x062540,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.84,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(oceanStartX + 356, -0.18, 0);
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

  // Populate city blocks between roads with raised curbs, enterable furnished houses, Police Station, Art Deco hotels, and skyscrapers
  const interactables = [];
  let policeStationInfo = { jailPos: new THREE.Vector3(128, 0.32, 128), exitPos: new THREE.Vector3(154, 0.24, 135) };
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
            colliders.push({ minX: centerX + ox - 0.55, maxX: centerX + ox + 0.55, minZ: centerZ + oz - 0.55, maxZ: centerZ + oz + 0.55, type: 'palm' });
          }
        }
        continue;
      }

      // Dedicated LCPD POLICE STATION & JAIL CELL block right near Ocean Drive (gx=1, gz=1 -> center 135, 135)!
      if (gx === 1 && gz === 1) {
        const pd = createPoliceStation(centerX, centerZ, colliders);
        scene.add(pd.group);
        mapBuildings.push({ x: centerX, z: centerZ, w: 30, d: 24, isOceanDrive: false, isDowntown: false, isPoliceStation: true, isEnterable: true });
        policeStationInfo = pd;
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

          // Make beachfront villas on Ocean Drive near spawn (gz === 1 or 0, sx === 1) + residential street-facing houses ENTERABLE with full 3D furniture!
          const isEnterableBeachVilla = isOceanDrive && sx === 1 && (gz === 1 || gz === 0 || gz === -1) && sz === 1;
          const isEnterableSuburbVilla = isResidential && sx === 1 && sz === 0;
          if (isEnterableBeachVilla || isEnterableSuburbVilla) {
            const doorSide = isEnterableBeachVilla ? 'east' : 'south';
            const villa = createEnterableHouse(bx, bz, Math.max(15, w), Math.max(15, d), doorSide, rand, colliders, interactables);
            scene.add(villa);
            mapBuildings.push({ x: bx, z: bz, w: Math.max(15, w), d: Math.max(15, d), isOceanDrive, isDowntown: false, isEnterable: true });
            continue;
          }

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

  // Palm trees lining Ocean Drive & the Beach (with solid trunk colliders!)
  for (let z = -280; z <= 280; z += 26) {
    const palm1 = createPalmTree(286, z);
    scene.add(palm1);
    palmTrees.push(palm1);
    colliders.push({ minX: 286 - 0.55, maxX: 286 + 0.55, minZ: z - 0.55, maxZ: z + 0.55, type: 'palm' });

    if (Math.abs(z % 52) < 26) {
      const px = 314 + (rand() - 0.5) * 16;
      const pz = z + 8;
      const palm2 = createPalmTree(px, pz);
      scene.add(palm2);
      palmTrees.push(palm2);
      colliders.push({ minX: px - 0.55, maxX: px + 0.55, minZ: pz - 0.55, maxZ: pz + 0.55, type: 'palm' });
    }
  }

  // 3D Beach Resort Sets: 3D Striped Umbrellas + Interactive Loungers + Sunbathing NPCs + Interactive Cocktail/Fruit Side Tables!
  const umbrellaColors = [0xff4791, 0x00c8e8, 0xffbe3b, 0x9b5de5, 0xff6240];
  const swimNPCs = [];
  for (let z = -230; z <= 230; z += 38) {
    const bx = 328 + (rand() - 0.5) * 14;
    const colHex = umbrellaColors[Math.floor(rand() * umbrellaColors.length)];
    const resortSet = createBeachResortSet(bx, z, colHex, rand, interactables, colliders);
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

  // === BUS STOPS WITH WAITING PASSENGERS ===
  const busStopSpecs = [
    { x: 281.5, z: 122, rotY: -Math.PI / 2 },  // Ocean Drive near spawn!
    { x: 281.5, z: 22,  rotY: -Math.PI / 2 },  // Ocean Drive Mid
    { x: 281.5, z: -82, rotY: -Math.PI / 2 },  // Ocean Drive North
    { x: 191.5, z: 118, rotY: -Math.PI / 2 },  // Midtown East
    { x: 101.5, z: 32,  rotY: -Math.PI / 2 },  // Central East
    { x: 11.5,  z: 42,  rotY: -Math.PI / 2 },  // Palm Plaza
    { x: 11.5,  z: -58, rotY: -Math.PI / 2 },  // Central North
    { x: -78.5, z: 28,  rotY: -Math.PI / 2 },  // Downtown
  ];
  for (const bs of busStopSpecs) {
    scene.add(createBusStop(bs.x, bs.z, bs.rotY, rand, colliders));
  }

  // === WORKING TRAFFIC LIGHTS AT MAJOR INTERSECTIONS ===
  const trafficLights = [];
  const tlIntersections = [
    [270, 90], [270, 0], [270, -90],
    [180, 90], [180, 0], [180, -90],
    [90, 90],  [90, 0],  [90, -90],
    [0, 90],   [0, 0],   [0, -90],
  ];
  for (let i = 0; i < tlIntersections.length; i++) {
    const [ix, iz] = tlIntersections[i];
    const tl = createTrafficLight(ix + 11.5, iz + 11.5, Math.PI, (i % 2) * 8.0);
    scene.add(tl.group);
    trafficLights.push(tl);
  }

  // === MARKED PARKING LOTS (WITH 'P' SIGN & SOLID PARKED CARS + FREE SPOTS) ===
  scene.add(createParkingLot(290, 178, 12, 34, rand, colliders));  // Ocean Drive Beachfront Parking!
  scene.add(createParkingLot(290, -145, 12, 34, rand, colliders)); // North Beach Parking!
  scene.add(createParkingLot(45, 22, 26, 12, rand, colliders));    // Palm Plaza Parking!

  // === LIVING ANIMALS: SEAGULLS, PARROTS, BUDGIES, DOGS, CATS & PET FOOD BOWLS ===
  const birds = [];
  // 10 Coastal Seagulls
  for (let i = 0; i < 10; i++) {
    const cx = 200 + rand() * 170;
    const cz = -180 + rand() * 360;
    const b = createBird(cx, 14 + rand() * 14, cz, 14 + rand() * 24, rand() * Math.PI * 2);
    scene.add(b.group);
    birds.push(b);
  }
  // 8 Colorful Tropical Macaw Parrots (flying low enough over beach, palms & villas to admire!)
  const parrotSpots = [
    [282, 138], [308, 120], [272, 65], [315, -10], [45, 45], [260, 155], [295, -80], [185, 115],
  ];
  for (let i = 0; i < parrotSpots.length; i++) {
    const p = createParrot(parrotSpots[i][0], 5.5 + rand() * 5.0, parrotSpots[i][1], 9 + rand() * 12, rand() * Math.PI * 2, i);
    scene.add(p.group);
    birds.push(p);
  }
  // 10 Cute Budgies (Muhabbet Kuşu — green/yellow & sky-blue/white fluttering near villas, park & beach!)
  const budgieSpots = [
    [262, 135], [265, 142], [285, 125], [288, 118], [46, 48],
    [50, 52], [258, 42], [306, 95], [282, 155], [192, 118],
  ];
  for (let i = 0; i < budgieSpots.length; i++) {
    const bd = createBudgie(budgieSpots[i][0], 3.2 + rand() * 3.5, budgieSpots[i][1], 5 + rand() * 7, rand() * Math.PI * 2, i);
    scene.add(bd.group);
    birds.push(bd);
  }

  const groundAnimals = [];
  // 7 Dogs walking along boardwalk, beach & park!
  const dogSpots = [
    [287, 132], [288, 72], [312, 115], [318, -35], [42, 48], [287, -20], [255, 148],
  ];
  for (let i = 0; i < dogSpots.length; i++) {
    const dog = createDog(dogSpots[i][0], dogSpots[i][1], i, rand);
    scene.add(dog.group);
    groundAnimals.push(dog);
  }
  // 7 Cats roaming near villas, sidewalks & park!
  const catSpots = [
    [258, 128], [258, 38], [284, 154], [52, 54], [256, -52], [195, 110], [285, 88],
  ];
  for (let i = 0; i < catSpots.length; i++) {
    const cat = createCat(catSpots[i][0], catSpots[i][1], i, rand);
    scene.add(cat.group);
    groundAnimals.push(cat);
  }

  // 10 Pet Food & Water Bowls scattered along sidewalks, villas, beach boardwalk & park!
  const bowlSpots = [
    [284.5, 134], [259.5, 130], [284.5, 152], [285.0, 74], [309.5, 116],
    [44.0, 50], [259.5, 40], [284.5, -18], [194.5, 112], [257.5, -50],
  ];
  for (let i = 0; i < bowlSpots.length; i++) {
    const bowl = createPetFoodBowl(bowlSpots[i][0], bowlSpots[i][1], i, interactables);
    scene.add(bowl);
  }

  // === STREET NPCS: 8 BALD KEKOS + 18 RANDOM CITIZENS + 6 POLICE OFFICERS ===
  const streetNPCs = [];
  const kekoSpots = [
    [283, 144], [283.5, 148],   // Right near spawn on Ocean Drive sidewalk!
    [283, 86],  [283.5, 90],    // Ocean Drive Mid
    [48, 42],   [51, 45],       // Palm Plaza Park
    [168, 132], [171, 136],     // Near Police Station!
  ];
  for (let i = 0; i < kekoSpots.length; i++) {
    const npc = createStreetNPC(kekoSpots[i][0], kekoSpots[i][1], true, i, rand);
    scene.add(npc.group);
    streetNPCs.push(npc);
  }
  const citizenSpots = [
    [284, 136], [284, 118], [284, 98], [284, 72], [284, 42], [284, 12], [284, -22], [284, -64],
    [258, 145], [258, 105], [258, 52], [40, 54], [54, 34], [193, 124], [193, 68], [305, 128], [308, 48], [156, 148],
  ];
  for (let i = 0; i < citizenSpots.length; i++) {
    const npc = createStreetNPC(citizenSpots[i][0], citizenSpots[i][1], false, i, rand);
    scene.add(npc.group);
    streetNPCs.push(npc);
  }

  // 10 Uniformed Police Officers walking sidewalks visibly (1★=1 nearest cop, scaling up smoothly to 5★!)
  const policeNPCs = [];
  const policeSpots = [
    [283, 152],  // Ocean Drive sidewalk right near spawn!
    [283, 108],  // Ocean Drive sidewalk south-mid
    [283, 45],   // Ocean Drive sidewalk mid
    [283, -25],  // Ocean Drive sidewalk north
    [296, 132],  // Beach boardwalk patrol!
    [154, 135],  // Police Station entrance guard
    [154, 148],  // Police Station patrol 2
    [44, 38],    // Palm Plaza park patrol
    [192, 134],  // Midtown East sidewalk
    [102, 132],  // Central South sidewalk
  ];
  for (let i = 0; i < policeSpots.length; i++) {
    const cop = createPoliceOfficer(policeSpots[i][0], policeSpots[i][1], i, rand);
    scene.add(cop.group);
    policeNPCs.push(cop);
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

  // Stunt ramps removed per user request (ramps array stays empty for clean city roads)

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

  function update(time, carPos, playerRef = null, onWorldEvent = null) {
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
      s.group.position.y = -0.18 + Math.sin(t) * 0.10;
      s.group.position.z = s.baseZ + Math.sin(time * 0.35 + s.phase) * 2.4;
      s.armL.rotation.x = -1.2 + Math.sin(t * 1.4) * 0.65;
      s.armR.rotation.x = -1.2 - Math.sin(t * 1.4) * 0.65;
    }

    // Animate Traffic Lights (Green 7s -> Yellow 2s -> Red 7s)
    for (const tl of trafficLights) {
      const cycle = (time + tl.phaseOffset) % 16.0;
      const isGreen = cycle < 7.0;
      const isYellow = cycle >= 7.0 && cycle < 9.0;
      const isRed = cycle >= 9.0;
      tl.greenMat.emissiveIntensity = isGreen ? 3.2 : 0.12;
      tl.yellowMat.emissiveIntensity = isYellow ? 3.2 : 0.12;
      tl.redMat.emissiveIntensity = isRed ? 3.2 : 0.12;
    }

    // Animate Flying Birds, Parrots & Budgies (with shot-down recovery!)
    for (const b of birds) {
      if (b.downTimer > 0) {
        b.downTimer -= 0.016;
        b.group.position.y = Math.max(0.18, b.group.position.y - 9.0 * 0.016);
        b.group.rotation.z = Math.PI / 2;
        if (b.downTimer <= 0) b.group.rotation.z = 0;
        continue;
      }
      const ang = time * b.speed + b.phase;
      const nx = b.cx + Math.cos(ang) * b.radius;
      const nz = b.cz + Math.sin(ang) * b.radius;
      b.group.position.set(nx, b.baseY + Math.sin(time * 1.4 + b.phase) * 1.4, nz);
      b.group.rotation.y = -ang;
      const flap = Math.sin(time * 8.5 + b.phase) * 0.62;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }

    // Animate Walking Dogs & Cats (patrol loop + happy bounce + shot recovery!)
    for (const a of groundAnimals) {
      if (a.downTimer > 0) {
        a.downTimer -= 0.016;
        a.group.rotation.z += (Math.PI / 2 - a.group.rotation.z) * 0.2;
        a.group.position.y = a.baseY + 0.12;
        if (a.downTimer <= 0) a.group.rotation.z = 0;
        continue;
      }
      if (a.happyTimer > 0) {
        a.happyTimer = Math.max(0, a.happyTimer - 0.016);
        const bounce = Math.abs(Math.sin(time * 9.5)) * 0.16;
        a.group.position.y = a.baseY + bounce;
        a.legFL.rotation.x = 0.25;
        a.legFR.rotation.x = 0.25;
        a.legBL.rotation.x = -0.15;
        a.legBR.rotation.x = -0.15;
        a.tail.rotation.z = Math.sin(time * 24.0) * 0.72;
        continue;
      }
      const ang = time * a.speed + a.phase;
      const nx = a.cx + Math.sin(ang) * a.patrolLen;
      const nz = a.cz + Math.cos(ang * 0.5) * a.patrolWid;
      const dx = nx - a.group.position.x;
      const dz = nz - a.group.position.z;
      a.group.position.set(nx, a.baseY, nz);
      if (Math.abs(dx) + Math.abs(dz) > 0.0005) {
        a.group.rotation.y = Math.atan2(dx, dz);
      }
      const stride = Math.sin(time * a.legFreq + a.phase) * 0.48;
      a.legFL.rotation.x = stride;
      a.legBR.rotation.x = stride;
      a.legFR.rotation.x = -stride;
      a.legBL.rotation.x = -stride;
      a.tail.rotation.z = Math.sin(time * a.tailFreq + a.phase) * 0.45;
    }

    // Animate Street NPCs (Bald Kekos & Citizens — ragdoll knockback, brawling, punching player & jail!)
    for (let i = 0; i < streetNPCs.length; i++) {
      const n = streetNPCs[i];
      if (n.ragdollTimer > 0) {
        n.ragdollTimer -= 0.016;
        if (n.ragdollVel) {
          n.pos.x += n.ragdollVel.x * 0.016;
          n.pos.y += n.ragdollVel.y * 0.016;
          n.pos.z += n.ragdollVel.z * 0.016;
          n.ragdollVel.y -= 20.0 * 0.016;
          if (n.pos.y <= n.baseY) {
            n.pos.y = n.baseY;
            n.ragdollVel.y = 0;
            n.ragdollVel.x *= 0.84;
            n.ragdollVel.z *= 0.84;
            n.bodyRoot.rotation.x += (Math.PI / 2 - n.bodyRoot.rotation.x) * 0.25;
            n.bodyRoot.position.y += (0.18 - n.bodyRoot.position.y) * 0.25;
          } else {
            // Tumbling through the air!
            n.bodyRoot.rotation.x += 0.16;
            n.bodyRoot.rotation.z += 0.09;
          }
          n.group.position.copy(n.pos);
        }
        if (n.ragdollTimer <= 0) {
          if (n.hp <= 0) {
            n.dead = true;
            n.respawnTimer = 18.0;
            n.bodyRoot.rotation.set(Math.PI / 2, 0, 0);
            n.bodyRoot.position.set(0, 0.18, 0);
          } else {
            n.bodyRoot.rotation.set(0, 0, 0);
            n.bodyRoot.position.set(0, 0, 0);
          }
          n.pos.y = n.baseY;
          n.group.position.copy(n.pos);
        }
        continue;
      }
      if (n.dead) {
        n.respawnTimer -= 0.016;
        n.bodyRoot.rotation.x += (Math.PI / 2 - n.bodyRoot.rotation.x) * 0.16;
        n.bodyRoot.position.y += (0.18 - n.bodyRoot.position.y) * 0.16;
        if (n.respawnTimer <= 0) {
          n.dead = false;
          n.aggroPlayer = false;
          n.arrested = false;
          n.hp = n.maxHp;
          n.bodyRoot.rotation.x = 0;
          n.bodyRoot.position.y = 0;
          n.pos.set(n.homeX, n.baseY, n.homeZ);
          n.group.position.copy(n.pos);
        }
        continue;
      }

      // Arrested criminals pace inside the Police Station Jail Cell behind iron bars!
      if (n.arrested) {
        n.jailTimer -= 0.016;
        const j = policeStationInfo.jailPos;
        const paceX = j.x + Math.sin(time * 0.9 + n.phase) * 2.2;
        const paceZ = j.z + Math.cos(time * 0.6 + n.phase) * 1.4;
        n.pos.set(paceX, j.y, paceZ);
        n.group.position.copy(n.pos);
        n.group.rotation.y = Math.atan2(Math.cos(time * 0.9 + n.phase), -Math.sin(time * 0.6 + n.phase));
        const sw = Math.sin(time * 4.5 + n.phase) * 0.35;
        n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
        n.armL.rotation.x = -sw * 0.5; n.armR.rotation.x = sw * 0.5;
        if (n.jailTimer <= 0) {
          n.arrested = false;
          n.fighting = false;
          n.aggroPlayer = false;
          n.pos.set(policeStationInfo.exitPos.x + (i % 3), policeStationInfo.exitPos.y, policeStationInfo.exitPos.z);
          n.group.position.copy(n.pos);
        }
        continue;
      }

      if (n.hitFlash > 0) {
        n.hitFlash -= 0.016;
        n.bodyRoot.rotation.x = -0.25 * Math.min(1, n.hitFlash * 4);
      } else {
        n.bodyRoot.rotation.x *= 0.85;
      }
      if (n.punchCooldown > 0) n.punchCooldown -= 0.016;

      // Check if aggroed on player (either hit by player OR bald keko gets close to player!)
      const pActive = playerRef && playerRef.active && !playerRef.isSwimming && !playerRef.inJail;
      const distToPlayer = pActive ? Math.hypot(playerRef.pos.x - n.pos.x, playerRef.pos.z - n.pos.z) : 999;
      if (pActive && n.isKeko && distToPlayer < 4.5) {
        n.aggroPlayer = true;
      }
      if (n.aggroPlayer && distToPlayer > 22) {
        n.aggroPlayer = false;
      }

      if (pActive && n.aggroPlayer) {
        n.fighting = true;
        const dx = playerRef.pos.x - n.pos.x;
        const dz = playerRef.pos.z - n.pos.z;
        n.heading = Math.atan2(dx, dz);
        n.group.rotation.y = n.heading;
        if (distToPlayer > 1.45) {
          const spd = 3.2 * 0.016;
          n.pos.x += (dx / distToPlayer) * spd;
          n.pos.z += (dz / distToPlayer) * spd;
          n.group.position.copy(n.pos);
          const sw = Math.sin(time * 10 + n.phase) * 0.58;
          n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
          n.armL.rotation.x = -0.7 + sw * 0.4; n.armR.rotation.x = -0.7 - sw * 0.4;
        } else {
          // Throw real punches at the player!
          const punch = Math.sin(time * 12.0 + n.phase);
          n.armR.rotation.x = -1.55 + Math.max(0, punch) * -0.55;
          n.armL.rotation.x = -1.55 + Math.max(0, -punch) * -0.55;
          n.legL.rotation.x = 0.2; n.legR.rotation.x = -0.2;
          if (n.punchCooldown <= 0 && !playerRef.sitState) {
            n.punchCooldown = 1.15;
            if (onWorldEvent) onWorldEvent('player_punched', n);
          }
        }
        continue;
      }

      // Otherwise look for a nearby street rival to brawl with!
      let rival = null;
      let rivalDist = 6.5;
      for (let j = 0; j < streetNPCs.length; j++) {
        if (i === j) continue;
        const other = streetNPCs[j];
        if (other.dead || other.arrested) continue;
        if (!n.isKeko && !other.isKeko && !n.fighting) continue;
        const d = Math.hypot(other.pos.x - n.pos.x, other.pos.z - n.pos.z);
        if (d < rivalDist) {
          rivalDist = d;
          rival = other;
        }
      }

      if (rival) {
        n.fighting = true;
        const dx = rival.pos.x - n.pos.x;
        const dz = rival.pos.z - n.pos.z;
        n.heading = Math.atan2(dx, dz);
        n.group.rotation.y = n.heading;
        if (rivalDist > 1.35) {
          const spd = 2.4 * 0.016;
          n.pos.x += (dx / rivalDist) * spd;
          n.pos.z += (dz / rivalDist) * spd;
          n.group.position.copy(n.pos);
          const sw = Math.sin(time * 9 + n.phase) * 0.55;
          n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
          n.armL.rotation.x = -0.6 + sw * 0.4; n.armR.rotation.x = -0.6 - sw * 0.4;
        } else {
          const punch = Math.sin(time * 11.5 + n.phase);
          n.armR.rotation.x = -1.45 + Math.max(0, punch) * -0.55;
          n.armL.rotation.x = -1.45 + Math.max(0, -punch) * -0.55;
          n.legL.rotation.x = 0.18; n.legR.rotation.x = -0.18;
          if (Math.sin(time * 4.2 + n.phase) > 0.97) rival.hitFlash = 0.25;
        }
      } else {
        n.fighting = false;
        const ang = time * n.speed + n.phase;
        const nx = n.homeX + Math.sin(ang) * n.patrolLen;
        const nz = n.homeZ + Math.cos(ang * 0.7) * n.patrolWid;
        const dx = nx - n.pos.x;
        const dz = nz - n.pos.z;
        n.pos.set(nx, n.baseY, nz);
        n.group.position.copy(n.pos);
        if (Math.abs(dx) + Math.abs(dz) > 0.0005) {
          n.heading = Math.atan2(dx, dz);
          n.group.rotation.y = n.heading;
        }
        const sw = Math.sin(time * 6.5 + n.phase) * 0.48;
        n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
        n.armL.rotation.x = -sw * 0.7; n.armR.rotation.x = sw * 0.7;
      }
    }

    // === POLICE OFFICERS AI: SORT BY NEAREST FIRST, SCALE CLEANLY WITH 1★..5★ (1★=1 cop, 2★=2, 3★=4, 4★=6, 5★=10)! ===
    const wanted = playerRef ? (playerRef.wantedLevel || 0) : 0;
    const chaserLimits = [0, 1, 2, 4, 6, 10];
    const maxChasers = chaserLimits[Math.min(5, wanted)] || 0;
    const targetPos = playerRef && playerRef.active ? playerRef.pos : carPos;
    const pCanBeArrested = wanted > 0 && playerRef && !playerRef.inJail && !(playerRef.active && playerRef.isSwimming);

    // Pick only the NEAREST living officers up to maxChasers so 1★ never spawns a swarm!
    const chasingSet = new Set();
    if (pCanBeArrested && maxChasers > 0) {
      const sortedCops = policeNPCs
        .filter((c) => !c.dead && !(c.ragdollTimer > 0))
        .sort((a, b) =>
          Math.hypot(a.pos.x - targetPos.x, a.pos.z - targetPos.z) -
          Math.hypot(b.pos.x - targetPos.x, b.pos.z - targetPos.z)
        );
      for (let k = 0; k < Math.min(maxChasers, sortedCops.length); k++) {
        chasingSet.add(sortedCops[k]);
      }
    }

    for (let idx = 0; idx < policeNPCs.length; idx++) {
      const cop = policeNPCs[idx];
      if (cop.dead) {
        cop.respawnTimer -= 0.016;
        cop.group.rotation.x += (Math.PI / 2 - cop.group.rotation.x) * 0.16;
        if (cop.respawnTimer <= 0) {
          cop.dead = false;
          cop.hp = 100;
          cop.group.rotation.x = 0;
          cop.pos.set(cop.homeX, cop.baseY, cop.homeZ);
          cop.group.position.copy(cop.pos);
        }
        continue;
      }
      if (cop.ragdollTimer > 0) {
        cop.ragdollTimer -= 0.016;
        if (cop.ragdollVel) {
          cop.pos.x += cop.ragdollVel.x * 0.016;
          cop.pos.y += cop.ragdollVel.y * 0.016;
          cop.pos.z += cop.ragdollVel.z * 0.016;
          cop.ragdollVel.y -= 20.0 * 0.016;
          if (cop.pos.y <= cop.baseY) {
            cop.pos.y = cop.baseY;
            cop.ragdollVel.y = 0;
            cop.ragdollVel.x *= 0.84;
            cop.ragdollVel.z *= 0.84;
            cop.group.rotation.x += (Math.PI / 2 - cop.group.rotation.x) * 0.25;
          } else {
            cop.group.rotation.x += 0.15;
          }
          cop.group.position.copy(cop.pos);
        }
        if (cop.ragdollTimer <= 0) {
          if (cop.hp <= 0) {
            cop.dead = true;
            cop.respawnTimer = 18.0;
            cop.group.rotation.x = Math.PI / 2;
          } else {
            cop.group.rotation.x = 0;
          }
          cop.pos.y = cop.baseY;
          cop.group.position.copy(cop.pos);
        }
        continue;
      }
      if (cop.arrestCooldown > 0) cop.arrestCooldown -= 0.016;
      if (cop.fireCooldown > 0) cop.fireCooldown -= 0.016;
      if (cop.flashTimer > 0) {
        cop.flashTimer -= 0.016;
        if (cop.flashTimer <= 0 && cop.muzzleFlash) cop.muzzleFlash.visible = false;
      }
      if (cop.hitFlash > 0) {
        cop.hitFlash -= 0.016;
        cop.group.rotation.x = -0.22 * Math.min(1, cop.hitFlash * 4);
      } else {
        cop.group.rotation.x *= 0.85;
      }

      // Priority 1: Chase, Shoot (2★+) & Arrest Wanted Player!
      if (chasingSet.has(cop)) {
        const dx = targetPos.x - cop.pos.x;
        const dz = targetPos.z - cop.pos.z;
        const dNow = Math.hypot(dx, dz) || 1;
        cop.group.rotation.y = Math.atan2(dx, dz);
        if (cop.gunMesh) cop.gunMesh.visible = true;

        // Shoot at wanted player at medium range (2★+)
        if (wanted >= 2 && dNow > 4.5 && dNow < 26 && cop.fireCooldown <= 0) {
          cop.fireCooldown = Math.max(0.85, 2.1 - wanted * 0.22);
          cop.flashTimer = 0.08;
          if (cop.muzzleFlash) cop.muzzleFlash.visible = true;
          cop.armR.rotation.x = -1.62;
          if (onWorldEvent) onWorldEvent('police_shot', { cop, targetPos });
        }

        const arrestDist = playerRef.active ? 1.85 : 3.2;
        if (dNow > arrestDist) {
          const chaseSpd = (4.4 + wanted * 0.42) * 0.016;
          cop.pos.x += (dx / dNow) * chaseSpd;
          cop.pos.z += (dz / dNow) * chaseSpd;
          cop.group.position.copy(cop.pos);
          const sw = Math.sin(time * 13 + cop.phase) * 0.68;
          cop.legL.rotation.x = sw; cop.legR.rotation.x = -sw;
          cop.armL.rotation.x = -sw * 0.8;
          cop.armR.rotation.x = wanted >= 2 ? -1.52 : -1.25;
        } else if (cop.arrestCooldown <= 0) {
          cop.arrestCooldown = 6.0;
          if (onWorldEvent) onWorldEvent('player_arrested', policeStationInfo);
        }
        continue;
      } else if (cop.gunMesh) {
        cop.gunMesh.visible = false;
      }

      // Priority 2: Intervene & arrest brawling keko/criminal NPCs -> throw them in Police Station Jail!
      let suspect = null;
      let sDist = 26;
      for (const n of streetNPCs) {
        if (n.dead || n.arrested || !n.fighting || !n.isKeko) continue;
        const d = Math.hypot(n.pos.x - cop.pos.x, n.pos.z - cop.pos.z);
        if (d < sDist) {
          sDist = d;
          suspect = n;
        }
      }
      if (suspect) {
        const dx = suspect.pos.x - cop.pos.x;
        const dz = suspect.pos.z - cop.pos.z;
        cop.group.rotation.y = Math.atan2(dx, dz);
        if (sDist > 1.85) {
          const spd = 4.0 * 0.016;
          cop.pos.x += (dx / sDist) * spd;
          cop.pos.z += (dz / sDist) * spd;
          cop.group.position.copy(cop.pos);
          const sw = Math.sin(time * 11 + cop.phase) * 0.6;
          cop.legL.rotation.x = sw; cop.legR.rotation.x = -sw;
          cop.armL.rotation.x = -sw * 0.7; cop.armR.rotation.x = -1.1;
        } else {
          // Arrest criminal and send them straight to the Jail Cell!
          suspect.arrested = true;
          suspect.fighting = false;
          suspect.aggroPlayer = false;
          suspect.jailTimer = 26.0;
          const j = policeStationInfo.jailPos;
          suspect.pos.set(j.x, j.y, j.z);
          suspect.group.position.copy(suspect.pos);
          cop.arrestCooldown = 4.0;
          if (onWorldEvent) onWorldEvent('npc_arrested', suspect);
        }
        continue;
      }

      // Patrol calmly along sidewalks so walking officers are always visible on foot!
      const ang = time * 0.22 + cop.phase;
      const nx = cop.homeX + Math.sin(ang * 0.4) * 1.5;
      const nz = cop.homeZ + Math.sin(ang) * 14.0;
      const dx = nx - cop.pos.x;
      const dz = nz - cop.pos.z;
      cop.pos.set(nx, cop.baseY, nz);
      cop.group.position.copy(cop.pos);
      if (Math.abs(dx) + Math.abs(dz) > 0.0005) cop.group.rotation.y = Math.atan2(dx, dz);
      const sw = Math.sin(time * 6 + cop.phase) * 0.45;
      cop.legL.rotation.x = sw; cop.legR.rotation.x = -sw;
      cop.armL.rotation.x = -sw * 0.6; cop.armR.rotation.x = sw * 0.6;
    }

    // Respawn eaten fruit platters & drunk cocktails after 12 seconds
    for (const it of interactables) {
      if (it.type === 'fruit_table') {
        if (it.respawnAt > 0 && time >= it.respawnAt) {
          it.eatenCount = 0;
          it.respawnAt = 0;
          if (it.fruits) it.fruits.forEach((f) => (f.visible = true));
        }
        if (it.cupRespawnAt > 0 && time >= it.cupRespawnAt) {
          it.drunkCount = 0;
          it.cupRespawnAt = 0;
          if (it.cups) it.cups.forEach((c) => (c.visible = true));
        }
      }
    }
  }

  function getGroundHeight(x, z) {
    // Sloped sandy ocean floor for realistic shallow wading -> deep swimming!
    if (x > oceanStartX - 2) {
      const distInWater = Math.max(0, x - (oceanStartX - 2));
      return -Math.min(3.6, distInWater * 0.088);
    }
    if (x > beachStartX) return 0.0;
    // Check if inside a raised city block (curb/house floor) vs road
    const halfRoad = roadWidth / 2 + 0.7;
    const modX = Math.abs(((x % step) + step * 1.5) % step - step / 2);
    const modZ = Math.abs(((z % step) + step * 1.5) % step - step / 2);
    const onRoadX = Math.abs(Math.round(x / step) * step - x) < halfRoad;
    const onRoadZ = Math.abs(Math.round(z / step) * step - z) < halfRoad;
    if (!onRoadX && !onRoadZ && x > -gridHalf * step && x < gridHalf * step && z > -gridHalf * step && z < gridHalf * step) {
      return 0.24;
    }
    return 0.04;
  }

  function getDistrict(x, z) {
    if (x > oceanStartX + 1) return { name: 'ATLANTIC OCEAN', sub: 'VICE COAST WATERS' };
    if (x > 295) return { name: 'VICE BEACH', sub: 'ATLANTIC COAST' };
    if (x > 220) return { name: 'OCEAN DRIVE', sub: 'ART DECO STRIP' };
    if (x < -80 && Math.abs(z) < 150) return { name: 'DOWNTOWN LEONIDA', sub: 'FINANCIAL DISTRICT' };
    if (Math.abs(x) < 95 && Math.abs(z) < 95) return { name: 'PALM PLAZA', sub: 'MIDTOWN CENTRAL' };
    if (z < -140) return { name: 'NORTH BAYSIDE', sub: 'VICE METRO' };
    return { name: 'SUNSET BOULEVARD', sub: 'VICE LEONIDA' };
  }

  function launchNPC(npc, vx, vy, vz, duration = 2.4) {
    if (!npc || npc.dead) return;
    npc.ragdollVel = new THREE.Vector3(vx, vy, vz);
    npc.ragdollTimer = duration;
    npc.hitFlash = 0.4;
  }

  function spawnEjectedDriver(x, z, heading) {
    const leftX = Math.cos(heading);
    const leftZ = -Math.sin(heading);
    const ex = x + leftX * 2.1;
    const ez = z + leftZ * 2.1;
    const npc = createStreetNPC(ex, ez, false, streetNPCs.length, rand);
    npc.aggroPlayer = true; // Angry driver pulled out of their car!
    npc.ragdollVel = new THREE.Vector3(leftX * 5.2, 2.8, leftZ * 5.2);
    npc.ragdollTimer = 1.1;
    scene.add(npc.group);
    streetNPCs.push(npc);
    return npc;
  }

  function deployOfficerFromCruiser(x, z, heading, count = 1) {
    // Reposition farthest idle officer (or spawn one up to 14 cap) right outside the stopped police cruiser door!
    const leftX = Math.cos(heading);
    const leftZ = -Math.sin(heading);
    for (let k = 0; k < count; k++) {
      const side = k === 0 ? 1 : -1;
      const sx = x + leftX * (2.2 * side);
      const sz = z + leftZ * (2.2 * side);
      // Reuse the farthest idle officer to keep FPS locked at 60!
      let chosen = null;
      let maxD = -1;
      for (const cop of policeNPCs) {
        if (cop.dead) continue;
        const d = Math.hypot(cop.pos.x - x, cop.pos.z - z);
        if (d > maxD) {
          maxD = d;
          chosen = cop;
        }
      }
      if (chosen) {
        chosen.pos.set(sx, chosen.baseY, sz);
        chosen.group.position.copy(chosen.pos);
        chosen.ragdollTimer = 0;
        chosen.group.rotation.x = 0;
      }
    }
  }

  return {
    colliders,
    ramps,
    roadCoords,
    mapBuildings,
    interactables,
    groundAnimals,
    birds,
    streetNPCs,
    policeNPCs,
    policeStationInfo,
    launchNPC,
    spawnEjectedDriver,
    deployOfficerFromCruiser,
    waterLevel: -0.18,
    setTimeOfDay,
    update,
    getGroundHeight,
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

function createBeachResortSet(x, z, colorHex, rand, interactables, colliders) {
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

  // 2. Two 3D Beach Loungers (Şezlong): side=1 has Sunbathing NPC, side=-1 is ALWAYS FREE for the player to sit/lounge!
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

    if (side === 1) {
      // Sunbathing NPC on the right lounger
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

      for (const lx of [-0.10, 0.10]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.82, 6), skin);
        leg.rotation.x = Math.PI / 2;
        leg.position.set(lx, 0.52, 0.42);
        npc.add(leg);
      }
      for (const ax of [-0.24, 0.24]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.48, 6), skin);
        arm.rotation.x = 1.25;
        arm.position.set(ax, 0.62, -0.15);
        npc.add(arm);
      }
      lg.add(npc);
    } else if (interactables) {
      // Register the free lounger as interactive!
      interactables.push({
        type: 'lounger',
        x: x + 0.35,
        y: 0.48,
        z: z + side * 1.45,
        heading: Math.PI / 2,
        radius: 2.3,
        label: '[E] Şezlonga Otur / Uzan',
      });
    }

    lg.position.set(0.35, 0, side * 1.45);
    lg.rotation.y = Math.PI / 2; // Facing East toward the ocean!
    group.add(lg);
  }

  // 3. Small Cocktail & Fruit Side Table between the two loungers (interactive: eat fruit & drink cocktail!)
  const tbl = new THREE.Group();
  const tLeg = new THREE.Mesh(A.tableLegGeo, A.woodMat);
  tLeg.position.y = 0.28;
  tbl.add(tLeg);
  const tTop = new THREE.Mesh(A.tableTopGeo, A.woodMat);
  tTop.position.y = 0.57;
  tbl.add(tTop);

  // Two tropical cocktail glasses with tiny straws!
  const cupGroups = [];
  for (let c = 0; c < 2; c++) {
    const cg = new THREE.Group();
    const cMat = A.cocktailMats[Math.floor(rand() * A.cocktailMats.length)];
    const cup = new THREE.Mesh(A.cupGeo, cMat);
    cup.position.set(-0.14 + c * 0.26, 0.68, -0.12 + c * 0.08);
    cg.add(cup);
    const straw = new THREE.Mesh(A.strawGeo, A.whiteMat);
    straw.position.set(-0.12 + c * 0.26, 0.79, -0.12 + c * 0.08);
    straw.rotation.z = 0.25;
    cg.add(straw);
    tbl.add(cg);
    cupGroups.push(cg);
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

  if (interactables) {
    interactables.push({
      type: 'fruit_table',
      x: x + 0.85,
      y: 0.65,
      z,
      radius: 2.35,
      fruits: [f1, f2, f3],
      eatenCount: 0,
      respawnAt: 0,
      cups: cupGroups,
      drunkCount: 0,
      cupRespawnAt: 0,
      label: '[Q] Meyve Ye   •   [X] Kokteyl İç',
    });
  }

  if (colliders) {
    // Solid colliders for umbrella pole, side table & both loungers so player cannot clip through!
    colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, type: 'prop' });
    colliders.push({ minX: x + 0.40, maxX: x + 1.30, minZ: z - 0.45, maxZ: z + 0.45, type: 'prop' });
    colliders.push({ minX: x - 0.65, maxX: x + 1.35, minZ: z + 1.0, maxZ: z + 1.9, type: 'prop' });
    colliders.push({ minX: x - 0.65, maxX: x + 1.35, minZ: z - 1.9, maxZ: z - 1.0, type: 'prop' });
  }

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

  group.position.set(x, -0.18, z);
  group.rotation.y = rand() * Math.PI * 2;
  return { group, armL, armR, baseZ: z, phase: rand() * Math.PI * 2 };
}

// Shared Materials & Furniture Builder for Walk-In Furnished Miami Villas (60 FPS!)
let sharedHouseMats = null;
function getHouseMats() {
  if (sharedHouseMats) return sharedHouseMats;
  sharedHouseMats = {
    extWall: new THREE.MeshStandardMaterial({ color: 0xf4e4cf, roughness: 0.82 }),
    intWall: new THREE.MeshStandardMaterial({ color: 0xfaf5ee, roughness: 0.88 }),
    floor: new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.72 }),
    rug: new THREE.MeshStandardMaterial({ color: 0x2b6e80, roughness: 0.92 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.9 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xa44a32, roughness: 0.82 }),
    door: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 }),
    doormat: new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.95 }),
    porchLight: new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffc864, emissiveIntensity: 2.2 }),
    ceilingLight: new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xffecc0, emissiveIntensity: 1.6 }),
    sofa: new THREE.MeshStandardMaterial({ color: 0x3b485e, roughness: 0.85 }),
    pillow: new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.8 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.68 }),
    tvFrame: new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.35, metalness: 0.4 }),
    tvScreen: new THREE.MeshStandardMaterial({ color: 0x226688, emissive: 0x1c7ea8, emissiveIntensity: 0.9, roughness: 0.15 }),
    counter: new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.45 }),
    fridge: new THREE.MeshStandardMaterial({ color: 0xd0d6df, roughness: 0.3, metalness: 0.5 }),
    bedSheet: new THREE.MeshStandardMaterial({ color: 0xeaf2f8, roughness: 0.85 }),
    blanket: new THREE.MeshStandardMaterial({ color: 0x2496a8, roughness: 0.88 }),
    plantPot: new THREE.MeshStandardMaterial({ color: 0xb8623d, roughness: 0.85 }),
    plantLeaf: new THREE.MeshStandardMaterial({ color: 0x2d7a42, roughness: 0.72 }),
    artFrame: new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.4, metalness: 0.5 }),
    artCanvas: new THREE.MeshStandardMaterial({ color: 0xff5e94, emissive: 0x441028, emissiveIntensity: 0.35 }),
  };
  return sharedHouseMats;
}

function createEnterableHouse(bx, bz, w, d, doorSide, rand, colliders, interactables) {
  const M = getHouseMats();
  const A = getBeachAssets();
  const group = new THREE.Group();
  const h = 4.8;
  const t = 0.45; // wall thickness
  const doorW = 2.8;
  const doorH = 2.9;
  const baseY = 0.24;

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), M.floor);
  floor.position.set(0, 0.07, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), M.ceiling);
  ceiling.position.set(0, h, 0);
  group.add(ceiling);

  // Glowing ceiling panels so interior is bright & cozy!
  for (const lx of [-w * 0.22, w * 0.22]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.4), M.ceilingLight);
    panel.position.set(lx, h - 0.1, 0);
    group.add(panel);
  }

  // Pitched 3D Terracotta Hip Roof
  const roofH = 3.2;
  const roofGeo = new THREE.ConeGeometry(0.72, 1.0, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, M.roof);
  roof.scale.set(w * 1.12, roofH, d * 1.12);
  roof.position.set(0, h + roofH / 2, 0);
  group.add(roof);

  // Helper to add a wall mesh + matching world-space collider
  const addWall = (lx, ly, lz, sx, sy, sz, addCol = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), M.extWall);
    mesh.position.set(lx, ly, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (addCol) {
      // Transform local AABB to world AABB (handles 0 or -PI/2 rotation cleanly)
      const rot = doorSide === 'south' ? -Math.PI / 2 : 0;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const wx = bx + lx * cos + lz * sin;
      const wz = bz - lx * sin + lz * cos;
      const wsx = Math.abs(sx * cos) + Math.abs(sz * sin);
      const wsz = Math.abs(sx * sin) + Math.abs(sz * cos);
      colliders.push({
        minX: wx - wsx / 2,
        maxX: wx + wsx / 2,
        minZ: wz - wsz / 2,
        maxZ: wz + wsz / 2,
        type: 'house_wall',
      });
    }
  };

  // Build 4 walls in local coordinates where FRONT DOOR is always on +X ('east'); rotate group for 'south'!
  const rotY = doorSide === 'south' ? -Math.PI / 2 : 0;
  group.rotation.y = rotY;

  // Back wall (-X), Left wall (-Z), Right wall (+Z)
  addWall(-w / 2 + t / 2, h / 2, 0, t, h, d);
  addWall(0, h / 2, -d / 2 + t / 2, w, h, t);
  addWall(0, h / 2, d / 2 - t / 2, w, h, t);

  // Front wall (+X) split around the OPEN DOORWAY!
  const sideSeg = (d - doorW) / 2;
  addWall(w / 2 - t / 2, h / 2, -(doorW / 2 + sideSeg / 2), t, h, sideSeg);
  addWall(w / 2 - t / 2, h / 2, (doorW / 2 + sideSeg / 2), t, h, sideSeg);
  // Header above door (no collider so player walks under)
  addWall(w / 2 - t / 2, doorH + (h - doorH) / 2, 0, t, h - doorH, doorW, false);

  // Open Door Leaf swung inward + Doormat + Glowing Porch Entrance Lamp (easy to spot from street!)
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH - 0.06, doorW * 0.48), M.door);
  doorLeaf.position.set(w / 2 - 0.85, doorH / 2, -doorW / 2 + 0.12);
  doorLeaf.rotation.y = Math.PI * 0.42;
  group.add(doorLeaf);

  const doormat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 1.8), M.doormat);
  doormat.position.set(w / 2 + 0.65, 0.03, 0);
  group.add(doormat);

  const porchLamp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 1.4), M.porchLight);
  porchLamp.position.set(w / 2 + 0.15, doorH + 0.35, 0);
  group.add(porchLamp);

  // Helper to register world-space interactive furniture & solid furniture colliders inside the house
  const toWorld = (lx, lz) => {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    return {
      x: bx + lx * cos + lz * sin,
      z: bz - lx * sin + lz * cos,
    };
  };
  const addFurnCol = (lx, lz, sx, sz) => {
    if (!colliders) return;
    const wpos = toWorld(lx, lz);
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const wsx = Math.abs(sx * cos) + Math.abs(sz * sin);
    const wsz = Math.abs(sx * sin) + Math.abs(sz * cos);
    colliders.push({
      minX: wpos.x - wsx / 2,
      maxX: wpos.x + wsx / 2,
      minZ: wpos.z - wsz / 2,
      maxZ: wpos.z + wsz / 2,
      type: 'furniture',
    });
  };
  // Solid colliders for sofa, coffee table, kitchen counter, fridge, dining table & bed!
  addFurnCol(-1.6, -d * 0.22 + 1.35, 3.2, 1.05);
  addFurnCol(-1.6, -d * 0.22, 1.6, 0.85);
  addFurnCol(w * 0.22, -d / 2 + 0.95, 3.4, 0.85);
  addFurnCol(w / 2 - 1.1, -d / 2 + 1.0, 0.95, 0.92);
  addFurnCol(w * 0.18, d * 0.22, 2.1, 1.3);
  addFurnCol(-w / 2 + 2.2, d / 2 - 2.3, 2.6, 2.2);

  // === INTERIOR 3D FURNITURE ===
  // 1. Living Room Rug + Sofa + Pillows + Coffee Table + TV Unit (North-West quadrant)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.03, 3.6), M.rug);
  rug.position.set(-1.6, 0.15, -d * 0.22);
  group.add(rug);

  // L-Sofa facing the North wall TV
  const sofaX = -1.6;
  const sofaZ = -d * 0.22 + 1.35;
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.05), M.sofa);
  sofaBase.position.set(sofaX, 0.36, sofaZ);
  group.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.24), M.sofa);
  sofaBack.position.set(sofaX, 0.78, sofaZ + 0.42);
  group.add(sofaBack);
  for (const ax of [-1.48, 1.48]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 1.05), M.sofa);
    arm.position.set(sofaX + ax, 0.62, sofaZ);
    group.add(arm);
  }
  for (const px of [-0.9, 0.9]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.18), M.pillow);
    pil.position.set(sofaX + px, 0.74, sofaZ + 0.18);
    group.add(pil);
  }

  // Register Sofa as sittable!
  if (interactables) {
    const sw = toWorld(sofaX, sofaZ - 0.12);
    interactables.push({
      type: 'sofa',
      x: sw.x,
      y: baseY + 0.58,
      z: sw.z,
      heading: Math.PI + rotY,
      radius: 2.3,
      label: '[E] Koltuğa Otur',
    });
  }

  // Coffee Table
  const cTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.85), M.woodDark);
  cTable.position.set(sofaX, 0.34, sofaZ - 1.35);
  group.add(cTable);

  // TV Console & Smart TV against North wall (-Z)
  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 0.55), M.woodDark);
  tvStand.position.set(sofaX, 0.42, -d / 2 + 0.85);
  group.add(tvStand);
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.32, 0.10), M.tvFrame);
  tvFrame.position.set(sofaX, 1.55, -d / 2 + 0.68);
  group.add(tvFrame);
  const tvScr = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.18, 0.04), M.tvScreen);
  tvScr.position.set(sofaX, 1.55, -d / 2 + 0.74);
  group.add(tvScr);

  // 2. Kitchen Counter + Fridge + Dining Table & 4 Chairs + Fruit Bowl (North-East / Center-East)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.92, 0.85), M.counter);
  counter.position.set(w * 0.22, 0.60, -d / 2 + 0.95);
  group.add(counter);
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.92), M.fridge);
  fridge.position.set(w / 2 - 1.1, 1.22, -d / 2 + 1.0);
  group.add(fridge);

  // Dining Table + Chairs + Interactive Fruit Platter
  const dtX = w * 0.18;
  const dtZ = d * 0.22;
  const dTable = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.10, 1.3), M.woodDark);
  dTable.position.set(dtX, 0.88, dtZ);
  group.add(dTable);
  for (const lx of [-0.88, 0.88]) {
    for (const lz of [-0.5, 0.5]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.09), M.woodDark);
      leg.position.set(dtX + lx, 0.50, dtZ + lz);
      group.add(leg);
    }
  }
  for (const cz of [-0.95, 0.95]) {
    for (const cx of [-0.55, 0.55]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), M.sofa);
      ch.position.set(dtX + cx, 0.38, dtZ + cz);
      group.add(ch);
    }
  }
  const hBowl = new THREE.Mesh(A.bowlGeo, A.fruitBowlMat);
  hBowl.position.set(dtX, 0.97, dtZ);
  group.add(hBowl);
  const hf1 = new THREE.Mesh(A.fruitGeo, A.melonMat);
  hf1.position.set(dtX - 0.06, 1.04, dtZ);
  group.add(hf1);
  const hf2 = new THREE.Mesh(A.fruitGeo, A.orangeMat);
  hf2.position.set(dtX + 0.06, 1.04, dtZ + 0.03);
  group.add(hf2);
  const hf3 = new THREE.Mesh(A.fruitGeo, A.pineMat);
  hf3.position.set(dtX, 1.06, dtZ - 0.05);
  group.add(hf3);
  // Two cocktail glasses on indoor dining table too!
  const hCups = [];
  for (let c = 0; c < 2; c++) {
    const cg = new THREE.Group();
    const cup = new THREE.Mesh(A.cupGeo, A.cocktailMats[c % A.cocktailMats.length]);
    cup.position.set(dtX + (c === 0 ? -0.45 : 0.45), 1.01, dtZ + 0.12);
    cg.add(cup);
    const straw = new THREE.Mesh(A.strawGeo, A.whiteMat);
    straw.position.set(dtX + (c === 0 ? -0.43 : 0.47), 1.12, dtZ + 0.12);
    straw.rotation.z = 0.22;
    cg.add(straw);
    group.add(cg);
    hCups.push(cg);
  }
  if (interactables) {
    const fw = toWorld(dtX, dtZ);
    interactables.push({
      type: 'fruit_table',
      x: fw.x,
      y: baseY + 0.95,
      z: fw.z,
      radius: 2.35,
      fruits: [hf1, hf2, hf3],
      eatenCount: 0,
      respawnAt: 0,
      cups: hCups,
      drunkCount: 0,
      cupRespawnAt: 0,
      label: '[Q] Meyve Ye   •   [X] Kokteyl İç',
    });
  }

  // 3. Double Bed + Pillows + Nightstand + Lamp (South-West corner)
  const bedX = -w / 2 + 2.2;
  const bedZ = d / 2 - 2.3;
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 2.2), M.woodDark);
  bedFrame.position.set(bedX, 0.35, bedZ);
  group.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.24, 2.05), M.bedSheet);
  mattress.position.set(bedX, 0.64, bedZ);
  group.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.26, 2.08), M.blanket);
  blanket.position.set(bedX + 0.42, 0.65, bedZ);
  group.add(blanket);
  const headb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 2.25), M.woodDark);
  headb.position.set(bedX - 1.25, 0.78, bedZ);
  group.add(headb);
  for (const pz of [-0.52, 0.52]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.68), M.bedSheet);
    bp.position.set(bedX - 0.85, 0.82, bedZ + pz);
    group.add(bp);
  }
  if (interactables) {
    const bw = toWorld(bedX, bedZ);
    interactables.push({
      type: 'lounger',
      x: bw.x,
      y: baseY + 0.78,
      z: bw.z,
      heading: Math.PI / 2 + rotY,
      radius: 2.5,
      label: '[E] Yatağa Uzan',
    });
  }

  // 4. Potted Indoor Palm & Wall Art Painting
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 8), M.plantPot);
  pot.position.set(-w / 2 + 1.1, 0.38, -d / 2 + 1.1);
  group.add(pot);
  const bush = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 7), M.plantLeaf);
  bush.position.set(-w / 2 + 1.1, 1.18, -d / 2 + 1.1);
  group.add(bush);

  const artF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 1.6), M.artFrame);
  artF.position.set(-w / 2 + 0.52, 2.1, 0);
  group.add(artF);
  const artC = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 1.42), M.artCanvas);
  artC.position.set(-w / 2 + 0.56, 2.1, 0);
  group.add(artC);

  group.position.set(bx, baseY, bz);
  return group;
}

// === BUS STOP WITH WAITING PASSENGERS ===
function createBusStop(x, z, rotY, rand, colliders) {
  const A = getBeachAssets();
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.7, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.32, roughness: 0.1 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0x0096e6, emissive: 0x0066aa, emissiveIntensity: 0.8 });

  // Shelter posts & roof
  for (const px of [-2.1, 2.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 6), frameMat);
    post.position.set(px, 1.38, -0.55);
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 1.75), frameMat);
  roof.position.set(0, 2.78, 0.05);
  group.add(roof);

  // Back glass panel + Bench
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.2, 0.06), glassMat);
  backGlass.position.set(0, 1.35, -0.55);
  group.add(backGlass);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.52), A.woodMat);
  bench.position.set(0, 0.52, -0.2);
  group.add(bench);

  // BUS STOP Sign Pole
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 6), frameMat);
  sPole.position.set(2.65, 1.65, 0.45);
  group.add(sPole);
  const sBoard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.08), signMat);
  sBoard.position.set(2.65, 3.05, 0.45);
  group.add(sBoard);

  // Waiting Passengers (1 sitting on bench + 1-2 standing!)
  const addPassenger = (px, py, pz, sitting) => {
    const npc = new THREE.Group();
    const skin = A.skinTones[Math.floor(rand() * A.skinTones.length)];
    const shirt = A.swimColors[Math.floor(rand() * A.swimColors.length)];
    const pants = new THREE.MeshStandardMaterial({ color: 0x262c3a, roughness: 0.85 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.54, 0.22), shirt);
    torso.position.y = sitting ? 0.92 : 1.16;
    npc.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 8), skin);
    head.position.y = sitting ? 1.34 : 1.58;
    npc.add(head);

    for (const lx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.68, 6), pants);
      if (sitting) {
        leg.rotation.x = Math.PI / 2;
        leg.position.set(lx, 0.62, 0.25);
      } else {
        leg.position.set(lx, 0.45, 0);
      }
      npc.add(leg);
    }
    npc.position.set(px, py, pz);
    group.add(npc);
  };

  addPassenger(-0.65, 0, -0.15, true);
  addPassenger(1.15, 0, 0.25, false);
  if (rand() > 0.35) addPassenger(-1.75, 0, 0.35, false);

  if (colliders) {
    colliders.push({ minX: x - 0.8, maxX: x + 0.8, minZ: z - 2.3, maxZ: z + 2.3, type: 'prop' });
  }
  group.position.set(x, 0.22, z);
  group.rotation.y = rotY;
  return group;
}

// === WORKING TRAFFIC LIGHT ===
function createTrafficLight(x, z, rotY, phaseOffset) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b35, metalness: 0.7, roughness: 0.35 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.5 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 6.8, 7), poleMat);
  pole.position.y = 3.4;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.18), poleMat);
  arm.position.set(-2.0, 6.45, 0);
  group.add(arm);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.48), boxMat);
  housing.position.set(-3.4, 5.95, 0);
  group.add(housing);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1e1e, emissiveIntensity: 0.15 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0xffb300, emissiveIntensity: 0.15 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x1ee66b, emissive: 0x00ff66, emissiveIntensity: 3.0 });

  const lampGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const addLamp = (mat, dy) => {
    const m1 = new THREE.Mesh(lampGeo, mat);
    m1.position.set(-3.4, 5.95 + dy, 0.24);
    group.add(m1);
    const m2 = new THREE.Mesh(lampGeo, mat);
    m2.position.set(-3.4, 5.95 + dy, -0.24);
    group.add(m2);
  };
  addLamp(redMat, 0.45);
  addLamp(yellowMat, 0.0);
  addLamp(greenMat, -0.45);

  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  return { group, redMat, yellowMat, greenMat, phaseOffset };
}

// === MARKED PARKING LOT WITH 'P' SIGN & PARKED CARS ===
function createParkingLot(x, z, w, d, rand, colliders) {
  const group = new THREE.Group();
  const lotMat = new THREE.MeshStandardMaterial({ color: 0x2b2e38, roughness: 0.88 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf2f4f8 });
  const pSignMat = new THREE.MeshStandardMaterial({ color: 0x0b6ef6, emissive: 0x084db5, emissiveIntensity: 0.65 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x444b5a, metalness: 0.7, roughness: 0.35 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), lotMat);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  // Parking bay white stripes
  const horizontal = w > d;
  const bayCount = 5;
  const span = horizontal ? w : d;
  const step = span / bayCount;
  for (let i = 0; i <= bayCount; i++) {
    const off = -span / 2 + i * step;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 0.16 : w * 0.75, 0.02, horizontal ? d * 0.75 : 0.16),
      lineMat
    );
    stripe.position.set(horizontal ? off : 0, 0.09, horizontal ? 0 : off);
    group.add(stripe);
  }

  // Blue 'P' Parking Sign Pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 6), poleMat);
  pole.position.set(-w / 2 + 0.6, 1.7, -d / 2 + 0.6);
  group.add(pole);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.1), pSignMat);
  board.position.set(-w / 2 + 0.6, 3.25, -d / 2 + 0.6);
  group.add(board);

  // Park 2 colorful cars in some bays, leaving free bays for the player!
  const parkColors = [0x3ec1d3, 0xff6b6b, 0xf4c430, 0xeef2f7, 0x9b5de5];
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.7, roughness: 0.15 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.9 });
  for (const bayIdx of [0, 3]) {
    const off = -span / 2 + (bayIdx + 0.5) * step;
    const pc = new THREE.Group();
    const col = parkColors[Math.floor(rand() * parkColors.length)];
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.0), new THREE.MeshStandardMaterial({ color: col, metalness: 0.45, roughness: 0.35 }));
    body.position.y = 0.62;
    pc.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 1.9), glassMat);
    cab.position.set(0, 1.18, -0.1);
    pc.add(cab);
    for (const wx of [-0.9, 0.9]) {
      for (const wz of [-1.2, 1.2]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 8), tireMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(wx, 0.34, wz);
        pc.add(wh);
      }
    }
    pc.position.set(horizontal ? off : 0, 0.08, horizontal ? 0 : off);
    pc.rotation.y = horizontal ? 0 : Math.PI / 2;
    group.add(pc);
    if (colliders) {
      const wx = x + (horizontal ? off : 0);
      const wz = z + (horizontal ? 0 : off);
      const hx = horizontal ? 1.05 : 2.1;
      const hz = horizontal ? 2.1 : 1.05;
      colliders.push({ minX: wx - hx, maxX: wx + hx, minZ: wz - hz, maxZ: wz + hz, type: 'parked_car' });
    }
  }

  group.position.set(x, 0, z);
  return group;
}

// === FLYING 3D BIRD ===
function createBird(cx, baseY, cz, radius, phase) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.75 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xffa822, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.z = 0.32;
  group.add(beak);

  const wingGeo = new THREE.BoxGeometry(0.68, 0.03, 0.22);
  wingGeo.translate(0.34, 0, 0);
  const wingL = new THREE.Group();
  wingL.add(new THREE.Mesh(wingGeo, bodyMat));
  const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.18), tipMat);
  tipL.position.set(0.72, 0, 0);
  wingL.add(tipL);
  group.add(wingL);

  const wingRGeo = new THREE.BoxGeometry(0.68, 0.03, 0.22);
  wingRGeo.translate(-0.34, 0, 0);
  const wingR = new THREE.Group();
  wingR.add(new THREE.Mesh(wingRGeo, bodyMat));
  const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.18), tipMat);
  tipR.position.set(-0.72, 0, 0);
  wingR.add(tipR);
  group.add(wingR);

  group.position.set(cx, baseY, cz);
  return { group, wingL, wingR, cx, baseY, cz, radius, phase, speed: 0.22 + (phase % 0.18) };
}

// === WALKING 3D DOG ===
function createDog(cx, cz, idx, rand) {
  const group = new THREE.Group();
  const furColors = [0xc98a4b, 0x5c3d28, 0xe8d5b7, 0x2b2826, 0xa86434];
  const furMat = new THREE.MeshStandardMaterial({ color: furColors[idx % furColors.length], roughness: 0.88 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.72), furMat);
  body.position.y = 0.46;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.28), furMat);
  head.position.set(0, 0.66, 0.38);
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.16), furMat);
  snout.position.set(0, 0.61, 0.56);
  group.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), noseMat);
  nose.position.set(0, 0.64, 0.65);
  group.add(nose);

  // Floppy ears
  for (const ex of [-0.14, 0.14]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.10), furMat);
    ear.position.set(ex, 0.68, 0.34);
    ear.rotation.z = ex > 0 ? -0.25 : 0.25;
    group.add(ear);
  }

  // Wagging tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.56, -0.36);
  const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.32, 5), furMat);
  tMesh.position.set(0, 0.14, -0.06);
  tMesh.rotation.x = -0.45;
  tail.add(tMesh);
  group.add(tail);

  // 4 Legs
  const legGeo = new THREE.CylinderGeometry(0.048, 0.04, 0.36, 6);
  legGeo.translate(0, -0.18, 0);
  const mkLeg = (lx, lz) => {
    const m = new THREE.Mesh(legGeo, furMat);
    m.position.set(lx, 0.36, lz);
    group.add(m);
    return m;
  };
  const legFL = mkLeg(0.11, 0.24);
  const legFR = mkLeg(-0.11, 0.24);
  const legBL = mkLeg(0.11, -0.24);
  const legBR = mkLeg(-0.11, -0.24);

  const baseY = cx > WORLD_CONFIG.beachStartX ? 0.0 : 0.22;
  group.position.set(cx, baseY, cz);
  return {
    species: 'dog',
    happyTimer: 0,
    group, legFL, legFR, legBL, legBR, tail,
    cx, cz, baseY,
    patrolLen: 4.5 + rand() * 5.0,
    patrolWid: 2.0 + rand() * 3.0,
    speed: 0.35 + rand() * 0.25,
    phase: rand() * Math.PI * 2,
    legFreq: 8.5,
    tailFreq: 11.0,
  };
}

// === WALKING 3D CAT ===
function createCat(cx, cz, idx, rand) {
  const group = new THREE.Group();
  const furColors = [0xf29f4b, 0x24262e, 0xf0ede8, 0x8d929c, 0xc97b42];
  const furMat = new THREE.MeshStandardMaterial({ color: furColors[idx % furColors.length], roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.48), furMat);
  body.position.y = 0.29;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), furMat);
  head.position.set(0, 0.42, 0.26);
  group.add(head);

  // Pointed triangular cat ears!
  const earGeo = new THREE.ConeGeometry(0.042, 0.10, 4);
  for (const ex of [-0.065, 0.065]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(ex, 0.52, 0.26);
    group.add(ear);
  }

  // Tall upright curved cat tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.24);
  const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.36, 5), furMat);
  tMesh.position.set(0, 0.17, -0.04);
  tMesh.rotation.x = -0.22;
  tail.add(tMesh);
  group.add(tail);

  const legGeo = new THREE.CylinderGeometry(0.032, 0.026, 0.24, 6);
  legGeo.translate(0, -0.12, 0);
  const mkLeg = (lx, lz) => {
    const m = new THREE.Mesh(legGeo, furMat);
    m.position.set(lx, 0.24, lz);
    group.add(m);
    return m;
  };
  const legFL = mkLeg(0.07, 0.16);
  const legFR = mkLeg(-0.07, 0.16);
  const legBL = mkLeg(0.07, -0.16);
  const legBR = mkLeg(-0.07, -0.16);

  const baseY = cx > WORLD_CONFIG.beachStartX ? 0.0 : 0.22;
  group.position.set(cx, baseY, cz);
  return {
    species: 'cat',
    happyTimer: 0,
    group, legFL, legFR, legBL, legBR, tail,
    cx, cz, baseY,
    patrolLen: 3.0 + rand() * 4.0,
    patrolWid: 1.5 + rand() * 2.5,
    speed: 0.28 + rand() * 0.22,
    phase: rand() * Math.PI * 2,
    legFreq: 7.5,
    tailFreq: 4.5,
  };
}

// === PET FOOD & WATER BOWLS (FOR CATS & DOGS!) ===
function createPetFoodBowl(x, z, idx, interactables) {
  const group = new THREE.Group();
  const bowlColors = [0xe63946, 0x00a8e8, 0xff9f1c, 0x2ec4b6];
  const bowlMat = new THREE.MeshStandardMaterial({ color: bowlColors[idx % bowlColors.length], roughness: 0.4 });
  const kibbleMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 });
  const waterBowlMat = new THREE.MeshStandardMaterial({ color: 0x2684ff, roughness: 0.35 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x7ae2ff, roughness: 0.1, metalness: 0.2 });

  // Food bowl with kibble mound
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.11, 10), bowlMat);
  fBowl.position.set(-0.26, 0.055, 0);
  group.add(fBowl);
  const kibble = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), kibbleMat);
  kibble.scale.set(1, 0.45, 1);
  kibble.position.set(-0.26, 0.09, 0);
  group.add(kibble);

  // Water bowl beside it
  const wBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.11, 10), waterBowlMat);
  wBowl.position.set(0.26, 0.055, 0);
  group.add(wBowl);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0.26, 0.105, 0);
  group.add(water);

  const baseY = x > WORLD_CONFIG.beachStartX ? 0.0 : 0.22;
  group.position.set(x, baseY, z);

  if (interactables) {
    interactables.push({
      type: 'pet_bowl',
      x,
      y: baseY + 0.1,
      z,
      radius: 2.2,
      kibble,
      label: '[E] Mama Kabını Doldur 🥣',
    });
  }
  return group;
}

// === COLORFUL TROPICAL MACAW PARROT (PAPAĞAN) ===
function createParrot(cx, baseY, cz, radius, phase, idx) {
  const group = new THREE.Group();
  const palettes = [
    { body: 0xe62020, wing: 0x1a75ff, accent: 0xffd000 }, // Scarlet Macaw (Red / Blue / Yellow)
    { body: 0x00a8e8, wing: 0xffc300, accent: 0x2ec4b6 }, // Blue & Gold Macaw
    { body: 0x2ec44d, wing: 0xe63946, accent: 0xffd000 }, // Emerald Green Parrot
  ];
  const pal = palettes[idx % palettes.length];
  const bodyMat = new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.6 });
  const wingMat = new THREE.MeshStandardMaterial({ color: pal.wing, roughness: 0.55 });
  const accMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.55 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.4 });

  // Torso & Head
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 4, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), bodyMat);
  head.position.set(0, 0.04, 0.22);
  group.add(head);
  // Hooked parrot beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 5), beakMat);
  beak.rotation.x = Math.PI * 0.62;
  beak.position.set(0, 0.01, 0.34);
  group.add(beak);
  // Long colorful parrot tail!
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.55), wingMat);
  tail.position.set(0, -0.02, -0.44);
  group.add(tail);

  // Two-tone flapping wings
  const mkWing = (side) => {
    const wg = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), accMat);
    inner.position.x = side * 0.18;
    wg.add(inner);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.028, 0.19), wingMat);
    outer.position.x = side * 0.50;
    wg.add(outer);
    return wg;
  };
  const wingL = mkWing(1);
  const wingR = mkWing(-1);
  group.add(wingL, wingR);

  group.position.set(cx, baseY, cz);
  return { group, wingL, wingR, cx, baseY, cz, radius, phase, speed: 0.34 + (idx % 3) * 0.07 };
}

// === CUTE BUDGIE (MUHABBET KUŞU) ===
function createBudgie(cx, baseY, cz, radius, phase, idx) {
  const group = new THREE.Group();
  const isGreen = idx % 2 === 0;
  const bodyMat = new THREE.MeshStandardMaterial({ color: isGreen ? 0x45d63c : 0x3ec8ff, roughness: 0.65 });
  const headMat = new THREE.MeshStandardMaterial({ color: isGreen ? 0xffe64d : 0xf4f7fb, roughness: 0.65 });
  const wingMat = new THREE.MeshStandardMaterial({ color: isGreen ? 0x2a8f28 : 0x1e6bb8, roughness: 0.65 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xffa834, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bodyMat);
  body.scale.set(0.85, 0.85, 1.45);
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), headMat);
  head.position.set(0, 0.03, 0.13);
  group.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.06, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.02, 0.20);
  group.add(beak);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.016, 0.24), wingMat);
  tail.position.set(0, -0.01, -0.22);
  group.add(tail);

  const wGeoL = new THREE.BoxGeometry(0.26, 0.02, 0.12);
  wGeoL.translate(0.13, 0, 0);
  const wingL = new THREE.Group();
  wingL.add(new THREE.Mesh(wGeoL, wingMat));

  const wGeoR = new THREE.BoxGeometry(0.26, 0.02, 0.12);
  wGeoR.translate(-0.13, 0, 0);
  const wingR = new THREE.Group();
  wingR.add(new THREE.Mesh(wGeoR, wingMat));
  group.add(wingL, wingR);

  group.position.set(cx, baseY, cz);
  return { group, wingL, wingR, cx, baseY, cz, radius, phase, speed: 0.52 + (idx % 4) * 0.08 };
}

// === STREET NPCs: BALD KEKO NPCS (TRACKSUIT + GOLD CHAIN + SHINY BALD HEAD) & NORMAL CITIZENS ===
function createStreetNPC(x, z, isKeko, idx, rand) {
  const A = getBeachAssets();
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const skin = A.skinTones[idx % A.skinTones.length];
  const kekoTopColors = [0x171920, 0x8f1422, 0x162447, 0x20222a];
  const shirtMat = isKeko
    ? new THREE.MeshStandardMaterial({ color: kekoTopColors[idx % kekoTopColors.length], roughness: 0.72 })
    : A.swimColors[idx % A.swimColors.length];
  const pantsMat = new THREE.MeshStandardMaterial({ color: isKeko ? 0x14161c : 0x2b364d, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.9, roughness: 0.2 });
  const hairMat = new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x241a14 : 0x5c3c24, roughness: 0.85 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), shirtMat);
  torso.position.y = 1.16;
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Keko signature tracksuit stripes & shiny gold neck chain!
  if (isKeko) {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 12), goldMat);
    chain.rotation.x = Math.PI / 2.4;
    chain.position.set(0, 1.41, 0.08);
    bodyRoot.add(chain);
    for (const sx of [-0.235, 0.235]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.52, 0.06), stripeMat);
      st.position.set(sx, 1.16, 0);
      bodyRoot.add(st);
    }
  }

  // Head: Shiny BALD head for Kekos, hair for normal citizens!
  const baldSkin = isKeko
    ? new THREE.MeshStandardMaterial({ color: skin.color, roughness: 0.35, metalness: 0.08 })
    : skin;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), baldSkin);
  head.position.y = 1.62;
  bodyRoot.add(head);

  if (!isKeko) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.64, -0.01);
    bodyRoot.add(hair);
  }

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.056, 0.05, 0.52, 6);
  armGeo.translate(0, -0.24, 0);
  const armL = new THREE.Mesh(armGeo, isKeko ? shirtMat : skin);
  armL.position.set(0.29, 1.40, 0);
  bodyRoot.add(armL);
  const armR = new THREE.Mesh(armGeo, isKeko ? shirtMat : skin);
  armR.position.set(-0.29, 1.40, 0);
  bodyRoot.add(armR);

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.76, 6);
  legGeo.translate(0, -0.38, 0);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(0.12, 0.78, 0);
  bodyRoot.add(legL);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(-0.12, 0.78, 0);
  bodyRoot.add(legR);

  const baseY = x > WORLD_CONFIG.beachStartX ? 0.0 : 0.22;
  const pos = new THREE.Vector3(x, baseY, z);
  group.position.copy(pos);

  return {
    isKeko,
    group,
    bodyRoot,
    armL,
    armR,
    legL,
    legR,
    pos,
    homeX: x,
    homeZ: z,
    baseY,
    heading: rand() * Math.PI * 2,
    patrolLen: isKeko ? 3.5 : (5.0 + rand() * 5.0),
    patrolWid: isKeko ? 3.5 : (2.0 + rand() * 3.0),
    speed: 0.25 + rand() * 0.2,
    phase: rand() * Math.PI * 2,
    hp: isKeko ? 100 : 70,
    maxHp: isKeko ? 100 : 70,
    dead: false,
    respawnTimer: 0,
    hitFlash: 0,
    fighting: false,
    aggroPlayer: false,
    arrested: false,
    jailTimer: 0,
    punchCooldown: 0,
  };
}

// === LCPD POLICE STATION WITH OPEN ENTRANCE & 3D IRON-BARRED JAIL CELL ===
function createPoliceStation(bx, bz, colliders) {
  const group = new THREE.Group();
  const w = 28;
  const d = 22;
  const h = 6.2;
  const t = 0.5;
  const doorW = 3.8;
  const doorH = 3.2;
  const baseY = 0.24;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f8, roughness: 0.7 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0e4da4, roughness: 0.5 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xc2c8d4, roughness: 0.65 });
  const cellFloorMat = new THREE.MeshStandardMaterial({ color: 0x5c626e, roughness: 0.9 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0x262a33, metalness: 0.85, roughness: 0.3 });
  const neonBlue = new THREE.MeshStandardMaterial({ color: 0x2288ff, emissive: 0x1166ff, emissiveIntensity: 2.5 });
  const neonRed = new THREE.MeshStandardMaterial({ color: 0xff3344, emissive: 0xff1122, emissiveIntensity: 2.5 });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), floorMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), wallMat);
  ceil.position.y = h;
  group.add(ceil);

  // Blue Police Band + Roof Sign
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.85, d + 0.3), blueTrimMat);
  band.position.y = h - 0.5;
  group.add(band);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 7.5), neonBlue);
  sign.position.set(w / 2 + 0.25, h + 0.65, 0);
  group.add(sign);
  const sirenR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.9), neonRed);
  sirenR.position.set(w / 2 + 0.25, h + 0.65, -4.4);
  group.add(sirenR);
  const sirenB = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.9), neonBlue);
  sirenB.position.set(w / 2 + 0.25, h + 0.65, 4.4);
  group.add(sirenB);

  const addWall = (lx, ly, lz, sx, sy, sz, addCol = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    if (addCol && colliders) {
      colliders.push({
        minX: bx + lx - sx / 2,
        maxX: bx + lx + sx / 2,
        minZ: bz + lz - sz / 2,
        maxZ: bz + lz + sz / 2,
        type: 'police_wall',
      });
    }
  };

  // Back, North, South walls
  addWall(-w / 2 + t / 2, h / 2, 0, t, h, d);
  addWall(0, h / 2, -d / 2 + t / 2, w, h, t);
  addWall(0, h / 2, d / 2 - t / 2, w, h, t);
  // Front (+X) wall split around wide open entrance!
  const sideSeg = (d - doorW) / 2;
  addWall(w / 2 - t / 2, h / 2, -(doorW / 2 + sideSeg / 2), t, h, sideSeg);
  addWall(w / 2 - t / 2, h / 2, (doorW / 2 + sideSeg / 2), t, h, sideSeg);
  addWall(w / 2 - t / 2, doorH + (h - doorH) / 2, 0, t, h - doorH, doorW, false);

  // Reception Desk inside
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 5.2), blueTrimMat);
  desk.position.set(4.5, 0.62, 0);
  group.add(desk);
  if (colliders) {
    colliders.push({ minX: bx + 3.8, maxX: bx + 5.2, minZ: bz - 2.6, maxZ: bz + 2.6, type: 'prop' });
  }

  // 3D IRON-BARRED JAIL CELL in West-North corner (-7, -5)
  const cellFloor = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.06, 8.0), cellFloorMat);
  cellFloor.position.set(-7.5, 0.18, -5.5);
  group.add(cellFloor);

  // Iron bars along front (+X = -3.0) and south (+Z = -1.5) of jail cell!
  const barGeo = new THREE.CylinderGeometry(0.05, 0.05, h - 0.3, 6);
  for (let bzBar = -9.2; bzBar <= -1.6; bzBar += 0.55) {
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(-3.0, h / 2, bzBar);
    group.add(bar);
  }
  for (let bxBar = -11.8; bxBar <= -3.0; bxBar += 0.55) {
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(bxBar, h / 2, -1.5);
    group.add(bar);
  }
  // Jail cell solid bar colliders
  if (colliders) {
    colliders.push({ minX: bx - 3.25, maxX: bx - 2.75, minZ: bz - 9.5, maxZ: bz - 1.5, type: 'jail_bars' });
    colliders.push({ minX: bx - 12.0, maxX: bx - 3.0, minZ: bz - 1.75, maxZ: bz - 1.25, type: 'jail_bars' });
  }

  group.position.set(bx, baseY, bz);
  return {
    group,
    jailPos: new THREE.Vector3(bx - 7.5, baseY + 0.18, bz - 5.5),
    exitPos: new THREE.Vector3(bx + w / 2 + 2.8, baseY, bz),
  };
}

// === UNIFORMED POLICE OFFICER NPC ===
function createPoliceOfficer(x, z, idx, rand) {
  const A = getBeachAssets();
  const group = new THREE.Group();
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x16284c, roughness: 0.72 });
  const darkPants = new THREE.MeshStandardMaterial({ color: 0x10182b, roughness: 0.82 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.9, roughness: 0.2 });
  const batonMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.5 });
  const skin = A.skinTones[idx % A.skinTones.length];

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), navyMat);
  torso.position.y = 1.16;
  torso.castShadow = true;
  group.add(torso);

  // Gold Police Badge on chest
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), badgeMat);
  badge.position.set(0.11, 1.28, 0.13);
  group.add(badge);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skin);
  head.position.y = 1.62;
  group.add(head);

  // Police Cap with visor!
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.11, 10), navyMat);
  cap.position.y = 1.74;
  group.add(cap);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.12), batonMat);
  visor.position.set(0, 1.70, 0.14);
  group.add(visor);

  const armGeo = new THREE.CylinderGeometry(0.056, 0.05, 0.52, 6);
  armGeo.translate(0, -0.24, 0);
  const armL = new THREE.Mesh(armGeo, navyMat);
  armL.position.set(0.29, 1.40, 0);
  group.add(armL);

  const armR = new THREE.Group();
  armR.position.set(-0.29, 1.40, 0);
  armR.add(new THREE.Mesh(armGeo, navyMat));
  // Police Service Pistol + Muzzle Flash in right hand!
  const gunMesh = new THREE.Group();
  const gGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.065), batonMat);
  gGrip.position.set(0, -0.03, 0);
  gunMesh.add(gGrip);
  const gSlide = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.06, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x2a303c, metalness: 0.8, roughness: 0.25 })
  );
  gSlide.position.set(0, 0.04, 0.09);
  gunMesh.add(gSlide);
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd24d, transparent: true, opacity: 0.95 })
  );
  muzzleFlash.position.set(0, 0.04, 0.26);
  muzzleFlash.visible = false;
  gunMesh.add(muzzleFlash);
  gunMesh.position.set(0, -0.50, 0.02);
  gunMesh.rotation.x = Math.PI / 2;
  gunMesh.visible = false;
  armR.add(gunMesh);
  group.add(armR);

  const legGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.76, 6);
  legGeo.translate(0, -0.38, 0);
  const legL = new THREE.Mesh(legGeo, darkPants);
  legL.position.set(0.12, 0.78, 0);
  group.add(legL);
  const legR = new THREE.Mesh(legGeo, darkPants);
  legR.position.set(-0.12, 0.78, 0);
  group.add(legR);

  const baseY = 0.22;
  const pos = new THREE.Vector3(x, baseY, z);
  group.position.copy(pos);

  return {
    group, armL, armR, legL, legR, gunMesh, muzzleFlash,
    pos, homeX: x, homeZ: z, baseY,
    phase: rand() * Math.PI * 2,
    arrestCooldown: 0,
    fireCooldown: 0,
    flashTimer: 0,
    hp: 100,
    dead: false,
    respawnTimer: 0,
    hitFlash: 0,
  };
}
