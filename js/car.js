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
    this.glbRimMaterials = [];
    this.glbBrakeMaterials = [];
    this.glbGlassMaterials = [];
    this.glbRoughInteriorMeshes = [];
    this.interiorSeatMats = [];
    this.interiorDashMats = [];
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
    this.infotainTimer = 0;
    this.infotainCanvas = null;
    this.infotainCtx = null;
    this.infotainTex = null;
    this.lastWorld = null;
    this.lastTraffic = [];
    this.radioStations = [
      { freq: '104.5', name: 'VICE FM', track: 'Midnight Neon Cruise', accent: '#ff3e9d' },
      { freq: '98.7', name: 'LEONIDA RAP', track: 'Ocean Drive Flow', accent: '#ffbe3b' },
      { freq: '88.3', name: 'FLASHBACK 80s', track: 'Palm Beach Synth', accent: '#26f0ff' },
      { freq: '101.9', name: 'SUNSET WAVE', track: 'Golden Coastline', accent: '#ff7a45' },
    ];
    this.radioIndex = 0;
    this.eqPhase = 0;
    this.proceduralBodyGroup = new THREE.Group();
    this.bodyGroup.add(this.proceduralBodyGroup);
    this.proceduralWheelPivots = [];
    this.hijackedMesh = null;
    this.hijackedType = null;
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
      './models/challenger_interior.glb?v=24',
      (gltf) => {
        const interior = gltf.scene;
        interior.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            if (child.name === 'XJ_ClusterDials' || child.name === 'Hybrid_ClusterScreen') {
              this.initClusterScreen(child);
              return;
            }
            if (child.name === 'Hybrid_InfotainScreen') {
              this.initInfotainScreen(child);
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
                if (nm === 'XJ_SeatLeather_Tan') {
                  if (!this.interiorSeatMats.includes(m)) this.interiorSeatMats.push(m);
                } else if (nm === 'V2_Leather' || nm === 'XJ_PlasticMatteBlack') {
                  if (!this.interiorDashMats.includes(m)) this.interiorDashMats.push(m);
                }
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

  initInfotainScreen(mesh) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 284;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    this.infotainCanvas = canvas;
    this.infotainCtx = canvas.getContext('2d');
    this.infotainTex = tex;

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.material = new THREE.MeshStandardMaterial({
      name: 'Hybrid_InfotainUI_Live',
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.88,
      roughness: 0.32,
      metalness: 0.05,
      envMapIntensity: 0.20,
      side: THREE.DoubleSide,
    });
    this.drawInfotainCanvas(this.lastWorld, this.lastTraffic);
  }

  cycleRadio() {
    this.radioIndex = (this.radioIndex + 1) % this.radioStations.length;
    if (this.infotainCtx) this.drawInfotainCanvas(this.lastWorld, this.lastTraffic);
    return this.radioStations[this.radioIndex];
  }

  drawInfotainCanvas(world, trafficCars) {
    const ctx = this.infotainCtx;
    if (!ctx || !this.infotainTex) return;
    const W = this.infotainCanvas.width;
    const H = this.infotainCanvas.height;

    ctx.fillStyle = '#0c1018';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#141a26';
    ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(0, 33, W, 1);

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#f4f7fb';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hh}:${mm}`, 14, 17);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cfd8e6';
    ctx.fillText('27°C', 74, 17);

    const distInfo = world ? world.getDistrict(this.pos.x, this.pos.z) : { name: 'OCEAN DRIVE' };
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ff6aa8';
    ctx.textAlign = 'center';
    ctx.fillText(distInfo.name, W * 0.52, 17);

    ctx.textAlign = 'right';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#9ec8ff';
    ctx.fillText('5G  GPS', W - 14, 17);

    // Live Rotating GPS Map
    const mx = 10, my = 44, mw = 304, mh = 228;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mw, mh);
    ctx.clip();
    ctx.fillStyle = '#131926';
    ctx.fillRect(mx, my, mw, mh);

    const cx = mx + mw * 0.5;
    const cy = my + mh * 0.58;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.heading - Math.PI);
    ctx.scale(0.62, 0.62);
    ctx.translate(-this.pos.x, -this.pos.z);

    ctx.fillStyle = '#806b49';
    ctx.fillRect(WORLD_CONFIG.beachStartX - 15, -500, 95, 1000);
    ctx.fillStyle = '#0e4c6b';
    ctx.fillRect(WORLD_CONFIG.oceanStartX, -500, 450, 1000);

    if (world && world.roadCoords) {
      const rw = WORLD_CONFIG.roadWidth;
      const span = WORLD_CONFIG.gridHalf * 2 * WORLD_CONFIG.blockSize + rw;
      ctx.fillStyle = '#384056';
      for (const rx of world.roadCoords) ctx.fillRect(rx - rw / 2, -span / 2, rw, span);
      for (const rz of world.roadCoords) ctx.fillRect(-span / 2, rz - rw / 2, span, rw);
      ctx.fillStyle = 'rgba(247,201,72,0.45)';
      for (const rx of world.roadCoords) ctx.fillRect(rx - 1.2, -span / 2, 2.4, span);
      for (const rz of world.roadCoords) ctx.fillRect(-span / 2, rz - 1.2, span, 2.4);
    }
    if (world && world.mapBuildings) {
      for (const b of world.mapBuildings) {
        ctx.fillStyle = b.isOceanDrive ? '#6b3864' : b.isDowntown ? '#26324b' : '#252a3d';
        ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
      }
    }
    if (world && world.ramps) {
      ctx.fillStyle = '#ffbe3b';
      for (const r of world.ramps) {
        ctx.beginPath(); ctx.arc(r.x, r.z, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (trafficCars) {
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      for (const tc of trafficCars) {
        ctx.beginPath(); ctx.arc(tc.pos.x, tc.pos.z, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#ff3e9d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(10,14,22,0.78)';
    ctx.fillRect(mx + 8, my + 8, 28, 22);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText('N', mx + 22, my + 19);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);

    // Right Panel: Radio & Now Playing
    const rpx = 324, rpy = 44, rpw = 178, rph = 228;
    const st = this.radioStations[this.radioIndex];
    const rGrad = ctx.createLinearGradient(rpx, rpy, rpx, rpy + rph);
    rGrad.addColorStop(0, '#192132');
    rGrad.addColorStop(1, '#101520');
    ctx.fillStyle = rGrad;
    ctx.fillRect(rpx, rpy, rpw, rph);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(rpx, rpy, rpw, rph);

    ctx.fillStyle = st.accent;
    ctx.fillRect(rpx + 12, rpy + 14, 54, 18);
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#0c0f16';
    ctx.textAlign = 'center';
    ctx.fillText('ON AIR', rpx + 39, rpy + 23);

    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = 'rgba(210,220,235,0.85)';
    ctx.textAlign = 'right';
    ctx.fillText(`${st.freq} FM`, rpx + rpw - 12, rpy + 23);

    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(st.name, rpx + 12, rpy + 64);

    ctx.fillStyle = st.accent;
    ctx.fillRect(rpx + 12, rpy + 82, 48, 3);

    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#b9c6da';
    ctx.fillText('NOW PLAYING', rpx + 12, rpy + 105);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#eef3fa';
    ctx.fillText(st.track, rpx + 12, rpy + 126);

    const eqX = rpx + 14, eqBaseY = rpy + 188;
    for (let i = 0; i < 8; i++) {
      const h = 10 + Math.abs(Math.sin(this.eqPhase * 2.4 + i * 0.85)) * 32;
      ctx.fillStyle = i % 2 === 0 ? st.accent : '#ffffff';
      ctx.globalAlpha = 0.88;
      ctx.fillRect(eqX + i * 19, eqBaseY - h, 12, h);
    }
    ctx.globalAlpha = 1.0;

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(rpx + 12, rpy + rph - 30, rpw - 24, 20);
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#cfd8e6';
    ctx.textAlign = 'center';
    ctx.fillText('[N] Radyo Değiştir', rpx + rpw * 0.5, rpy + rph - 20);

    this.infotainTex.needsUpdate = true;
  }

  setCockpitView(active) {
    this.isCockpitView = active;
    if (this.cabinLight) this.cabinLight.intensity = active ? 1.05 : 0.0;
    if (this.rearCabinLight) this.rearCabinLight.intensity = active ? 0.95 : 0.0;
    if (this.lowerLeftFill) this.lowerLeftFill.intensity = active ? 0.62 : 0.0;
    if (this.lowerRightFill) this.lowerRightFill.intensity = active ? 0.62 : 0.0;
    if (active) {
      this.drawClusterCanvas();
      this.drawInfotainCanvas(this.lastWorld, this.lastTraffic);
    }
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
      './models/vice_supercar.glb?v=4',
      (gltf) => {
        const model = gltf.scene;
        const foundWheels = [];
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
              if (mat.name === 'Material__290' || mat.name === 'Material__291') {
                if (!this.glbRimMaterials.includes(mat)) this.glbRimMaterials.push(mat);
              }
              if (mat.name === 'TaillightLED') {
                this.glbBrakeMaterials.push(mat);
              }
            }
          }
          if (child.name === 'Wheel_FL' || child.name === 'Wheel_FR' || child.name === 'Wheel_RL' || child.name === 'Wheel_RR') {
            foundWheels.push(child);
          }
        });

        // Wrap front wheels in steer pivots AFTER traverse finishes (never mutate children during traverse!)
        for (const w of foundWheels) {
          if (w.name === 'Wheel_FL' || w.name === 'Wheel_FR') {
            const steerPivot = new THREE.Group();
            steerPivot.name = `${w.name}_SteerPivot`;
            steerPivot.position.copy(w.position);
            w.position.set(0, 0, 0);
            const parent = w.parent;
            parent.add(steerPivot);
            steerPivot.add(w);
            glbFrontPivots.push(steerPivot);
          }
          glbWheels.push(w);
        }

        // Hide procedural fallback geometry and use the Blender supercar!
        this.proceduralBodyGroup.visible = false;
        for (const p of this.proceduralWheelPivots) p.visible = false;

        this.glbRoot = model;
        this.bodyGroup.add(model);
        if (glbWheels.length > 0) this.wheels = glbWheels;
        if (glbFrontPivots.length > 0) this.frontWheelPivots = glbFrontPivots;
        console.log(`Blender Dodge Challenger (.glb?v=2) yüklendi! (${glbWheels.length} teker, ${glbFrontPivots.length} ön yönlendirme)`);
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
    this.setPaintColor(hex);
    return CAR_COLORS[this.colorIndex].name;
  }

  setPaintColor(hex) {
    this.paintMat.color.setHex(hex);
    for (const m of this.glbPaintMaterials) {
      m.color.setHex(hex);
    }
  }

  setSeatColor(hex, keepOriginalMap = false) {
    for (const m of this.interiorSeatMats) {
      if (!m.userData.origMap && m.map) m.userData.origMap = m.map;
      if (keepOriginalMap) {
        m.map = m.userData.origMap || m.map;
        m.color.setHex(0xffffff);
      } else {
        // Keep leather normal & roughness maps, use solid base color so any color (cream, red, gray, black, navy) is pure!
        m.map = null;
        m.color.setHex(hex);
      }
      m.needsUpdate = true;
    }
  }

  setDashColor(hex, keepOriginalMap = false) {
    for (const m of this.interiorDashMats) {
      if (!m.userData.origMap && m.map) m.userData.origMap = m.map;
      if (keepOriginalMap) {
        m.map = m.userData.origMap || m.map;
        m.color.setHex(0xffffff);
      } else {
        m.map = null;
        m.color.setHex(hex);
      }
      m.needsUpdate = true;
    }
  }

  setRimColor(hex) {
    for (const m of this.glbRimMaterials) {
      m.color.setHex(hex);
      m.needsUpdate = true;
    }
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

  restoreOwnCar() {
    if (this.hijackedMesh) {
      this.bodyGroup.remove(this.hijackedMesh);
      this.hijackedMesh = null;
      this.hijackedType = null;
    }
    if (this.roofAddon) {
      this.bodyGroup.remove(this.roofAddon);
      this.roofAddon = null;
      this.roofSirenR = null;
      this.roofSirenB = null;
    }
    for (const child of this.bodyGroup.children) {
      if (child !== this.proceduralBodyGroup) child.visible = true;
    }
    if (this.interiorRoot) this.interiorRoot.visible = true;
  }

  hijackTrafficVehicle(tc) {
    this.pos.set(tc.pos.x, 0, tc.pos.z);
    this.heading = tc.heading;
    this.vel.set(0, 0, 0);
    this.steerAngle = 0;

    if (tc.vehicleType !== 'bus') {
      // Hijacked Challenger, Police Challenger, or Taxi Challenger: keep full high-res Challenger + interior cockpit!
      this.restoreOwnCar();
      this.setPaintColor(tc.challengerColor);
      this.hijackedType = tc.vehicleType;

      if (tc.vehicleType === 'police') {
        const addon = new THREE.Group();
        this.roofSirenR = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 3.8 });
        this.roofSirenB = new THREE.MeshStandardMaterial({ color: 0x2266ff, emissive: 0x1155ff, emissiveIntensity: 0.3 });
        const barR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), this.roofSirenR);
        barR.position.set(0.30, 1.50, -0.05);
        addon.add(barR);
        const barB = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), this.roofSirenB);
        barB.position.set(-0.30, 1.50, -0.05);
        addon.add(barB);
        const pushBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, 0.32, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.7, roughness: 0.4 })
        );
        pushBar.position.set(0, 0.56, 2.52);
        addon.add(pushBar);
        this.roofAddon = addon;
        this.bodyGroup.add(addon);
      } else if (tc.vehicleType === 'taxi') {
        const addon = new THREE.Group();
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.70, 0.22, 0.26),
          new THREE.MeshStandardMaterial({ color: 0xffe45e, emissive: 0xffc400, emissiveIntensity: 2.4 })
        );
        sign.position.set(0, 1.52, -0.05);
        addon.add(sign);
        this.roofAddon = addon;
        this.bodyGroup.add(addon);
      }
    } else {
      // Hijacked City Bus!
      if (this.hijackedMesh) {
        this.bodyGroup.remove(this.hijackedMesh);
        this.hijackedMesh = null;
      }
      if (this.roofAddon) {
        this.bodyGroup.remove(this.roofAddon);
        this.roofAddon = null;
      }
      for (const child of this.bodyGroup.children) {
        child.visible = false;
      }
      const clone = tc.group.clone(true);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      this.hijackedMesh = clone;
      this.hijackedType = 'bus';
      this.bodyGroup.add(clone);
    }

    // Relocate original traffic slot far away so traffic stays populated
    tc.pos.set(tc.pos.x, 0, tc.pos.z > 0 ? -275 : 275);
    tc.group.position.copy(tc.pos);
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
  }

  update(dt, input, world, trafficCars, onNpcHit = null) {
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

    // Street NPC & Police collisions — send pedestrians flying on impact!
    const carSpd = Math.hypot(this.vel.x, this.vel.z);
    const checkPedList = (list, isCop) => {
      if (!list || !world.launchNPC) return;
      for (const npc of list) {
        if (npc.dead || npc.arrested || (npc.ragdollTimer && npc.ragdollTimer > 0.4)) continue;
        const dx = npc.pos.x - this.pos.x;
        const dz = npc.pos.z - this.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.25 && Math.abs(this.pos.y) < 2.0) {
          const nx = dx / (dist || 0.01);
          const nz = dz / (dist || 0.01);
          const launchSpd = Math.max(7.5, carSpd * 1.15);
          const upSpd = Math.min(11.5, 4.2 + carSpd * 0.25);
          // Hard impacts deal lethal damage so high-speed hits actually kill pedestrians/cops!
          const dmg = carSpd >= 15 ? 120 : Math.round(25 + carSpd * 6.2);
          npc.hp = Math.max(0, (npc.hp ?? 80) - dmg);
          const fatal = npc.hp <= 0;
          world.launchNPC(
            npc,
            this.vel.x * 0.75 + nx * launchSpd * 0.65,
            upSpd,
            this.vel.z * 0.75 + nz * launchSpd * 0.65,
            fatal ? 1.5 : 2.3
          );
          this.collisionImpact = Math.max(this.collisionImpact, Math.min(18, 8 + carSpd * 0.35));
          if (onNpcHit) onNpcHit(npc, isCop, fatal);
        }
      }
    };
    checkPedList(world.streetNPCs, false);
    checkPedList(world.policeNPCs, true);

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

    // Spin wheels at true physical rolling speed (radius = 0.36m) & steer front wheels cleanly
    const wheelSpin = (vFwd / 0.36) * dt;
    for (const w of this.wheels) {
      w.rotation.x += wheelSpin;
    }
    for (const pivot of this.frontWheelPivots) {
      pivot.rotation.y = this.steerAngle * 0.62;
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

    // Smooth needle & live screen animation in cockpit view
    this.lastWorld = world;
    this.lastTraffic = trafficCars;
    this.displayRpm += (this.rpm - this.displayRpm) * Math.min(1, 14 * dt);
    this.displaySpeedKmh += (this.speedKmh - this.displaySpeedKmh) * Math.min(1, 14 * dt);
    this.eqPhase += dt;
    if (this.isCockpitView) {
      if (this.clusterCtx) {
        this.clusterTimer += dt;
        if (this.clusterTimer >= 0.033) {
          this.clusterTimer = 0;
          this.drawClusterCanvas();
        }
      }
      if (this.infotainCtx) {
        this.infotainTimer += dt;
        if (this.infotainTimer >= 0.066) {
          this.infotainTimer = 0;
          this.drawInfotainCanvas(world, trafficCars);
        }
      }
    }

    // Brake light brightness
    const braking = throttle < 0 || handbrake;
    this.brakeLightMat.emissiveIntensity = braking ? 4.2 : 1.4;
    for (const bm of this.glbBrakeMaterials) {
      bm.emissiveIntensity = braking ? 18.0 : 6.0;
    }

    // Nitro exhaust flames & hijacked police roof sirens!
    if (this.roofSirenR && this.roofSirenB) {
      const fl = Math.floor(performance.now() / 200) % 2 === 0;
      this.roofSirenR.emissiveIntensity = fl ? 4.2 : 0.25;
      this.roofSirenB.emissiveIntensity = fl ? 0.25 : 4.2;
    }
    for (const f of this.nitroFlames) {
      f.visible = this.isNitro;
      if (this.isNitro) {
        const flicker = 0.85 + Math.random() * 0.55;
        f.scale.set(1, flicker, 1);
      }
    }
  }
}
