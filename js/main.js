import * as THREE from 'three';
import { buildWorld } from './world.js?v=40';
import { PlayerCar } from './car.js?v=39';
import { createTrafficSystem } from './traffic.js?v=40';
import { PlayerCharacter } from './player.js?v=39';
import { CarAudio } from './audio.js?v=32';
import { GameHUD } from './hud.js?v=38';
import { FallbackCanvasRenderer } from './fallback2d.js';

// Renderer & Scene (tries WebGL 3D first, falls back cleanly to 2.5D Canvas if GPU/WebGL is disabled)
const container = document.getElementById('game-container');
let renderer = null;
let fallbackRenderer = null;
let useWebGL = false;

try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  useWebGL = true;
} catch {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, failIfMajorPerformanceCaveat: false });
    useWebGL = true;
  } catch (err) {
    console.warn('WebGL devre dışı, 2.5D Canvas motoru başlatılıyor:', err);
    fallbackRenderer = new FallbackCanvasRenderer(container);
    useWebGL = false;
  }
}

if (useWebGL) {
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);
}

if (!useWebGL) {
  const warn = document.getElementById('webgl-warning');
  if (warn) warn.classList.remove('hidden');
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.08, 1400);

// High-Dynamic-Range Procedural 360° Sky & City Bounce PMREM Environment Map (60 FPS)
let pmremGen = null;
let currentEnvRT = null;
if (useWebGL) {
  pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
}

function updateEnvironmentReflections(mode) {
  if (!pmremGen) return;
  const presets = {
    sunset: {
      exposure: 0.96,
      stops: ['#120628', '#3c1458', '#a62c6a', '#ff6b72', '#ffc278', '#22172c'],
      sunColor: 0xffe4a8, sunIntensity: 4.5,
      neonA: 0xff3ea5, neonB: 0x26f0ff,
    },
    night: {
      exposure: 1.08,
      stops: ['#03030c', '#0b0822', '#1d103b', '#3a1554', '#181026', '#080710'],
      sunColor: 0x88aaff, sunIntensity: 2.0,
      neonA: 0xff2ea6, neonB: 0x00f5ff,
    },
    day: {
      exposure: 0.88,
      stops: ['#0b5fc2', '#2f98f5', '#7fd4ff', '#d6f2ff', '#f7fbff', '#3a4252'],
      sunColor: 0xffffff, sunIntensity: 4.8,
      neonA: 0xeaf7ff, neonB: 0xb8e4ff,
    },
  };
  const cfg = presets[mode] || presets.sunset;
  renderer.toneMappingExposure = cfg.exposure;

  const envScene = new THREE.Scene();
  const skyC = document.createElement('canvas');
  skyC.width = 64;
  skyC.height = 256;
  const sctx = skyC.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, cfg.stops[0]);
  grad.addColorStop(0.24, cfg.stops[1]);
  grad.addColorStop(0.42, cfg.stops[2]);
  grad.addColorStop(0.50, cfg.stops[3]);
  grad.addColorStop(0.55, cfg.stops[4]);
  grad.addColorStop(1.0, cfg.stops[5]);
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 256);
  const skyTex = new THREE.CanvasTexture(skyC);
  skyTex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(30, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  envScene.add(dome);

  const sunMat = new THREE.MeshBasicMaterial({ color: cfg.sunColor });
  sunMat.color.multiplyScalar(cfg.sunIntensity);
  const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), sunMat);
  sunMesh.position.set(16, 7.5, -10);
  sunMesh.lookAt(0, 0, 0);
  envScene.add(sunMesh);

  const cardGeo = new THREE.PlaneGeometry(14, 4);
  const addCard = (hex, mult, x, y, z) => {
    const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
    m.color.multiplyScalar(mult);
    const mesh = new THREE.Mesh(cardGeo, m);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };
  addCard(cfg.neonA, 2.2, -16, 3.5, 4);
  addCard(cfg.neonB, 2.2, 16, 3.5, 8);

  if (currentEnvRT) currentEnvRT.dispose();
  currentEnvRT = pmremGen.fromScene(envScene, 0.03);
  scene.environment = currentEnvRT.texture;
  skyTex.dispose();
}

updateEnvironmentReflections('sunset');

// Build GTA 6 / Vice Leonida world, car, on-foot character, traffic, audio, HUD
const world = buildWorld(scene);
const car = new PlayerCar(scene);
const player = new PlayerCharacter(scene);
const traffic = createTrafficSystem(scene, world.roadCoords, 23);
const audio = new CarAudio();
const hud = new GameHUD();
const interactPrompt = document.getElementById('interact-prompt');
const actionToast = document.getElementById('action-toast');
const crosshairEl = document.getElementById('crosshair');
let actionToastTimer = 0;
let isOnFoot = false;
let footCamYaw = car.heading;
let lastDriftCashScore = 0;

player.onNpcKill = (npc, reward) => {
  showActionToast(
    npc.isKeko ? `💥 Kel Keko etkisiz hale getirildi! +$${reward}` : `💥 NPC vuruldu! +$${reward}`,
    2.4
  );
};

player.onSpecialHit = (kind) => {
  if (kind === 'police_down') {
    showActionToast(`🚨 Polis memurunu vurdun! Takviye polisler geliyor! (${'★'.repeat(player.wantedLevel)})`, 2.8);
  } else if (kind === 'police_hit') {
    showActionToast(`🚨 Polise ateş ettin! (${'★'.repeat(player.wantedLevel)})`, 2.0);
  } else if (kind === 'animal') {
    showActionToast(`🚨 Hayvana ateş ettin! Polis peşinde! (${'★'.repeat(player.wantedLevel)})`, 2.2);
  } else if (kind === 'bird') {
    showActionToast(`🐦 Kuşu vurdun! (${'★'.repeat(player.wantedLevel)})`, 2.0);
  }
};

function handlePoliceDeploy(cruiser, wantedLevel) {
  const count = wantedLevel >= 3 ? 2 : 1;
  world.deployOfficerFromCruiser(cruiser.pos.x, cruiser.pos.z, cruiser.heading, count);
  showActionToast(
    count > 1
      ? '🚓 Polis arabası durdu, 2 polis memuru arabadan inip peşine düştü!'
      : '🚓 Polis arabası durdu, polis memuru seni yakalamak için indi!',
    2.4
  );
}

function onWorldEvent(type, payload) {
  if (type === 'player_punched') {
    player.health = Math.max(0, player.health - 8);
    try { audio.init(); } catch {}
    audio.playImpact(14);
    if (player.health <= 0) {
      player.health = 100;
      player.energy = 100;
      player.wantedLevel = 0;
      player.money = Math.max(0, player.money - 100);
      player.pos.set(car.pos.x + 3, 0.24, car.pos.z);
      showActionToast('🏥 Bayıldın! Hastanede iyileştin (-$100)', 3.2);
    } else {
      const who = payload && payload.isKeko ? 'Kel Keko' : 'NPC';
      showActionToast(`👊 ${who} sana yumruk attı! (-8 CAN • Karşılık ver: Sol Tık / [J])`, 2.0);
    }
  } else if (type === 'npc_arrested') {
    showActionToast('🚓 Polis kavga eden bir kekoyu yakalayıp Polis Merkezi\'nde hapse attı!', 3.2);
  } else if (type === 'police_shot') {
    try { audio.init(); } catch {}
    audio.playGunshot();
    // Spawn visible tracer from police pistol toward player + apply damage!
    if (payload && payload.cop && payload.targetPos) {
      const start = payload.cop.pos.clone().add(new THREE.Vector3(0, 1.38, 0));
      const dir = payload.targetPos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(start).normalize();
      const tr = new THREE.Mesh(player.bulletGeo, new THREE.MeshBasicMaterial({ color: 0xff5533 }));
      tr.position.copy(start);
      tr.lookAt(start.clone().add(dir));
      scene.add(tr);
      player.bullets.push({ mesh: tr, vel: dir.multiplyScalar(110), life: 0, maxLife: 0.35 });
    }
    if (Math.random() < 0.55) {
      player.health = Math.max(0, player.health - 6);
      if (player.health <= 0) {
        player.health = 100;
        player.energy = 100;
        player.wantedLevel = 0;
        player.money = Math.max(0, player.money - 100);
        showActionToast('🏥 Polis çatışmasında yaralandın! Hastanede iyileştin (-$100)', 3.2);
      } else {
        showActionToast('🔫 Polis sana ateş etti! (-6 CAN)', 1.5);
      }
    }
  } else if (type === 'player_arrested') {
    // If arrested while driving slowly, pull player out of car into jail cell!
    if (!isOnFoot) {
      if (car.speedKmh > 14) return; // Fast car escapes arrest!
      car.vel.set(0, 0, 0);
      car.setCockpitView(false);
      player.enterOnFoot(car);
      isOnFoot = true;
    }
    const fine = player.sendToJail(payload);
    if (crosshairEl) crosshairEl.classList.add('hidden');
    showActionToast(`🚨 YAKALANDIN (BUSTED)! Polis seni hapse attı (-$${fine} kefalet, 6 sn)`, 4.5);
  }
}

function showActionToast(msg, duration = 2.6) {
  if (!actionToast) return;
  actionToast.textContent = msg;
  actionToast.classList.remove('hidden');
  actionToastTimer = duration;
}

function findNearestByType(types) {
  if (!world.interactables || !isOnFoot) return null;
  let best = null;
  let bestDist = Infinity;
  for (const item of world.interactables) {
    if (!types.includes(item.type)) continue;
    const d = Math.hypot(player.pos.x - item.x, player.pos.z - item.z);
    if (d < (item.radius || 2.35) && d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

function findNearestPet() {
  if (!world.groundAnimals || !isOnFoot) return null;
  let best = null;
  let bestDist = Infinity;
  for (const a of world.groundAnimals) {
    const d = Math.hypot(player.pos.x - a.group.position.x, player.pos.z - a.group.position.z);
    if (d < 2.8 && d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return best;
}

// [E] Pet Cat/Dog, Refill Pet Food Bowl, or Sit/Lounge/Stand up
function handleSitInteract() {
  if (!gameStarted || !isOnFoot) return;
  if (player.sitState) {
    player.standUp();
    return;
  }

  // 1. Pet nearby dog or cat!
  const pet = findNearestPet();
  if (pet) {
    pet.happyTimer = 3.2;
    pet.group.rotation.y = Math.atan2(player.pos.x - pet.group.position.x, player.pos.z - pet.group.position.z);
    player.startPetting(pet.group.position, true);
    player.money += 25;
    const msg = pet.species === 'dog'
      ? '🐶 Köpeği sevdin! Çok mutlu oldu! (+$25) ❤️'
      : '🐱 Kediyi sevdin! Mırlıyor... (+$25) ❤️';
    showActionToast(msg, 2.8);
    return;
  }

  // 2. Refill nearby pet food bowl!
  const bowl = findNearestByType(['pet_bowl']);
  if (bowl) {
    if (bowl.kibble) bowl.kibble.scale.set(1.15, 0.62, 1.15);
    player.startPetting({ x: bowl.x, y: bowl.y, z: bowl.z }, false);
    player.money += 25;
    showActionToast('🥣 Mama kabını taze mamayla doldurdun! (+$25)', 2.6);
    return;
  }

  // 3. Sit on lounger / sofa / bed
  const seat = findNearestByType(['lounger', 'sofa']);
  if (!seat) return;
  player.sitOn(seat);
  const msg = seat.type === 'sofa'
    ? 'Koltuğa oturdun! (Kalkmak için [E] veya WASD • Sigara: [K])'
    : 'Şezlongda keyif zamanı! (Kalkmak için [E] veya WASD • Sigara: [K])';
  showActionToast(msg, 3.0);
}

// [Q] Eat Fruit from Fruit Platter (separate from sitting & cocktail!)
function handleEatFruit() {
  if (!gameStarted || !isOnFoot) return;
  const table = findNearestByType(['fruit_table']);
  if (!table) return;
  if (table.eatenCount < table.fruits.length) {
    const colors = [0xe63956, 0xff8c24, 0xf2c94c];
    const fruitNames = ['Karpuz', 'Portakal', 'Ananas'];
    const idx = table.eatenCount;
    table.fruits[idx].visible = false;
    table.eatenCount += 1;
    if (table.eatenCount >= table.fruits.length) {
      table.respawnAt = clock.elapsedTime + 12.0;
    }
    player.startEatingFruit(colors[idx % colors.length]);
    player.health = Math.min(100, player.health + 15);
    player.energy = Math.min(100, player.energy + 30);
    showActionToast(`🍉 ${fruitNames[idx % fruitNames.length]} yiyorsun! (+15 CAN • +30 ENERJİ)`, 2.4);
  } else {
    showActionToast('Meyve tabağı boşaldı! Birazdan yenilenecek...', 2.0);
  }
}

// [X] Drink Cocktail from Table (separate from fruit & sitting!)
function handleDrinkCocktail() {
  if (!gameStarted || !isOnFoot) return;
  const table = findNearestByType(['fruit_table']);
  if (!table || !table.cups) return;
  if (table.drunkCount < table.cups.length) {
    table.cups[table.drunkCount].visible = false;
    table.drunkCount += 1;
    if (table.drunkCount >= table.cups.length) {
      table.cupRespawnAt = clock.elapsedTime + 12.0;
    }
    player.startDrinkingCocktail();
    player.health = Math.min(100, player.health + 20);
    player.energy = Math.min(100, player.energy + 40);
    showActionToast('🍹 Soğuk tropikal kokteyl içiyorsun! (+20 CAN • +40 ENERJİ)', 2.4);
  } else {
    showActionToast('Kokteyller bitti! Yeni kokteyller hazırlanıyor...', 2.0);
  }
}

// [K] Pull Cigarette from Pocket -> Put in Mouth -> Puff with 3D Smoke on every press!
function handleSmokeCigarette() {
  if (!gameStarted || !isOnFoot) return;
  const res = player.useCigarette();
  if (res.status === 'water') {
    showActionToast('Suda yüzerken sigara yakamazsın!', 2.0);
  } else if (res.status === 'lit') {
    showActionToast(`🚬 Cebinden sigara çıkarıp yaktın! (Tekrar çekmek için [K] • ${res.puffsLeft} nefes)`, 2.8);
  } else if (res.status === 'puff') {
    showActionToast(`💨 Derin bir nefes çektin... (Kalan: ${res.puffsLeft} nefes • [K])`, 2.0);
  } else if (res.status === 'last_puff') {
    showActionToast('🚬 Son nefesi çektin, sigara bitti! (Yenisi için [K])', 2.4);
  }
}

// [G] Equip/Holster Pistol on foot; [Left Click] or [J] to Fire!
function handleToggleGun() {
  if (!gameStarted || !isOnFoot) return;
  const equipped = player.toggleGun();
  if (crosshairEl) crosshairEl.classList.toggle('hidden', !equipped);
  showActionToast(equipped ? '🔫 Silahı çektin! (Ateş: Sol Tık veya [J] • Kılıf: [G])' : 'Silahı kılıfa koydun.', 2.4);
}

function handleShoot() {
  if (!gameStarted || !isOnFoot) return;
  if (player.hasGun) {
    const fired = player.fireGun(footCamYaw + mouseLookYaw, mouseLookPitch, world, traffic.cars);
    if (fired) {
      try { audio.init(); } catch {}
      audio.playGunshot();
    }
  } else {
    // Unarmed melee punch!
    const hitNpc = player.throwPunch(footCamYaw + mouseLookYaw, world);
    if (hitNpc) {
      try { audio.init(); } catch {}
      audio.playImpact(18);
      if (!hitNpc.dead) {
        showActionToast(hitNpc.isKeko ? '👊 Kel Kekoya yumruk attın!' : '👊 Vatandaşa yumruk attın! (Polis dikkat!)', 1.8);
      }
    }
  }
}

// Input State
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  handbrake: false,
  nitro: false,
};

let gameStarted = false;

// 6 GTA 6 Style Camera Modes (C to cycle, or keys 1-6 directly!)
const CAM_MODES = [
  { id: 'chase',    label: '1: GTA Takip',   dist: 6.8,  height: 2.15, lookAhead: 8.5,  fov: 62 },
  { id: 'far',      label: '2: Geniş',       dist: 10.6, height: 3.45, lookAhead: 10.0, fov: 65 },
  { id: 'cockpit',  label: '3: Kokpit (İç)', dist: 0.0,  height: 1.18, lookAhead: 24.0, fov: 64 },
  { id: 'hood',     label: '4: Kaput',       dist: -0.35, height: 1.48, lookAhead: 24.0, fov: 72 },
  { id: 'cinematic',label: '5: Sinematik',   dist: 8.2,  height: 1.9,  lookAhead: 1.5,  fov: 52 },
  { id: 'chopper',  label: '6: Helikopter',  dist: 7.5,  height: 22.0, lookAhead: 4.0,  fov: 58 },
];
let camModeIdx = 0;

// Mouse orbit offset (drag mouse to orbit 360° horizontally & vertically, scroll to zoom!)
let mouseLookYaw = 0;
let mouseLookPitch = 0;
let camZoomOffset = 0;
let isDraggingMouse = false;
let lastMouseX = 0;
let lastMouseY = 0;
let lookBackHeld = false;

// Time of Day cycle
const TIME_MODES = [
  { id: 'sunset', label: 'Gün Batımı' },
  { id: 'night', label: 'Neon Gece' },
  { id: 'day', label: 'Gündüz' },
];
let timeModeIdx = 0;

function setCameraMode(idx) {
  camModeIdx = ((idx % CAM_MODES.length) + CAM_MODES.length) % CAM_MODES.length;
  const mode = CAM_MODES[camModeIdx];
  if (!isOnFoot) car.setCockpitView(mode.id === 'cockpit');
  hud.setCamLabel(mode.label);
  document.querySelectorAll('.cam-pill').forEach((btn, i) => {
    btn.classList.toggle('active', i === camModeIdx);
  });
}

function cycleCamera() {
  setCameraMode(camModeIdx + 1);
}

function cycleTimeOfDay() {
  timeModeIdx = (timeModeIdx + 1) % TIME_MODES.length;
  const mode = TIME_MODES[timeModeIdx];
  world.setTimeOfDay(mode.id);
  updateEnvironmentReflections(mode.id);
  if (fallbackRenderer) fallbackRenderer.setTimeOfDay(mode.id);
  hud.setTimeLabel(mode.label);
}

function cycleCarColor() {
  car.cycleColor();
}

function resetCar() {
  if (isOnFoot) {
    player.exitOnFoot();
    isOnFoot = false;
    car.setCockpitView(CAM_MODES[camModeIdx].id === 'cockpit');
    if (interactPrompt) interactPrompt.classList.add('hidden');
  }
  car.restoreOwnCar();
  car.reset();
  mouseLookYaw = 0;
}

function findNearestTrafficCar() {
  if (!isOnFoot || !traffic || !traffic.cars) return null;
  let best = null;
  let bestDist = 5.4;
  for (const tc of traffic.cars) {
    const d = Math.hypot(player.pos.x - tc.pos.x, player.pos.z - tc.pos.z);
    if (d < bestDist) {
      bestDist = d;
      best = tc;
    }
  }
  return best;
}

function toggleOnFoot() {
  if (!gameStarted || player.inJail) return;
  if (!isOnFoot) {
    car.vel.multiplyScalar(0.15);
    car.isDrifting = false;
    car.isNitro = false;
    isOnFoot = true;
    car.setCockpitView(false);
    player.enterOnFoot(car);
    footCamYaw = car.heading;
    mouseLookYaw = 0;
    mouseLookPitch = 0.14;
  } else {
    const distToCar = player.pos.distanceTo(car.pos);
    const nearTraffic = findNearestTrafficCar();
    const distToTraffic = nearTraffic
      ? Math.hypot(player.pos.x - nearTraffic.pos.x, player.pos.z - nearTraffic.pos.z)
      : Infinity;

    if (nearTraffic && distToTraffic < distToCar) {
      // CARJACK! Pull NPC driver out onto the street & steal their vehicle!
      const vNames = {
        police: '🚓 Polis Arabasını',
        taxi: '🚕 Sarı Taksiyi',
        bus: '🚌 Şehir Otobüsünü',
        challenger: '🔥 Challenger\'ı',
        sedan: '🚗 Aracı',
      };
      const vLabel = vNames[nearTraffic.vehicleType] || '🚗 Aracı';
      world.spawnEjectedDriver(nearTraffic.pos.x, nearTraffic.pos.z, nearTraffic.heading);
      car.hijackTrafficVehicle(nearTraffic);
      player.exitOnFoot();
      isOnFoot = false;
      player.addWanted(nearTraffic.vehicleType === 'police' ? 2 : 1);
      // Force chase view for non-Challenger hijacked vehicles
      if (nearTraffic.vehicleType !== 'challenger' && CAM_MODES[camModeIdx].id === 'cockpit') {
        setCameraMode(0);
      } else {
        car.setCockpitView(CAM_MODES[camModeIdx].id === 'cockpit');
      }
      mouseLookYaw = 0;
      mouseLookPitch = 0;
      if (interactPrompt) interactPrompt.classList.add('hidden');
      if (crosshairEl) crosshairEl.classList.add('hidden');
      showActionToast(`${vLabel} çaldın! Sürücüyü dışarı indirdin! (Kendi aracın için [R])`, 3.4);
    } else if (distToCar < 6.5) {
      player.exitOnFoot();
      isOnFoot = false;
      car.setCockpitView(CAM_MODES[camModeIdx].id === 'cockpit');
      mouseLookYaw = 0;
      mouseLookPitch = 0;
      if (interactPrompt) interactPrompt.classList.add('hidden');
      if (crosshairEl) crosshairEl.classList.add('hidden');
    }
  }
}

// Start / Showroom UI & ARABALARIM Customizer
const startScreen = document.getElementById('start-screen');
const hudEl = document.getElementById('hud');
const garagePanel = document.getElementById('garage-panel');
const btnGarageTab = document.getElementById('btn-garage-tab');
const btnGarageClose = document.getElementById('btn-garage-close');
const btnViewExt = document.getElementById('btn-view-ext');
const btnViewInt = document.getElementById('btn-view-int');
let showroomView = 'exterior'; // 'exterior' | 'interior'

function setShowroomView(view) {
  showroomView = view;
  if (btnViewExt) btnViewExt.classList.toggle('active', view === 'exterior');
  if (btnViewInt) btnViewInt.classList.toggle('active', view === 'interior');
  car.setCockpitView(view === 'interior');
}

function toggleGaragePanel(forceState) {
  if (!garagePanel) return;
  const open = typeof forceState === 'boolean' ? forceState : garagePanel.classList.contains('hidden');
  garagePanel.classList.toggle('hidden', !open);
  if (btnGarageTab) btnGarageTab.classList.toggle('active', open);
  if (!open) setShowroomView('exterior');
}

if (btnGarageTab) btnGarageTab.addEventListener('click', () => toggleGaragePanel());
if (btnGarageClose) btnGarageClose.addEventListener('click', () => toggleGaragePanel(false));
if (btnViewExt) btnViewExt.addEventListener('click', () => setShowroomView('exterior'));
if (btnViewInt) btnViewInt.addEventListener('click', () => setShowroomView('interior'));

function bindSwatchGroup(containerId, onPick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.querySelectorAll('.swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.querySelectorAll('.swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const hex = Number(btn.dataset.hex);
      const isOrig = btn.dataset.orig === '1';
      onPick(hex, isOrig);
    });
  });
}

bindSwatchGroup('paint-swatches', (hex) => car.setPaintColor(hex));
bindSwatchGroup('seat-swatches', (hex, isOrig) => {
  car.setSeatColor(hex, isOrig);
  setShowroomView('interior');
});
bindSwatchGroup('dash-swatches', (hex, isOrig) => {
  car.setDashColor(hex, isOrig);
  setShowroomView('interior');
});
bindSwatchGroup('rim-swatches', (hex) => {
  car.setRimColor(hex);
  setShowroomView('exterior');
});

function startGame() {
  if (gameStarted) return;
  startScreen.classList.add('hidden');
  hudEl.classList.remove('hidden');
  gameStarted = true;
  car.setCockpitView(CAM_MODES[camModeIdx].id === 'cockpit');
  try {
    audio.init();
  } catch (e) {
    console.warn('Audio init skipped:', e);
  }
}

document.getElementById('start-btn').addEventListener('click', startGame);

// HUD Quick Action Buttons
document.getElementById('btn-cam').addEventListener('click', cycleCamera);
document.getElementById('btn-time').addEventListener('click', cycleTimeOfDay);
document.getElementById('btn-color').addEventListener('click', cycleCarColor);
document.getElementById('btn-reset').addEventListener('click', resetCar);
document.querySelectorAll('.cam-pill').forEach((btn) => {
  btn.addEventListener('click', () => setCameraMode(Number(btn.dataset.cam)));
});

// Keyboard Listeners
window.addEventListener('keydown', (e) => {
  if (!gameStarted && (e.code === 'Enter' || e.code === 'Space')) {
    startGame();
    return;
  }

  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = true;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = true;
      break;
    case 'Space':
      input.handbrake = true;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.nitro = true;
      break;
    case 'KeyC':
      cycleCamera();
      break;
    case 'Digit1': setCameraMode(0); break;
    case 'Digit2': setCameraMode(1); break;
    case 'Digit3': setCameraMode(2); break;
    case 'Digit4': setCameraMode(3); break;
    case 'Digit5': setCameraMode(4); break;
    case 'Digit6': setCameraMode(5); break;
    case 'KeyQ':
      if (isOnFoot) {
        handleEatFruit();
      } else {
        lookBackHeld = true;
      }
      break;
    case 'KeyV':
      lookBackHeld = true;
      break;
    case 'KeyX':
      if (isOnFoot) handleDrinkCocktail();
      break;
    case 'KeyK':
      if (isOnFoot) handleSmokeCigarette();
      break;
    case 'KeyT':
      cycleTimeOfDay();
      break;
    case 'KeyG':
      if (isOnFoot) {
        handleToggleGun();
      } else {
        cycleCarColor();
      }
      break;
    case 'KeyJ':
      if (isOnFoot) handleShoot();
      break;
    case 'KeyR':
      resetCar();
      break;
    case 'KeyM': {
      try { audio.init(); } catch {}
      const on = audio.toggleMute();
      hud.setAudioLabel(on);
      break;
    }
    case 'KeyN':
      car.cycleRadio();
      break;
    case 'KeyF':
      toggleOnFoot();
      break;
    case 'KeyE':
      handleSitInteract();
      break;
    case 'KeyH':
      hud.toggleControlsHint();
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = false;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = false;
      break;
    case 'Space':
      input.handbrake = false;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.nitro = false;
      break;
    case 'KeyQ':
    case 'KeyV':
      lookBackHeld = false;
      break;
  }
});

// Mouse drag to orbit camera 360° (horizontal & vertical) + quick left-click to shoot when holding gun!
const activeCanvas = useWebGL ? renderer.domElement : fallbackRenderer.canvas;
let mouseDownX = 0;
let mouseDownY = 0;
activeCanvas.addEventListener('mousedown', (e) => {
  if (!gameStarted) return;
  if (e.button === 0) {
    isDraggingMouse = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    mouseDownX = e.clientX;
    mouseDownY = e.clientY;
  }
});
window.addEventListener('mouseup', (e) => {
  if (isDraggingMouse && e.button === 0) {
    const moved = Math.hypot(e.clientX - mouseDownX, e.clientY - mouseDownY);
    if (moved < 6 && isOnFoot) {
      handleShoot();
    }
  }
  isDraggingMouse = false;
});
window.addEventListener('mousemove', (e) => {
  if (!isDraggingMouse) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  mouseLookYaw -= dx * 0.0065;
  mouseLookPitch = THREE.MathUtils.clamp(mouseLookPitch + dy * 0.005, -0.35, 0.85);
});
activeCanvas.addEventListener('wheel', (e) => {
  if (!gameStarted) return;
  camZoomOffset = THREE.MathUtils.clamp(camZoomOffset + e.deltaY * 0.004, -2.5, 6.0);
}, { passive: true });

// Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  if (useWebGL) {
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
});

// Camera tracking vectors
const camPos = new THREE.Vector3(270, 6, 152);
const camLookTarget = new THREE.Vector3(270, 1.5, 140);
let smoothedCamHeading = car.heading;

function updateCamera(dt, elapsed) {
  if (!gameStarted) {
    if (showroomView === 'interior') {
      // Smooth interior showroom angle showcasing tan/custom seats, dash, gauges, and console!
      const fwdX = Math.sin(car.heading);
      const fwdZ = Math.cos(car.heading);
      const leftX = Math.cos(car.heading);
      const leftZ = -Math.sin(car.heading);
      const sway = Math.sin(elapsed * 0.45) * 0.12;
      camera.fov += (62 - camera.fov) * Math.min(1, 6 * dt);
      camera.updateProjectionMatrix();
      camera.position.set(
        car.pos.x + fwdX * (-0.34) + leftX * (0.22 + sway),
        car.pos.y + 0.99,
        car.pos.z + fwdZ * (-0.34) + leftZ * (0.22 + sway)
      );
      camera.lookAt(
        car.pos.x + fwdX * 0.45 + leftX * 0.04,
        car.pos.y + 0.72,
        car.pos.z + fwdZ * 0.45 + leftZ * 0.04
      );
      return;
    }
    const angle = elapsed * 0.25 + 0.6;
    camera.fov += (55 - camera.fov) * Math.min(1, 6 * dt);
    camera.updateProjectionMatrix();
    camera.position.set(
      car.pos.x + Math.sin(angle) * 6.8,
      car.pos.y + 2.05,
      car.pos.z + Math.cos(angle) * 6.8
    );
    camera.lookAt(car.pos.x, car.pos.y + 0.78, car.pos.z);
    return;
  }

  if (isOnFoot) {
    // Detect if player is inside an enterable house so camera stays comfortably below ceiling!
    let insideHouse = false;
    for (const b of world.mapBuildings) {
      if (b.isEnterable && Math.abs(player.pos.x - b.x) < b.w * 0.52 && Math.abs(player.pos.z - b.z) < b.d * 0.52) {
        insideHouse = true;
        break;
      }
    }

    // GTA-style 3rd-person on-foot, indoor & swimming follow camera
    const viewAngle = footCamYaw + mouseLookYaw;
    const fwdX = Math.sin(viewAngle);
    const fwdZ = Math.cos(viewAngle);
    const baseDist = insideHouse ? 3.1 : 4.8;
    const dist = Math.max(2.2, baseDist + camZoomOffset * (insideHouse ? 0.4 : 1.0));
    const maxH = insideHouse ? 3.2 : 8.0;
    const height = THREE.MathUtils.clamp((insideHouse ? 1.75 : 2.25) + mouseLookPitch * 2.8, 0.8, maxH);

    camera.fov += ((insideHouse ? 68 : 62) - camera.fov) * Math.min(1, 6 * dt);
    camera.updateProjectionMatrix();

    const desiredPos = new THREE.Vector3(
      player.pos.x - fwdX * dist,
      Math.max(0.45, player.pos.y + height),
      player.pos.z - fwdZ * dist
    );
    camPos.lerp(desiredPos, Math.min(1, 11 * dt));
    camera.position.copy(camPos);

    const lookY = player.isSwimming
      ? player.pos.y + 0.35
      : (player.sitState ? player.pos.y + 0.85 : player.pos.y + 1.38);
    const desiredTarget = new THREE.Vector3(
      player.pos.x + fwdX * 1.4,
      lookY,
      player.pos.z + fwdZ * 1.4
    );
    camLookTarget.lerp(desiredTarget, Math.min(1, 14 * dt));
    camera.lookAt(camLookTarget);
    return;
  }

  const mode = CAM_MODES[camModeIdx];

  if (!isDraggingMouse && Math.abs(car.forwardSpeed) > 3 && mode.id !== 'cinematic') {
    mouseLookYaw *= Math.exp(-3.2 * dt);
    mouseLookPitch *= Math.exp(-3.2 * dt);
  }

  let diff = car.heading - smoothedCamHeading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const followRate = (mode.id === 'hood' || mode.id === 'bumper') ? 22 : 7.0;
  smoothedCamHeading += diff * Math.min(1, followRate * dt);

  const speedRatio = Math.min(1, car.speedKmh / 240);
  const targetFov = mode.fov + speedRatio * 14 + (car.isNitro ? 11 : 0);
  camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * dt);
  camera.updateProjectionMatrix();

  const carFwdX = Math.sin(car.heading);
  const carFwdZ = Math.cos(car.heading);

  if (mode.id === 'cockpit') {
    // AAA Driver's Eye POV with Speed-Based Micro-Shake, G-Force Lean & Collision Jolt!
    const leftX = Math.cos(car.heading);
    const leftZ = -Math.sin(car.heading);

    const shakeAmp = 0.0012 + speedRatio * 0.0065 + (car.isNitro ? 0.006 : 0) + (car.collisionImpact > 4 ? 0.025 : 0);
    const shakeX = Math.sin(elapsed * 43.0) * shakeAmp;
    const shakeY = Math.cos(elapsed * 57.0) * shakeAmp * 0.85;
    const gPullback = (car.isNitro ? -0.045 : 0) - speedRatio * 0.02;
    const gLean = THREE.MathUtils.clamp(car.lateralSpeed * 0.0035, -0.045, 0.045);

    const seatForward = -0.24 + gPullback;
    const seatLeft = 0.33 + gLean + shakeX;
    const eyeX = car.pos.x + carFwdX * seatForward + leftX * seatLeft;
    const eyeY = car.pos.y + 0.945 + shakeY;
    const eyeZ = car.pos.z + carFwdZ * seatForward + leftZ * seatLeft;
    camera.position.set(eyeX, eyeY, eyeZ);

    const lookAngle = car.heading + mouseLookYaw + (lookBackHeld ? Math.PI : 0);
    const lx = Math.sin(lookAngle);
    const lz = Math.cos(lookAngle);
    camera.lookAt(
      eyeX + lx * 26 - leftX * 0.56,
      eyeY - 2.19 - mouseLookPitch * 6 + shakeY * 4.0,
      eyeZ + lz * 26 - leftZ * 0.56
    );
  } else if (mode.id === 'hood') {
    const dirSign = lookBackHeld ? -1 : 1;
    const offsetZ = 0.35;
    camera.position.set(
      car.pos.x + carFwdX * offsetZ * dirSign,
      car.pos.y + mode.height,
      car.pos.z + carFwdZ * offsetZ * dirSign
    );
    camera.lookAt(
      car.pos.x + carFwdX * 26 * dirSign,
      car.pos.y + 1.25,
      car.pos.z + carFwdZ * 26 * dirSign
    );
  } else if (mode.id === 'cinematic') {
    // GTA Cinematic sweeping camera that glides dramatically around the car
    const sweepAngle = smoothedCamHeading + Math.sin(elapsed * 0.35) * 1.15 + 0.55 + mouseLookYaw;
    const cx = Math.sin(sweepAngle);
    const cz = Math.cos(sweepAngle);
    const d = mode.dist + camZoomOffset;
    const desiredPos = new THREE.Vector3(
      car.pos.x + cx * d,
      car.pos.y + mode.height + Math.sin(elapsed * 0.5) * 0.5 + mouseLookPitch * 3.0,
      car.pos.z + cz * d
    );
    camPos.lerp(desiredPos, Math.min(1, 5.5 * dt));
    camera.position.copy(camPos);
    camLookTarget.lerp(new THREE.Vector3(car.pos.x, car.pos.y + 0.95, car.pos.z), Math.min(1, 8 * dt));
    camera.lookAt(camLookTarget);
  } else {
    // Chase / Far / Chopper cameras with Look-Back (Q/V) + Mouse Orbit + Zoom
    const lookBackOffset = lookBackHeld ? Math.PI : 0;
    const viewAngle = smoothedCamHeading + mouseLookYaw + lookBackOffset;
    const fwdX = Math.sin(viewAngle);
    const fwdZ = Math.cos(viewAngle);

    const dynamicDist = Math.max(3.5, mode.dist + camZoomOffset + speedRatio * 1.6 + (car.isNitro ? 1.3 : 0));
    const pitchHeight = mode.id === 'chopper' ? 0 : mouseLookPitch * 4.5;
    const desiredPos = new THREE.Vector3(
      car.pos.x - fwdX * dynamicDist,
      Math.max(0.7, car.pos.y + mode.height + pitchHeight + speedRatio * 0.35),
      car.pos.z - fwdZ * dynamicDist
    );

    camPos.lerp(desiredPos, Math.min(1, (lookBackHeld ? 20 : 10) * dt));
    camera.position.copy(camPos);

    const targetOffset = lookBackHeld ? -mode.lookAhead : mode.lookAhead;
    const desiredTarget = new THREE.Vector3(
      car.pos.x + fwdX * targetOffset,
      car.pos.y + (mode.id === 'chopper' ? 0.5 : 1.15),
      car.pos.z + fwdZ * targetOffset
    );
    camLookTarget.lerp(desiredTarget, Math.min(1, 14 * dt));
    camera.lookAt(camLookTarget);
  }
}

// Main Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  if (gameStarted) {
    if (isOnFoot) {
      const camYaw = footCamYaw + mouseLookYaw;
      player.update(dt, input, world, camYaw, traffic.cars, car);
      if (crosshairEl) crosshairEl.classList.toggle('hidden', !player.hasGun || player.isSwimming);
      car.vel.multiplyScalar(Math.exp(-5 * dt));
      car.rpm = Math.max(0.08, car.rpm * Math.exp(-4 * dt));
      car.speedKmh = 0;
      car.updateSmoke(dt);
      traffic.update(dt, player.pos, player.wantedLevel, handlePoliceDeploy);
      audio.update(car);
      hud.update(dt, {
        pos: player.pos,
        heading: player.heading,
        speedKmh: Math.round(Math.hypot(player.vel.x, player.vel.z) * 3.6),
        gear: player.inJail ? 'HAPİS' : (player.isSwimming ? 'YÜZ' : 'YÜR'),
        rpm: 0,
        nitro: car.nitro,
        health: car.health,
        playerHealth: player.health,
        playerEnergy: player.energy,
        money: player.money,
        wantedLevel: player.wantedLevel,
        isOnFoot: true,
        totalScore: car.totalScore,
        isNitro: false,
        currentDriftScore: 0,
        lastStuntAward: 0,
      }, world, traffic.cars);

      if (actionToastTimer > 0) {
        actionToastTimer -= dt;
        if (actionToastTimer <= 0 && actionToast) actionToast.classList.add('hidden');
      }

      if (interactPrompt) {
        const pet = findNearestPet();
        const bowl = findNearestByType(['pet_bowl']);
        const seat = findNearestByType(['lounger', 'sofa']);
        const table = findNearestByType(['fruit_table']);
        const nearTraffic = findNearestTrafficCar();
        const distToCar = player.pos.distanceTo(car.pos);
        const hints = [];

        if (player.sitState) {
          hints.push('[E] Kalk');
          if (table) hints.push('[Q] Meyve Ye   •   [X] Kokteyl İç');
          hints.push(player.hasCigarette ? '[K] Sigaradan Çek' : '[K] Sigara Yak');
        } else {
          if (pet) hints.push(pet.species === 'dog' ? '[E] Köpeği Sev 🐶' : '[E] Kediyi Sev 🐱');
          else if (bowl) hints.push(bowl.label);
          else if (seat) hints.push(seat.label);
          if (table) hints.push(table.label);
          if (nearTraffic) hints.push('[F] Aracı Çal (Sürücüyü İndir) 🚗');
          else if (distToCar < 6.5) hints.push('[F] Araca Bin');
          if (hints.length === 0) {
            if (player.isSwimming) {
              hints.push('YÜZÜYORSUN — Kumsala çıkıp [F] ile araca bin');
            } else if (player.isWading) {
              hints.push('SIĞ SUDA YÜRÜYORSUN — İlerledikçe otomatik yüzmeye geçer');
            } else if (player.hasCigarette) {
              hints.push(`[K] Sigaradan Çek (${player.puffsLeft} nefes)`);
            }
          }
        }

        if (hints.length > 0) {
          interactPrompt.textContent = hints.join('   |   ');
          interactPrompt.classList.remove('hidden');
        } else {
          interactPrompt.classList.add('hidden');
        }
      }
      world.update(elapsed, player.pos, player, onWorldEvent);
      player.updateWantedEvasion(dt, player.pos, world, traffic.cars, (remainingStars) => {
        showActionToast(
          remainingStars === 0
            ? '✅ Polislerden kaçtın! Aranma seviyesi temizlendi!'
            : `⭐ Polislerden uzaklaşıyorsun... (Kalan: ${'★'.repeat(remainingStars)})`,
          2.6
        );
      });
    } else {
      car.update(dt, input, world, traffic.cars, (npc, isCop, fatal) => {
        player.addWanted(isCop ? 2 : 1);
        if (fatal) {
          const reward = !isCop ? (npc.isKeko ? 120 : 60) : 0;
          if (reward > 0) player.money += reward;
          showActionToast(
            isCop
              ? `🚨 Polise sert çarptın! (${'★'.repeat(player.wantedLevel)})`
              : `💥 Sert çarpma! Yaya öldü (+$${reward} • ${'★'.repeat(player.wantedLevel)})`,
            2.2
          );
        } else {
          showActionToast(isCop ? '🚨 Polise çarptın!' : '💥 Yayaya çarptın, savruldu!', 1.8);
        }
      });
      player.updateWantedEvasion(dt, car.pos, world, traffic.cars, (remainingStars) => {
        showActionToast(
          remainingStars === 0
            ? '✅ Polislerden kaçtın! Aranma seviyesi temizlendi!'
            : `⭐ Polislerden uzaklaşıyorsun... (Kalan: ${'★'.repeat(remainingStars)})`,
          2.6
        );
      });
      if (actionToastTimer > 0) {
        actionToastTimer -= dt;
        if (actionToastTimer <= 0 && actionToast) actionToast.classList.add('hidden');
      }
      if (car.totalScore > lastDriftCashScore) {
        player.money += Math.floor((car.totalScore - lastDriftCashScore) * 0.25);
        lastDriftCashScore = car.totalScore;
      }
      car.money = player.money;
      car.playerHealth = player.health;
      car.playerEnergy = player.energy;
      car.wantedLevel = player.wantedLevel;
      car.isOnFoot = false;
      player.updateBullets(dt, world, traffic.cars);
      traffic.update(dt, car.pos, player.wantedLevel, handlePoliceDeploy);
      audio.update(car);
      hud.update(dt, car, world, traffic.cars);
      if (interactPrompt) interactPrompt.classList.add('hidden');
      // Pass player ref while driving too so police chase & arrest you if you stop while wanted!
      world.update(elapsed, car.pos, player, onWorldEvent);
    }
  } else {
    traffic.update(dt, car.pos);
    world.update(elapsed, car.pos);
  }

  if (useWebGL) {
    updateCamera(dt, elapsed);
    renderer.render(scene, camera);
  } else {
    fallbackRenderer.render(car, world, traffic.cars, elapsed, CAM_MODES[camModeIdx].id);
  }
}

animate();
