/* Volvo Penta's own part names and numbers for the D2-60F.
   Names: the English lists in the Volvo Penta parts shop. Numbers: parts catalogue 7744450
   (June 2020 edition). Where the catalogue gives a replacement, the replacement is used.
   id: {n: Volvo's name, aka: everyday name, sec: catalogue section, pn: [[number, what it is], ...]}
   Parts with no entry are not in the engine catalogue, or could not be matched with certainty. */
export const CATALOGUE = {
  block: {sec: "Cylinder Block and Flywheel Housing"},
  head: {sec: "Cylinder Head", pn: [["3801334", "cylinder head"]]},
  rockercase: {n: "Rocker arm casing", sec: "Cylinder Head", pn: [["3583546", "gasket"]]},
  rocker: {n: "Valve cover", aka: "rocker cover", sec: "Cylinder Head", pn: [["3584114", "valve cover"], ["889486", "gasket"]]},
  oilfill: {n: "Oil filler cap, engine", sec: "Cylinder Head", pn: [["21311518", "cap"]]},
  valves: {sec: "Cylinder Head", pn: [["21186281", "inlet valve"], ["21307714", "exhaust valve"], ["21306331", "rocker arm assembly"]]},
  flywheel: {sec: "Cylinder Block and Flywheel Housing"},
  flydisc: {sec: "Cylinder Block and Flywheel Housing", pn: [["3583691", "flywheel"], ["3583850", "gear ring"]]},
  timingcover: {n: "Timing gear casing", aka: "timing cover", sec: "Timing Gear Housing", pn: [["21945673", "casing"], ["3580586", "crankshaft seal"]]},
  timing: {n: "Timing gears and oil pump", sec: "Camshaft and Gears", pn: [["21541019", "oil pump with idler gear"], ["3583718", "camshaft gear"]]},
  camshaft: {sec: "Camshaft and Gears", pn: [["3586433", "camshaft"], ["3580464", "tappet"]]},
  crankshaft: {sec: "Crank Mechanism", pn: [["3583549", "crankshaft"], ["877387", "main bearing kit"]]},
  pistons: {sec: "Crank Mechanism", pn: [["21301841", "piston kit"], ["21301848", "piston ring kit"], ["3583683", "connecting rod"]]},
  crankpulley: {sec: "Crank Mechanism"},
  sump: {n: "Oil sump", aka: "oil pan", sec: "Lubricating System", pn: [["3583551", "sump"], ["21849845", "gasket"]]},
  strainer: {n: "Oil pickup and strainer", sec: "Lubricating System", pn: [["21194501", "filter"], ["21194503", "pipe"]]},
  oilfilter: {sec: "Lubricating System", pn: [["3840525", "oil filter"]]},
  oilcooler: {n: "Oil cooler, engine", sec: "Lubricating System", pn: [["3584116", "oil cooler"], ["3589334", "adapter"], ["3589335", "O-ring"]]},
  dipstick: {n: "Oil dipstick, engine", sec: "Lubricating System", pn: [["3583554", "dipstick"]]},
  fuelfilter: {n: "Fuel filter", sec: "Fuel Filter and Feed Pump", pn: [["861477", "filter"], ["3584125", "filter head"]]},
  fuelpump: {n: "Feed pump", aka: "fuel lift pump", sec: "Fuel Filter and Feed Pump", pn: [["21132189", "feed pump"]]},
  injpump: {n: "Injection pump and stop control", sec: "Fuel System", pn: [["3583871", "injection pump"], ["3584127", "stop solenoid"]]},
  injectors: {n: "Injectors and delivery pipes", aka: "high-pressure pipes", sec: "Fuel System", pn: [["3803442", "injector"]]},
  airfilter: {n: "Air silencer and filter", aka: "air intake", sec: "Silencer, Inlet", pn: [["3583068", "silencer"], ["3580509", "filter"]]},
  turbo: {sec: "Turbo, Induction and Exhaust Manifold", pn: [["3801341", "turbocharger"]]},
  exhaust: {n: "Exhaust elbow and hose", aka: "mixing elbow", sec: "Turbo, Induction and Exhaust Manifold", pn: [["3584413", "exhaust pipe elbow"]]},
  heatex: {n: "Heat exchanger and coolant tank", sec: "Heat Exchanger", pn: [["22898286", "heat exchanger"]]},
  thermostat: {sec: "Heat Exchanger, Components", pn: [["888624", "thermostat"], ["888622", "cover"], ["3586514", "O-ring"]]},
  circpump: {n: "Circulation pump", aka: "coolant pump", sec: "Water Pump", pn: [["21779581", "circulation pump"], ["22212494", "pulley"], ["21194527", "gasket"]]},
  aircooler: {n: "Charge air cooler", aka: "aftercooler or intercooler", sec: "Aftercooler", pn: [["22395943", "charge air cooler"], ["3581070", "O-ring"], ["949918", "drain tap"]]},
  rawpump: {n: "Sea water pump", aka: "raw water pump", sec: "Sea Water Pump, Components", pn: [["3583089", "sea water pump"], ["21951346", "impeller kit"], ["21951334", "cover screw kit"]]},
  rawhose: {n: "Sea water hoses", aka: "raw water hoses", sec: "Sea Water Pump, Aftercooler", pn: [["3584095", "pump to charge air cooler"], ["3584096", "charge air cooler to heat exchanger"], ["3589453", "to exhaust elbow"]]},
  mounts: {n: "Engine mounts", sec: "Engine Suspension, Sail Boat Drive Unit", pn: [["856834", "rubber mount"], ["3583069", "front bracket"], ["3584087", "front bracket, injection pump side"]]},
  alternator: {sec: "Alternator", pn: [["874502", "alternator 14 V 115 A"]]},
  altstrap: {sec: "Alternator", pn: [["3584100", "strap"]]},
  boltA: {sec: "Alternator", pn: [["978447", "flange screw"]]},
  belt: {sec: "Alternator", pn: [["3584086", "belt"]]},
  starter: {sec: "Starter Motor", pn: [["21323043", "starter motor"]]}
};
/* put Volvo's names on the trainer's parts; everything else about a part stays where it is */
export function useCatalogue(parts) {
  for (const [id, c] of Object.entries(CATALOGUE)) if (parts[id] && c.n) parts[id].n = c.n;
}
export const refText = id => {
  const c = CATALOGUE[id];
  return c ? [c.aka, ...(c.pn || []).map(p => p.join(" "))].filter(Boolean).join(" ") : "";
};
