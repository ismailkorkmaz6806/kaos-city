import * as THREE from 'three';
import { WORLD_CONFIG } from './world.js';

/**
 * Playable GTA-style On-Foot, Shallow Wading, Freestyle Ocean Swimming,
 * Lounger/Sofa Sitting, Fruit Eating, Cocktail Drinking & Pocket Cigarette Character!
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

    // Player Survival Stats: Health, Energy (Stamina), GTA Cash, Wanted Level & Jail!
    this.health = 100;
    this.energy = 100;
    this.money = 500;
    this.wantedLevel = 0;
    this.wantedTimer = 0;
    this.inJail = false;
    this.jailTimer = 0;
    this.jailExitPos = null;
    this.punchHand = 1;
    this.onNpcKill = null;

    // Sitting / Lounging state
    this.sitState = null; // null | 'lounger' | 'sofa'
    this.sitTarget = null;
    this.preSitPos = new THREE.Vector3();

    // Separate Action Animations: Eating Fruit, Drinking Cocktail, Smoking Cigarette
    this.actionAnim = null; // null | 'eat' | 'drink'
    this.actionTimer = 0;
    this.actionDuration = 0;

    // Pocket Cigarette State
    this.hasCigarette = false;
    this.puffsLeft = 0;
    this.cigPhase = null; // null | 'draw' | 'puff'
    this.cigTimer = 0;
    this.cigExhaled = false;
    this.idleSmokeAcc = 0;

    // 3D Cigarette Smoke Particles
    this.smokeGeo = new THREE.SphereGeometry(0.055, 6, 6);
    this.smokePuffs = [];

    // 3D Pistol & Bullet Tracers
    this.hasGun = false;
    this.gunRecoil = 0;
    this.muzzleFlashTimer = 0;
    this.fireCooldown = 0;
    this.bulletGeo = new THREE.BoxGeometry(0.045, 0.045, 0.85);
    this.bulletMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    this.bullets = [];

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

    // Articulated Head Group
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.52, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), skinMat);
    head.position.y = 0.12;
    head.castShadow = true;
    this.headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.14, -0.015);
    this.headGroup.add(hair);

    // Stylish Two-Lens Sunglasses (thin metallic frame, bridge, two dark lenses & temples!)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x0b0e16, metalness: 0.85, roughness: 0.08 });
    const glasses = new THREE.Group();
    const lensGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.012, 12);
    lensGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.052, 0.052]) {
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.scale.set(1.15, 0.82, 1.0);
      lens.position.set(sx, 0, 0);
      glasses.add(lens);
      // Thin gold temple arm back toward ear
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.14), frameMat);
      temple.position.set(sx * 1.95, 0.008, -0.07);
      glasses.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.009, 0.01), frameMat);
    bridge.position.set(0, 0.008, 0.002);
    glasses.add(bridge);
    const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.008, 0.01), frameMat);
    browBar.position.set(0, 0.032, 0.002);
    glasses.add(browBar);
    glasses.position.set(0, 0.135, 0.146);
    this.headGroup.add(glasses);

    // Cigarette mesh helper (paper + filter + glowing ember)
    const cigPaperMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.8 });
    const cigFilterMat = new THREE.MeshStandardMaterial({ color: 0xd98a3b, roughness: 0.85 });
    this.cigEmberMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3b00,
      emissiveIntensity: 1.8,
      roughness: 0.4,
    });
    const makeCigMesh = () => {
      const cg = new THREE.Group();
      const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.038, 6), cigFilterMat);
      filter.rotation.x = Math.PI / 2;
      filter.position.z = 0.019;
      cg.add(filter);
      const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.085, 6), cigPaperMat);
      paper.rotation.x = Math.PI / 2;
      paper.position.z = 0.08;
      cg.add(paper);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), this.cigEmberMat);
      ember.position.z = 0.126;
      cg.add(ember);
      return cg;
    };

    // Mouth Cigarette (attached to headGroup lips!)
    this.mouthCig = makeCigMesh();
    this.mouthCig.position.set(0.025, 0.045, 0.145);
    this.mouthCig.rotation.set(0.08, 0.12, 0);
    this.mouthCig.visible = false;
    this.headGroup.add(this.mouthCig);

    this.bodyRoot.add(this.headGroup);

    // Articulated Arms (using Groups so props attach cleanly to the right hand!)
    const armGeo = new THREE.CylinderGeometry(0.058, 0.052, 0.54, 7);
    armGeo.translate(0, -0.25, 0);

    this.armL = new THREE.Group();
    this.armL.position.set(0.29, 1.42, 0);
    this.armL.add(new THREE.Mesh(armGeo, skinMat));
    this.bodyRoot.add(this.armL);

    this.armR = new THREE.Group();
    this.armR.position.set(-0.29, 1.42, 0);
    this.armR.add(new THREE.Mesh(armGeo, skinMat));

    // Hand Props attached at the end of Right Hand (y = -0.51)
    this.handFruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.45 })
    );
    this.handFruit.position.set(0, -0.52, 0.05);
    this.handFruit.visible = false;
    this.armR.add(this.handFruit);

    this.handCocktail = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.044, 0.17, 8),
      new THREE.MeshStandardMaterial({ color: 0x38e4ff, emissive: 0x16b8d4, emissiveIntensity: 0.35, roughness: 0.2 })
    );
    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    straw.position.set(0.02, 0.11, 0);
    straw.rotation.z = 0.25;
    this.handCocktail.add(cup, straw);
    this.handCocktail.position.set(0, -0.52, 0.06);
    this.handCocktail.rotation.x = Math.PI / 2;
    this.handCocktail.visible = false;
    this.armR.add(this.handCocktail);

    this.handCig = makeCigMesh();
    this.handCig.position.set(0, -0.52, 0.04);
    this.handCig.visible = false;
    this.armR.add(this.handCig);

    // 3D Pistol (Grip + Metallic Slide + Barrel + Glowing Muzzle Flash!)
    this.handGun = new THREE.Group();
    const gunGripMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.78 });
    const gunSlideMat = new THREE.MeshStandardMaterial({ color: 0x2f3542, metalness: 0.82, roughness: 0.25 });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.075), gunGripMat);
    grip.position.set(0, -0.04, 0);
    grip.rotation.x = 0.22;
    this.handGun.add(grip);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.068, 0.28), gunSlideMat);
    slide.position.set(0, 0.045, 0.10);
    this.handGun.add(slide);
    this.muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd24d, transparent: true, opacity: 0.92 })
    );
    this.muzzleFlash.position.set(0, 0.045, 0.29);
    this.muzzleFlash.visible = false;
    this.handGun.add(this.muzzleFlash);
    // Orient gun along arm direction (when arm raises -PI/2 forward, gun barrel points straight forward!)
    this.handGun.position.set(0, -0.53, 0.02);
    this.handGun.rotation.x = Math.PI / 2;
    this.handGun.visible = false;
    this.armR.add(this.handGun);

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
    this.actionAnim = null;
    this.actionTimer = 0;
    this.extinguishCigarette();
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    this.group.visible = true;
  }

  exitOnFoot() {
    this.active = false;
    this.sitState = null;
    this.sitTarget = null;
    this.actionAnim = null;
    this.hasGun = false;
    if (this.handGun) this.handGun.visible = false;
    this.extinguishCigarette();
    this.group.visible = false;
    this.ripple.visible = false;
  }

  toggleGun() {
    if (this.isSwimming) return false;
    this.hasGun = !this.hasGun;
    if (this.hasGun) {
      this.actionAnim = null;
      this.actionTimer = 0;
      this.handFruit.visible = false;
      this.handCocktail.visible = false;
      this.handCig.visible = false;
      this.cigPhase = null;
    }
    if (this.handGun) this.handGun.visible = this.hasGun;
    return this.hasGun;
  }

  fireGun(aimYaw, aimPitch = 0, world, trafficCars = []) {
    if (!this.active || !this.hasGun || this.isSwimming || this.fireCooldown > 0) return false;
    if (this.sitState) this.standUp();

    this.heading = aimYaw;
    this.group.rotation.y = aimYaw;
    this.fireCooldown = 0.22;
    this.gunRecoil = 1.0;
    this.muzzleFlashTimer = 0.065;
    if (this.muzzleFlash) this.muzzleFlash.visible = true;

    this.group.updateMatrixWorld(true);
    const muzzlePos = new THREE.Vector3();
    this.muzzleFlash.getWorldPosition(muzzlePos);

    const cosP = Math.cos(aimPitch);
    const dir = new THREE.Vector3(
      Math.sin(aimYaw) * cosP,
      -Math.sin(aimPitch) * 0.55,
      Math.cos(aimYaw) * cosP
    ).normalize();

    const tracer = new THREE.Mesh(this.bulletGeo, this.bulletMat);
    tracer.position.copy(muzzlePos);
    tracer.lookAt(muzzlePos.clone().add(dir));
    this.scene.add(tracer);

    this.bullets.push({
      mesh: tracer,
      vel: dir.multiplyScalar(135),
      life: 0,
      maxLife: 0.75,
    });

    // Small gunsmoke puff at muzzle
    const smMat = new THREE.MeshBasicMaterial({ color: 0xd8dee6, transparent: true, opacity: 0.45, depthWrite: false });
    const sm = new THREE.Mesh(this.smokeGeo, smMat);
    sm.position.copy(muzzlePos);
    sm.scale.setScalar(0.6);
    this.scene.add(sm);
    this.smokePuffs.push({
      mesh: sm, mat: smMat,
      vx: dir.x * 0.02, vy: 0.5, vz: dir.z * 0.02,
      life: 0, maxLife: 0.55, scale: 0.6,
    });

    return true;
  }

  updateBullets(dt, world, trafficCars = []) {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.gunRecoil > 0) this.gunRecoil = Math.max(0, this.gunRecoil - dt * 6.5);
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0 && this.muzzleFlash) {
        this.muzzleFlash.visible = false;
      }
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life += dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      const p = b.mesh.position;

      let hit = b.life >= b.maxLife || p.y <= 0.05;
      if (!hit && world && world.colliders) {
        for (const c of world.colliders) {
          if (p.x >= c.minX && p.x <= c.maxX && p.z >= c.minZ && p.z <= c.maxZ && p.y < 28) {
            hit = true;
            break;
          }
        }
      }
      if (!hit && world && world.streetNPCs) {
        for (const npc of world.streetNPCs) {
          if (npc.dead || npc.arrested) continue;
          if (Math.hypot(p.x - npc.pos.x, p.z - npc.pos.z) < 0.78 && p.y >= npc.baseY && p.y <= npc.baseY + 1.95) {
            npc.hp -= 35;
            npc.hitFlash = 0.38;
            npc.aggroPlayer = true;
            this.addWanted(1);
            hit = true;
            if (npc.hp <= 0) {
              npc.dead = true;
              npc.respawnTimer = 14.0;
              const reward = npc.isKeko ? 120 : 60;
              this.money += reward;
              if (this.onNpcKill) this.onNpcKill(npc, reward);
            }
            break;
          }
        }
      }
      // Shoot Police Officers! (Escalates wanted stars rapidly!)
      if (!hit && world && world.policeNPCs) {
        for (const cop of world.policeNPCs) {
          if (cop.dead) continue;
          if (Math.hypot(p.x - cop.pos.x, p.z - cop.pos.z) < 0.82 && p.y >= cop.baseY && p.y <= cop.baseY + 1.98) {
            cop.hp -= 35;
            cop.hitFlash = 0.35;
            this.addWanted(1);
            hit = true;
            if (cop.hp <= 0) {
              cop.dead = true;
              cop.respawnTimer = 16.0;
              this.addWanted(1);
              if (this.onSpecialHit) this.onSpecialHit('police_down', cop);
            } else if (this.onSpecialHit) {
              this.onSpecialHit('police_hit', cop);
            }
            break;
          }
        }
      }
      // Shoot Ground Animals (Dogs & Cats)!
      if (!hit && world && world.groundAnimals) {
        for (const a of world.groundAnimals) {
          if (a.downTimer > 0) continue;
          if (Math.hypot(p.x - a.group.position.x, p.z - a.group.position.z) < 0.72 && p.y <= a.baseY + 1.1) {
            a.downTimer = 14.0;
            this.addWanted(1);
            hit = true;
            if (this.onSpecialHit) this.onSpecialHit('animal', a);
            break;
          }
        }
      }
      // Shoot Flying Birds, Parrots & Budgies!
      if (!hit && world && world.birds) {
        for (const bd of world.birds) {
          if (bd.downTimer > 0) continue;
          if (p.distanceTo(bd.group.position) < 1.15) {
            bd.downTimer = 12.0;
            this.addWanted(1);
            hit = true;
            if (this.onSpecialHit) this.onSpecialHit('bird', bd);
            break;
          }
        }
      }
      if (!hit && trafficCars) {
        for (const tc of trafficCars) {
          if (Math.hypot(p.x - tc.pos.x, p.z - tc.pos.z) < 2.2 && p.y < 2.4) {
            tc.onHit(b.vel.x * 0.04, b.vel.z * 0.04);
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        // Spark/dust impact burst!
        for (let s = 0; s < 3; s++) {
          const spMat = new THREE.MeshBasicMaterial({ color: 0xffcc55, transparent: true, opacity: 0.85, depthWrite: false });
          const sp = new THREE.Mesh(this.smokeGeo, spMat);
          sp.position.copy(p);
          sp.scale.setScalar(0.5);
          this.scene.add(sp);
          this.smokePuffs.push({
            mesh: sp, mat: spMat,
            vx: (Math.random() - 0.5) * 4.0,
            vy: 1.5 + Math.random() * 2.5,
            vz: (Math.random() - 0.5) * 4.0,
            life: 0, maxLife: 0.32, scale: 0.45,
          });
        }
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
  }

  extinguishCigarette() {
    this.hasCigarette = false;
    this.puffsLeft = 0;
    this.cigPhase = null;
    this.cigTimer = 0;
    if (this.mouthCig) this.mouthCig.visible = false;
    if (this.handCig) this.handCig.visible = false;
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

  startEatingFruit(fruitColorHex = 0xe63956) {
    this.cigPhase = null;
    this.handCig.visible = false;
    this.handCocktail.visible = false;
    this.handFruit.material.color.setHex(fruitColorHex);
    this.handFruit.visible = true;
    this.actionAnim = 'eat';
    this.actionDuration = 1.9;
    this.actionTimer = 1.9;
  }

  startDrinkingCocktail() {
    this.cigPhase = null;
    this.handCig.visible = false;
    this.handFruit.visible = false;
    this.handCocktail.visible = true;
    this.actionAnim = 'drink';
    this.actionDuration = 2.0;
    this.actionTimer = 2.0;
  }

  addWanted(delta = 1) {
    this.wantedLevel = Math.min(5, this.wantedLevel + delta);
    this.wantedTimer = 0; // Reset evasion progress whenever a new crime is committed
  }

  /**
   * True GTA Police Evasion System (works both on foot AND while driving!):
   * Stay >42m away from all police officers & police cruisers for 10s -> lose 1 star!
   */
  updateWantedEvasion(dt, activePos, world, trafficCars, onEvadeEvent) {
    if (this.wantedLevel <= 0 || this.inJail) return;

    let minPoliceDist = Infinity;
    if (world && world.policeNPCs) {
      for (const cop of world.policeNPCs) {
        if (cop.dead) continue;
        const d = Math.hypot(activePos.x - cop.pos.x, activePos.z - cop.pos.z);
        if (d < minPoliceDist) minPoliceDist = d;
      }
    }
    if (trafficCars) {
      for (const tc of trafficCars) {
        if (tc.vehicleType !== 'police') continue;
        const d = Math.hypot(activePos.x - tc.pos.x, activePos.z - tc.pos.z);
        if (d < minPoliceDist) minPoliceDist = d;
      }
    }

    if (minPoliceDist >= 42) {
      this.wantedTimer += dt;
      if (this.wantedTimer >= 10.0) {
        this.wantedTimer = 0;
        this.wantedLevel = Math.max(0, this.wantedLevel - 1);
        if (onEvadeEvent) onEvadeEvent(this.wantedLevel);
      }
    } else {
      // Police still have eyes on you — evasion timer resets!
      this.wantedTimer = Math.max(0, this.wantedTimer - dt * 1.5);
    }
  }

  sendToJail(policeStationInfo) {
    const fine = Math.max(100, this.wantedLevel * 100);
    this.sitState = null;
    this.sitTarget = null;
    this.hasGun = false;
    if (this.handGun) this.handGun.visible = false;
    this.wantedLevel = 0;
    this.wantedTimer = 0;
    this.inJail = true;
    this.jailTimer = 6.0;
    this.jailExitPos = policeStationInfo.exitPos.clone();
    this.pos.copy(policeStationInfo.jailPos);
    this.vel.set(0, 0, 0);
    this.money = Math.max(0, this.money - fine);
    return fine;
  }

  throwPunch(aimYaw, world) {
    if (!this.active || this.isSwimming || this.inJail || this.actionAnim === 'punch') return null;
    if (this.sitState) this.standUp();
    this.heading = aimYaw;
    this.group.rotation.y = aimYaw;
    this.punchHand = -this.punchHand;
    this.actionAnim = 'punch';
    this.actionDuration = 0.36;
    this.actionTimer = 0.36;
    this.energy = Math.max(0, this.energy - 5);

    // Check melee hit against nearby Street NPCs (Kekos & Citizens!)
    if (world && world.streetNPCs) {
      const fwdX = Math.sin(aimYaw);
      const fwdZ = Math.cos(aimYaw);
      for (const npc of world.streetNPCs) {
        if (npc.dead || npc.arrested) continue;
        const dx = npc.pos.x - this.pos.x;
        const dz = npc.pos.z - this.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.25) {
          const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
          if (dot > 0.25) {
            npc.hp -= 28;
            npc.hitFlash = 0.35;
            npc.aggroPlayer = true;
            if (!npc.isKeko) this.addWanted(1);
            if (npc.hp <= 0) {
              npc.dead = true;
              npc.respawnTimer = 14.0;
              const reward = npc.isKeko ? 120 : 60;
              this.money += reward;
              if (this.onNpcKill) this.onNpcKill(npc, reward);
            }
            return npc;
          }
        }
      }
    }
    return null;
  }

  startPetting(targetPos, spawnHearts = true) {
    this.cigPhase = null;
    this.handCig.visible = false;
    this.handFruit.visible = false;
    this.handCocktail.visible = false;
    if (this.hasGun) {
      this.hasGun = false;
      if (this.handGun) this.handGun.visible = false;
    }
    if (targetPos) {
      this.heading = Math.atan2(targetPos.x - this.pos.x, targetPos.z - this.pos.z);
    }
    this.actionAnim = 'pet';
    this.actionDuration = 1.5;
    this.actionTimer = 1.5;

    if (spawnHearts && targetPos) {
      for (let i = 0; i < 6; i++) {
        const hMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff4d94 : 0xff85b8,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        });
        const hMesh = new THREE.Mesh(this.smokeGeo, hMat);
        hMesh.position.set(
          targetPos.x + (Math.random() - 0.5) * 0.45,
          targetPos.y + 0.65 + Math.random() * 0.25,
          targetPos.z + (Math.random() - 0.5) * 0.45
        );
        hMesh.scale.setScalar(0.85);
        this.scene.add(hMesh);
        this.smokePuffs.push({
          mesh: hMesh,
          mat: hMat,
          vx: (Math.random() - 0.5) * 0.35,
          vy: 0.75 + Math.random() * 0.45,
          vz: (Math.random() - 0.5) * 0.35,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.4,
          scale: 0.85,
        });
      }
    }
  }

  /**
   * Pocket Cigarette ([K] key):
   * - First press: reaches into pocket, pulls out cigarette, puts it in mouth & lights it with smoke!
   * - Subsequent presses: takes a puff with glowing ember + 3D smoke exhale burst!
   */
  useCigarette() {
    if (this.isSwimming) return { status: 'water' };
    if (this.cigPhase) return { status: 'busy' };

    // Cancel eat/drink prop if active
    this.actionAnim = null;
    this.actionTimer = 0;
    this.handFruit.visible = false;
    this.handCocktail.visible = false;

    if (!this.hasCigarette) {
      this.cigPhase = 'draw';
      this.cigTimer = 1.65;
      this.cigExhaled = false;
      this.puffsLeft = 7;
      return { status: 'lit', puffsLeft: this.puffsLeft };
    } else {
      this.cigPhase = 'puff';
      this.cigTimer = 1.35;
      this.cigExhaled = false;
      this.puffsLeft = Math.max(0, this.puffsLeft - 1);
      return { status: this.puffsLeft > 0 ? 'puff' : 'last_puff', puffsLeft: this.puffsLeft };
    }
  }

  spawnSmoke(count = 6, bigExhale = true) {
    this.group.updateMatrixWorld(true);
    const origin = new THREE.Vector3(0.025, 0.05, 0.25);
    this.headGroup.localToWorld(origin);

    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe6ecf2,
        transparent: true,
        opacity: bigExhale ? 0.56 : 0.34,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.08;
      mesh.position.y += (Math.random() - 0.5) * 0.06;
      mesh.position.z += (Math.random() - 0.5) * 0.08;
      const startScale = bigExhale ? (0.7 + Math.random() * 0.5) : 0.45;
      mesh.scale.setScalar(startScale);
      this.scene.add(mesh);

      const spd = bigExhale ? (0.55 + Math.random() * 0.65) : 0.12;
      this.smokePuffs.push({
        mesh,
        mat,
        vx: fwdX * spd + (Math.random() - 0.5) * 0.28,
        vy: (bigExhale ? 0.45 : 0.32) + Math.random() * 0.25,
        vz: fwdZ * spd + (Math.random() - 0.5) * 0.28,
        life: 0,
        maxLife: bigExhale ? (1.5 + Math.random() * 0.7) : 1.0,
        scale: startScale,
      });
    }
  }

  updateSmokeParticles(dt) {
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const p = this.smokePuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.smokePuffs.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vx *= Math.exp(-1.8 * dt);
      p.vz *= Math.exp(-1.8 * dt);
      const sc = p.scale + t * 2.8;
      p.mesh.scale.setScalar(sc);
      p.mat.opacity = (1 - t) * (1 - t) * 0.52;
    }
  }

  applyUpperBodyActions(dt) {
    // 1. Eating Fruit Animation (clear hand-to-mouth biting + head chewing!)
    if (this.actionAnim === 'eat' && this.actionTimer > 0) {
      this.actionTimer -= dt;
      const elapsed = this.actionDuration - Math.max(0, this.actionTimer);
      const lift = Math.min(1, elapsed / 0.28) * Math.min(1, Math.max(0, this.actionTimer) / 0.28);
      const biteWave = Math.sin(elapsed * 8.5) * 0.22;
      this.armR.rotation.x = -2.05 * lift + biteWave * lift;
      this.armR.rotation.z = 0.42 * lift;
      this.headGroup.rotation.x += (0.12 + Math.sin(elapsed * 14) * 0.08) * lift;
      if (this.actionTimer <= 0) {
        this.actionAnim = null;
        this.handFruit.visible = false;
      }
      return;
    }

    // 2. Drinking Cocktail Animation (raise glass with straw to mouth & tilt head back!)
    if (this.actionAnim === 'drink' && this.actionTimer > 0) {
      this.actionTimer -= dt;
      const elapsed = this.actionDuration - Math.max(0, this.actionTimer);
      const lift = Math.min(1, elapsed / 0.35) * Math.min(1, Math.max(0, this.actionTimer) / 0.35);
      this.armR.rotation.x = -2.12 * lift;
      this.armR.rotation.z = 0.44 * lift;
      this.headGroup.rotation.x += (-0.28 * lift);
      if (this.actionTimer <= 0) {
        this.actionAnim = null;
        this.handCocktail.visible = false;
      }
      return;
    }

    // 2b. Proper Squatting Petting Animation (kneel smoothly & gently pet head side-to-side — NO falling forward!)
    if (this.actionAnim === 'pet' && this.actionTimer > 0) {
      this.actionTimer -= dt;
      const elapsed = this.actionDuration - Math.max(0, this.actionTimer);
      const blend = Math.min(1, elapsed / 0.25) * Math.min(1, Math.max(0, this.actionTimer) / 0.25);
      const patSide = Math.sin(elapsed * 10.5) * 0.22;
      const patUpDown = Math.sin(elapsed * 5.25) * 0.08;
      this.bodyRoot.position.y = -0.32 * blend;
      this.bodyRoot.rotation.x = 0.12 * blend;
      this.headGroup.rotation.x = 0.30 * blend;
      this.legL.rotation.x = -0.80 * blend;
      this.legR.rotation.x = -0.52 * blend;
      this.armL.rotation.x = -0.25 * blend;
      this.armR.rotation.x = (-0.95 + patUpDown) * blend;
      this.armR.rotation.z = (0.16 + patSide) * blend;
      if (this.actionTimer <= 0) {
        this.actionAnim = null;
      }
      return;
    }

    // 2c. Melee Punch Animation (alternating left/right hook!)
    if (this.actionAnim === 'punch' && this.actionTimer > 0) {
      this.actionTimer -= dt;
      const p = 1 - Math.max(0, this.actionTimer) / this.actionDuration;
      const thrust = Math.sin(p * Math.PI);
      if (this.punchHand > 0) {
        this.armR.rotation.x = -1.75 * thrust;
        this.armR.rotation.z = 0.28 * thrust;
        this.bodyRoot.rotation.y = 0.28 * thrust;
      } else {
        this.armL.rotation.x = -1.75 * thrust;
        this.armL.rotation.z = -0.28 * thrust;
        this.bodyRoot.rotation.y = -0.28 * thrust;
      }
      if (this.actionTimer <= 0) {
        this.actionAnim = null;
        this.bodyRoot.rotation.y = 0;
      }
      return;
    }

    // 3. Pocket Cigarette Animations (Draw from pocket -> put in mouth, or Puff -> exhale 3D smoke!)
    if (this.cigPhase === 'draw') {
      this.cigTimer -= dt;
      const elapsed = 1.65 - Math.max(0, this.cigTimer);
      if (elapsed < 0.45) {
        // Phase A: Reach right hand down to pants pocket
        const p = elapsed / 0.45;
        this.armR.rotation.x = 0.28 * p;
        this.armR.rotation.z = -0.22 * p;
        this.handCig.visible = false;
      } else if (elapsed < 1.05) {
        // Phase B: Pull cigarette out of pocket and bring up to mouth!
        const p = (elapsed - 0.45) / 0.60;
        this.handCig.visible = true;
        this.armR.rotation.x = 0.28 * (1 - p) + (-2.18) * p;
        this.armR.rotation.z = -0.22 * (1 - p) + 0.42 * p;
        this.headGroup.rotation.x += 0.14 * p;
        this.cigEmberMat.emissiveIntensity = 1.5 + p * 3.5;
      } else {
        // Phase C: Place cigarette in mouth & exhale first smoke cloud!
        const p = (elapsed - 1.05) / 0.60;
        this.handCig.visible = false;
        this.mouthCig.visible = true;
        this.hasCigarette = true;
        this.armR.rotation.x = -2.18 * (1 - p);
        this.armR.rotation.z = 0.42 * (1 - p);
        if (!this.cigExhaled) {
          this.cigExhaled = true;
          this.spawnSmoke(7, true);
        }
      }
      if (this.cigTimer <= 0) {
        this.cigPhase = null;
        this.cigEmberMat.emissiveIntensity = 1.6;
      }
      return;
    }

    if (this.cigPhase === 'puff') {
      this.cigTimer -= dt;
      const elapsed = 1.35 - Math.max(0, this.cigTimer);
      if (elapsed < 0.58) {
        // Inhale deeply: hand rises to cigarette, ember glows bright orange-red!
        const p = Math.min(1, elapsed / 0.35);
        this.armR.rotation.x = -2.12 * p;
        this.armR.rotation.z = 0.40 * p;
        this.headGroup.rotation.x += -0.14 * p;
        this.cigEmberMat.emissiveIntensity = 1.8 + p * 4.2;
      } else {
        // Exhale 3D smoke cloud while lowering hand!
        const p = (elapsed - 0.58) / 0.77;
        this.armR.rotation.x = -2.12 * (1 - p);
        this.armR.rotation.z = 0.40 * (1 - p);
        this.cigEmberMat.emissiveIntensity = 1.6 + (1 - p) * 2.5;
        if (!this.cigExhaled) {
          this.cigExhaled = true;
          this.spawnSmoke(8, true);
        }
      }
      if (this.cigTimer <= 0) {
        this.cigPhase = null;
        this.cigEmberMat.emissiveIntensity = 1.5;
        if (this.puffsLeft <= 0) {
          this.extinguishCigarette();
        }
      }
      return;
    }

    // Subtle ambient wisp of smoke when holding lit cigarette in mouth
    if (this.hasCigarette) {
      this.idleSmokeAcc += dt;
      if (this.idleSmokeAcc > 0.55) {
        this.idleSmokeAcc = 0;
        this.spawnSmoke(1, false);
      }
    }

    // 4. Aiming Pistol Pose & Recoil Kick!
    if (this.hasGun && !this.isSwimming) {
      this.armR.rotation.x = -1.52 - this.gunRecoil * 0.38;
      this.armR.rotation.z = 0.08;
    }
  }

  update(dt, input, world, camYaw, trafficCars = [], playerCar = null) {
    this.updateSmokeParticles(dt);
    this.updateBullets(dt, world, trafficCars);
    if (!this.active) return;

    // Serving short jail sentence inside Police Station cell
    if (this.inJail) {
      this.jailTimer -= dt;
      if (this.jailTimer <= 0) {
        this.inJail = false;
        if (this.jailExitPos) this.pos.copy(this.jailExitPos);
      }
    }

    const moveFwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveStrafe = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const hasInput = moveFwd !== 0 || moveStrafe !== 0;

    // Handle sitting / lounging state (can also smoke / eat / drink while sitting!)
    if (this.sitState) {
      if (hasInput || input.handbrake) {
        this.standUp();
      } else {
        this.animTime += dt * 1.5;
        this.ripple.visible = false;
        this.group.position.copy(this.pos);
        this.group.rotation.y = this.heading;
        if (this.sitState === 'lounger') {
          // Properly seated ON TOP of lounger cushion & reclined parallel to backrest (zero clipping!)
          this.bodyRoot.position.set(0, -0.32, 0.44);
          this.bodyRoot.rotation.set(-0.98, 0, 0);
          this.headGroup.rotation.set(0.45, Math.sin(this.animTime * 0.4) * 0.12, 0);
          this.legL.rotation.set(-0.59, 0, 0);
          this.legR.rotation.set(-0.59, 0, 0);
          this.armL.rotation.set(-0.18, 0, 0.24);
          this.armR.rotation.set(-0.18, 0, -0.24);
        } else {
          // Properly seated ON TOP of sofa cushion (zero clipping!)
          this.bodyRoot.position.set(0, -0.54, 0.08);
          this.bodyRoot.rotation.set(-0.08, 0, 0);
          this.headGroup.rotation.set(0, Math.sin(this.animTime * 0.5) * 0.14, 0);
          this.legL.rotation.set(-1.45, 0, 0);
          this.legR.rotation.set(-1.45, 0, 0);
          this.armL.rotation.set(-0.55, 0, 0.18);
          this.armR.rotation.set(-0.55, 0, -0.18);
        }
        this.applyUpperBodyActions(dt);
        // Resting on lounger / sofa recharges Energy quickly!
        this.energy = Math.min(100, this.energy + 36 * dt);
        return;
      }
    }

    // Compute exact ground height & ocean depth (shallow wading -> deep automatic swimming!)
    const waterLevel = world.waterLevel !== undefined ? world.waterLevel : -0.18;
    const groundY = world.getGroundHeight ? world.getGroundHeight(this.pos.x, this.pos.z) : 0.0;
    const inOceanZone = this.pos.x > WORLD_CONFIG.oceanStartX - 2.0;
    const waterDepth = inOceanZone ? Math.max(0, waterLevel - groundY) : 0;

    this.isSwimming = inOceanZone && waterDepth >= 1.05;
    this.isWading = inOceanZone && waterDepth > 0.08 && waterDepth < 1.05;
    if (this.isSwimming && this.hasCigarette) this.extinguishCigarette();

    // Energy (Stamina) drain on sprint/fast swim, regen when walking or resting
    const wantsSprint = input.nitro && hasInput && this.energy > 2;
    if (wantsSprint) {
      this.energy = Math.max(0, this.energy - 18 * dt);
    } else {
      const regen = hasInput ? (this.isSwimming ? 4 : 9) : 16;
      this.energy = Math.min(100, this.energy + regen * dt);
    }

    let maxSpd;
    if (this.isSwimming) {
      maxSpd = wantsSprint ? 7.4 : 4.6;
    } else if (this.isWading) {
      const drag = 1.0 - Math.min(0.42, waterDepth * 0.36);
      maxSpd = (wantsSprint ? 9.5 : 5.5) * drag;
    } else {
      maxSpd = wantsSprint ? 11.0 : 5.8;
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

    // Apply horizontal motion & solid wall/prop/car/NPC collision sliding (zero clipping!)
    const nextX = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, WORLD_CONFIG.mapMinX, WORLD_CONFIG.oceanStartX + 180);
    const nextZ = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, WORLD_CONFIG.mapMinZ, WORLD_CONFIG.mapMaxZ);
    const pr = 0.44;
    let blockedX = false;
    let blockedZ = false;
    for (const c of world.colliders) {
      if (nextX + pr > c.minX && nextX - pr < c.maxX && this.pos.z + pr > c.minZ && this.pos.z - pr < c.maxZ) blockedX = true;
      if (this.pos.x + pr > c.minX && this.pos.x - pr < c.maxX && nextZ + pr > c.minZ && nextZ - pr < c.maxZ) blockedZ = true;
    }
    // Solid collision against Player's own parked car!
    if (playerCar) {
      const cx = playerCar.pos.x;
      const cz = playerCar.pos.z;
      const ch = playerCar.heading;
      const cosH = Math.cos(-ch);
      const sinH = Math.sin(-ch);
      const checkCar = (tx, tz) => {
        const rx = tx - cx;
        const rz = tz - cz;
        const lx = rx * cosH - rz * sinH;
        const lz = rx * sinH + rz * cosH;
        return Math.abs(lx) < 1.25 && Math.abs(lz) < 2.55;
      };
      if (checkCar(nextX, this.pos.z)) blockedX = true;
      if (checkCar(this.pos.x, nextZ)) blockedZ = true;
    }
    // Solid collision against Traffic vehicles (buses, taxis, police cruisers, cars)!
    if (trafficCars) {
      for (const tc of trafficCars) {
        const r = tc.vehicleType === 'bus' ? 2.6 : 1.7;
        if (Math.hypot(nextX - tc.pos.x, this.pos.z - tc.pos.z) < r) blockedX = true;
        if (Math.hypot(this.pos.x - tc.pos.x, nextZ - tc.pos.z) < r) blockedZ = true;
      }
    }
    if (!blockedX) this.pos.x = nextX;
    if (!blockedZ) this.pos.z = nextZ;

    // Solid body collision against Street NPCs & Police Officers (ZERO clipping + sprint shoulder-bump knockback!)
    const horizRunSpd = Math.hypot(this.vel.x, this.vel.z);
    const pushOut = (list) => {
      if (!list) return;
      for (const npc of list) {
        if (npc.dead || npc.arrested || (npc.ragdollTimer && npc.ragdollTimer > 0.3)) continue;
        const dx = this.pos.x - npc.pos.x;
        const dz = this.pos.z - npc.pos.z;
        const d = Math.hypot(dx, dz);
        const minD = 0.88;
        if (d > 0.0001 && d < minD) {
          const nx = dx / d;
          const nz = dz / d;
          const overlap = minD - d;
          // Push player fully out of NPC cylinder & shove NPC slightly back so zero pass-through ever happens
          this.pos.x += nx * overlap * 0.78;
          this.pos.z += nz * overlap * 0.78;
          npc.pos.x -= nx * overlap * 0.28;
          npc.pos.z -= nz * overlap * 0.28;
          npc.group.position.copy(npc.pos);
          // Sprint-ramming into someone launches them backward!
          if (horizRunSpd > 7.8 && world.launchNPC) {
            world.launchNPC(npc, -nx * 6.5, 3.2, -nz * 6.5, 1.6);
            npc.aggroPlayer = true;
          }
        }
      }
    };
    pushOut(world.streetNPCs);
    pushOut(world.policeNPCs);

    // Vertical physics: Deep Swimming float vs Shallow Wading & Land Walking/Jumping
    const horizSpd = Math.hypot(this.vel.x, this.vel.z);
    if (this.isSwimming) {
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

    // Procedural Animations
    this.animTime += dt * (this.isSwimming ? (3.0 + horizSpd * 0.72) : (1.5 + horizSpd * 1.45));

    if (this.isSwimming) {
      const moving = horizSpd > 0.55;
      if (moving) {
        this.bodyRoot.position.y += (-1.05 - this.bodyRoot.position.y) * Math.min(1, 7 * dt);
        this.bodyRoot.rotation.x += (1.38 - this.bodyRoot.rotation.x) * Math.min(1, 7 * dt);
        const phase = this.animTime * 1.35;
        this.bodyRoot.rotation.z += (Math.sin(phase) * 0.16 - this.bodyRoot.rotation.z) * Math.min(1, 8 * dt);
        this.headGroup.rotation.x += (-0.88 - this.headGroup.rotation.x) * Math.min(1, 8 * dt);
        this.headGroup.rotation.y = Math.sin(phase) * 0.14;

        this.armL.rotation.x = -phase % (Math.PI * 2);
        this.armR.rotation.x = -(phase + Math.PI) % (Math.PI * 2);
        this.armL.rotation.z = 0.28 + Math.max(0, Math.sin(phase)) * 0.25;
        this.armR.rotation.z = -0.28 - Math.max(0, -Math.sin(phase)) * 0.25;

        const kick = Math.sin(this.animTime * 4.4) * 0.32;
        this.legL.rotation.x = kick;
        this.legR.rotation.x = -kick;
      } else {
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

      this.ripple.visible = true;
      this.ripple.position.set(this.pos.x, waterLevel + 0.04, this.pos.z);
      const rScale = 1.0 + Math.sin(this.animTime * 2.0) * 0.28;
      this.ripple.scale.set(rScale, 1, rScale);
    } else {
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

      if (this.isWading) {
        this.ripple.visible = true;
        this.ripple.position.set(this.pos.x, waterLevel + 0.04, this.pos.z);
        const rScale = 0.78 + Math.sin(this.animTime * 2.2) * (0.1 + horizSpd * 0.03);
        this.ripple.scale.set(rScale, 1, rScale);
      } else {
        this.ripple.visible = false;
      }

      // Apply eating / drinking / cigarette animations on upper body!
      this.applyUpperBodyActions(dt);
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
  }
}
