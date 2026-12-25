import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const TRAFFIC_COLORS = [0xffffff, 0xffd166, 0x3ec1d3, 0xff6b6b, 0x9b5de5, 0x4cc9f0, 0xf4a261, 0x2ec4b6];

// Distinct Challenger paint colors (deliberately different from default Hellcat Red 0xb80814!)
const CHALLENGER_TRAFFIC_COLORS = [
  0x00b8e6, // Miami Turkuaz
  0xf4c430, // Altın Sarı
  0x6b1cd4, // Plum Crazy Mor
  0xeef2f7, // İnci Beyazı
  0x1b8a5a, // Zümrüt Yeşili
  0x1d4ed8, // Kobalt Mavisi
  0xff6200, // Gün Batımı Turuncu
  0xc0c8d4, // Metalik Gümüş
  0xff2e93, // Vice Pembe
  0x1e222b, // Mat Gece Siyahı
];

class TrafficCar {
  constructor(scene, roadCoords, vehicleType = 'challenger', colorIdx = 0) {
    this.roadCoords = roadCoords;
    this.vehicleType = vehicleType; // 'challenger' | 'bus' | 'taxi' | 'police'
    this.useChallenger = vehicleType !== 'bus'; // Everything except City Bus uses the Challenger 3D model!
    this.challengerColor = vehicleType === 'taxi'
      ? 0xf7b801
      : vehicleType === 'police'
        ? 0x111520
        : CHALLENGER_TRAFFIC_COLORS[colorIdx % CHALLENGER_TRAFFIC_COLORS.length];
    this.wheels = [];
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.axis = Math.random() > 0.5 ? 'z' : 'x';
    this.dir = Math.random() > 0.5 ? 1 : -1;
    this.baseSpeed = vehicleType === 'bus'
      ? (9 + Math.random() * 4)
      : vehicleType === 'police'
        ? (15 + Math.random() * 7)
        : vehicleType === 'taxi'
          ? (13 + Math.random() * 8)
          : (12 + Math.random() * 10);
    this.speed = this.baseSpeed;
    this.stunTimer = 0;

    // Pick a road and right-hand lane offset
    const laneOffset = 4.6;
    const road = roadCoords[Math.floor(Math.random() * roadCoords.length)];
    const spanPos = (Math.random() - 0.5) * 480;

    if (this.axis === 'z') {
      this.pos.set(road - this.dir * laneOffset, 0, spanPos);
      this.heading = this.dir > 0 ? 0 : Math.PI;
    } else {
      this.pos.set(spanPos, 0, road + this.dir * laneOffset);
      this.heading = this.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    if (vehicleType === 'bus') {
      this.group = this.buildBusMesh();
    } else if (vehicleType === 'taxi') {
      this.group = this.buildTaxiMesh();
    } else if (vehicleType === 'police') {
      this.group = this.buildPoliceMesh();
    } else {
      this.group = this.buildMesh();
    }
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    scene.add(this.group);
  }

  applyChallengerModel(templateScene) {
    // Replace placeholder mesh with the real Dodge Challenger 3D model + Police/Taxi markings!
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.sirenRedMat = null;
    this.sirenBlueMat = null;

    const clone = templateScene.clone(true);
    const wheels = [];
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;
        const mat = child.material;
        if (mat && mat.name && mat.name.startsWith('CarPaint')) {
          const paint = mat.clone();
          paint.color.setHex(this.challengerColor);
          paint.metalness = this.vehicleType === 'taxi' ? 0.45 : 0.72;
          paint.roughness = 0.24;
          if ('envMapIntensity' in paint) paint.envMapIntensity = 1.5;
          child.material = paint;
        }
      }
      if (child.name === 'Wheel_FL' || child.name === 'Wheel_FR' || child.name === 'Wheel_RL' || child.name === 'Wheel_RR') {
        wheels.push(child);
      }
    });
    this.wheels = wheels;
    this.group.add(clone);

    // Distinct Police Challenger accessories: Red/Blue Flashing Lightbar + White Side Panels + Front Push-Bar!
    if (this.vehicleType === 'police') {
      this.sirenRedMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 3.8 });
      this.sirenBlueMat = new THREE.MeshStandardMaterial({ color: 0x2266ff, emissive: 0x1155ff, emissiveIntensity: 0.35 });
      const barBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.06, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x161820, metalness: 0.6, roughness: 0.3 })
      );
      barBase.position.set(0, 1.43, -0.05);
      this.group.add(barBase);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), this.sirenRedMat);
      barR.position.set(0.30, 1.52, -0.05);
      this.group.add(barR);
      const barB = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), this.sirenBlueMat);
      barB.position.set(-0.30, 1.52, -0.05);
      this.group.add(barB);

      // White LCPD door stripes & heavy black push bumper
      const doorWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.35 });
      for (const sx of [-1.01, 1.01]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 1.75), doorWhite);
        stripe.position.set(sx, 0.72, -0.05);
        this.group.add(stripe);
      }
      const pushBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.32, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.7, roughness: 0.4 })
      );
      pushBar.position.set(0, 0.56, 2.52);
      this.group.add(pushBar);
    }

    // Distinct Taxi Challenger accessories: Glowing Yellow TAXI Roof Sign + Black/White Checker Side Stripes!
    if (this.vehicleType === 'taxi') {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.70, 0.22, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xffe45e, emissive: 0xffc400, emissiveIntensity: 2.4 })
      );
      taxiSign.position.set(0, 1.53, -0.05);
      this.group.add(taxiSign);

      const checkerDark = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.65 });
      for (const sx of [-1.01, 1.01]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 3.1), checkerDark);
        stripe.position.set(sx, 0.70, -0.05);
        this.group.add(stripe);
      }
    }

    // Add Uniformed Police Officer inside Police Cruiser, or regular driver in other cars!
    if (this.vehicleType === 'police') {
      this.group.add(this.buildPoliceDriverNPC(0.34, 0.92, -0.05));
    } else {
      this.group.add(this.buildDriverNPC(0.34, 0.92, -0.05));
    }
  }

  buildMesh() {
    const group = new THREE.Group();
    const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
    const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.7, roughness: 0.15 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.65, 4.1), bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 2.0), glassMat);
    cabin.position.set(0, 1.22, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    // Headlights & Taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.08), hlMat);
      hl.position.set(sx, 0.7, 2.06);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tlMat);
      tl.position.set(sx, 0.7, -2.06);
      group.add(tl);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.95, 0.95]) {
      for (const wz of [-1.25, 1.25]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.35, wz);
        group.add(w);
      }
    }

    // Driver NPC visible through windshield/cabin
    group.add(this.buildDriverNPC(0.32, 1.05, 0.05));
    return group;
  }

  buildBusMesh() {
    const group = new THREE.Group();
    const busWhite = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, roughness: 0.45, metalness: 0.15 });
    const busBlue = new THREE.MeshStandardMaterial({ color: 0x0088cc, roughness: 0.4, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x162436, metalness: 0.6, roughness: 0.15, transparent: true, opacity: 0.65 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.9 });
    const acMat = new THREE.MeshStandardMaterial({ color: 0xd6dce6, roughness: 0.6 });

    // Lower blue body + upper white roof frame
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.15, 9.6), busBlue);
    lower.position.y = 1.02;
    lower.castShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.45, 9.5), busWhite);
    upper.position.y = 2.82;
    group.add(upper);

    // Panoramic tinted windows (semi-transparent so driver & passengers are visible!)
    const winSide = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.05, 8.8), glassMat);
    winSide.position.y = 2.08;
    group.add(winSide);

    // Roof AC pod & LED route sign on front
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 3.2), acMat);
    ac.position.set(0, 3.16, -0.4);
    group.add(ac);

    const routeSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.24, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffb830 })
    );
    routeSign.position.set(0, 2.82, 4.78);
    group.add(routeSign);

    // Headlights & Taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
    for (const sx of [-0.9, 0.9]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), hlMat);
      hl.position.set(sx, 0.85, 4.82);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), tlMat);
      tl.position.set(sx, 0.95, -4.82);
      group.add(tl);
    }

    // 4 heavy bus wheels
    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-1.22, 1.22]) {
      for (const wz of [-3.0, 3.0]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.48, wz);
        group.add(w);
        this.wheels.push(w);
      }
    }

    // Bus Driver + 4 Seated Passengers inside!
    group.add(this.buildDriverNPC(0.68, 2.05, 3.55));
    group.add(this.buildDriverNPC(-0.68, 2.05, 1.4));
    group.add(this.buildDriverNPC(0.68, 2.05, -0.2));
    group.add(this.buildDriverNPC(-0.68, 2.05, -1.8));
    group.add(this.buildDriverNPC(0.68, 2.05, -3.2));

    return group;
  }

  buildTaxiMesh() {
    const group = new THREE.Group();
    const taxiYellow = new THREE.MeshStandardMaterial({ color: 0xf7b801, metalness: 0.35, roughness: 0.32 });
    const checkerMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.7, roughness: 0.15, transparent: true, opacity: 0.72 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.66, 4.3), taxiYellow);
    body.position.y = 0.66;
    body.castShadow = true;
    group.add(body);

    // Classic black side stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 3.4), checkerMat);
    stripe.position.y = 0.72;
    group.add(stripe);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 2.15), glassMat);
    cabin.position.set(0, 1.24, -0.1);
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.85), taxiYellow);
    roof.position.set(0, 1.54, -0.1);
    group.add(roof);

    // Glowing TAXI roof sign!
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.22, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xffe45e, emissive: 0xffc400, emissiveIntensity: 2.0 })
    );
    sign.position.set(0, 1.68, -0.05);
    group.add(sign);

    // Headlights & Taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
    for (const sx of [-0.64, 0.64]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), hlMat);
      hl.position.set(sx, 0.72, 2.16);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tlMat);
      tl.position.set(sx, 0.72, -2.16);
      group.add(tl);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.96, 0.96]) {
      for (const wz of [-1.32, 1.32]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.35, wz);
        group.add(w);
        this.wheels.push(w);
      }
    }

    // Taxi Driver + Rear Passenger!
    group.add(this.buildDriverNPC(0.34, 1.12, 0.15));
    group.add(this.buildDriverNPC(-0.32, 1.12, -0.58));
    return group;
  }

  buildPoliceMesh() {
    const group = new THREE.Group();
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x141720, metalness: 0.55, roughness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fc, metalness: 0.35, roughness: 0.32 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.7, roughness: 0.15, transparent: true, opacity: 0.72 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.9 });

    // Classic Black & White Police Cruiser body
    const frontRear = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.66, 4.45), blackMat);
    frontRear.position.y = 0.66;
    frontRear.castShadow = true;
    group.add(frontRear);

    const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.64, 1.85), whiteMat);
    whiteDoors.position.set(0, 0.66, -0.05);
    group.add(whiteDoors);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.56, 2.15), glassMat);
    cabin.position.set(0, 1.24, -0.1);
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.85), whiteMat);
    roof.position.set(0, 1.54, -0.1);
    group.add(roof);

    // Flashing Red & Blue Siren Lightbar!
    this.sirenRedMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 3.5 });
    this.sirenBlueMat = new THREE.MeshStandardMaterial({ color: 0x2266ff, emissive: 0x1155ff, emissiveIntensity: 0.4 });
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.24), this.sirenRedMat);
    barR.position.set(0.32, 1.66, -0.05);
    group.add(barR);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.24), this.sirenBlueMat);
    barB.position.set(-0.32, 1.66, -0.05);
    group.add(barB);

    // Push bumper + Headlights & Taillights
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.18), blackMat);
    bumper.position.set(0, 0.65, 2.28);
    group.add(bumper);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), hlMat);
      hl.position.set(sx, 0.72, 2.24);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tlMat);
      tl.position.set(sx, 0.72, -2.24);
      group.add(tl);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.98, 0.98]) {
      for (const wz of [-1.36, 1.36]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.36, wz);
        group.add(w);
        this.wheels.push(w);
      }
    }

    // Officer inside cruiser (uniformed with police cap!)
    group.add(this.buildPoliceDriverNPC(0.34, 1.12, 0.15));
    return group;
  }

  buildPoliceDriverNPC(x, y, z) {
    const npc = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xdfb18c, roughness: 0.75 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x15274a, roughness: 0.72 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.5 });
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.9, roughness: 0.2 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.22), navy);
    torso.position.y = -0.14;
    npc.add(torso);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), badgeMat);
    badge.position.set(0.09, -0.08, 0.12);
    npc.add(badge);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), skin);
    head.position.y = 0.16;
    npc.add(head);
    // Police cap + visor clearly visible through windshield!
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.095, 10), navy);
    cap.position.y = 0.27;
    npc.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.022, 0.11), dark);
    visor.position.set(0, 0.23, 0.12);
    npc.add(visor);

    npc.position.set(x, y, z);
    return npc;
  }

  buildDriverNPC(x, y, z) {
    const npc = new THREE.Group();
    const skinColors = [0xe2b18d, 0xc78960, 0x8f593b, 0xf0c9ab];
    const shirtColors = [0xff4d88, 0x2ec4b6, 0xf4f5f7, 0x3a6ea5, 0xffbe3b];
    const skin = new THREE.MeshStandardMaterial({ color: skinColors[Math.floor(Math.random() * skinColors.length)], roughness: 0.75 });
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColors[Math.floor(Math.random() * shirtColors.length)], roughness: 0.8 });
    const shadesMat = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.6, roughness: 0.2 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.22), shirt);
    torso.position.y = -0.14;
    npc.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), skin);
    head.position.y = 0.16;
    npc.add(head);

    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.06), shadesMat);
    shades.position.set(0, 0.17, 0.11);
    npc.add(shades);

    npc.position.set(x, y, z);
    return npc;
  }

  onHit(ix, iz) {
    this.vel.x += ix;
    this.vel.z += iz;
    this.stunTimer = 1.6;
  }

  update(dt, playerPos, wantedLevel = 0, allowPoliceChase = false, onPoliceDeploy = null) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.vel.multiplyScalar(Math.exp(-3.2 * dt));
      this.group.position.copy(this.pos);
      return;
    }

    const dx = playerPos.x - this.pos.x;
    const dz = playerPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 1;

    if (this.deployCooldown > 0) this.deployCooldown -= dt;

    // ACTIVE POLICE CRUISER PURSUIT: chases player, then BRAKES & DISMOUNTS OFFICER ON FOOT to arrest!
    if (this.vehicleType === 'police' && wantedLevel > 0 && allowPoliceChase) {
      const desiredHeading = Math.atan2(dx, dz);
      let diff = desiredHeading - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);

      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);

      // When close (< 12m), slam brakes and deploy police officer(s) out of the cruiser on foot!
      if (dist < 12.0) {
        this.speed *= Math.exp(-7.5 * dt);
        if (!this.deployCooldown || this.deployCooldown <= 0) {
          this.deployCooldown = 14.0;
          if (onPoliceDeploy) onPoliceDeploy(this, wantedLevel);
        }
      } else {
        const chaseSpeed = 18 + wantedLevel * 3.2;
        this.speed += (chaseSpeed - this.speed) * Math.min(1, 3.5 * dt);
      }

      this.vel.set(fwdX * this.speed, 0, fwdZ * this.speed);
      this.pos.x = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, -280, 295);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, -280, 280);
      this.group.position.copy(this.pos);
      this.group.rotation.y = this.heading;

      if (this.wheels.length > 0) {
        const spin = (this.speed / 0.36) * dt;
        for (const w of this.wheels) w.rotation.x += spin;
      }
      if (this.sirenRedMat && this.sirenBlueMat) {
        const flash = Math.floor(performance.now() / 130) % 2 === 0;
        this.sirenRedMat.emissiveIntensity = flash ? 5.0 : 0.2;
        this.sirenBlueMat.emissiveIntensity = flash ? 0.2 : 5.0;
      }
      return;
    }

    // Normal road traffic flow
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const dot = (dx * fwdX + dz * fwdZ) / dist;

    const targetSpeed = dist < 16 && dot > 0.75 ? 0 : this.baseSpeed;
    this.speed += (targetSpeed - this.speed) * Math.min(1, 4 * dt);

    this.vel.set(fwdX * this.speed, 0, fwdZ * this.speed);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    // Wrap around city road limits
    const limit = 285;
    if (this.pos.z > limit) this.pos.z = -limit;
    if (this.pos.z < -limit) this.pos.z = limit;
    if (this.pos.x > limit) this.pos.x = -limit;
    if (this.pos.x < -limit) this.pos.x = limit;

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;

    if (this.wheels.length > 0) {
      const spin = (this.speed / 0.36) * dt;
      for (const w of this.wheels) {
        w.rotation.x += spin;
      }
    }

    // Flash red/blue siren lights on police cruisers!
    if (this.sirenRedMat && this.sirenBlueMat) {
      const flash = Math.floor(performance.now() / 220) % 2 === 0;
      this.sirenRedMat.emissiveIntensity = flash ? 4.0 : 0.25;
      this.sirenBlueMat.emissiveIntensity = flash ? 0.25 : 4.0;
    }
  }
}

export function createTrafficSystem(scene, roadCoords, count = 23) {
  const cars = [];
  let chalIdx = 0;
  for (let i = 0; i < count; i++) {
    // 4 Police Challengers + 3 City Buses + 5 Taxi Challengers + 11 Colorful Challengers!
    let vType = 'challenger';
    if (i < 4) {
      vType = 'police';
    } else if (i < 7) {
      vType = 'bus';
    } else if (i < 12) {
      vType = 'taxi';
    }
    cars.push(new TrafficCar(scene, roadCoords, vType, chalIdx));
    if (vType === 'challenger') chalIdx++;
  }

  // Load lightweight 830KB traffic_challenger.glb ONCE (25x lighter than player GLB -> zero lag!)
  const loader = new GLTFLoader();
  loader.load(
    './models/traffic_challenger.glb?v=1',
    (gltf) => {
      for (const c of cars) {
        if (c.useChallenger) {
          c.applyChallengerModel(gltf.scene);
        }
      }
    },
    undefined,
    (err) => console.warn('Trafik Challenger yüklenemedi:', err)
  );

  return {
    cars,
    update(dt, playerPos, wantedLevel = 0, onPoliceDeploy = null) {
      // Scale how many police cruisers chase based on Wanted Stars (1★=1 cruiser, 2★=1, 3★=2, 4★=3, 5★=4)
      const maxCruisers = wantedLevel === 0 ? 0 : wantedLevel <= 2 ? 1 : Math.min(4, wantedLevel - 1);
      const policeList = cars
        .filter((c) => c.vehicleType === 'police')
        .sort((a, b) => Math.hypot(a.pos.x - playerPos.x, a.pos.z - playerPos.z) - Math.hypot(b.pos.x - playerPos.x, b.pos.z - playerPos.z));
      const allowedSet = new Set(policeList.slice(0, maxCruisers));

      for (const c of cars) {
        const allowChase = allowedSet.has(c);
        c.update(dt, playerPos, wantedLevel, allowChase, onPoliceDeploy);
      }
    },
  };
}
