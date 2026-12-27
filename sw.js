// Tiene l'app sul telefono: funziona anche senza rete e il modello si scarica una volta sola.
// vendor/ non cambia mai: prima la copia salvata. Tutto il resto: prima la rete, senza passare dalla memoria del browser, così pagina e codice sono sempre della stessa versione.
// Se cambi un file in vendor/, aumenta il numero qui sotto.
const CACHE='ripetizioni-1';
const BASE=['./','index.html','manifest.webmanifest','icone/192.png',...['main','engine','moves','draw','persp','synth','mathx','pdf'].map(n=>`js/${n}.js`),...[500,600,700,800].map(n=>`vendor/saira-${n}.woff2`)];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ripetizioni-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  const save=async r=>{if(r.ok&&r.status===200)await (await caches.open(CACHE)).put(e.request,r.clone()).catch(()=>{});return r};
  if(u.pathname.includes('/vendor/'))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(r=>{const c=r.clone();if(r.ok&&r.status===200)e.waitUntil(caches.open(CACHE).then(k=>k.put(e.request,c)).catch(()=>{}));return r})));
  else e.respondWith(fetch(e.request,{cache:'no-cache'}).then(save).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
