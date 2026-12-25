import * as THREE from 'three';
import { WORLD_CONFIG } from './world.js';

/**
 * Playable GTA-style On-Foot & Ocean Swimming Character
 * Press [F] to exit/enter the car, WASD to walk/run/swim, SHIFT to sprint, SPACE to jump!
 */
export class PlayerCharacter {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.heading = 0;
    this.isSwimming = false;
    this.isGrounded = true;
    this.animTime = 0;

    this.group = this.buildCharacter();
    this.group.visible = false;
    scene.add(this.group);

    // Subtle water ripple ring visible while swimming in the ocean
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ripple = new THREE.Mesh(ringGeo, this.rippleMat);
    this.ripple.visible = false;
    scene.add(this.ripple);
  }

  buildCharacter() {
    const root = new THREE.Group();
    this.bodyRoot = new THREE.Group();
    root.add(this.bodyRoot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xdba57e, roughness: 0.75 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x11141c, metalness: 0.7, roughness: 0.15 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x00c2d1, roughness: 0.78 }); // Vice City tropical teal shirt
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x242836, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf0f2f7, roughness: 0.65 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), shirtMat);
    torso.position.y = 1.18;
    torso.castShadow = true;
    this.bodyRoot.add(torso);

    // Pelvis / Shorts waist
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.23), shortsMat);
    hips.position.y = 0.82;
    this.bodyRoot.add(hips);

    // Head + Hair + Sunglasses
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), skinMat);
    head.position.y = 1.64;
    head.castShadow = true;
    this.bodyRoot.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.66, -0.015);
    this.bodyRoot.add(hair);

    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.07), glassMat);
    shades.position.set(0, 1.65, 0.13);
    this.bodyRoot.add(shades);

    // Articulated Arms
    const armGeo = new THREE.CylinderGeometry(0.058, 0.052, 0.54, 7);
    armGeo.translate(0, -0.25, 0);
    this.armL = new THREE.Mesh(armGeo, skinMat);
    this.armL.position.set(0.29, 1.42, 0);
    this.bodyRoot.add(this.armL);

    this.armR = new THREE.Mesh(armGeo, skinMat);
    this.armR.position.set(-0.29, 1.42, 0);
    this.bodyRoot.add(this.armR);

    // Articulated Legs
    const legGeo = new THREE.CylinderGeometry(0.078, 0.062, 0.72, 7);
    legGeo.translate(0, -0.36, 0);
    this.legL = new THREE.Group();
    this.legL.position.set(0.12, 0.76, 0);
    this.legL.add(new THREE.Mesh(legGeo, skinMat));
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), shoeMat);
    shoeL.position.set(0, -0.71, 0.05);
    this.legL.add(shoeL);
    this.bodyRoot.add(this.legL);

    this.legR = new THREE.Group();
    this.legR.position.set(-0.12, 0.76, 0);
    this.legR.add(new THREE.Mesh(legGeo, skinMat));
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), shoeMat);
    shoeR.position.set(0, -0.71, 0.05);
    this.legR.add(shoeR);
    this.bodyRoot.add(this.legR);

    return root;
  }

  enterOnFoot(car) {
    const leftX = Math.cos(car.heading);
    const leftZ = -Math.sin(car.heading);
    this.pos.set(car.pos.x + leftX * 2.1, Math.max(0.05, car.pos.y), car.pos.z + leftZ * 2.1);
    this.vel.set(0, 0, 0);
    this.heading = car.heading;
    this.active = true;
    this.isSwimming = this.pos.x > WORLD_CONFIG.oceanStartX - 2;
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    this.group.visible = true;
  }

  exitOnFoot() {
    this.active = false;
    this.group.visible = false;
    this.ripple.visible = false;
  }

  update(dt, input, world, camYaw) {
    if (!this.active) return;

    // Camera-relative movement direction
    const moveFwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveStrafe = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const hasInput = moveFwd !== 0 || moveStrafe !== 0;

    // Determine if in ocean water
    const waterLevel = -0.22;
    this.isSwimming = this.pos.x > WORLD_CONFIG.oceanStartX - 1.5;

    const maxSpd = this.isSwimming
      ? (input.nitro ? 7.2 : 4.5)
      : (input.nitro ? 11.0 : 5.8);

    if (hasInput) {
      const fwdX = Math.sin(camYaw);
      const fwdZ = Math.cos(camYaw);
      const leftX = Math.cos(camYaw);
      const leftZ = -Math.sin(camYaw);
      let dx = fwdX * moveFwd + leftX * moveStrafe;
      let dz = fwdZ * moveFwd + leftZ * moveStrafe;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;

      this.vel.x += (dx * maxSpd - this.vel.x) * Math.min(1, 10 * dt);
      this.vel.z += (dz * maxSpd - this.vel.z) * Math.min(1, 10 * dt);

      const targetH = Math.atan2(dx, dz);
      let diff = targetH - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, 12 * dt);
    } else {
      const damp = Math.exp(-(this.isSwimming ? 4.5 : 11.0) * dt);
      this.vel.x *= damp;
      this.vel.z *= damp;
    }

    // Apply horizontal motion & building collision
    const nextX = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, WORLD_CONFIG.mapMinX, WORLD_CONFIG.oceanStartX + 180);
    const nextZ = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, WORLD_CONFIG.mapMinZ, WORLD_CONFIG.mapMaxZ);
    const pr = 0.55;
    let blockedX = false;
    let blockedZ = false;
    for (const c of world.colliders) {
      if (nextX + pr > c.minX && nextX - pr < c.maxX && this.pos.z + pr > c.minZ && this.pos.z - pr < c.maxZ) blockedX = true;
      if (this.pos.x + pr > c.minX && this.pos.x - pr < c.maxX && nextZ + pr > c.minZ && nextZ - pr < c.maxZ) blockedZ = true;
    }
    if (!blockedX) this.pos.x = nextX;
    if (!blockedZ) this.pos.z = nextZ;

    // Vertical physics: Swimming float vs Walking/Jumping
    if (this.isSwimming) {
      const targetY = waterLevel - 0.85 + Math.sin(this.animTime * 2.5) * 0.08;
      this.pos.y += (targetY - this.pos.y) * Math.min(1, 6 * dt);
      this.vel.y = 0;
      this.isGrounded = false;
    } else {
      const groundY = this.pos.x > WORLD_CONFIG.beachStartX ? 0.0 : 0.06;
      if (input.handbrake && this.isGrounded) {
        this.vel.y = 6.8;
        this.isGrounded = false;
      }
      this.vel.y -= 19.5 * dt;
      this.pos.y += this.vel.y * dt;
      if (this.pos.y <= groundY) {
        this.pos.y = groundY;
        this.vel.y = 0;
        this.isGrounded = true;
      }
    }

    // Procedural Walk / Sprint / Swim animations
    const horizSpd = Math.hypot(this.vel.x, this.vel.z);
    this.animTime += dt * (this.isSwimming ? (3.2 + horizSpd * 0.65) : (1.5 + horizSpd * 1.45));

    if (this.isSwimming) {
      // Lean forward into swimming stroke!
      const targetTilt = horizSpd > 0.6 ? 1.15 : 0.25;
      this.bodyRoot.rotation.x += (targetTilt - this.bodyRoot.rotation.x) * Math.min(1, 7 * dt);
      const stroke = Math.sin(this.animTime * 1.4);
      this.armL.rotation.x = -1.6 + stroke * 0.95;
      this.armR.rotation.x = -1.6 - stroke * 0.95;
      this.armL.rotation.z = 0.35;
      this.armR.rotation.z = -0.35;
      this.legL.rotation.x = Math.sin(this.animTime * 2.8) * 0.45;
      this.legR.rotation.x = -Math.sin(this.animTime * 2.8) * 0.45;

      // Animated water ripple ring around swimmer
      this.ripple.visible = true;
      this.ripple.position.set(this.pos.x, waterLevel + 0.08, this.pos.z);
      const rScale = 1.0 + Math.sin(this.animTime * 1.8) * 0.25;
      this.ripple.scale.set(rScale, 1, rScale);
    } else {
      this.ripple.visible = false;
      this.bodyRoot.rotation.x += (0 - this.bodyRoot.rotation.x) * Math.min(1, 10 * dt);
      this.armL.rotation.z = 0.06;
      this.armR.rotation.z = -0.06;
      const amp = Math.min(1, horizSpd / 5.5) * 0.72;
      const swing = Math.sin(this.animTime * 1.15) * amp;
      this.armL.rotation.x = swing;
      this.armR.rotation.x = -swing;
      this.legL.rotation.x = -swing;
      this.legR.rotation.x = swing;
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
  }
}
