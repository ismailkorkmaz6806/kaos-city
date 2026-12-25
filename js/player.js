import * as THREE from 'three';
import { WORLD_CONFIG } from './world.js';

/**
 * Playable GTA-style On-Foot, Shallow Wading, Freestyle Ocean Swimming,
 * Lounger/Sofa Sitting, and Fruit Eating Character!
 */
export class PlayerCharacter {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.heading = 0;
    this.isSwimming = false;
    this.isWading = false;
    this.isGrounded = true;
    this.animTime = 0;

    // Sitting / Lounging & Eating states
    this.sitState = null; // null | 'lounger' | 'sofa'
    this.sitTarget = null;
    this.preSitPos = new THREE.Vector3();
    this.eatTimer = 0;

    this.group = this.buildCharacter();
    this.group.visible = false;
    scene.add(this.group);

    // Water ripple ring visible while wading or swimming in the ocean
    const ringGeo = new THREE.RingGeometry(0.42, 0.72, 22);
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
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x00c2d1, roughness: 0.78 });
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

    // Articulated Head Group (tilts up while swimming so face stays above water!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.52, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), skinMat);
    head.position.y = 0.12;
    head.castShadow = true;
    this.headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.14, -0.015);
    this.headGroup.add(hair);

    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.07), glassMat);
    shades.position.set(0, 0.13, 0.13);
    this.headGroup.add(shades);
    this.bodyRoot.add(this.headGroup);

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
    this.isSwimming = false;
    this.isWading = false;
    this.sitState = null;
    this.sitTarget = null;
    this.eatTimer = 0;
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    this.group.visible = true;
  }

  exitOnFoot() {
    this.active = false;
    this.sitState = null;
    this.sitTarget = null;
    this.group.visible = false;
    this.ripple.visible = false;
  }

  sitOn(interactable) {
    this.preSitPos.copy(this.pos);
    this.sitState = interactable.type; // 'lounger' or 'sofa'
    this.sitTarget = interactable;
    this.vel.set(0, 0, 0);
    this.pos.set(interactable.x, interactable.y, interactable.z);
    this.heading = interactable.heading;
    this.isSwimming = false;
    this.isWading = false;
  }

  standUp() {
    if (!this.sitState) return;
    this.pos.copy(this.preSitPos);
    this.sitState = null;
    this.sitTarget = null;
    this.bodyRoot.position.set(0, 0, 0);
    this.bodyRoot.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);
  }

  startEating() {
    this.eatTimer = 1.6;
  }

  update(dt, input, world, camYaw) {
    if (!this.active) return;

    const moveFwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveStrafe = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const hasInput = moveFwd !== 0 || moveStrafe !== 0;

    // Handle sitting / lounging state (press WASD or SPACE to stand up!)
    if (this.sitState) {
      if (hasInput || input.handbrake) {
        this.standUp();
      } else {
        this.animTime += dt * 1.5;
        this.ripple.visible = false;
        this.group.position.copy(this.pos);
        this.group.rotation.y = this.heading;
        if (this.sitState === 'lounger') {
          // Relaxed reclining pose on beach lounger or bed!
          this.bodyRoot.position.set(0, -0.58, -0.18);
          this.bodyRoot.rotation.set(-0.72, 0, 0);
          this.headGroup.rotation.set(0.42, Math.sin(this.animTime * 0.4) * 0.12, 0);
          this.legL.rotation.set(-0.82, 0, 0);
          this.legR.rotation.set(-0.82, 0, 0);
          this.armL.rotation.set(-0.35, 0, 0.22);
          this.armR.rotation.set(-0.35, 0, -0.22);
        } else {
          // Sitting upright on living room sofa!
          this.bodyRoot.position.set(0, -0.68, 0.05);
          this.bodyRoot.rotation.set(-0.08, 0, 0);
          this.headGroup.rotation.set(0, Math.sin(this.animTime * 0.5) * 0.14, 0);
          this.legL.rotation.set(-1.45, 0, 0);
          this.legR.rotation.set(-1.45, 0, 0);
          this.armL.rotation.set(-0.55, 0, 0.18);
          this.armR.rotation.set(-0.55, 0, -0.18);
        }
        return;
      }
    }

    // Compute exact ground height & ocean depth (shallow wading -> deep automatic swimming!)
    const waterLevel = world.waterLevel !== undefined ? world.waterLevel : -0.18;
    const groundY = world.getGroundHeight ? world.getGroundHeight(this.pos.x, this.pos.z) : 0.0;
    const inOceanZone = this.pos.x > WORLD_CONFIG.oceanStartX - 2.0;
    const waterDepth = inOceanZone ? Math.max(0, waterLevel - groundY) : 0;

    // Shallow water (< 1.05m): walk/wade on sandy bottom! Deep water (>= 1.05m): auto-swim!
    this.isSwimming = inOceanZone && waterDepth >= 1.05;
    this.isWading = inOceanZone && waterDepth > 0.08 && waterDepth < 1.05;

    let maxSpd;
    if (this.isSwimming) {
      maxSpd = input.nitro ? 7.4 : 4.6;
    } else if (this.isWading) {
      const drag = 1.0 - Math.min(0.42, waterDepth * 0.36);
      maxSpd = (input.nitro ? 9.5 : 5.5) * drag;
    } else {
      maxSpd = input.nitro ? 11.0 : 5.8;
    }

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
      const damp = Math.exp(-(this.isSwimming ? 4.2 : 11.0) * dt);
      this.vel.x *= damp;
      this.vel.z *= damp;
    }

    // Apply horizontal motion & wall/building collision sliding
    const nextX = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, WORLD_CONFIG.mapMinX, WORLD_CONFIG.oceanStartX + 180);
    const nextZ = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, WORLD_CONFIG.mapMinZ, WORLD_CONFIG.mapMaxZ);
    const pr = 0.42;
    let blockedX = false;
    let blockedZ = false;
    for (const c of world.colliders) {
      if (nextX + pr > c.minX && nextX - pr < c.maxX && this.pos.z + pr > c.minZ && this.pos.z - pr < c.maxZ) blockedX = true;
      if (this.pos.x + pr > c.minX && this.pos.x - pr < c.maxX && nextZ + pr > c.minZ && nextZ - pr < c.maxZ) blockedZ = true;
    }
    if (!blockedX) this.pos.x = nextX;
    if (!blockedZ) this.pos.z = nextZ;

    // Vertical physics: Deep Swimming float vs Shallow Wading & Land Walking/Jumping
    const horizSpd = Math.hypot(this.vel.x, this.vel.z);
    if (this.isSwimming) {
      // Horizontal freestyle floats slightly higher; treading water keeps head clearly above surface
      const targetY = horizSpd > 0.55
        ? waterLevel - 0.16 + Math.sin(this.animTime * 2.4) * 0.05
        : waterLevel - 1.36 + Math.sin(this.animTime * 2.2) * 0.06;
      this.pos.y += (targetY - this.pos.y) * Math.min(1, 6.5 * dt);
      this.vel.y = 0;
      this.isGrounded = false;
    } else {
      const newGroundY = world.getGroundHeight ? world.getGroundHeight(this.pos.x, this.pos.z) : 0.0;
      if (input.handbrake && this.isGrounded && !this.isWading) {
        this.vel.y = 6.8;
        this.isGrounded = false;
      }
      this.vel.y -= 19.5 * dt;
      this.pos.y += this.vel.y * dt;
      if (this.pos.y <= newGroundY) {
        this.pos.y = newGroundY;
        this.vel.y = 0;
        this.isGrounded = true;
      }
    }

    // Procedural Animations: Freestyle Swim, Treading Water, Wading, Walking, Eating
    this.animTime += dt * (this.isSwimming ? (3.0 + horizSpd * 0.72) : (1.5 + horizSpd * 1.45));

    if (this.isSwimming) {
      const moving = horizSpd > 0.55;
      if (moving) {
        // Proper Freestyle Swim: prone horizontal torso, head lifted above water, alternating full arm strokes + flutter kick!
        this.bodyRoot.position.y += (-1.05 - this.bodyRoot.position.y) * Math.min(1, 7 * dt);
        this.bodyRoot.rotation.x += (1.38 - this.bodyRoot.rotation.x) * Math.min(1, 7 * dt);
        const phase = this.animTime * 1.35;
        this.bodyRoot.rotation.z += (Math.sin(phase) * 0.16 - this.bodyRoot.rotation.z) * Math.min(1, 8 * dt);
        // Lift head so swimmer looks forward above water
        this.headGroup.rotation.x += (-0.88 - this.headGroup.rotation.x) * Math.min(1, 8 * dt);
        this.headGroup.rotation.y = Math.sin(phase) * 0.14;

        // Alternating freestyle arm crawl (reach forward overhead -> pull down through water)
        this.armL.rotation.x = -phase % (Math.PI * 2);
        this.armR.rotation.x = -(phase + Math.PI) % (Math.PI * 2);
        this.armL.rotation.z = 0.28 + Math.max(0, Math.sin(phase)) * 0.25;
        this.armR.rotation.z = -0.28 - Math.max(0, -Math.sin(phase)) * 0.25;

        // Fast rhythmic flutter kick
        const kick = Math.sin(this.animTime * 4.4) * 0.32;
        this.legL.rotation.x = kick;
        this.legR.rotation.x = -kick;
      } else {
        // Treading Water: upright float, head above water, gentle sculling arms & light kicks
        this.bodyRoot.position.y += (0 - this.bodyRoot.position.y) * Math.min(1, 7 * dt);
        this.bodyRoot.rotation.x += (0.14 - this.bodyRoot.rotation.x) * Math.min(1, 7 * dt);
        this.bodyRoot.rotation.z += (0 - this.bodyRoot.rotation.z) * Math.min(1, 8 * dt);
        this.headGroup.rotation.x += (-0.1 - this.headGroup.rotation.x) * Math.min(1, 8 * dt);
        this.headGroup.rotation.y = 0;

        const scull = Math.sin(this.animTime * 1.6);
        this.armL.rotation.x = -0.45 + scull * 0.25;
        this.armR.rotation.x = -0.45 - scull * 0.25;
        this.armL.rotation.z = 0.55 + Math.cos(this.animTime * 1.6) * 0.22;
        this.armR.rotation.z = -0.55 - Math.cos(this.animTime * 1.6) * 0.22;
        this.legL.rotation.x = Math.sin(this.animTime * 2.2) * 0.28;
        this.legR.rotation.x = -Math.sin(this.animTime * 2.2) * 0.28;
      }

      // Animated water ripple ring
      this.ripple.visible = true;
      this.ripple.position.set(this.pos.x, waterLevel + 0.04, this.pos.z);
      const rScale = 1.0 + Math.sin(this.animTime * 2.0) * 0.28;
      this.ripple.scale.set(rScale, 1, rScale);
    } else {
      // Walking / Running / Shallow Wading
      this.bodyRoot.position.y += (0 - this.bodyRoot.position.y) * Math.min(1, 10 * dt);
      this.bodyRoot.rotation.x += (0 - this.bodyRoot.rotation.x) * Math.min(1, 10 * dt);
      this.bodyRoot.rotation.z += (0 - this.bodyRoot.rotation.z) * Math.min(1, 10 * dt);
      this.headGroup.rotation.x += (0 - this.headGroup.rotation.x) * Math.min(1, 10 * dt);
      this.headGroup.rotation.y = 0;

      const amp = Math.min(1, horizSpd / 5.5) * (this.isWading ? 0.52 : 0.72);
      const swing = Math.sin(this.animTime * 1.15) * amp;
      this.armL.rotation.x = swing;
      this.armR.rotation.x = -swing;
      this.armL.rotation.z = this.isWading ? 0.22 : 0.06;
      this.armR.rotation.z = this.isWading ? -0.22 : -0.06;
      this.legL.rotation.x = -swing;
      this.legR.rotation.x = swing;

      // Show gentle water ripples while wading in the shallows!
      if (this.isWading) {
        this.ripple.visible = true;
        this.ripple.position.set(this.pos.x, waterLevel + 0.04, this.pos.z);
        const rScale = 0.78 + Math.sin(this.animTime * 2.2) * (0.1 + horizSpd * 0.03);
        this.ripple.scale.set(rScale, 1, rScale);
      } else {
        this.ripple.visible = false;
      }
    }

    // Eating / Drinking animation override on Right Arm
    if (this.eatTimer > 0) {
      this.eatTimer = Math.max(0, this.eatTimer - dt);
      const chew = Math.sin(this.eatTimer * 12.0) * 0.22;
      this.armR.rotation.x = -1.95 + chew;
      this.armR.rotation.z = 0.28;
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
  }
}
