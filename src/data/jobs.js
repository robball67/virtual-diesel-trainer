/* Content data. Edit here to change parts, schedules, faults or jobs. */
/* Guided jobs. They all run on the workbench (src/bench/); the words of each are in a file of their own. */
import {OILCHANGE} from "./oilchange.js";
import {FUELFILTER} from "./fuelfilter.js";
import {IMPELLER} from "./impeller.js";
import {COOLANT} from "./coolant.js";
import {DRIVEBELT} from "./drivebelt.js";
import {SAILDRIVEOIL} from "./saildriveoil.js";
import {ANODES} from "./anodes.js";
import {AIRFILTER} from "./airfilter.js";
import {PREFILTER} from "./prefilter.js";
import {STRAINER} from "./strainer.js";
export const POSE0={ffOld:{x:0,s:1},ffNew:{x:0.15,s:0},fvent:{x:0},fpump:{x:0},abolt:{x:0},boltA:{x:0},boltB:{x:0},boltC:{x:0},beltOld:{x:0,s:1},beltNew:{x:0.22,s:0},ofOld:{x:0,s:1},ofNew:{x:0.15,s:0},drain:{s:0},cap:{x:0},dip:{x:0},lever:0,bolts:{x:0,s:1},cover:{x:0},impOld:{x:0,s:1},impNew:{x:-0.1,s:0},gOld:{s:1},gNew:{x:-0.1,s:0}};
export const PROCS=[OILCHANGE,FUELFILTER,PREFILTER,AIRFILTER,IMPELLER,STRAINER,COOLANT,DRIVEBELT,SAILDRIVEOIL,ANODES];
