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
    // day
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

  // Retro-modern Vice Sun over the ocean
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

  // Sandy Beach (East side)
  const beachGeo = new THREE.PlaneGeometry(110, 820);
  const beachMat = new THREE.MeshStandardMaterial({
    color: 0xe6c896,
    roughness: 0.95,
  });
  const beach = new THREE.Mesh(beachGeo, beachMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(beachStartX + 35, -0.02, 0);
  beach.receiveShadow = true;
  scene.add(beach);

  // Ocean water
  const oceanGeo = new THREE.PlaneGeometry(700, 1200, 32, 32);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0b7b9e,
    roughness: 0.22,
    metalness: 0.35,
    emissive: 0x04283b,
    emissiveIntensity: 0.5,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(oceanStartX + 350, -0.35, 0);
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

    // Subtle ocean shimmer
    ocean.position.y = -0.35 + Math.sin(time * 1.4) * 0.14;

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

function createPalmTree(x, z) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a573b, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x248f48,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  // Slightly curved segmented trunk
  const segments = 5;
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < segments; i++) {
    const segH = 2.4;
    const rTop = 0.36 - i * 0.04;
    const rBot = 0.44 - i * 0.04;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 6), trunkMat);
    seg.position.set(curX, curY + segH / 2, 0);
    seg.rotation.z = -0.05 * i;
    seg.castShadow = true;
    group.add(seg);
    curY += segH - 0.1;
    curX += 0.12 * i;
  }

  // Fronds
  const frondGeo = new THREE.ConeGeometry(0.95, 4.6, 4);
  frondGeo.scale(1, 1, 0.18);
  frondGeo.translate(0, 2.2, 0);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(curX, curY, 0);
    frond.rotation.y = angle;
    frond.rotation.x = 1.05 + (i % 2) * 0.2;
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
