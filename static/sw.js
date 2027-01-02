const RELEASE = 27;
const CACHE = 'cwf-shell-v' + RELEASE;
const ASSETS = [
  './motion.js','./motion.css','./polish.css?v=1',
  './training.js','./entrance.js','./coach-motion.js','./cover.js','./display.ttf','./','./index.html','./review.html','./about.html','./privacy.html',
  './book.css?v=20','./book.js?v=21','./product.css?v=12','./review.css?v=21',
  './forecast.js','./app.js?v=21','./review.js?v=21','./highlights.js?v=15','./appearance.js?v=15','./review-core.js',
  './product.js','./config.js','./engine.js','./knight.jpg','./manifest.webmanifest',
  './icon-192.png','./icon-512.png','./vendor/chess.js','./vendor/stockfish.js',
  './vendor/stockfish.wasm.js','./vendor/stockfish.wasm'
];
const ENGINE = /\/vendor\/stockfish/;
const files = new Map(ASSETS.map(path=>{
  const url=new URL(path,self.registration.scope);
  return [url.pathname,url.href];
}));

self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // The 2 MB engine is cached on first use instead: precaching it during the
    // first visit competed with the cover for bandwidth and main-thread time.
    await cache.addAll([...files.values()].filter(url=>!ENGINE.test(url)).map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('cwf-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='cwf-release')event.ports[0]?.postMessage({release:RELEASE});
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  const key=files.get(url.pathname);
  if(request.method!=='GET'||url.origin!==self.location.origin||!key)return;
  // Revalidate history navigations. Never persist query strings containing
  // player names or choose a fallback from a previous release.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==='navigate'){
      try{
        const response=await fetch(request,{cache:'no-cache'});
        if(response.status<500)return response;
        return (await cache.match(key))||response;
      }catch{
        return (await cache.match(key))||Response.error();
      }
    }
    const cached=await cache.match(key);
    if(cached)return cached;
    const response=await fetch(request,{cache:'no-cache'});
    if(response.ok&&ENGINE.test(key))event.waitUntil(cache.put(key,response.clone()));
    return response;
  })());
});
