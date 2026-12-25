import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { WORLD_CONFIG } from './world.js';

export const CAR_COLORS = [
  { name: 'Hellcat Kırmızısı', hex: 0xb80814 },
  { name: 'Gece Siyahı', hex: 0x16181f },
  { name: 'Plum Crazy Mor', hex: 0x6b1cd4 },
  { name: 'Vice Pembe', hex: 0xff2e93 },
  { name: 'Miami Turkuaz', hex: 0x00c8ff },
  { name: 'Gün Batımı Turuncu', hex: 0xff6200 },
];

export class PlayerCar {
  constructor(scene) {
    this.scene = scene;
    this.colorIndex = 0;

    // Physics state
    this.pos = new THREE.Vector3(270, 0, 140); // Start on Ocean Drive!
    this.vel = new THREE.Vector3(0, 0, 0);
    this.heading = Math.PI; // Facing North (-Z) along Ocean Drive
    this.steerAngle = 0;
    this.angularVel = 0;

    // Status
    this.speedKmh = 0;
    this.forwardSpeed = 0;
    this.lateralSpeed = 0;
    this.rpm = 0.12;
    this.gear = '1';
    this.nitro = 100;
    this.isNitro = false;
    this.health = 100;

    // Drift & Stunt tracking
    this.isDrifting = false;
    this.driftIntensity = 0;
    this.currentDriftScore = 0;
    this.totalScore = 0;
    this.driftGraceTimer = 0;
    this.isAirborne = false;
    this.airTime = 0;
    this.lastStuntAward = 0;
    this.collisionImpact = 0;

    // Visual body suspension
    this.bodyPitch = 0;
    this.bodyRoll = 0;

    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this.wheels = [];
    this.frontWheelPivots = [];
    this.glbPaintMaterials = [];
    this.glbBrakeMaterials = [];
    this.glbGlassMaterials = [];
    this.glbRoughInteriorMeshes = [];
    this.interiorRoot = null;
    this.steeringWheel = null;
    this.rpmNeedle = null;
    this.speedNeedle = null;
    this.isCockpitView = false;
    this.displayRpm = 0.14;
    this.displaySpeedKmh = 0;
    this.clusterTimer = 0;
    this.clusterCanvas = null;
    this.clusterCtx = null;
    this.clusterTex = null;
    this.proceduralBodyGroup = new THREE.Group();
    this.bodyGroup.add(this.proceduralBodyGroup);
    this.proceduralWheelPivots = [];
    this.buildCarMesh();
    this.buildCockpitInterior();
    this.loadBlenderModel();

    // Smoke particle pool for drift
    this.smokeParticles = [];
    this.smokeGeo = new THREE.SphereGeometry(0.42, 6, 6);
    this.smokeMat = new THREE.MeshBasicMaterial({
      color: 0xe8e8f0,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    scene.add(this.group);
  }

  buildCarMesh() {
    this.paintMat = new THREE.MeshStandardMaterial({
      color: CAR_COLORS[this.colorIndex].hex,
      metalness: 0.65,
      roughness: 0.22,
    });

    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x161822,
      metalness: 0.4,
      roughness: 0.5,
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x111828,
      metalness: 0.9,
      roughness: 0.08,
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xdff6ff,
      emissiveIntensity: 3.0,
    });

    this.brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0xff1e38,
      emissive: 0xff1e38,
      emissiveIntensity: 1.5,
    });

    const underglowMat = new THREE.MeshBasicMaterial({
      color: 0xff2ea6,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Main lower chassis (front is +Z, rear is -Z)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.55, 4.75), this.paintMat);
    chassis.position.set(0, 0.62, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.proceduralBodyGroup.add(chassis);

    // Front sloped hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.25, 1.55), this.paintMat);
    hood.position.set(0, 0.92, 1.35);
    hood.rotation.x = 0.09;
    hood.castShadow = true;
    this.proceduralBodyGroup.add(hood);

    // Front splitter & bumper
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.45), darkTrimMat);
    splitter.position.set(0, 0.34, 2.25);
    this.proceduralBodyGroup.add(splitter);

    // Side skirts
    const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 2.7), darkTrimMat);
    skirtL.position.set(1.06, 0.36, 0);
    this.proceduralBodyGroup.add(skirtL);
    const skirtR = skirtL.clone();
    skirtR.position.x = -1.06;
    this.proceduralBodyGroup.add(skirtR);

    // Aerodynamic cabin / cockpit
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 2.05), glassMat);
    cabin.position.set(0, 1.15, -0.18);
    cabin.castShadow = true;
    this.proceduralBodyGroup.add(cabin);

    // Painted roof panel
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 1.35), this.paintMat);
    roof.position.set(0, 1.44, -0.25);
    this.proceduralBodyGroup.add(roof);

    // Rear engine deck + louvers
    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 1.15), darkTrimMat);
    rearDeck.position.set(0, 0.94, -1.62);
    this.proceduralBodyGroup.add(rearDeck);

    // GT Rear Wing / Spoiler
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.42), darkTrimMat);
    wingBlade.position.set(0, 1.36, -2.18);
    wingBlade.rotation.x = -0.14;
    wingBlade.castShadow = true;
    this.proceduralBodyGroup.add(wingBlade);

    for (const sx of [-0.68, 0.68]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.26), darkTrimMat);
      strut.position.set(sx, 1.14, -2.14);
      this.proceduralBodyGroup.add(strut);
    }

    // LED Headlights
    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.12), headlightMat);
      hl.position.set(sx, 0.72, 2.36);
      this.proceduralBodyGroup.add(hl);
    }

    // Full-width GTA 6 style LED Tail Light Bar
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.1), this.brakeLightMat);
    tailBar.position.set(0, 0.76, -2.37);
    this.proceduralBodyGroup.add(tailBar);

    // Dual Exhaust Pipes + Nitro Flame Cones
    this.nitroFlames = [];
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x38f6ff,
      transparent: true,
      opacity: 0.9,
    });
    for (const sx of [-0.45, 0.45]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 8), darkTrimMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.4, -2.42);
      this.bodyGroup.add(pipe);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(sx, 0.4, -3.1);
      flame.visible = false;
      this.bodyGroup.add(flame);
      this.nitroFlames.push(flame);
    }

    // Soft oval radial contact shadow under the car (no harsh neon rectangle!)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(64, 128, 12, 64, 128, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.6), shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.05, 0);
    this.group.add(this.contactShadow);

    // Headlight forward SpotLight (shines at sunset/night)
    this.headlight = new THREE.SpotLight(0xdff5ff, 4.0, 55, Math.PI / 4.5, 0.55, 1.2);
    this.headlight.position.set(0, 1.0, 2.2);
    this.headlightTarget = new THREE.Object3D();
    this.headlightTarget.position.set(0, 0.2, 22);
    this.bodyGroup.add(this.headlight);
    this.bodyGroup.add(this.headlightTarget);
    this.headlight.target = this.headlightTarget;

    // 4 Wheels with alloy rims
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8dce8, metalness: 0.85, roughness: 0.2 });

    const wheelPositions = [
      { x: 1.06, z: 1.48, front: true },
      { x: -1.06, z: 1.48, front: true },
      { x: 1.08, z: -1.42, front: false },
      { x: -1.08, z: -1.42, front: false },
    ];

    for (const wp of wheelPositions) {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, 0.39, wp.z);

      const wheelMesh = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.32, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelMesh.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelMesh.add(rim);

      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.07), darkTrimMat);
      wheelMesh.add(spoke);

      pivot.add(wheelMesh);
      this.group.add(pivot);
      this.proceduralWheelPivots.push(pivot);
      this.wheels.push(wheelMesh);
      if (wp.front) this.frontWheelPivots.push(pivot);
    }
  }

  buildCockpitInterior() {
    // Soft, balanced non-glare interior fill lights so seats, doors, and floor read clearly
    this.cabinLight = new THREE.PointLight(0xfff4ea, 0.0, 4.2);
    this.cabinLight.position.set(0.0, 1.12, -0.05);
    this.bodyGroup.add(this.cabinLight);

    this.rearCabinLight = new THREE.PointLight(0xfff0e4, 0.0, 4.2);
    this.rearCabinLight.position.set(0.0, 1.06, -0.75);
    this.bodyGroup.add(this.rearCabinLight);

    this.lowerLeftFill = new THREE.PointLight(0xf2ece4, 0.0, 2.5);
    this.lowerLeftFill.position.set(0.42, 0.58, 0.15);
    this.bodyGroup.add(this.lowerLeftFill);

    this.lowerRightFill = new THREE.PointLight(0xf2ece4, 0.0, 2.5);
    this.lowerRightFill.position.set(-0.42, 0.58, 0.15);
    this.bodyGroup.add(this.lowerRightFill);

    const loader = new GLTFLoader();
    loader.load(
      './models/challenger_interior.glb?v=19',
      (gltf) => {
        const interior = gltf.scene;
        interior.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            if (child.name === 'XJ_ClusterDials') {
              this.initClusterScreen(child);
              return;
            }

            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if (!m) continue;
              // Strictly ZERO clearcoat inside the cabin (no glare)
              if ('clearcoat' in m) m.clearcoat = 0.0;
              if ('clearcoatRoughness' in m) m.clearcoatRoughness = 1.0;
              if ('envMapIntensity' in m) {
                const nm = m.name || '';
                if (nm === 'V2_FabricHeadliner' || nm === 'XJ_CarpetAnthracite' || nm === 'V2_Carpet' || nm === 'XJ_RedStitch' || nm === 'V2_StitchStrip') {
                  m.envMapIntensity = 0.14;
                } else if (nm === 'XJ_PlasticMatteBlack' || nm.startsWith('V2_Plastic') || nm === 'V2_MatteBlackTrim') {
                  m.envMapIntensity = 0.18;
                } else if (nm === 'XJ_SeatLeather_Tan' || nm === 'V2_Leather') {
                  m.envMapIntensity = 0.24;
                } else if (nm === 'V2_MetalDetail') {
                  m.envMapIntensity = 0.55;
                } else {
                  m.envMapIntensity = 0.20;
                }
              }
            }
          }
          if (child.name === 'Int_SteeringWheel' || child.name === 'car-dashboard_steering_wheel') {
            this.steeringWheel = child;
          }
        });

        this.interiorRoot = interior;
        this.bodyGroup.add(interior);
        console.log('XJ220 Taba/Mat Siyah/Antrasit Kokpit (challenger_interior.glb?v=19) yüklendi!');
      },
      undefined,
      (err) => console.warn('Interior GLB yüklenemedi:', err)
    );
  }

  initClusterScreen(mesh) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 140;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    this.clusterCanvas = canvas;
    this.clusterCtx = canvas.getContext('2d');
    this.clusterTex = tex;

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.material = new THREE.MeshStandardMaterial({
      name: 'XJ_ClusterUI_Live',
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.90,
      roughness: 0.35,
      metalness: 0.05,
      envMapIntensity: 0.18,
      side: THREE.DoubleSide,
    });
    this.drawClusterCanvas();
  }

  drawClusterCanvas() {
    const ctx = this.clusterCtx;
    if (!ctx || !this.clusterTex) return;
    const W = this.clusterCanvas.width;
    const H = this.clusterCanvas.height;

    ctx.fillStyle = '#090b10';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    const startAng = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;

    const drawNeedle = (cx, cy, r, frac) => {
      const f = THREE.MathUtils.clamp(frac, 0, 1);
      const ang = startAng + f * sweep;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.shadowColor = '#ff2838';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#ff2e3a';
      ctx.beginPath();
      ctx.moveTo(-8, -2.2);
      ctx.lineTo(r - 8, -0.7);
      ctx.lineTo(r - 5, 0);
      ctx.lineTo(r - 8, 0.7);
      ctx.lineTo(-8, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1f2a';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#ff3845';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e8ecf4';
      ctx.fill();
    };

    // LEFT DIAL: TACHOMETER (0 - 8 x1000 RPM)
    const lx = 108, ly = 76, lr = 54;
    ctx.beginPath();
    ctx.arc(lx, ly, lr + 3, startAng, startAng + sweep);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lx, ly, lr + 3, startAng + (6.5 / 8) * sweep, startAng + sweep);
    ctx.strokeStyle = '#ff2e3a';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    for (let i = 0; i <= 32; i++) {
      const f = i / 32;
      const ang = startAng + f * sweep;
      const isMajor = (i % 4 === 0);
      const isRed = f >= 6.5 / 8;
      const rIn = isMajor ? lr - 9 : lr - 5;
      ctx.beginPath();
      ctx.moveTo(lx + Math.cos(ang) * rIn, ly + Math.sin(ang) * rIn);
      ctx.lineTo(lx + Math.cos(ang) * (lr + 1), ly + Math.sin(ang) * (lr + 1));
      ctx.strokeStyle = isRed ? '#ff3a46' : (isMajor ? '#f4f6fa' : 'rgba(215,224,238,0.52)');
      ctx.lineWidth = isMajor ? 2.2 : 1.1;
      ctx.stroke();
      if (isMajor) {
        const val = i / 4;
        const rn = lr - 18;
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = val >= 7 ? '#ff4a56' : '#eef1f6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), lx + Math.cos(ang) * rn, ly + Math.sin(ang) * rn);
      }
    }
    ctx.font = 'bold 8px sans-serif';
    ctx.fillStyle = 'rgba(200,210,225,0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('x1000 RPM', lx, ly + 36);
    drawNeedle(lx, ly, lr - 2, this.displayRpm);

    // RIGHT DIAL: SPEEDOMETER (0 - 260 KM/H)
    const rx = 404, ry = 76, rr = 54;
    ctx.beginPath();
    ctx.arc(rx, ry, rr + 3, startAng, startAng + sweep);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rx, ry, rr + 3, startAng + (200 / 260) * sweep, startAng + sweep);
    ctx.strokeStyle = '#ff9f2e';
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let spd = 0; spd <= 260; spd += 10) {
      const f = spd / 260;
      const ang = startAng + f * sweep;
      const isMajor = (spd % 20 === 0);
      const showNum = (spd % 40 === 0) || spd === 260;
      const rIn = isMajor ? rr - 9 : rr - 5;
      ctx.beginPath();
      ctx.moveTo(rx + Math.cos(ang) * rIn, ry + Math.sin(ang) * rIn);
      ctx.lineTo(rx + Math.cos(ang) * (rr + 1), ry + Math.sin(ang) * (rr + 1));
      ctx.strokeStyle = spd >= 220 ? '#ff6a38' : (isMajor ? '#f4f6fa' : 'rgba(215,224,238,0.48)');
      ctx.lineWidth = isMajor ? 2.1 : 1.1;
      ctx.stroke();
      if (showNum) {
        const rn = rr - 19;
        ctx.font = 'bold 9.5px sans-serif';
        ctx.fillStyle = spd >= 220 ? '#ff8b4a' : '#eef1f6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(spd), rx + Math.cos(ang) * rn, ry + Math.sin(ang) * rn);
      }
    }
    ctx.font = 'bold 8px sans-serif';
    ctx.fillStyle = 'rgba(200,210,225,0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('KM/H', rx, ry + 36);
    drawNeedle(rx, ry, rr - 2, this.displaySpeedKmh / 260);

    // CENTER DIGITAL READOUT
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(204, 16, 104, 108);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(204, 16, 104, 108);

    ctx.fillStyle = '#b91c2c';
    ctx.fillRect(239, 24, 34, 24);
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.gear), 256, 36);

    ctx.font = 'bold 31px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(String(Math.round(this.displaySpeedKmh)), 256, 72);
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = 'rgba(185,198,218,0.82)';
    ctx.fillText('KM/H', 256, 93);

    // Nitro bar
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(216, 106, 80, 6);
    const nFrac = THREE.MathUtils.clamp(this.nitro / 100, 0, 1);
    ctx.fillStyle = this.isNitro ? '#26f0ff' : '#ff3e9d';
    ctx.fillRect(216, 106, 80 * nFrac, 6);

    this.clusterTex.needsUpdate = true;
  }

  setCockpitView(active) {
    this.isCockpitView = active;
    if (this.cabinLight) this.cabinLight.intensity = active ? 1.05 : 0.0;
    if (this.rearCabinLight) this.rearCabinLight.intensity = active ? 0.95 : 0.0;
    if (this.lowerLeftFill) this.lowerLeftFill.intensity = active ? 0.62 : 0.0;
    if (this.lowerRightFill) this.lowerRightFill.intensity = active ? 0.62 : 0.0;
    if (active) this.drawClusterCanvas();
    // Subtle realistic windshield glass reflection in cockpit (never obstructs road, reflects HDRI sky/neon!)
    for (const gm of this.glbGlassMaterials) {
      gm.transparent = true;
      gm.roughness = 0.04;
      gm.metalness = 0.15;
      if ('envMapIntensity' in gm) gm.envMapIntensity = active ? 2.1 : 1.4;
      gm.opacity = active ? 0.11 : 0.72;
      gm.needsUpdate = true;
    }
    for (const m of this.glbRoughInteriorMeshes) {
      m.visible = !active;
    }
  }

  loadBlenderModel() {
    const loader = new GLTFLoader();
    loader.load(
      './models/vice_supercar.glb',
      (gltf) => {
        const model = gltf.scene;
        const glbWheels = [];
        const glbFrontPivots = [];

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            const mat = child.material;
            if (mat) {
              if ('envMapIntensity' in mat) mat.envMapIntensity = 1.65;
              if (mat.name && mat.name.startsWith('CarPaint')) {
                mat.metalness = Math.max(mat.metalness ?? 0.6, 0.72);
                mat.roughness = Math.min(mat.roughness ?? 0.25, 0.22);
                this.glbPaintMaterials.push(mat);
              }
              if (mat.name === 'Material__288') {
                mat.transparent = true;
                mat.opacity = 0.72;
                this.glbGlassMaterials.push(mat);
              }
              if (mat.name === 'Material__298' || mat.name === 'Material__300') {
                this.glbRoughInteriorMeshes.push(child);
              }
              if (mat.name === 'TaillightLED') {
                this.glbBrakeMaterials.push(mat);
              }
            }
          }
          if (child.name === 'Wheel_FL' || child.name === 'Wheel_FR' || child.name === 'Wheel_RL' || child.name === 'Wheel_RR') {
            // Wrap wheel in a steer pivot if front wheel
            if (child.name === 'Wheel_FL' || child.name === 'Wheel_FR') {
              const steerPivot = new THREE.Group();
              steerPivot.position.copy(child.position);
              child.position.set(0, 0, 0);
              const parent = child.parent;
              parent.add(steerPivot);
              steerPivot.add(child);
              glbFrontPivots.push(steerPivot);
            }
            glbWheels.push(child);
          }
        });

        // Hide procedural fallback geometry and use the Blender supercar!
        this.proceduralBodyGroup.visible = false;
        for (const p of this.proceduralWheelPivots) p.visible = false;

        this.glbRoot = model;
        this.bodyGroup.add(model);
        if (glbWheels.length > 0) this.wheels = glbWheels;
        if (glbFrontPivots.length > 0) this.frontWheelPivots = glbFrontPivots;
        console.log('Blender Dodge Challenger (.glb) yüklendi!');
      },
      undefined,
      (err) => {
        console.warn('GLB yüklenemedi, yedek model kullanılıyor:', err);
      }
    );
  }

  cycleColor() {
    this.colorIndex = (this.colorIndex + 1) % CAR_COLORS.length;
    const hex = CAR_COLORS[this.colorIndex].hex;
    this.paintMat.color.setHex(hex);
    for (const m of this.glbPaintMaterials) {
      m.color.setHex(hex);
    }
    return CAR_COLORS[this.colorIndex].name;
  }

  reset() {
    this.pos.set(270, 0.2, 140);
    this.vel.set(0, 0, 0);
    this.heading = Math.PI;
    this.angularVel = 0;
    this.steerAngle = 0;
    this.nitro = 100;
    this.health = 100;
    this.currentDriftScore = 0;
    this.isAirborne = false;
    this.airTime = 0;
  }

  spawnSmoke(worldX, worldY, worldZ) {
    if (this.smokeParticles.length > 55) return;
    const m = new THREE.Mesh(this.smokeGeo, this.smokeMat.clone());
    m.position.set(
      worldX + (Math.random() - 0.5) * 0.4,
      worldY + 0.25,
      worldZ + (Math.random() - 0.5) * 0.4
    );
    m.userData = {
      age: 0,
      maxAge: 0.45 + Math.random() * 0.25,
      vy: 0.8 + Math.random() * 0.8,
    };
    this.scene.add(m);
    this.smokeParticles.push(m);
  }

  updateSmoke(dt) {
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.userData.age += dt;
      const t = p.userData.age / p.userData.maxAge;
      if (t >= 1) {
        this.scene.remove(p);
        p.material.dispose();
        this.smokeParticles.splice(i, 1);
      } else {
        p.position.y += p.userData.vy * dt;
        const s = 1 + t * 2.4;
        p.scale.set(s, s, s);
        p.material.opacity = 0.38 * (1 - t);
      }
    }
  }

  update(dt, input, world, trafficCars) {
    this.collisionImpact = 0;
    this.lastStuntAward = 0;

    // Forward (+Z local) and Left (+X local) unit vectors in world XZ
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const leftX = Math.cos(this.heading);
    const leftZ = -Math.sin(this.heading);

    // Decompose horizontal velocity into forward and lateral components
    let vFwd = this.vel.x * fwdX + this.vel.z * fwdZ;
    let vLat = this.vel.x * leftX + this.vel.z * leftZ;

    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const handbrake = input.handbrake;
    const wantsNitro = input.nitro && this.nitro > 2 && throttle > 0;

    this.isNitro = wantsNitro;
    if (wantsNitro) {
      this.nitro = Math.max(0, this.nitro - 28 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + (this.isDrifting ? 16 : 8) * dt);
    }

    // Realistic Dodge Challenger SRT engine & braking tuning (smooth, controllable acceleration)
    const maxSpeed = wantsNitro ? 72 : 54; // m/s (~260 km/h nitro, ~195 km/h normal)
    const accelForce = wantsNitro ? 26 : 14.5;
    const brakeForce = 32;
    const reverseMax = -16;

    if (!this.isAirborne) {
      if (throttle > 0) {
        if (vFwd < -1) {
          vFwd += brakeForce * dt;
        } else {
          const speedRatio = Math.max(0, vFwd / maxSpeed);
          vFwd += accelForce * (1 - speedRatio * 0.65) * dt;
        }
      } else if (throttle < 0) {
        if (vFwd > 1.5) {
          vFwd -= brakeForce * dt;
        } else {
          vFwd = Math.max(reverseMax, vFwd - 22 * dt);
        }
      } else {
        // Natural engine braking / rolling resistance
        vFwd *= Math.pow(0.45, dt);
        if (Math.abs(vFwd) < 0.15) vFwd = 0;
      }

      if (handbrake) {
        vFwd *= Math.pow(0.32, dt);
      }

      // Beach sand / water slowdown
      if (this.pos.x > WORLD_CONFIG.beachStartX) {
        vFwd *= Math.pow(0.62, dt);
      }
      if (this.pos.x > WORLD_CONFIG.oceanStartX + 4) {
        // Splashed into the ocean — gently push back to beach
        vFwd *= 0.6;
        this.pos.x = WORLD_CONFIG.oceanStartX + 2;
        this.vel.x = -8;
      }

      // Smooth steering angle
      const targetSteer = steerInput * 0.58;
      this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, 10 * dt);

      // Speed-sensitive turn rate
      const speedAbs = Math.abs(vFwd);
      const steerFactor = Math.min(1, speedAbs / 8) * (1 - Math.min(0.48, speedAbs / 130));
      const driftTurnBoost = handbrake ? 1.48 : 1.0;
      const reverseSign = vFwd >= -0.2 ? 1 : -1;
      const turnRate = this.steerAngle * 2.45 * steerFactor * driftTurnBoost * reverseSign;
      this.heading += turnRate * dt;

      // Lateral grip (lower grip during handbrake => crisp controllable drift!)
      const lateralGrip = handbrake ? 1.85 : 8.2;
      vLat *= Math.exp(-lateralGrip * dt);

      // Reconstruct world XZ velocity from updated heading
      const nFwdX = Math.sin(this.heading);
      const nFwdZ = Math.cos(this.heading);
      const nLeftX = Math.cos(this.heading);
      const nLeftZ = -Math.sin(this.heading);

      this.vel.x = nFwdX * vFwd + nLeftX * vLat;
      this.vel.z = nFwdZ * vFwd + nLeftZ * vLat;
    }

    // Integrate XZ position
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    // World bounds clamp
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, WORLD_CONFIG.mapMinX, WORLD_CONFIG.oceanStartX + 6);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, WORLD_CONFIG.mapMinZ, WORLD_CONFIG.mapMaxZ);

    // Check Stunt Ramps & Vertical Physics
    let groundY = 0;
    let rampPitch = 0;
    for (const r of world.ramps) {
      const dx = this.pos.x - r.x;
      const dz = this.pos.z - r.z;
      // Project onto ramp local axes
      const along = dx * r.dirX + dz * r.dirZ;
      const across = dx * -r.dirZ + dz * r.dirX;
      if (Math.abs(across) <= r.width * 0.55 && along >= -r.length / 2 && along <= r.length / 2) {
        const progress = (along + r.length / 2) / r.length; // 0 at bottom, 1 at top lip
        const h = progress * r.height;
        if (h > groundY) {
          groundY = h;
          // If car is aligned with ramp, launch upward velocity smoothly
          const speedAlongRamp = this.vel.x * r.dirX + this.vel.z * r.dirZ;
          if (speedAlongRamp > 4 && this.pos.y <= h + 0.6) {
            const slope = r.height / r.length;
            this.vel.y = Math.max(this.vel.y, speedAlongRamp * slope * 1.15);
            rampPitch = -Math.atan(slope);
          }
        }
      }
    }

    // Apply gravity
    this.vel.y -= 26 * dt;
    this.pos.y += this.vel.y * dt;

    if (this.pos.y <= groundY) {
      if (this.isAirborne && this.airTime > 0.55) {
        const bonus = Math.round(this.airTime * 350);
        this.totalScore += bonus;
        this.lastStuntAward = bonus;
      }
      this.pos.y = groundY;
      this.vel.y = Math.max(0, this.vel.y);
      this.isAirborne = false;
      this.airTime = 0;
    } else {
      this.isAirborne = true;
      this.airTime += dt;
    }

    // Building collisions (circle vs AABB)
    const carRadius = 1.65;
    for (const box of world.colliders) {
      const closestX = Math.max(box.minX, Math.min(this.pos.x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(this.pos.z, box.maxZ));
      const dx = this.pos.x - closestX;
      const dz = this.pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < carRadius * carRadius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = carRadius - dist;
        this.pos.x += nx * overlap;
        this.pos.z += nz * overlap;

        const vn = this.vel.x * nx + this.vel.z * nz;
        if (vn < 0) {
          const impact = Math.abs(vn);
          if (impact > 6) {
            this.collisionImpact = Math.max(this.collisionImpact, impact);
            this.health = Math.max(15, this.health - impact * 0.45);
          }
          // Bounce + scrape damping
          this.vel.x -= 1.35 * vn * nx;
          this.vel.z -= 1.35 * vn * nz;
          this.vel.x *= 0.72;
          this.vel.z *= 0.72;
        }
      }
    }

    // Traffic car collisions
    for (const tc of trafficCars) {
      const dx = this.pos.x - tc.pos.x;
      const dz = this.pos.z - tc.pos.z;
      const distSq = dx * dx + dz * dz;
      const minDist = 3.1;
      if (distSq < minDist * minDist && Math.abs(this.pos.y) < 2.2) {
        const dist = Math.sqrt(distSq) || 0.01;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;
        this.pos.x += nx * overlap * 0.6;
        this.pos.z += nz * overlap * 0.6;
        tc.pos.x -= nx * overlap * 0.4;
        tc.pos.z -= nz * overlap * 0.4;

        const relV = (this.vel.x - tc.vel.x) * nx + (this.vel.z - tc.vel.z) * nz;
        if (relV < 0) {
          const imp = Math.abs(relV);
          this.collisionImpact = Math.max(this.collisionImpact, imp);
          this.vel.x -= 1.15 * relV * nx;
          this.vel.z -= 1.15 * relV * nz;
          tc.onHit(-nx * imp * 0.85, -nz * imp * 0.85);
        }
      }
    }

    // Update derived metrics
    this.forwardSpeed = vFwd;
    this.lateralSpeed = vLat;
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.speedKmh = Math.round(horizSpeed * 3.6);

    // Gear & RPM calculation
    if (vFwd < -0.5) {
      this.gear = 'R';
      this.rpm = Math.min(1, 0.25 + Math.abs(vFwd) / 22);
    } else if (horizSpeed < 0.8) {
      this.gear = 'N';
      this.rpm = 0.14 + (throttle > 0 ? 0.25 : 0);
    } else {
      const g = Math.min(6, Math.max(1, Math.ceil(this.speedKmh / 48)));
      this.gear = String(g);
      const gearMin = (g - 1) * 48;
      this.rpm = THREE.MathUtils.clamp(0.28 + ((this.speedKmh - gearMin) / 48) * 0.72, 0.22, 1.0);
    }

    // Drift detection & scoring
    const slip = Math.abs(vLat);
    if (!this.isAirborne && horizSpeed > 11 && slip > 4.2) {
      this.isDrifting = true;
      this.driftIntensity = Math.min(1, slip / 18);
      this.driftGraceTimer = 0.65;
      this.currentDriftScore += Math.round(slip * horizSpeed * dt * 0.55);

      // Rear tire smoke!
      if (Math.random() < 0.75) {
        const rearX = this.pos.x - fwdX * 1.45;
        const rearZ = this.pos.z - fwdZ * 1.45;
        this.spawnSmoke(rearX + leftX * 0.95, this.pos.y, rearZ + leftZ * 0.95);
        this.spawnSmoke(rearX - leftX * 0.95, this.pos.y, rearZ - leftZ * 0.95);
      }
    } else {
      this.isDrifting = false;
      this.driftIntensity = 0;
      if (this.currentDriftScore > 0) {
        this.driftGraceTimer -= dt;
        if (this.driftGraceTimer <= 0) {
          this.totalScore += this.currentDriftScore;
          this.currentDriftScore = 0;
        }
      }
    }

    this.updateSmoke(dt);

    // Visual animations (wheels, suspension pitch/roll, brake lights, nitro flames)
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;

    // Suspension pitch & roll
    const targetPitch = rampPitch || (throttle > 0 ? -0.04 : throttle < 0 ? 0.055 : 0);
    const targetRoll = THREE.MathUtils.clamp(-vLat * 0.012 + steerInput * Math.min(1, horizSpeed / 30) * 0.06, -0.14, 0.14);
    this.bodyPitch += (targetPitch - this.bodyPitch) * Math.min(1, 9 * dt);
    this.bodyRoll += (targetRoll - this.bodyRoll) * Math.min(1, 10 * dt);
    this.bodyGroup.rotation.x = this.bodyPitch;
    this.bodyGroup.rotation.z = this.bodyRoll;

    // Spin wheels & steer front wheels
    const wheelSpin = vFwd * dt * 2.5;
    for (const w of this.wheels) {
      w.rotation.x += wheelSpin;
    }
    for (const pivot of this.frontWheelPivots) {
      pivot.rotation.y = this.steerAngle * 0.85;
    }
    if (this.steeringWheel) {
      this.steeringWheel.rotation.z = -this.steerAngle * 2.4;
    }
    if (this.rpmNeedle) {
      // Sweep from +130 deg (idle) to -130 deg (redline)
      this.rpmNeedle.rotation.z = 2.1 - this.rpm * 4.2;
    }
    if (this.speedNeedle) {
      const spdFrac = Math.min(1, this.speedKmh / 260);
      this.speedNeedle.rotation.z = 2.1 - spdFrac * 4.2;
    }

    // Smooth needle animation on XJ_ClusterDials when in cockpit view (~30 Hz)
    this.displayRpm += (this.rpm - this.displayRpm) * Math.min(1, 14 * dt);
    this.displaySpeedKmh += (this.speedKmh - this.displaySpeedKmh) * Math.min(1, 14 * dt);
    if (this.isCockpitView && this.clusterCtx) {
      this.clusterTimer += dt;
      if (this.clusterTimer >= 0.033) {
        this.clusterTimer = 0;
        this.drawClusterCanvas();
      }
    }

    // Brake light brightness
    const braking = throttle < 0 || handbrake;
    this.brakeLightMat.emissiveIntensity = braking ? 4.2 : 1.4;
    for (const bm of this.glbBrakeMaterials) {
      bm.emissiveIntensity = braking ? 18.0 : 6.0;
    }

    // Nitro exhaust flames
    for (const f of this.nitroFlames) {
      f.visible = this.isNitro;
      if (this.isNitro) {
        const flicker = 0.85 + Math.random() * 0.55;
        f.scale.set(1, flicker, 1);
      }
    }
  }
}
