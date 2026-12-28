# Virtual Diesel Trainer

Interactive 3D trainer for a Volvo Penta D2-60F marine diesel with a 150S saildrive:
parts explorer, service schedule, fault finder, hidden-fault practice and guided service jobs.

It is a static web app with no build step. It uses plain ES modules, and three.js r128 loads from jsDelivr through an import map.
It installs as an app (PWA) and works offline after the first visit.

## Helm and model

Select ON/OFF. Wait for two short beeps or the Ready indication before pressing START. The assisted start is simulated with one click. Select ahead (F) or astern (R) at idle. Return to idle and neutral before reversing. STOP ends the run. ALARM/DIM acknowledges an alarm, cycles brightness, toggles backlighting (1–5 seconds) or changes contrast (over 5 seconds). Test alarm demonstrates acknowledgement. Panel controls share the practice simulation. Guided jobs isolate the engine.

The 0–4,000 dial shows simulated engine RPM. The shaft indication uses 2.19:1, with a brief simulated lag. A zero water speed assumption lets the blades fold in neutral. Rotation is slowed for visibility. The interactive control logic is a teaching aid and does not operate equipment.

Seven camera angles, selectable meshes, close-ups, system filters, exploded views and X-ray mode are available. The model uses the supplied D2-60 photographs, the D2-60 brochure (11/2022), the combined D2 operator’s manual 47709770 (08/2022, especially pp. 24–25, 34, 51, 85 and 92) and the 150S workshop drawings. Proportions, internals, cable routes, charge air plumbing, propeller geometry, shaft hand and rope cutter are illustrative. Use serial-specific documentation for real operation or service.

## Motion and sound

The belt marker and pulleys share pitch-line speed. The pulley face marks show the direction of rotation. A frame-step limit keeps the five-hole pattern from appearing to run backwards on slow displays.

The block, cylinder head, sump, timing gear casing and sea water pump follow the exploded drawings in Volvo Penta parts catalogue 7744450 (June 2020). The drawings were used as reference only and none are included here. `src/data/catalogue.js` holds Volvo's part names and numbers. Numbers are superseded over time, so check them against the engine serial number. `src/labels.js` names every part that is showing: it finds each part on screen first, so a pointer always lands on its own part.

Power-up shows the Volvo Penta logo before two ready signals (operator’s manual 47709770, p. 34). The simulated check lasts about two seconds. The panel tones and starter are recreated for training. Mute still allows a visual ready check.

The engine loop is adapted from [Marine diesel engine by AugustSandberg](https://freesound.org/people/AugustSandberg/sounds/264864/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). It is a Volvo Penta MD22 recorded in a sailboat engine compartment. The edited mono loop contains 41 four-stroke cycles at roughly 915 rpm. Playback follows simulated engine speed with a filtered mechanical layer and simulated load. The sound approximates the D2-60F.

## Run locally

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173. Any static server works. Opening `index.html` directly from disk does not work, because ES modules need http.

## Deploy

Upload the folder as-is to any static host: GitHub Pages, Netlify (drag and drop), Cloudflare Pages, S3 and so on.
Serve it over HTTPS so the service worker and the "Install app" button work.

When you release changes, bump `VERSION` in `sw.js` so installed copies drop the old cache.

## What it adds over the original artifact

- **Installable and offline.** It has a manifest, icons and a service worker (`sw.js`). App files are fetched network-first; three.js and OrbitControls are cached after the first load.
- **Remembers on this device** (localStorage, keys prefixed `vdt:`): engine hours and months on the Service tab, sound on or off, theme, practice record and best score per guided job.
- **Start here path.** A Start tab with six steps (explore, run, service, faults, job, practice), progress saved on this device and badges on the tabs.
- **Compact helm.** The helm collapses to a strip so the tabs get more height. The choice is remembered.
- **Deep links.** `#start`, `#part/rawpump`, `#service`, `#faults`, `#practice`, `#jobs/impeller` (also `oilchange`, `fuelfilter`, `coolant`, `beltchange`, `sdoil`).
- **Theme switch** (Auto, Light, Dark) and safe-area padding for notched phones.

## Layout

```
index.html              page markup, import map
sw.js                   offline cache
manifest.webmanifest    install metadata
icons/                  app icons
src/styles.css          all styles (theme tokens at the top)
src/details.js          model refinements, mesh batching and camera presets
src/helm.js             panel, dial, gear and shaft behaviour
src/main.js             panels, practice simulator, guided jobs, 3D model, render loop
src/audio.js            sample playback, starter and panel tones
src/penta-md22.wav      CC0 marine diesel loop
src/shell.js            theme, install button, service worker registration
src/path.js             Start tab learning path, progress and tab badges
src/store.js            localStorage wrapper
src/data/engine.js      systems, parts, service schedule, fault table
src/data/faults.js      cause details, alarm lamps, emergency start, reference values
src/data/scenarios.js   practice-mode hidden faults
src/data/jobs.js        guided job steps, questions and model poses
src/bench/              the workbench: full-screen jobs (player.js the card, stage.js the camera and grey engine, props.js the shared tools, one file per job)
src/data/oilchange.js   words and manual page references for the oil and filter change; likewise fuelfilter.js,
                        impeller.js, coolant.js, drivebelt.js and saildriveoil.js
blender/                Blender script that builds assets/engine.glb
```

Most content changes, such as wording, intervals, new faults or new job steps, only need edits in `src/data/`.

Training concept only. Always work from the manufacturer's manual for your exact engine.
