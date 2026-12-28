/* Content data. Edit here to change parts, schedules, faults or jobs. */
/* Guided jobs. The six imported here run on the workbench (src/bench/), and their words are in their own files.
   The others still use the panel: pose values drive the animated parts on the model. */
import {OILCHANGE} from "./oilchange.js";
import {FUELFILTER} from "./fuelfilter.js";
import {IMPELLER} from "./impeller.js";
import {COOLANT} from "./coolant.js";
import {DRIVEBELT} from "./drivebelt.js";
import {SAILDRIVEOIL} from "./saildriveoil.js";
export const POSE0={ffOld:{x:0,s:1},ffNew:{x:0.15,s:0},fvent:{x:0},fpump:{x:0},abolt:{x:0},boltA:{x:0},boltB:{x:0},boltC:{x:0},beltOld:{x:0,s:1},beltNew:{x:0.22,s:0},ofOld:{x:0,s:1},ofNew:{x:0.15,s:0},drain:{s:0},cap:{x:0},dip:{x:0},lever:0,bolts:{x:0,s:1},cover:{x:0},impOld:{x:0,s:1},impNew:{x:-0.1,s:0},gOld:{s:1},gNew:{x:-0.1,s:0}};
export const PROCS=[OILCHANGE,FUELFILTER,IMPELLER,COOLANT,DRIVEBELT,SAILDRIVEOIL,
{
 id:"anodes",name:"Check and replace the anodes",part:"anode",time:"About 45 minutes, boat ashore",
 intro:"Sacrificial anodes corrode instead of the aluminium drive. Check them every time the boat is out of the water, and at Service A. Replace them when about half has been eaten away.",
 need:["New anodes for the drive and propeller, in the right metal for your water","Emery paper (not a wire brush)","Scraper","Thread locking fluid for the propeller anode bolts","Spanners or Allen keys for the anode bolts (sizes to be confirmed)"],
 src:"Operator's Manual D2 (Corrosion protection, checking and changing; Operation break with the boat out of water); Service and Maintenance D1, D2 (Checking Protective Anodes).",
 closing:"Anodes that wear very fast, or not at all, can point to an electrical fault on board. Read the Electrical Installations section of the Operator's Manual, or ask a workshop.",
 steps:[
 {t:"Inspect the anodes",part:"anode",
  d:"Look at the anode on the drive and the three on the propeller. Judge how much of each is left.",
  q:"When must an anode be replaced?",o:["When it shows any white oxide","When about half has corroded away","Only when it falls off"],a:1,
  hint:"The manual gives a fraction.",why:"Operator's Manual: replace with new anodes when approximately 1/2 has corroded away."},
 {t:"Choose the right metal",part:"anode",
  d:"Match the anode metal to where the boat lives.",
  q:"The boat is kept in salt water. Which anodes do you fit?",o:["Magnesium","Aluminium, or zinc if aluminium is not available","Any metal, they all work"],a:1,
  hint:"Magnesium is for one kind of water only.",why:"Operator's Manual: aluminium in salt and brackish water (zinc if not available). Magnesium in fresh water."},
 {t:"Remove the old anodes",part:"anode",tool:"Spanner or Allen key, scraper",
  d:"Take the old anodes off. Scrape the contact surfaces on the drive and propeller thoroughly clean, down to bright metal.",
  q:"Why scrape the contact surfaces clean?",o:["So the new anode makes good metal-to-metal contact","To remove antifouling paint for appearance","It is not needed"],a:0,
  hint:"An anode only works if current can flow to it.",why:"The anode protects the drive only through good metallic contact."},
 {t:"Fit the new anodes",part:"anode",tool:"Thread locking fluid",
  d:"Clean the contact faces of the new anodes. Put thread locking fluid on the propeller anode bolts. Fit and tighten them so they sit firmly against the drive and each other.",
  q:"What goes on the propeller anode bolts?",o:["Copper grease","Nothing","Thread locking fluid"],a:2,
  hint:"These bolts spin with the propeller.",why:"Operator's Manual: apply thread locking fluid to the bolts of the propeller anodes."},
 {t:"Never paint the anodes",part:"anode",
  d:"When you antifoul the drive, mask the anodes. Paint on an anode stops it working.",
  q:"You are antifouling the drive. What about the anodes?",o:["Mask them and leave them bare","Paint them with the same antifouling","Prime them first"],a:0,
  hint:"An anode has to be in contact with the water to work.",why:"Painted anodes cannot corrode, so they no longer protect the drive."},
 {t:"Before launching",part:"anode",tool:"Emery paper",
  d:"Anodes oxidise in air while the boat is ashore, even new ones. Clean them with emery paper just before launching.",
  warn:"Do not use a wire brush or steel tools. They damage the galvanic protection.",
  q:"What do you clean the anodes with before launching?",o:["A wire brush","Emery paper","A grinder"],a:1,
  hint:"The manual rules out steel tools.",why:"Operator's Manual: use emery paper, not a wire brush or other steel tools."}
 ]},
{
 id:"airfilter",name:"Replace the air filter",part:"airfilter",time:"About 10 minutes",
 intro:"Replace the air filter at Service C, every 24 months or 400 hours, or sooner in dusty air. A blocked filter starves the engine of air: it loses power and makes black smoke.",
 need:["New air filter of the correct part number","Screwdriver or socket for the hose clamp (size to be confirmed)"],
 src:"Service and Maintenance D1, D2 47708114 (Engine, D2-50/55/60/75, Replacing the air filter); Operator's Manual fault table.",
 closing:"Never run the engine with the air filter removed. Dirt drawn in wears the cylinders fast.",
 steps:[
 {t:"Stop the engine",part:"airfilter",
  d:"Work only on a stopped engine.",
  warn:"Never start the engine with the air filter removed.",
  q:"Can you run the engine briefly with the filter off to check the intake?",o:["Yes, for a few seconds","No, never start it without the air filter","Yes, at idle only"],a:1,
  hint:"The safety section of the manual lists it.",why:"The manual: only start the engine with the air filter and protective covers fitted."},
 {t:"Loosen the hose clamp",part:"airfilter",tool:"Screwdriver or socket",
  d:"Undo the hose clamp that holds the filter on the intake.",
  q:"What holds the D2-60 air filter in place?",o:["Four bolts and a gasket","A hose clamp","It clips into the valve cover"],a:1,
  hint:"On the D2-50 to D2-75, there is only one fastening.",why:"The manual for D2-50/55/60/75: remove the hose clamp, then the filter."},
 {t:"Remove the old filter",part:"airfilter",
  d:"Pull the old filter off. Look at it: heavy dirt or oil means it needed changing sooner.",
  q:"Can you clean the old filter and reuse it?",o:["Yes, blow it out with air","No, scrap it","Yes, wash it in diesel"],a:1,
  hint:"The manual says it is not designed for something.",why:"The manual: scrap the old filter. It is not designed to be cleaned."},
 {t:"Fit the new filter",part:"airfilter",
  d:"Push the new filter fully onto the intake and tighten the hose clamp.",
  q:"Which symptom points to a blocked air filter?",o:["Black smoke and loss of power","White steam from the exhaust","High oil pressure"],a:0,
  hint:"Too little air for the fuel being injected.",why:"The fault table lists a blocked air filter under black smoke and loss of power."}
 ]}];
