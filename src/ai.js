/**
 * CPU rival for solo races. Steers at a point ahead on the racing line, lifts for sharp
 * corners and rubber-bands a little so races stay close.
 */
export function createAI(car, track, driving, skill = 0.9, together = false, adaptive = false) {
  const input = { up: false, down: false, left: false, right: false, brake: false };
  const lane = together ? 3.1 : (Math.random() - 0.5) * 3; // Together: drive in the lane beside you; racing: slight line variation

  let cooldown=0,pace=0
  return function think(gapToPlayer, playerSpeed, dt=1/60, active=true) {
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
    // Use metres: a fraction of a lap can mean hundreds of metres on long routes.
    const behind=-gapToPlayer*track.length
    const chase=Math.max(0,Math.min(1,(behind-5)/32))
    const clear=Math.max(0,1-bend/.68)
    if (together) {
      const pace=(playerSpeed??target)+Math.max(-6,Math.min(10,behind*.6))
      target=Math.max(8,Math.min(target+(track.id==='poland'?1:2+5*chase*clear),pace))
    } else {
      target+=chase*(3+5*clear)-Math.min(5,Math.max(0,(-behind-15)/9))
      driving.slipstream=5*chase*clear
    }
    if(adaptive && active){
      pace+=(Math.max(0,playerSpeed)-pace)*(1-Math.exp(-dt/1.6))
      const expert=Math.min(1,Math.max(0,(pace-17)/11))
      const limit=target+clear*(expert*4+chase*3)
      const match=pace+4+expert*3+behind*.52
      target=Math.min(limit,Math.max(behind < -12 ? 0 : 5,match))
      driving.slipstream=clear*(8*chase+expert*3)
    }
    // Only spend a short boost on an open straight. Sample several headings
    // so an S-bend cannot look straight just because its exit is parallel.
    if(active)cooldown=Math.max(0,cooldown-dt)
    if(active&&behind>(adaptive?10:21)&&cooldown===0&&speed>15&&speed<34&&Math.abs(dh)<.16&&bend<.34&&track.id!=='poland'){
      const range=Math.ceil(66*N/track.length)
      let open=true
      for(let step=5;step<=range;step+=5){
        if(a.dot(track.tangents[(idx+step)%N])<.93){open=false;break}
      }
      if(open){
        driving.boost(behind>48?1:.57)
        cooldown=behind>48?3.8:6
      }
    }
    input.up = speed < target;
    input.down = speed > target + 4;
    input.brake = false;
    return input;
  };
}
