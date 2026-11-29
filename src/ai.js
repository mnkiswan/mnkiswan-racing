/**
 * CPU rival for solo races. Steers at a point ahead on the racing line, lifts for sharp
 * corners and rubber-bands a little so races stay close.
 */
export function createAI(car, track, driving, skill = 0.9) {
  const input = { up: false, down: false, left: false, right: false, brake: false };
  const lane = (Math.random() - 0.5) * 3; // slight line variation

  return function think(gapToPlayer) {
    const N = track.N, idx = driving.index < 0 ? N - 6 : driving.index, speed = driving.speed;
    const ahead = Math.round(8 + speed * 0.45);
    const i = (idx + ahead) % N, p = track.pts[i], n = track.normals[i];
    const tx = p.x + n.x * lane, tz = p.z + n.z * lane;
    const want = Math.atan2(-(tx - car.position.x), -(tz - car.position.z));
    let dh = want - car.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    input.left = dh > 0.04; input.right = dh < -0.04;

    // How much the road bends over the next ~40 m decides the corner speed.
    const a = track.tangents[idx], b = track.tangents[(idx + 26) % N];
    const bend = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.z * b.z)));
    let target = Math.max(11, 34 * skill - bend * 15); // never below a crawl, even for hairpins
    if (gapToPlayer > 0.08) target -= 5;  // well ahead: ease off
    if (gapToPlayer < -0.08) target += 4; // behind: push harder
    input.up = speed < target;
    input.down = speed > target + 4;
    input.brake = false;
    return input;
  };
}
