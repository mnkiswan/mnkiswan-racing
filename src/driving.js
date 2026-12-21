import { ROAD_WIDTH } from './track.js';

const MAX_SPEED = 34;      // m/s on tarmac (~122 km/h)
const BOOST_SPEED = 45;    // m/s while boosting (~162 km/h)
const GRASS_MAX = 15;
const REVERSE = 8, ACCEL = 16, BRAKE = 30, DRAG = 3.5, GRASS_DRAG = 16, STEER = 2.15;
const GRIP = 11, DRIFT_GRIP = 3.4, GRASS_GRIP = 5;

/**
 * Arcade car physics with sliding: the car keeps a velocity that lags behind its heading,
 * so the handbrake breaks grip into a drift. Holding a drift charges a mini-turbo.
 */
export function createDriving(car, track, colliders) {
  let shield=0, flight=0;
  let vx = 0, vz = 0, steer = 0, index = -1;
  let drifting = false, driftCharge = 0, boostTime = 0, stuckTime = 0, prevFwd = 0;
  let spinTime = 0, slipTime = 0, pullTime = 0, pullX = 0, pullZ = 0, slipstream = 0;
  const out = { onRoad: true, drifting: false, boosting: false, bump: 0, boostStarted: false, turbo: 0, wrongWay: false, slip: 0, accel: 0, braking: false };

  car.rotation.order = 'YXZ'; // heading, then pitch on hills
  function forward() { return [-Math.sin(car.rotation.y), -Math.cos(car.rotation.y)]; }

  function update(dt, input, enabled) {
    // Spinning from a kiss: no control for a moment.
    if (spinTime > 0) { spinTime -= dt; enabled = false; }
    const near = track.nearest(car.position, index); index = near.index;
    const onRoad = near.dist < ROAD_WIDTH / 2 + 1.1;
    const [fx, fz] = forward();
    let fwd = vx * fx + vz * fz;                    // speed along the car's nose
    let lx = vx - fx * fwd, lz = vz - fz * fwd;      // sideways slide
    out.bump = 0; out.boostStarted = !!out.pendingBoost; out.pendingBoost = false; out.turbo = 0;

    const up = enabled && input.up, down = enabled && input.down, hand = enabled && input.brake;
    const want = enabled ? (input.sampleTurn?.() ?? input.axis ?? ((input.left ? 1 : 0) - (input.right ? 1 : 0))) : 0;
    shield=Math.max(0,shield-dt); flight=Math.max(0,flight-dt)
    steer += (want - steer) * (1-Math.exp(-dt*(want*steer<0?16:11)));

    // Boost pads.
    if (enabled && track.onBoost(index, car.position) && boostTime < 0.9) { boostTime = 1.3; out.boostStarted = true; }
    const boosting = boostTime > 0; boostTime = Math.max(0, boostTime - dt);
    const top = (boosting ? BOOST_SPEED : onRoad ? MAX_SPEED : GRASS_MAX) + slipstream;

    if (boosting) fwd += 26 * dt;
    else if (up) fwd += ACCEL * (1 - Math.max(0, fwd) / (top * 1.05)) * dt;
    else if (down) fwd -= (fwd > 0 ? BRAKE : ACCEL * 0.6) * dt;
    else fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), DRAG * dt);
    if (fwd > top) fwd -= (onRoad ? 12 : GRASS_DRAG) * dt;

    // Drifting: handbrake + steering at speed. Release after a long drift for a mini-turbo.
    const wasDrifting = drifting;
    // Start a drift with handbrake + steer at speed; keep it going while the handbrake is held.
    drifting = hand && fwd > 8 && (Math.abs(steer) > 0.3 || wasDrifting);
    if (hand && !drifting) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), BRAKE * dt);
    else if (drifting) { fwd += (up ? ACCEL * 0.55 : -3) * dt; driftCharge += dt; }
    if (wasDrifting && !drifting) {
      if (driftCharge > 0.8 && enabled) { boostTime = Math.max(boostTime, driftCharge > 1.8 ? 1.4 : 0.8); out.turbo = driftCharge > 1.8 ? 2 : 1; out.boostStarted = true; }
      driftCharge = 0;
    }
    fwd = Math.max(-REVERSE, Math.min(BOOST_SPEED, fwd));

    // Steering (stronger while drifting); grip pulls the slide back in line with the nose.
    const turnGrip = Math.min(Math.abs(fwd) / 6, 1) * (1 - Math.min(Math.abs(fwd) / BOOST_SPEED, 1) * 0.35);
    // Even when (almost) stopped, e.g. nose against a barrier, gas or brake lets you turn out of it.
    const turnAbility = Math.max(turnGrip, enabled && (up || down) ? 0.5 : 0);
    // Velocity keeps its world direction while the nose turns; grip then bleeds off the sideways part.
    vx = fx * fwd + lx; vz = fz * fwd + lz;
    car.rotation.y += steer * STEER * turnAbility * (Math.abs(fwd) < 1 ? (down ? -1 : 1) : Math.sign(fwd)) * dt * (drifting ? 1.3 : 1);
    const grip = slipTime > 0 ? 1.2 : drifting ? DRIFT_GRIP : onRoad ? (track.id==='alps'?6:track.id==='poland'&&index%160<85?3:GRIP) : GRASS_GRIP;
    if (slipTime > 0) { slipTime -= dt; car.rotation.y += Math.sin(slipTime * 18) * dt * 2.2; }
    if (spinTime > 0) { car.rotation.y += 11 * dt; }
    const keep = Math.exp(-grip * dt);
    const [nfx, nfz] = forward();
    const nf = vx * nfx + vz * nfz;
    lx = (vx - nfx * nf) * keep; lz = (vz - nfz * nf) * keep;
    vx = nfx * nf + lx; vz = nfz * nf + lz;
    if (pullTime > 0) { pullTime -= dt; vx += pullX * 16 * dt; vz += pullZ * 16 * dt; }
    if (spinTime > 0) { vx *= Math.exp(-2.2 * dt); vz *= Math.exp(-2.2 * dt); }
    car.position.x += vx * dt; car.position.z += vz * dt;

    // Bump off trees and buildings: push out, lose speed, bounce a little.
    for (const c of colliders) {
      const dx = car.position.x - c.x, dz = car.position.z - c.z, r = c.r + 1.2, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 1, nx = dx / d, nz = dz / d;
        car.position.x = c.x + nx * r; car.position.z = c.z + nz * r;
        const into = vx * nx + vz * nz;
        if (into < 0) { out.bump = Math.max(out.bump, -into); vx -= 1.4 * into * nx; vz -= 1.4 * into * nz; if(shield){boostTime=1;out.bump=0}else{vx *= 0.55; vz *= 0.55;} }
      }
    }
    // Don't wander too far from the circuit.
    if (near.dist > ROAD_WIDTH / 2 + 55) {
      const p = track.pts[index];
      car.position.x += (p.x - car.position.x) * 0.05; car.position.z += (p.z - car.position.z) * 0.05; vx *= 0.9; vz *= 0.9;
    }

    const slip = Math.hypot(lx, lz);
    // Ride the road (which climbs and dips on long routes) or the terrain off it.
    const ry = track.roadY ? track.roadY(index, car.position) : 0;
    if (track.heightAt) {
      const onTarmac = near.dist < ROAD_WIDTH / 2 + 1.6;
      let gy = onTarmac ? ry : track.heightAt(car.position.x, car.position.z);
      // Never drive into water (shore, lake, river) or off a bridge / cliff edge: stop at the edge.
      if (!onTarmac && (gy < -0.2 || gy < ry - 2.5)) {
        car.position.x -= vx * dt * 1.5; car.position.z -= vz * dt * 1.5;
        out.bump = Math.max(out.bump, Math.hypot(vx, vz)); vx *= -0.2; vz *= -0.2;
        gy = Math.max(ry, track.heightAt(car.position.x, car.position.z));
      }
      car.position.y += (gy + 0.02 + 3*Math.sin(Math.PI*flight/2) - car.position.y) * Math.min(1, dt * 14);
    }
    // Hills: lean the kart with the slope and let gravity help or hold it back a little.
    const slope = onRoad && track.slopes ? track.slopes[index] * (fx * track.tangents[index].x + fz * track.tangents[index].z) : 0;
    car.rotation.x += (Math.atan(slope) - car.rotation.x) * Math.min(1, dt * 8);
    if (slope) { vx -= fx * slope * 6 * dt; vz -= fz * slope * 6 * dt; }
    const newFwd = vx * nfx + vz * nfz;
    out.accel = (newFwd - prevFwd) / Math.max(dt, 1e-3); prevFwd = newFwd;
    out.braking = (down && fwd > 1) || hand;

    // Wrong way: moving against the track direction.
    const t = track.tangents[index];
    out.wrongWay = fwd > 6 && (fx * t.x + fz * t.z) < -0.4;
    // Stuck (e.g. wedged against a building): auto-respawn hint.
    stuckTime = enabled && up && Math.abs(fwd) < 1.5 ? stuckTime + dt : 0;

    Object.assign(out, { onRoad, drifting, boosting: boostTime > 0, speedUp: slipstream>0 && fwd>MAX_SPEED, slip, stuck: stuckTime > 3, driftCharge });
    spinWheels(car, fwd, steer, dt);
    return out;
  }

  return {
    update,
    get speed() { const [fx, fz] = forward(); return vx * fx + vz * fz; },
    set speed(v) { const s = this.speed || 1; vx *= v / s; vz *= v / s; },
    get index() { return index; },
    get steer() { return steer; },
    place(pos, heading, entrySpeed=0) {
      car.position.copy(pos); car.position.y = pos.y + 0.02; car.rotation.set(0, heading, 0);
      const v=Math.max(0,Math.min(BOOST_SPEED,entrySpeed))
      vx=-Math.sin(heading)*v; vz=-Math.cos(heading)*v; steer = 0; index = -1; drifting = false; driftCharge = 0; boostTime = 0; stuckTime = 0; prevFwd = 0; spinTime = slipTime = pullTime = 0; slipstream = 0;
    },
    /** Put the car back on the road at its current spot along the lap, facing forward. */
    respawn() {
      const i = Math.max(0, index), p = track.pts[i], t = track.tangents[i];
      this.place(p.clone(), Math.atan2(-t.x, -t.z));
      index = i;
    },
    /** Power-up effects. */
    protect(){shield=7}, fly(){flight=2;boostTime=2},
    boost(seconds) { boostTime = Math.max(boostTime, seconds); out.pendingBoost = true; },
    spin(seconds = 0.9) { spinTime = seconds; },
    slip(seconds = 1.1) { if (slipTime <= 0) { slipTime = seconds; vx *= 0.75; vz *= 0.75; return true; } return false; },
    pull(nx, nz, seconds = 2.5) { pullTime = seconds; pullX = nx; pullZ = nz; },
    /** Extra top speed while drafting behind your sweetheart (Together mode). */
    set slipstream(v) { slipstream = v; },
    get spinning() { return spinTime > 0; },
    /** Push from the other car (only our own car moves). */
    nudge(nx, nz, strength) { vx += nx * strength; vz += nz * strength; },
  };
}

/** Wheel spin + front-wheel steer; also used for the remote car with its received speed. */
export function spinWheels(car, speed, steer, dt) {
  for (const w of car.userData.wheels) {
    w.spin.rotation.x -= speed * dt / car.userData.wheelRadius;
    if (w.front) w.wheel.rotation.y = steer * 0.45;
  }
}

export function boostTrail(state,speed){
  return speed>0 && !!(state?.boosting||state?.speedUp)
}
