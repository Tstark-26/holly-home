// Only cache the public application shell. Never cache chat, private photos or API responses.
const CACHE='holly-public-v4';
const paths=['/','/styles.css','/app.js','/greetings.js','/festive.js','/gallery.js','/manifest.webmanifest','/assets/ambient.webp','/assets/icon-192.png','/assets/icon-512.png','/assets/icon-maskable.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('holly-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api'))return;
 if(!paths.includes(u.pathname)&&e.request.mode!=='navigate')return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&paths.includes(u.pathname)){try{const c=await caches.open(CACHE);await c.put(u.pathname,r.clone())}catch{}}return r}).catch(async()=>await caches.match(u.pathname)||(e.request.mode==='navigate'?await caches.match('/'):null)||Response.error()));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>x.url.startsWith(self.location.origin));return c?c.focus():self.clients.openWindow('/')}))});
