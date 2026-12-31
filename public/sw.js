// Only explicitly public, static offline assets are stored. Never cache staff pages, APIs, or patient records.
const CACHE='clinic-public-offline-v7';
importScripts('/clinic-patient-booking.js');
self.addEventListener('sync',event=>{if(event.tag==='clinic-patient-booking')event.waitUntil(self.ClinicOfflineBooking.flush())});
const WORKSPACE='/clinic-offline-assets/workspace.html';
const ASSETS=['/clinic-offline.html','/clinic-offline-faq.js','/clinic-patient-booking.js',WORKSPACE,...['workspace.mjs','clinic-offline-crypto.mjs','clinic-offline-store.mjs','clinic-offline-vault.mjs','clinic-hours.mjs'].map(name=>'/clinic-offline-assets/'+name)];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const path of ASSETS){const response=await fetch(path,{cache:'reload',credentials:'omit'});if(!response.ok||response.redirected)throw Error('Offline asset unavailable');await cache.put(path,response)}await self.ClinicOfflineBooking.prepare();await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const name of await caches.keys()){if(name.startsWith('clinic-public-offline-')&&name!==CACHE)await caches.delete(name)}await self.clients.claim()})())});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==self.location.origin)return;
 if(ASSETS.includes(url.pathname)&&!url.search){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(url.pathname)||fetch(request)})());return}
 if(request.mode!=='navigate')return;
 // Staff sign-in and one-time account activation must use the browser's direct network navigation.
 // The server sends no-store for /staff; do not intercept or cache this route.
 if(/^\/staff(?:\/|$)/i.test(url.pathname))return;
 const privateRoute=/^\/(?:api|staff|admin|doctor|patient-portal)(?:\/|$)/i.test(url.pathname);
 if(privateRoute){event.respondWith(fetch(request,{cache:'no-store'}).catch(async()=>{if(/^\/doctor\/?$/.test(url.pathname)){const cache=await caches.open(CACHE);const shell=await cache.match(WORKSPACE);if(shell)return shell}return new Response('Private access requires an internet connection. Reconnect to continue.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})}));return}
 event.respondWith(fetch(request).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match('/clinic-offline.html')||new Response('Offline. Call 0335 6372826.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}));
});

