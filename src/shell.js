/* App shell: theme switch, install button and service worker. */
import * as store from "./store.js";
var $=function(id){return document.getElementById(id)};

var ICON={auto:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  light:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg>',
  dark:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>'};
var THEMES=["auto","light","dark"],theme=store.get("theme","auto");
function applyTheme(){
  if(theme==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",theme);
  var b=$("bTheme"),lbl="Theme: "+theme[0].toUpperCase()+theme.slice(1);
  b.innerHTML=ICON[theme];b.title=lbl;b.setAttribute("aria-label",lbl+". Select to change.");
}
$("bTheme").onclick=function(){theme=THEMES[(THEMES.indexOf(theme)+1)%THEMES.length];store.set("theme",theme);applyTheme()};
applyTheme();

var deferred=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;$("bInstall").hidden=false});
$("bInstall").onclick=function(){if(!deferred)return;deferred.prompt();deferred.userChoice.finally(function(){deferred=null;$("bInstall").hidden=true})};
window.addEventListener("appinstalled",function(){$("bInstall").hidden=true});

if("serviceWorker" in navigator&&location.protocol!=="file:"){
  window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(e){console.warn("Service worker not registered",e)})});
}
