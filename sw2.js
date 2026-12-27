/* you & me : tout le jeu est chiffré. Ce gardien le déchiffre dans l'iPhone, avec la clé tirée du code, et le garde pour jouer sans internet. */
const BASE=new URL('./',self.location).pathname,JEU=BASE+'jeu/',CJ='jeu',CP='page';
/* La clé est donnée par la page, brute, et rangée ici même : sur iPhone, une CryptoKey rangée dans IndexedDB par la page revient vide dans ce gardien. */
const CK='cle',range=async b=>{await(await caches.open(CK)).put(BASE+'cle',new Response(b))},relis=async()=>{const r=await(await caches.open(CK)).match(BASE+'cle');return r?r.arrayBuffer():null},importe=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt']);
let cle=null,liste=null;
const ouvre=async(buf,z)=>{const b=new Uint8Array(buf),c=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},cle,b.subarray(12));return z?new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():c};
const prends=async(f,frais)=>{const C=await caches.open(CJ),u=BASE+f;if(!frais){const r=await C.match(u);if(r)return r}try{const r=await fetch(u,frais?{cache:'no-cache'}:{});if(!r.ok)throw Error(r.status);await C.put(u,r.clone()).catch(()=>{});return r}catch(e){const r=await C.match(u);if(r)return r;throw e}};
const prete=async()=>{if(!cle){const b=await relis();if(!b)return false;cle=await importe(b)}if(!liste)liste=JSON.parse(new TextDecoder().decode(await ouvre(await(await prends('l.bin',true)).arrayBuffer(),true)));return true};
self.addEventListener('install',e=>e.waitUntil(caches.open(CP).then(c=>c.addAll(['./','manifest.webmanifest','icone-180.png','photo.jpg','icone-512.png','sel.json'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{const p=e.ports[0],m=e.data;e.waitUntil((async()=>{try{
 if(m&&m.cle){cle=await importe(m.cle);liste=null;await range(m.cle);p.postMessage({ok:1})}
 else if(m==='liste'){cle=null;liste=null;p.postMessage(await prete()?{ok:1,f:Object.values(liste).map(x=>[x[0],x[3]])}:{ok:0})}
 else if(m==='menage'){await prete();const G=new Set([...Object.values(liste).map(x=>BASE+x[0]),BASE+'l.bin']),C=await caches.open(CJ);for(const r of await C.keys())if(!G.has(new URL(r.url).pathname))await C.delete(r);p.postMessage({ok:1})}
}catch(x){p.postMessage({ok:0,e:String(x)})}})())});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return;
 if(u.pathname.startsWith(JEU))e.respondWith((async()=>{try{if(!await prete())return Response.redirect(BASE,302);const n=decodeURIComponent(u.pathname.slice(JEU.length))||'index.html',x=liste[n];if(!x)return new Response('',{status:404});return new Response(await ouvre(await(await prends(x[0])).arrayBuffer(),x[2]),{headers:{'Content-Type':x[1]}})}catch(x){return new Response('',{status:503,statusText:'hors ligne'})}})());
 else if(!u.pathname.startsWith(BASE+'d/')&&u.pathname!==BASE+'l.bin')e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(CP).then(c=>c.put(u.pathname===BASE+'index.html'?BASE:u.pathname,k))}return r}).catch(()=>caches.match(u.pathname===BASE+'index.html'?BASE:u.pathname,{cacheName:CP}).then(r=>r||new Response('',{status:503}))))});
