/* Teardown: how far and when each part moves as the engine comes apart.
   t runs from 0 (assembled) to 1 (fully apart). Each part has its own window
   [from, to] inside that run, so the outside parts clear first, then the
   castings open, then the inside spreads out. Offsets are metres in the
   model's axes: +X aft, +Y up, +Z alternator side. */
const OUT = [0, .5], OPEN = [.28, .78], IN = [.5, 1];

const MOVES = {
  /* front end */
  belt: [-.62, .02, .06, ...OUT], crankpulley: [-.44, 0, 0, ...OUT], circpump: [-.44, .16, 0, ...OUT],
  rawpump: [-.40, -.04, -.32, ...OUT], rawhose: [-.66, -.38, -.05, ...OUT], timingcover: [-.30, 0, 0, ...OPEN], timing: [-.15, 0, 0, ...IN],
  /* alternator side */
  alternator: [-.40, .10, .46, ...OUT], altstrap: [-.42, .16, .26, ...OUT], boltA: [-.58, .10, .46, ...OUT],
  boltB: [-.58, .12, .46, ...OUT], boltC: [-.58, .18, .26, ...OUT],
  heatex: [.02, .26, .50, ...OUT], thermostat: [.02, .26, .66, ...OUT], relaybox: [.10, .10, .56, ...OUT],
  starter: [.16, -.06, .42, ...OUT],
  /* air and exhaust */
  turbo: [.24, .42, .22, ...OUT], aircooler: [.10, .46, .40, ...OUT], exhaust: [.36, .16, .36, ...OUT],
  airfilter: [.30, .50, -.24, ...OUT], breather: [.04, 1.00, 0, ...OUT],
  /* fuel and oil side */
  injectors: [0, .34, -.40, ...OUT], injpump: [-.06, 0, -.46, ...OUT], governor: [-.10, -.02, -.56, ...OUT],
  fuelfilter: [.10, .10, -.52, ...OUT], fuelpump: [.22, .0, -.40, ...OUT], oilfilter: [.06, -.10, -.56, ...OUT], oilcooler: [.05, -.08, -.30, ...OUT],
  dipstick: [.02, .26, -.34, ...OUT],
  /* the engine itself, opened from the top down and the bottom up */
  oilfill: [0, 1.02, 0, ...OUT], rocker: [0, .82, 0, ...OPEN], rockercase: [0, .70, 0, ...OPEN], valves: [0, .60, 0, ...IN], head: [0, .44, 0, ...OPEN],
  gasket: [0, .37, 0, ...IN], pistons: [0, .24, 0, ...IN], block: [0, 0, 0, 0, 1], camshaft: [0, 0, -.27, ...IN],
  crankshaft: [0, -.27, 0, ...IN], strainer: [0, -.30, 0, ...IN], sump: [0, -.46, 0, ...OPEN], mounts: [0, -.52, 0, ...OUT],
  flywheel: [.36, 0, 0, ...OPEN], flydisc: [.17, 0, 0, ...IN],
  /* saildrive */
  driveupper: [.58, .06, 0, ...OUT], selector: [.60, .22, .06, ...OUT], sdip: [.60, .26, -.06, ...OUT],
  seacock: [.62, .04, .24, ...OUT], seal: [.58, -.05, 0, ...OUT], leg: [.58, -.16, 0, ...OUT], lower: [.70, -.16, 0, ...OUT],
  sdrain: [.58, -.26, 0, ...OUT], anode: [.78, -.16, 0, ...OUT], ropecutter: [.86, -.16, 0, ...OUT],
  prop: [.98, -.16, 0, ...OUT], shafts: [.58, -.16, -.16, ...OUT]
};

const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
export const part01 = (t, from, to) => ease((t - from) / (to - from));

/* put one part group where it belongs at time t */
export function place(group, t) {
  const m = MOVES[group.userData.id];
  if (!m) { group.position.copy(group.userData.dir).multiplyScalar(t * .42); return; }
  group.position.set(m[0], m[1], m[2]).multiplyScalar(part01(t, m[3], m[4]));
}
