import { WORLD_CONFIG } from './world.js';

export class GameHUD {
  constructor() {
    this.speedEl = document.getElementById('speed-value');
    this.gearEl = document.getElementById('gear-badge');
    this.rpmFill = document.getElementById('rpm-fill');
    this.nitroFill = document.getElementById('nitro-bar-fill');
    this.healthFill = document.getElementById('health-bar-fill');
    this.districtEl = document.getElementById('district-name');
    this.subDistrictEl = document.getElementById('sub-district');
    this.moneyEl = document.getElementById('money-value');
    this.wantedEl = document.getElementById('wanted-stars');
    this.playerHpFill = document.getElementById('player-hp-fill');
    this.playerEnergyFill = document.getElementById('player-energy-fill');
    this.lastWantedRendered = -1;
    this.bar1Label = document.getElementById('bar1-label');
    this.bar2Label = document.getElementById('bar2-label');
    this.totalScoreEl = document.getElementById('total-score');
    this.driftPopup = document.getElementById('drift-popup');
    this.driftPointsEl = document.getElementById('drift-points');
    this.airPopup = document.getElementById('air-popup');
    this.airPointsEl = document.getElementById('air-points');
    this.nitroOverlay = document.getElementById('nitro-overlay');
    this.camLabel = document.getElementById('cam-mode-label');
    this.timeLabel = document.getElementById('time-mode-label');
    this.audioLabel = document.getElementById('audio-label');
    this.controlsPanel = document.getElementById('controls-panel');

    this.minimapCanvas = document.getElementById('minimap');
    this.ctx = this.minimapCanvas.getContext('2d');
    this.airPopupTimer = 0;
  }

  toggleControlsHint() {
    this.controlsPanel.classList.toggle('collapsed');
  }

  setCamLabel(text) {
    this.camLabel.textContent = text;
  }

  setTimeLabel(text) {
    this.timeLabel.textContent = text;
  }

  setAudioLabel(isOn) {
    this.audioLabel.textContent = isOn ? 'Açık' : 'Kapalı';
  }

  update(dt, car, world, trafficCars) {
    this.speedEl.textContent = String(car.speedKmh);
    this.gearEl.textContent = car.gear;
    this.rpmFill.style.width = `${Math.round(car.rpm * 100)}%`;
    this.nitroFill.style.width = `${Math.round(car.nitro)}%`;
    this.healthFill.style.width = `${Math.round(car.health)}%`;
    this.totalScoreEl.textContent = car.totalScore.toLocaleString('tr-TR');
    if (this.moneyEl && typeof car.money === 'number') {
      this.moneyEl.textContent = `$${Math.floor(car.money).toLocaleString('en-US')}`;
    }
    if (this.playerHpFill && typeof car.playerHealth === 'number') {
      this.playerHpFill.style.width = `${Math.round(car.playerHealth)}%`;
    }
    if (this.playerEnergyFill && typeof car.playerEnergy === 'number') {
      this.playerEnergyFill.style.width = `${Math.round(car.playerEnergy)}%`;
    }
    if (this.wantedEl) {
      const wl = car.wantedLevel || 0;
      if (wl !== this.lastWantedRendered) {
        this.lastWantedRendered = wl;
        if (wl > 0) {
          this.wantedEl.innerHTML = Array.from({ length: wl }, (_, i) =>
            `<span class="star3d" style="animation-delay:${(i * 0.16).toFixed(2)}s">★</span>`
          ).join('');
          this.wantedEl.classList.remove('hidden');
        } else {
          this.wantedEl.innerHTML = '';
          this.wantedEl.classList.add('hidden');
        }
      }
    }

    // Nitro screen edge glow
    this.nitroOverlay.classList.toggle('active', car.isNitro);

    // District indicator
    const dist = world.getDistrict(car.pos.x, car.pos.z);
    if (this.districtEl.textContent !== dist.name) {
      this.districtEl.textContent = dist.name;
      this.subDistrictEl.textContent = dist.sub;
    }

    // Drift popup
    if (car.currentDriftScore > 25) {
      this.driftPopup.classList.remove('hidden');
      this.driftPointsEl.textContent = `+${car.currentDriftScore}`;
    } else {
      this.driftPopup.classList.add('hidden');
    }

    // Stunt jump popup
    if (car.lastStuntAward > 0) {
      this.airPointsEl.textContent = `+${car.lastStuntAward}`;
      this.airPopup.classList.remove('hidden');
      this.airPopupTimer = 2.0;
    }
    if (this.airPopupTimer > 0) {
      this.airPopupTimer -= dt;
      if (this.airPopupTimer <= 0) {
        this.airPopup.classList.add('hidden');
      }
    }

    this.drawMinimap(car, world, trafficCars);
  }

  drawMinimap(car, world, trafficCars) {
    const ctx = this.ctx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const cx = w / 2;
    const cy = h * 0.62;
    const scale = 0.42; // world units -> radar pixels

    ctx.clearRect(0, 0, w, h);

    // Background city base
    ctx.fillStyle = '#1b1d2b';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    // Rotate map so car's forward direction always points UP (-Y on canvas)
    // Car forward is (sin(h), cos(h)). We want (sin(h), cos(h)) -> (0, -1)
    ctx.rotate(car.heading - Math.PI);
    ctx.scale(scale, scale);
    ctx.translate(-car.pos.x, -car.pos.z);

    // Beach & Ocean on East (+X)
    ctx.fillStyle = '#9c8359';
    ctx.fillRect(WORLD_CONFIG.beachStartX - 15, -500, 95, 1000);
    ctx.fillStyle = '#0e4c6b';
    ctx.fillRect(WORLD_CONFIG.oceanStartX, -500, 450, 1000);

    // Roads
    const { roadCoords } = world;
    const rw = WORLD_CONFIG.roadWidth;
    const span = WORLD_CONFIG.gridHalf * 2 * WORLD_CONFIG.blockSize + rw;
    ctx.fillStyle = '#3b3f54';
    for (const rx of roadCoords) {
      ctx.fillRect(rx - rw / 2, -span / 2, rw, span);
    }
    for (const rz of roadCoords) {
      ctx.fillRect(-span / 2, rz - rw / 2, span, rw);
    }

    // Buildings (Police Station in bright BLUE, Enterable villas in bright teal-green!)
    for (const b of world.mapBuildings) {
      ctx.fillStyle = b.isPoliceStation
        ? '#2288ff'
        : b.isEnterable
          ? '#2ee6a6'
          : (b.isOceanDrive ? '#6e3b68' : b.isDowntown ? '#2a344d' : '#2c2f42');
      ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    }

    // Stunt Ramps (gold/pink markers)
    ctx.fillStyle = '#ffbe3b';
    for (const r of world.ramps) {
      ctx.beginPath();
      ctx.arc(r.x, r.z, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traffic blips
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const tc of trafficCars) {
      ctx.beginPath();
      ctx.arc(tc.pos.x, tc.pos.z, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player arrow at radar center (always pointing up)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#ff3e9d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
