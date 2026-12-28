/* Offline support. App files are network-first (always fresh when online),
   CDN files (three.js, fonts) are cache-first since their URLs are versioned. Bump VERSION on release. */
var VERSION="vdt-d260-50";
var SHELL=["./","index.html","manifest.webmanifest","src/helm.js","src/frontface.js","src/castings.js","src/internals.js","src/teardown.js","src/finish.js","assets/engine.glb","assets/internals.glb","src/details.js","src/labels.js","src/styles.css","src/main.js","src/shell.js","src/phone.js","src/store.js","src/path.js","src/terms.js","src/welcome.js","src/operate.js","src/symbols.js","src/audio.js","src/penta-md22.wav",
  "src/data/engine.js","src/data/catalogue.js","src/data/faults.js","src/data/scenarios.js","src/data/jobs.js","src/data/sizes.js","src/data/oilchange.js","src/data/fuelfilter.js","src/data/impeller.js","src/data/coolant.js","src/data/drivebelt.js","src/data/saildriveoil.js","src/data/anodes.js","src/data/airfilter.js","src/data/strainer.js","src/bench/player.js","src/bench/stage.js","src/bench/props.js","src/bench/oilchange.js","src/bench/fuelfilter.js","src/bench/impeller.js","src/bench/coolant.js","src/bench/drivebelt.js","src/bench/saildriveoil.js","src/bench/anodes.js","src/bench/airfilter.js","src/bench/strainer.js","src/data/kits.js","src/data/glossary.js",
  "icons/icon.svg","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png",
  "assets/home/intro.webp","assets/home/maintenance.webp","assets/home/trouble.webp","assets/home/test.webp"];
/* One picture for each job on the Maintenance page */
["oilchange","fuelfilter","airfilter","impeller","strainer","coolant","beltchange","sdoil","anodes"].forEach(function(id){SHELL.push("assets/home/job-"+id+".webp")});
var CDN=["https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/jsm/controls/OrbitControls.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/jsm/loaders/GLTFLoader.js"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    return c.addAll(SHELL).then(function(){return c.addAll(CDN).catch(function(){})});
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k.startsWith("vdt-")&&k!==VERSION}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
function put(req,res){if(res&&(res.ok||res.type==="opaque")){var copy=res.clone();caches.open(VERSION).then(function(c){c.put(req,copy)})}return res}
self.addEventListener("fetch",function(e){
  var req=e.request;if(req.method!=="GET")return;
  var url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(function(r){return put(req,r)}).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(r){return r||(req.mode==="navigate"?caches.match("index.html"):Response.error())});
    }));
  }else if(/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(function(r){return r||fetch(req).then(function(n){return put(req,n)})}));
  }
});
