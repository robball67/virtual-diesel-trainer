/* Operating information symbols shown in the tachometer window (D2 Operator's Manual, Gauges).
   Drawn on a 24 x 24 grid with stroke = currentColor, so they work on the LCD and in the panes. */
const ENGINE='M9 2.5h6V5h2.5a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3H9z';
export const SYMBOLS={
  preheat:{n:"Pre-heating",d:"Shown while the glow plugs are heating.",
    g:`<path d="${ENGINE}"/><path d="M7.5 18v-4.2a2 2 0 1 1 4 0V18M12.5 18v-4.2a2 2 0 1 1 4 0V18"/>`},
  start:{n:"Starting",d:"Shown while the starter motor is engaged.",
    g:`<path d="${ENGINE}"/><path d="M15.6 14.5a3.6 3.6 0 1 1-1.3-3.4"/><path d="M15.4 9.3l-.9 2.2 2.4.3" stroke-linejoin="round"/>`},
  stop:{n:"Stopping",d:"Shown while the stop button is pressed.",
    g:`<path d="${ENGINE}"/><text x="12" y="16.3" font-size="5.6" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="Arial,sans-serif">STOP</text>`},
  fuel:{n:"Fuel level",d:"About 20 % fuel left in the tank (needs the optional sensor).",
    g:`<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3.5 21h13M7.5 6.5h5v4h-5zM15 10h1.5a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 0 3 0V9l-2.5-2.5"/>`},
  fault:{n:"System fault",d:"A short circuit or broken cable.",
    g:`<path d="M12 3.2 21.5 20H2.5z" stroke-linejoin="round"/><path d="M12 9.5v5M12 17.2v.3" stroke-linecap="round"/>`},
  aux:{n:"Auxiliary alarm",d:"An alarm from an accessory sensor.",
    g:`<text x="12" y="16" font-size="9" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="Arial,sans-serif">AUX</text>`},
  coolant:{n:"Coolant temperature",d:"The coolant temperature is too high.",
    g:`<path d="${ENGINE}"/><path d="M6.5 13q1.4-1.4 2.8 0t2.8 0 2.8 0M6.5 17q1.4-1.4 2.8 0t2.8 0 2.8 0"/><path d="M17.8 9v5.5"/><circle cx="17.8" cy="16.2" r="1.3"/>`},
  oil:{n:"Oil pressure",d:"The oil pressure is too low.",
    g:`<path d="${ENGINE}"/><path d="M12 9.3c2 2.6 3 4.2 3 5.6a3 3 0 0 1-6 0c0-1.4 1-3 3-5.6z"/>`},
  charge:{n:"Charging",d:"The alternator has stopped charging.",
    g:`<path d="M2.5 8h16v11.5h-16zM5.5 8V6h3v2M12.5 8V6h3v2M5.5 13.8h4M14 11.8v4M12 13.8h4"/><path d="M21.5 8v7M21.5 18v.5" stroke-linecap="round"/>`}
};
/* Engine-state alarm names (main.js simStep) and fault-finder lamp names to symbols. */
const BY_NAME={"Coolant temperature high":"coolant","Oil pressure low":"oil","Not charging":"charge","Test alarm":"fault",
  "Coolant temperature":"coolant","Oil pressure":"oil","Battery (charging)":"charge","System failure":"fault","Fuel level":"fuel","Auxiliary alarm":"aux"};
export function symFor(name){return BY_NAME[name]||null}
export function symSvg(id,cls){
  const s=SYMBOLS[id];if(!s)return "";
  return `<svg class="${cls||'sym'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" role="img" aria-label="${s.n} symbol">${s.g}</svg>`;
}
