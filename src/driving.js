import { ROAD_WIDTH } from './track.js';

const MAX_SPEED = 34;      // m/s on tarmac (~122 km/h)
const GRASS_MAX = 14;      // m/s on grass
const REVERSE = 8, ACCEL = 15, BRAKE = 30, DRAG = 4, GRASS_DRAG = 14, STEER = 2.1;

/** Arcade car physics for the local player's car. */
export function createDriving(car, track, colliders) {
  let speed = 0, steer = 0, index = -1;

  function update(dt, input, enabled) {
    const near = track.nearest(car.position, index); index = near.index;
    const onRoad = near.dist < ROAD_WIDTH / 2 + 1.1;
    const top = onRoad ? MAX_SPEED : GRASS_MAX;

    const up = enabled && input.up, down = enabled && input.down;
    if (up) speed += ACCEL * (1 - Math.max(0, speed) / (top * 1.05)) * dt;
    else if (down) speed -= (speed > 0 ? BRAKE : ACCEL * 0.6) * dt;
    else speed -= Math.sign(speed) * Math.min(Math.abs(speed), DRAG * dt);
    if (!onRoad && speed > GRASS_MAX) speed -= GRASS_DRAG * dt;
    if (enabled && input.brake) speed -= Math.sign(speed) * Math.min(Math.abs(speed), BRAKE * dt);
    speed = Math.max(-REVERSE, Math.min(MAX_SPEED, speed));

    const want = enabled ? (input.left ? 1 : 0) - (input.right ? 1 : 0) : 0;
    steer += (want - steer) * Math.min(1, dt * 8);
    const grip = Math.min(Math.abs(speed) / 6, 1) * (1 - Math.min(Math.abs(speed) / MAX_SPEED, 1) * 0.35);
    car.rotation.y += steer * STEER * grip * Math.sign(speed) * dt * (enabled && input.brake ? 1.5 : 1);
    car.translateZ(-speed * dt);

    // Bump off trees and buildings.
    for (const c of colliders) {
      const dx = car.position.x - c.x, dz = car.position.z - c.z, r = c.r + 1.2, d2 = dx * dx + dz * dz;
      if (d2 < r * r) { const d = Math.sqrt(d2) || 1; car.position.x = c.x + dx / d * r; car.position.z = c.z + dz / d * r; speed *= 0.4; }
    }
    // Don't wander too far from the circuit.
    if (near.dist > ROAD_WIDTH / 2 + 55) {
      const p = track.pts[index];
      car.position.x += (p.x - car.position.x) * 0.05; car.position.z += (p.z - car.position.z) * 0.05; speed *= 0.9;
    }

    spinWheels(car, speed, steer, dt);
  }

  return {
    update,
    get speed() { return speed; },
    set speed(v) { speed = v; },
    get index() { return index; },
    place(pos, heading) { car.position.copy(pos); car.rotation.set(0, heading, 0); speed = 0; steer = 0; index = -1; },
  };
}

/** Wheel spin + front-wheel steer; also used for the remote car with its received speed. */
export function spinWheels(car, speed, steer, dt) {
  for (const w of car.userData.wheels) {
    w.spin.rotation.x -= speed * dt / car.userData.wheelRadius;
    if (w.front) w.wheel.rotation.y = steer * 0.45;
  }
}
