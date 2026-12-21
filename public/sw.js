const prefix='chellam:'+self.registration.scope+':',cacheName=prefix+'__BUILD__'
const assets=(/*FILES*/[]).map(p=>new URL(p,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys()) if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=e.request.mode==='navigate'&&e.request.url.startsWith(self.registration.scope)?new URL('index.html',self.registration.scope).href:e.request.url
 if(assets.includes(url))e.respondWith(caches.open(cacheName).then(async c=>(await c.match(url))||fetch(e.request)))
})
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('Chellam',{body:'Good morning. Take a moment to read and write a little love.',icon:'./icon-192.png',tag:'morning'})))
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
 for(const w of await clients.matchAll({type:'window'}))if(w.url.startsWith(self.registration.scope)){w.postMessage('home');await w.focus();return}
 await clients.openWindow(self.registration.scope)
 })())
})
