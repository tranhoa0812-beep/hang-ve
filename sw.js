/* giữ app và bộ đọc chữ trong máy để mở được khi không có mạng */
const V='hangve-1',F=['./','app.js','ocr.js','parse.js','manifest.json','icon180.png','ort.wasm.min.js','ort-wasm-simd-threaded.mjs','chars.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;const big=/\.(bin|onnx|mjs)$|chars\.json$|ort\.wasm\.min\.js$/.test(e.request.url);
  e.respondWith(caches.open(V).then(async c=>{const h=await c.match(e.request);if(big&&h)return h;try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}catch(x){if(h)return h;throw x}}))});
