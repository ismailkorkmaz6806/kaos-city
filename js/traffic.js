import * as THREE from 'three';

const TRAFFIC_COLORS = [0xffffff, 0xffd166, 0x3ec1d3, 0xff6b6b, 0x9b5de5, 0x4cc9f0, 0xf4a261, 0x2ec4b6];

class TrafficCar {
  constructor(scene, roadCoords) {
    this.roadCoords = roadCoords;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.axis = Math.random() > 0.5 ? 'z' : 'x';
    this.dir = Math.random() > 0.5 ? 1 : -1;
    this.baseSpeed = 12 + Math.random() * 10; // ~45-80 km/h
    this.speed = this.baseSpeed;
    this.stunTimer = 0;

    // Pick a road and right-hand lane offset
    const laneOffset = 4.6;
    const road = roadCoords[Math.floor(Math.random() * roadCoords.length)];
    const spanPos = (Math.random() - 0.5) * 480;

    if (this.axis === 'z') {
      // Travelling along Z; right-hand lane depends on direction
      this.pos.set(road - this.dir * laneOffset, 0, spanPos);
      this.heading = this.dir > 0 ? 0 : Math.PI;
    } else {
      this.pos.set(spanPos, 0, road + this.dir * laneOffset);
      this.heading = this.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    this.group = this.buildMesh();
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
    scene.add(this.group);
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

    return group;
  }

  onHit(ix, iz) {
    this.vel.x += ix;
    this.vel.z += iz;
    this.stunTimer = 1.6;
  }

  update(dt, playerPos) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.vel.multiplyScalar(Math.exp(-3.2 * dt));
      this.group.position.copy(this.pos);
      return;
    }

    // Slow down slightly if player is directly in front
    const dx = playerPos.x - this.pos.x;
    const dz = playerPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);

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
  }
}

export function createTrafficSystem(scene, roadCoords, count = 20) {
  const cars = [];
  for (let i = 0; i < count; i++) {
    cars.push(new TrafficCar(scene, roadCoords));
  }
  return {
    cars,
    update(dt, playerPos) {
      for (const c of cars) {
        c.update(dt, playerPos);
      }
    },
  };
}
