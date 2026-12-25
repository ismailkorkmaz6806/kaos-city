import { WORLD_CONFIG } from './world.js';
import { CAR_COLORS } from './car.js';

/**
 * Automatic 2.5D Extruded Canvas Renderer Fallback
 * Activates seamlessly if the browser has WebGL / GPU disabled.
 * Renders the exact same Vice Leonida city, 3D-extruded neon buildings,
 * Ocean Drive, Vice Beach, palm trees, stunt ramps, traffic, drift smoke,
 * headlights, and sports car with smooth camera rotation & zoom.
 */
export class FallbackCanvasRenderer {
  constructor(container) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.timeMode = 'sunset';
    this.camZoom = 12.5;
    this.skidMarks = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setTimeOfDay(mode) {
    this.timeMode = mode;
  }

  render(car, world, trafficCars, elapsed, camModeId) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    // Record tire skid marks when drifting
    if (car.isDrifting && !car.isAirborne) {
      const fwdX = Math.sin(car.heading);
      const fwdZ = Math.cos(car.heading);
      const leftX = Math.cos(car.heading);
      const leftZ = -Math.sin(car.heading);
      const rx = car.pos.x - fwdX * 1.4;
      const rz = car.pos.z - fwdZ * 1.4;
      this.skidMarks.push(
        { x: rx + leftX * 0.9, z: rz + leftZ * 0.9, a: 0.45 },
        { x: rx - leftX * 0.9, z: rz - leftZ * 0.9, a: 0.45 }
      );
      if (this.skidMarks.length > 260) this.skidMarks.splice(0, 2);
    }

    // Dynamic zoom based on speed & camera mode
    const baseZoom = camModeId === 'far' ? 9.5 : camModeId === 'hood' ? 16.5 : 12.5;
    const speedZoomOut = Math.min(3.5, (car.speedKmh / 240) * 3.2) + (car.isNitro ? 1.2 : 0);
    const targetZoom = Math.max(7.2, baseZoom - speedZoomOut - car.pos.y * 0.45);
    this.camZoom += (targetZoom - this.camZoom) * 0.1;
    const scale = this.camZoom;

    // Clear with ambient ground
    ctx.fillStyle = this.timeMode === 'night' ? '#141524' : this.timeMode === 'day' ? '#4f5565' : '#2a2238';
    ctx.fillRect(0, 0, w, h);

    // Camera center (car slightly below screen center so player sees ahead)
    const cx = w * 0.5;
    const cy = h * 0.62;
    const rot = car.heading - Math.PI;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(-car.pos.x, -car.pos.z);

    // 1. Vice Beach & Ocean (East side)
    ctx.fillStyle = this.timeMode === 'night' ? '#594b3b' : this.timeMode === 'day' ? '#f0d5a0' : '#d6a47c';
    ctx.fillRect(WORLD_CONFIG.beachStartX - 10, -500, 90, 1000);

    const waveOffset = Math.sin(elapsed * 2.0) * 2.2;
    ctx.fillStyle = this.timeMode === 'night' ? '#07243b' : this.timeMode === 'day' ? '#1298c4' : '#125e82';
    ctx.fillRect(WORLD_CONFIG.oceanStartX + waveOffset, -500, 420, 1000);

    // Shoreline foam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(WORLD_CONFIG.oceanStartX + waveOffset, -480);
    ctx.lineTo(WORLD_CONFIG.oceanStartX + waveOffset, 480);
    ctx.stroke();

    // Central Palm Plaza park
    ctx.fillStyle = this.timeMode === 'night' ? '#163826' : '#2c734b';
    ctx.fillRect(16, 16, 58, 58);

    // 2. Road Grid
    const { roadCoords } = world;
    const rw = WORLD_CONFIG.roadWidth;
    const span = WORLD_CONFIG.gridHalf * 2 * WORLD_CONFIG.blockSize + rw;

    ctx.fillStyle = this.timeMode === 'night' ? '#1c1e2a' : '#2a2d3a';
    for (const rx of roadCoords) {
      ctx.fillRect(rx - rw / 2, -span / 2, rw, span);
    }
    for (const rz of roadCoords) {
      ctx.fillRect(-span / 2, rz - rw / 2, span, rw);
    }

    // Double yellow center lines
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 0.55;
    for (const rx of roadCoords) {
      ctx.beginPath();
      ctx.moveTo(rx - 0.5, -span / 2);
      ctx.lineTo(rx - 0.5, span / 2);
      ctx.moveTo(rx + 0.5, -span / 2);
      ctx.lineTo(rx + 0.5, span / 2);
      ctx.stroke();
    }
    for (const rz of roadCoords) {
      ctx.beginPath();
      ctx.moveTo(-span / 2, rz - 0.5);
      ctx.lineTo(span / 2, rz - 0.5);
      ctx.moveTo(-span / 2, rz + 0.5);
      ctx.lineTo(span / 2, rz + 0.5);
      ctx.stroke();
    }

    // 3. Drift Skid Marks
    ctx.fillStyle = 'rgba(12, 12, 16, 0.45)';
    for (const sm of this.skidMarks) {
      ctx.fillRect(sm.x - 0.28, sm.z - 0.28, 0.56, 0.56);
    }

    // 4. Stunt Ramps
    for (const r of world.ramps) {
      ctx.save();
      ctx.translate(r.x, r.z);
      ctx.rotate(Math.atan2(r.dirZ, r.dirX));
      const grad = ctx.createLinearGradient(-r.length / 2, 0, r.length / 2, 0);
      grad.addColorStop(0, '#443222');
      grad.addColorStop(1, '#ffbe3b');
      ctx.fillStyle = grad;
      ctx.fillRect(-r.length / 2, -r.width / 2, r.length, r.width);
      ctx.strokeStyle = '#ff2ea6';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(-r.length / 2, -r.width / 2, r.length, r.width);
      ctx.restore();
    }

    // 5. Traffic Cars
    for (const tc of trafficCars) {
      if (Math.hypot(tc.pos.x - car.pos.x, tc.pos.z - car.pos.z) > 130) continue;
      ctx.save();
      ctx.translate(tc.pos.x, tc.pos.z);
      ctx.rotate(-tc.heading);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-1.1, -2.1, 2.4, 4.4);
      ctx.fillStyle = '#d8e2f0';
      ctx.fillRect(-0.98, -2.05, 1.96, 4.1);
      ctx.fillStyle = '#182235';
      ctx.fillRect(-0.8, -0.95, 1.6, 1.85);
      // Headlights & taillights
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(-0.78, 1.95, 0.4, 0.16);
      ctx.fillRect(0.38, 1.95, 0.4, 0.16);
      ctx.fillStyle = '#ff2a3c';
      ctx.fillRect(-0.78, -2.1, 0.4, 0.16);
      ctx.fillRect(0.38, -2.1, 0.4, 0.16);
      ctx.restore();
    }

    // 6. Drift Smoke Particles
    for (const p of car.smokeParticles) {
      const t = p.userData.age / p.userData.maxAge;
      ctx.fillStyle = `rgba(235, 235, 245, ${0.38 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(p.position.x, p.position.z, 0.65 + t * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Player Supercar
    this.drawPlayerCar(ctx, car);

    // 8. 2.5D Extruded Neon Buildings (sorted by distance so roofs pop in 3D!)
    const viewDist = 115;
    for (const b of world.mapBuildings) {
      const dx = b.x - car.pos.x;
      const dz = b.z - car.pos.z;
      if (Math.abs(dx) > viewDist || Math.abs(dz) > viewDist) continue;

      const heightFactor = b.isDowntown ? 0.24 : b.isOceanDrive ? 0.14 : 0.18;
      const roofX = b.x + dx * heightFactor;
      const roofZ = b.z + dz * heightFactor;
      const rw2 = b.w * (1 + heightFactor * 0.5);
      const rd2 = b.d * (1 + heightFactor * 0.5);

      // Base footprint shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(b.x - b.w / 2 - 1.5, b.z - b.d / 2 - 1.5, b.w + 3, b.d + 3);

      // Wall extrusion sides
      ctx.fillStyle = b.isOceanDrive ? '#6e3b68' : b.isDowntown ? '#232c42' : '#32364a';
      ctx.beginPath();
      ctx.moveTo(b.x - b.w / 2, b.z - b.d / 2);
      ctx.lineTo(roofX - rw2 / 2, roofZ - rd2 / 2);
      ctx.lineTo(roofX + rw2 / 2, roofZ - rd2 / 2);
      ctx.lineTo(b.x + b.w / 2, b.z - b.d / 2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.z - b.d / 2);
      ctx.lineTo(roofX + rw2 / 2, roofZ - rd2 / 2);
      ctx.lineTo(roofX + rw2 / 2, roofZ + rd2 / 2);
      ctx.lineTo(b.x + b.w / 2, b.z + b.d / 2);
      ctx.closePath();
      ctx.fill();

      // Roof top
      ctx.fillStyle = b.isOceanDrive ? '#f2a2cc' : b.isDowntown ? '#2b3852' : '#40455e';
      ctx.fillRect(roofX - rw2 / 2, roofZ - rd2 / 2, rw2, rd2);

      // Neon roof border
      ctx.strokeStyle = b.isOceanDrive ? '#00f0ff' : b.isDowntown ? '#ff2ea6' : '#ffb830';
      ctx.lineWidth = 0.55;
      ctx.strokeRect(roofX - rw2 / 2, roofZ - rd2 / 2, rw2, rd2);
    }

    // 9. Palm Trees along Ocean Drive
    for (let z = -280; z <= 280; z += 26) {
      if (Math.abs(z - car.pos.z) > 110 || Math.abs(286 - car.pos.x) > 110) continue;
      this.drawPalm(ctx, 286, z, elapsed);
    }

    ctx.restore();

    // 10. Vice City Sunset / Night Atmospheric Color Grade Overlay
    if (this.timeMode === 'sunset') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255, 80, 150, 0.16)');
      g.addColorStop(0.5, 'rgba(255, 160, 80, 0.06)');
      g.addColorStop(1, 'rgba(25, 10, 48, 0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (this.timeMode === 'night') {
      ctx.fillStyle = 'rgba(8, 6, 26, 0.28)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawPlayerCar(ctx, car) {
    const colorHex = '#' + CAR_COLORS[car.colorIndex].hex.toString(16).padStart(6, '0');
    const airScale = 1 + car.pos.y * 0.09;

    ctx.save();
    ctx.translate(car.pos.x, car.pos.z);
    ctx.rotate(-car.heading);

    // Shadow on ground
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-1.25 - car.pos.y * 0.3, -2.45 + car.pos.y * 0.3, 2.5, 4.9);

    ctx.scale(airScale, airScale);

    // Neon underglow
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 16;
    ctx.fillStyle = colorHex;
    ctx.fillRect(-1.08, -2.35, 2.16, 4.7);
    ctx.shadowBlur = 0;

    // Headlight beams
    const beamGrad = ctx.createLinearGradient(0, 2.3, 0, 16);
    beamGrad.addColorStop(0, 'rgba(220, 248, 255, 0.42)');
    beamGrad.addColorStop(1, 'rgba(220, 248, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(-0.85, 2.3);
    ctx.lineTo(-3.4, 16);
    ctx.lineTo(3.4, 16);
    ctx.lineTo(0.85, 2.3);
    ctx.closePath();
    ctx.fill();

    // Windshield & cabin
    ctx.fillStyle = '#11192b';
    ctx.fillRect(-0.86, -1.1, 1.72, 2.05);
    ctx.fillStyle = colorHex;
    ctx.fillRect(-0.76, -0.75, 1.52, 1.1);

    // Rear GT Wing
    ctx.fillStyle = '#161822';
    ctx.fillRect(-1.08, -2.35, 2.16, 0.38);

    // LED Taillight bar
    ctx.fillStyle = '#ff1e38';
    ctx.fillRect(-0.96, -2.4, 1.92, 0.16);

    // Nitro flames
    if (car.isNitro) {
      ctx.fillStyle = '#38f6ff';
      const fl = 1.6 + Math.random() * 1.1;
      ctx.beginPath();
      ctx.moveTo(-0.62, -2.4);
      ctx.lineTo(-0.45, -2.4 - fl);
      ctx.lineTo(-0.28, -2.4);
      ctx.moveTo(0.28, -2.4);
      ctx.lineTo(0.45, -2.4 - fl);
      ctx.lineTo(0.62, -2.4);
      ctx.fill();
    }

    ctx.restore();
  }

  drawPalm(ctx, x, z, elapsed) {
    const sway = Math.sin(elapsed * 2 + z) * 0.25;
    ctx.save();
    ctx.translate(x + sway, z);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(0.8, 0.8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#248f48';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(2.0, 0, 2.2, 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a573b';
    ctx.beginPath();
    ctx.arc(0, 0, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
