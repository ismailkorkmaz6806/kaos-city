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
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#242630';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 30 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Side white lines
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(10, 0, 4, 256);
  ctx.fillRect(242, 0, 4, 256);

  // Double yellow center line
  ctx.fillStyle = '#f7c948';
  ctx.fillRect(123, 0, 4, 256);
  ctx.fillRect(129, 0, 4, 256);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(66, y, 3, 32);
    ctx.fillRect(187, y, 3, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createBuildingTexture(baseColor, accentColor, isNightLit = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical architectural ribs
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  // Windows grid
  const cols = 6;
  const rows = 16;
  const padX = 10;
  const padY = 10;
  const winW = (256 - padX * (cols + 1)) / cols;
  const winH = (512 - padY * (rows + 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = isNightLit && Math.random() > 0.35;
      if (lit) {
        const warm = Math.random() > 0.3;
        ctx.fillStyle = warm ? '#ffe3a3' : accentColor;
      } else {
        ctx.fillStyle = '#182033';
      }
      const x = padX + c * (winW + padX);
      const y = padY + r * (winH + padY);
      ctx.fillRect(x, y, winW, winH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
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

  // Intersection dark squares so markings don't overlap messily
  const interMat = new THREE.MeshStandardMaterial({ color: 0x22242e, roughness: 0.85 });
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

  // Vice City pastel & neon palette
  const pastelColors = ['#f8b4d9', '#9ae8f5', '#ffd6a5', '#d0bfff', '#fff0db', '#ffadad', '#a9def9'];
  const downtownColors = ['#2b3145', '#343b52', '#263447', '#3b2f4a', '#2d3a4b'];
  const neonPalette = [0xff2ea6, 0x00f0ff, 0xffb830, 0xb84dff, 0x32ff9e];

  // Deterministic pseudo-random helper so city looks cohesive every run
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Pre-build a few shared building textures
  const pastelTextures = pastelColors.map((c, idx) =>
    createBuildingTexture(c, idx % 2 === 0 ? '#5efaff' : '#ff79c6', true)
  );
  const downtownTextures = downtownColors.map((c, idx) =>
    createBuildingTexture(c, idx % 2 === 0 ? '#70f5ff' : '#ffd080', true)
  );

  // Populate city blocks between roads
  for (let gx = -gridHalf; gx < gridHalf; gx++) {
    for (let gz = -gridHalf; gz < gridHalf; gz++) {
      const centerX = (gx + 0.5) * step;
      const centerZ = (gz + 0.5) * step;
      const usable = step - roadWidth - 10; // sidewalk margin

      // Leave one central plaza block open as a Palm Park / Stunt Arena!
      if (gx === 0 && gz === 0) {
        const parkGeo = new THREE.PlaneGeometry(usable + 4, usable + 4);
        const parkMat = new THREE.MeshStandardMaterial({ color: 0x2c6e49, roughness: 0.95 });
        const park = new THREE.Mesh(parkGeo, parkMat);
        park.rotation.x = -Math.PI / 2;
        park.position.set(centerX, 0.06, centerZ);
        scene.add(park);

        // Add palm trees around park corners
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

      // 2x2 sub-buildings per block
      const subCount = isOceanDrive ? 2 : 2;
      const subSize = usable / subCount - 3;

      for (let sx = 0; sx < subCount; sx++) {
        for (let sz = 0; sz < subCount; sz++) {
          const bx = centerX + (sx - 0.5) * (usable / subCount);
          const bz = centerZ + (sz - 0.5) * (usable / subCount);
          const w = subSize * (0.78 + rand() * 0.22);
          const d = subSize * (0.78 + rand() * 0.22);

          let h;
          let tex;
          if (isOceanDrive) {
            // Iconic Art Deco hotels (medium height, pastel + bright neon)
            h = 16 + rand() * 26;
            tex = pastelTextures[Math.floor(rand() * pastelTextures.length)];
          } else if (isDowntown) {
            // Tall skyscrapers
            h = 42 + rand() * 68;
            tex = downtownTextures[Math.floor(rand() * downtownTextures.length)];
          } else {
            // Mixed midtown
            h = 18 + rand() * 38;
            tex = rand() > 0.45
              ? pastelTextures[Math.floor(rand() * pastelTextures.length)]
              : downtownTextures[Math.floor(rand() * downtownTextures.length)];
          }

          const bGeo = new THREE.BoxGeometry(w, h, d);
          const bMat = new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.6,
            metalness: 0.15,
          });
          const building = new THREE.Mesh(bGeo, bMat);
          building.position.set(bx, h / 2, bz);
          building.castShadow = true;
          building.receiveShadow = true;
          scene.add(building);

          // Neon roof trim on Ocean Drive & selected skyscrapers
          if (isOceanDrive || rand() > 0.42) {
            const neonColor = neonPalette[Math.floor(rand() * neonPalette.length)];
            const neonMat = new THREE.MeshStandardMaterial({
              color: neonColor,
              emissive: neonColor,
              emissiveIntensity: 2.2,
              roughness: 0.2,
            });
            neonMaterials.push(neonMat);
            const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.85, d + 0.6), neonMat);
            trim.position.set(bx, h - 0.8, bz);
            scene.add(trim);

            // Vertical neon accent bar on Ocean Drive hotels
            if (isOceanDrive) {
              const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, h * 0.72, 0.65), neonMat);
              vBar.position.set(bx + w / 2 + 0.25, h * 0.48, bz);
              scene.add(vBar);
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
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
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
