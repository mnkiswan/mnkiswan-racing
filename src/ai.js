/**
 * CPU rival for solo races. Steers at a point ahead on the racing line, lifts for sharp
 * corners and rubber-bands a little so races stay close.
 */
export function createAI(car, track, driving, skill = 0.9, together = false) {
  const input = { up: false, down: false, left: false, right: false, brake: false };
  const lane = together ? 3.6 : (Math.random() - 0.5) * 3; // Together: drive in the lane beside you; racing: slight line variation

  return function think(gapToPlayer, playerSpeed) {
    const N = track.N, idx = driving.index < 0 ? N - 6 : driving.index, speed = driving.speed;
    const ahead = Math.round(6 + speed * 0.33);
    const i = (idx + ahead) % N, p = track.pts[i], n = track.normals[i];
    // Pull the outside partner in before a bend instead of aiming at the verge.
    const curve = 1-track.tangents[idx].dot(track.tangents[i])
    const offset = lane * Math.max(.15,1-curve*5)
    const tx = p.x + n.x * offset, tz = p.z + n.z * offset;
    const want = Math.atan2(-(tx - car.position.x), -(tz - car.position.z));
    let dh = want - car.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    input.left = dh > 0.04; input.right = dh < -0.04;

    // How much the road bends over the next ~40 m decides the corner speed.
    const a = track.tangents[idx], b = track.tangents[(idx + 26) % N];
    const bend = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.z * b.z)));
    let target = Math.max(11, 34 * skill - bend * 15); // never below a crawl, even for hairpins
    if (together) {
      // A date, not a race: stay right beside your sweetheart.
      target = Math.max(8, Math.min(target + 4, (playerSpeed ?? target) + (gapToPlayer < -0.004 ? 5 : gapToPlayer > 0.004 ? -6 : 0)));
    } else {
      if (gapToPlayer > 0.08) target -= 5;  // well ahead: ease off
      if (gapToPlayer < -0.08) target += 4; // behind: push harder
    }
    input.up = speed < target;
    input.down = speed > target + 4;
    input.brake = false;
    return input;
  };
}
