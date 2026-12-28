/* Tool sizes for every nut, bolt and plug in the workbench jobs, in one place.
   Volvo's manuals do not print them, so each one says where it comes from. When a size has been measured
   on the engine: put it in mm, set ok to true and write "Measured on the engine." in why. */
export const SIZES = {
  pumpCover: {mm: "8 mm", ok: false, why: "Volvo tightens these to 6 Nm, which is its figure for an M5 bolt, and an M5 bolt normally has an 8 mm head. Not yet measured on the engine."},
  altBolts: {mm: "", ok: false, why: "Volvo does not print a size for bolts A, B and C, and the three may differ. To be measured on the engine."},
  ventScrew: {mm: "", ok: false, why: "It is a slotted screw on the engine photo. Use the widest flat blade that fills the slot. The width is still to be measured."},
  blockDrain: {mm: "", ok: false, why: "Volvo does not print a size for the block drain. To be checked on the engine."},
  driveAnode: {mm: "", ok: false, why: "Volvo does not print a size for the two ring anode screws. To be measured on the drive."},
  propAnode: {mm: "", ok: false, why: "This depends on the propeller. To be measured on yours."},
  airClamp: {mm: "7 mm", ok: false, why: "Worm-drive hose clamps like this one normally have a slotted 7 mm hexagon, so either tool fits. Not yet measured on the engine."},
  preBolt: {mm: "", ok: false, why: "The pre-filter is an extra, and makes differ. To be measured on the one in your boat."},
  drivePlug: {mm: "14 to 15 mm wide", ok: false, why: "Volvo’s drawing shows a slot, not a hexagon. Owners of the 120S and 130S report a blade of about 14 to 15 mm. Not yet measured on a 150S-C."}
};
export const sizeText = z => z.ok ? z.mm : z.mm ? "Probably " + z.mm + ". Check it fits." : "Not confirmed. Use one that fits snugly.";
