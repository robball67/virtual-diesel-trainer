/* Air filter change, D2-60F: the words for the workbench walkthrough.
   The 3D side is in src/bench/airfilter.js, in the same order. Fields as in oilchange.js. */
import {SIZES} from "./sizes.js";
const OM = "Operator’s Manual 47709770, p. ", SM = "Service Manual 47708114, p. ";

export const AIRFILTER = {
  id: "airfilter", bench: true, name: "Replace the air filter", part: "airfilter", time: "About 15 minutes",
  intro: "The air filter is the black foam sleeve on the end of the intake tube. Change it every 24 months or 400 hours, or sooner in dusty air.",
  need: ["New Volvo Penta air filter, 3580509 (check your serial number)", "Flat screwdriver or socket for the hose clamp, probably 7 mm", "Clean rag"],
  stages: ["Stop and look", "Old filter off", "New filter on", "Check"],
  closing: "Write the date and engine hours in your log. If the engine makes black smoke or loses power, look at this filter first.",
  src: SM + "9, 34 and 45. " + OM + "45, 50 and 52.",
  steps: [
    {stage: 0, t: "Stop the engine, let it cool", act: "Let it cool", secs: 4.5, hot: "Engine",
      do: "Stop the engine and take the key with you. Wait until it is cold.",
      done: "Engine stopped and cold.",
      warn: "The turbo close to the filter gets very hot. It also pulls in anything loose if the engine runs without a filter.",
      man: [["Only start the engine with the air filter and the protective covers fitted.", SM + "9"]]},
    {stage: 0, t: "Find the filter", act: "Show the air", secs: 5, hot: "Air filter",
      do: "Follow the big black box at the back of the engine down its tube. The foam sleeve on the end is the filter.",
      done: "Air goes in through the foam, up the tube, and on to the turbo.",
      man: [["The air filter is on the end of the air intake, on the same side as the fuel filter.", OM + "50"]]},
    {stage: 1, t: "Loosen the hose clamp", act: "Loosen it", secs: 5, tool: "Flat screwdriver or socket", size: SIZES.airClamp, hot: "Hose clamp",
      do: "Turn the clamp screw anticlockwise until the band is slack. It does not have to come right off.",
      done: "Slack. The clamp can stay on the tube.",
      man: [["Remove the hose clamp.", SM + "45"]]},
    {stage: 1, t: "Pull the old filter off", act: "Pull it down", secs: 5, tool: "Your hand", hot: "Old filter",
      do: "Pull the foam sleeve straight down off the tube.",
      done: "Filter off. The tube is open now.",
      warn: "Do not let any dirt fall into the tube.",
      man: [["Remove the filter.", SM + "45"], ["Make sure that contaminants do not enter the engine.", OM + "52, step 1"]]},
    {stage: 1, t: "Take the spring out", act: "Lift it out", secs: 5, tool: "Your hand", hot: "Spring",
      do: "There is a wire spring inside the filter that keeps the foam in shape. Lift it out and keep it.",
      done: "Spring kept. The old foam goes in the bin.",
      man: [["Remove the spring located inside the filter.", OM + "52, step 1"], ["Scrap the old filter. It is not designed to be cleaned.", SM + "45"], ["If necessary, clean the filter in soap solution, rinse it, squeeze it out and let it dry.", OM + "52, step 2"]],
      tip: "Volvo’s two manuals do not agree: one says never clean it, the other says you may wash it. A new one is the safe choice. Washing will do if you have no spare."},
    {stage: 2, t: "Wipe the end of the tube", act: "Wipe it clean", secs: 5, tool: "Clean rag", hot: "Intake tube",
      do: "Wipe the outside of the tube where the filter sits, then look up inside it.",
      done: "Clean, dry and nothing inside.",
      man: [["Make sure that contaminants do not enter the engine.", OM + "52, step 1"]],
      tip: "Oil inside the tube is worth asking a workshop about."},
    {stage: 2, t: "Push the new filter on", act: "Push it on", secs: 6, tool: "Your hand", hot: "New filter",
      do: "Put the spring in the new filter. Then push the filter up over the tube as far as it goes.",
      done: "Right up, and sitting straight.",
      man: [["Install the new filter.", SM + "45"], ["Reinstall the filter and the hose clamp.", OM + "52, step 3"]]},
    {stage: 2, t: "Tighten the hose clamp", act: "Tighten it", secs: 5, tool: "Flat screwdriver or socket", size: SIZES.airClamp, hot: "Hose clamp",
      do: "Set the clamp round the top of the foam and tighten it until the filter cannot slip.",
      done: "Snug. The filter does not turn or slide.",
      man: [["Secure the hose clamp.", SM + "45"]],
      tip: "Snug is enough. Too tight, and the band cuts into the foam."},
    {stage: 3, t: "Start it and look", act: "Start the engine", secs: 5, hot: "Air filter",
      do: "Start the engine. Give the filter a glance: it must stay put. The exhaust should not be black.",
      done: "Filter firm, exhaust clear. The job is done.",
      man: [["A blocked air filter is a cause of black exhaust smoke and lost power.", OM + "45"]]}
  ],
  quiz: [
    {q: "Can you run the engine without the filter, only for a moment?", o: ["Yes, at idle", "Yes, if the air is clean", "No, never"], a: 2, why: "The turbo pulls in anything loose, and dirt wears the cylinders fast."},
    {q: "What do you keep from the old filter?", o: ["The spring inside it", "The foam", "Nothing"], a: 0, why: "The spring keeps the foam from being sucked flat. It goes into the new filter."},
    {q: "Which smoke can mean a blocked air filter?", o: ["White", "Black", "Blue"], a: 1, why: "Too little air for the fuel gives black smoke and less power."}
  ]
};
