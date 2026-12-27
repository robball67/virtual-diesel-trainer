/* Oil and oil filter change, D2-60F: the words for the workbench walkthrough.
   The 3D side of each step is in src/bench/oilchange.js, in the same order.

   Every step follows a numbered step in Volvo Penta's own manuals, named in man:
     OM = Operator's Manual D2-50F/D2-60F/D2-75F, 47709770 (08/2022)
     SM = Service and Maintenance D1/D2, 47708114 (09/2022)
   A step has: stage (index into stages), t title, do one instruction, act the button that does it,
   done what you should see afterwards, tool, warn, man [what the manual says, where], tip (ours, not
   the manual's), hot the name on the model, secs how long the action plays. */
const OM = "Operator’s Manual 47709770, p. ", SM = "Service Manual 47708114, p. ";

export const OILCHANGE = {
  id: "oilchange", bench: true, name: "Change the engine oil and oil filter", part: "oilfilter", time: "About 45 minutes",
  intro: "The oil and its filter are changed together, every 12 months or 400 hours, whichever comes first.",
  need: ["Engine oil, about 9.5 litres: VDS-4 or VDS-4.5, SAE 15W/40 or 20W/50", "New Volvo Penta oil filter, 3840525 (check your serial number)", "Hand pump and a bucket", "Filter pliers and a plastic bag", "Clean rag and protective gloves"],
  stages: ["Drain the oil", "Old filter off", "New filter on", "Fill and check"],
  closing: "Hand the old oil and the old filter in to a recycling station, and write the date and engine hours in your log.",
  src: OM + "56, 57 and 86. " + SM + "48 to 52.",
  steps: [
    {stage: 0, t: "Warm the engine, then stop it", act: "Run the engine", secs: 5, hot: "Engine",
      do: "Run it until it is warm. Warm oil is thinner and pumps out more easily.",
      done: "Engine warm and stopped.",
      warn: "Hot oil and hot surfaces can burn you. Wear gloves.",
      man: [["Run the engine until warm so that the oil is easier to pump, then stop it.", OM + "57, step 1"], ["Use barrier cream and protective gloves for work with oil.", SM + "48"]]},
    {stage: 0, t: "Open the oil drain pipe", act: "Take the cap off", secs: 2.4, hot: "Oil drain pipe",
      do: "Find the thin pipe that comes up from the sump, beside the oil filter. Take the cap off the top.",
      done: "Cap off. Keep it somewhere clean.",
      man: [["Remove the plug in the pipe below the dipstick holder.", SM + "50"]],
      tip: "The Service Manual’s picture shows this pipe on the other side of the filter. Look on both sides on your engine."},
    {stage: 0, t: "Pump out the old oil", act: "Pump it out", secs: 7, tool: "Hand pump and bucket", hot: "Oil drain pipe",
      do: "Push the pump onto the pipe and pump until no more oil comes.",
      done: "Sump empty. Take the pump off and put the cap back on.",
      man: [["Connect an oil drain pump to the oil drain pipe and pump out the oil.", OM + "57, step 2"], ["Hot oil drains faster. Hand the old oil in to a recycling station.", SM + "50"]]},
    {stage: 1, t: "Loosen the old filter", act: "Turn it a quarter", secs: 4, tool: "Filter pliers", hot: "Oil filter",
      do: "Wipe around the filter. Grip it with the pliers and turn it anticlockwise until it gives.",
      done: "Loose. Put the pliers down: the rest is by hand.",
      man: [["Clean around the filter, then loosen it with filter pliers.", SM + "51"]]},
    {stage: 1, t: "Bag it and unscrew it", act: "Unscrew the filter", secs: 6, tool: "Plastic bag", hot: "Oil filter",
      do: "Pull a plastic bag over the filter, then unscrew it by hand. The bag catches the oil still inside.",
      done: "Old filter off. You can now see the threaded stud and the contact face.",
      man: [["Place a plastic bag over the filter before it is unscrewed, to avoid oil spillage.", OM + "57, step 3"], ["Be prepared to gather up oil spills.", SM + "51"]],
      tip: "Check that the old rubber gasket came off with the filter. If it is stuck to the engine, the new filter will leak."},
    {stage: 1, t: "Clean the contact face", act: "Wipe it clean", secs: 4.5, tool: "Clean rag", hot: "Contact face",
      do: "Wipe the flat ring that the filter seals against, until it is clean all the way round.",
      done: "Clean and dry, ready for the new filter.",
      man: [["Check that the filter contact area on the engine is clean.", OM + "57, step 4"]]},
    {stage: 2, t: "Oil the new gasket", act: "Spread the oil", secs: 4, tool: "A little new engine oil", hot: "Rubber gasket",
      do: "Smear a thin film of engine oil around the rubber gasket on the new filter.",
      done: "An even film all the way round.",
      warn: "Use only a filter approved by Volvo Penta. The wrong one can damage the bearings and crankshaft.",
      man: [["Apply a film of oil on the new filter gasket.", OM + "57, step 5"], ["An incorrect type of filter can lead to increased wear and damage, for example to bearings and crankshaft.", SM + "51"]]},
    {stage: 2, t: "Screw it on until it touches", act: "Screw it on", secs: 5, tool: "Your hand, no pliers", hot: "New filter",
      do: "Turn it clockwise by hand. Stop when you feel the gasket touch the engine.",
      done: "The gasket is touching. Note where the mark on the filter is.",
      man: [["Screw the filter on by hand until it touches the contact surface.", OM + "57, step 5"]]},
    {stage: 2, t: "Then half a turn more", act: "Half a turn", secs: 3.2, tool: "Your hand, no pliers", hot: "New filter",
      do: "Tighten by one extra half turn, and stop there.",
      done: "Half a turn past touching. That is tight enough.",
      man: [["Then tighten an extra half turn, no more!", OM + "57, step 5"], ["Tighten according to the instructions on the filter.", SM + "52"]],
      tip: "If the filter itself gives a different figure, follow the filter."},
    {stage: 3, t: "Fill with new oil", act: "Pour the oil", secs: 7, tool: "About 9.5 litres of oil", hot: "Oil filler",
      do: "Take off the filler cap and pour slowly, about 9.5 litres in all. Then wait 5 minutes for it to run down.",
      done: "Filled. Put the cap back on.",
      warn: "Never go above the MAX mark.",
      man: [["Fill slowly through the oil filler, then wait 5 minutes for the oil to run down into the engine.", OM + "56"], ["Oil volume including the filter, with the engine level: about 9.5 litres.", OM + "86"]],
      tip: "Stop a little short of 9.5 litres and look at the dipstick before you add the rest. It is easier to add oil than to take it out."},
    {stage: 3, t: "Start it and look for leaks", act: "Start the engine", secs: 5.5, hot: "Filter joint",
      do: "Run the engine to normal temperature. Watch the oil pressure lamp and the filter joint.",
      done: "Lamp out, no leaks. Stop the engine.",
      warn: "If the lamp stays on or oil is leaking, stop the engine at once.",
      man: [["Check that the low oil pressure lamp goes out and that there are no leaks around the oil filter.", OM + "57, step 6"]]},
    {stage: 3, t: "Wait, then check the level", act: "Check the dipstick", secs: 7, hot: "Oil dipstick",
      do: "Give the oil ten minutes to run down, then read the dipstick. Top up if it needs it.",
      done: "Between MIN and MAX. The job is done.",
      man: [["Turn off the engine and wait ten minutes before checking the level. Top up as needed.", OM + "57, step 7"], ["For a check on a hot engine, wait at least 15 minutes. A cold engine gives the most reliable reading.", SM + "48"]]}
  ],
  quiz: [
    {q: "How tight does the new filter go?", o: ["By hand until it touches, then half a turn", "As tight as the pliers will go", "By hand until it touches, and no more"], a: 0, why: "Hand tight until the gasket touches, then an extra half turn and no more."},
    {q: "What goes on the new gasket?", o: ["Sealant", "Nothing, it goes on dry", "A thin film of engine oil"], a: 2, why: "A film of engine oil lets the gasket seat and seal."},
    {q: "What do you check with the engine running?", o: ["The dipstick", "The oil pressure lamp and the filter joint", "The colour of the oil"], a: 1, why: "The lamp must go out, and there must be no leaks around the filter."},
    {q: "When do you read the dipstick?", o: ["While the engine idles", "As soon as it stops", "Ten minutes after it stops"], a: 2, why: "The oil needs time to run back down into the sump."}
  ]
};
