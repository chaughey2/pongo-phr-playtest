'use strict';
const scope=self.registration.scope;
const prefix='pongo-mobile:'+scope+':';
const cacheName=prefix+'0.3.0-alpha128-r10-public1.0';
const home=new URL('index.html',scope).href;
const gameBytes=new URL('game.txt',scope).href,gameLaunch=new URL('play.html',scope).href;
const assets=["gang-art/randys-note.webp","audio/city_blues_64.wav","audio/death_march.wav","gang-art/heart-of-pongo.webp","hai/native-assisted-worker.js", "hai/live-accounting.mjs", "hai/live-limits.mjs", "hai/live-ledger.mjs", "hai/registration.mjs", "hai/source-identity.mjs", "hai/core/audit.mjs", "hai/core/bound-runner.mjs", "hai/core/capture.mjs", "hai/core/guard.mjs", "hai/core/issued-observation.mjs", "hai/core/ledger.mjs", "hai/core/ownership.mjs", "hai/core/policy.mjs", "hai/core/provider.mjs", "hai/core/reference-channel.mjs", "hai/diagnostics.mjs", "hai/host.mjs", "hai/reference-view.mjs", "gang-art/blitz_wordmark.svg", "blitz-archives.js", "gang-art/blitz_sf.webp", "gang-art/blitz_final.webp", "gang-art/PAU_purified.webp", "gang-art/PAU_main_logo.png", "gang-art/PAU_main_logo.webp", "gang-art/PAU_purified_phrase.jpg", "blitz.js", "blitz-worker.js", "gang-art/intro-classic-six.png", "gang-art/prologue-gang-portraits.webp", "gang-art/Boyz_logo_v2.webp", "gang-art/Eternal_Three_board_v2.webp", "gang-art/Hustlers_diamond_v2.png", "gang-art/boyz-collage-v2.svg", "gang-art/Thord.png", "gang-art/Yehguahc.webp", "gang-art/Rodog.webp", "gang-art/Eternal_Three_landing_v2.webp", "gang-art/Eternal_Three_landing.jpeg", "gang-art/PAU_logo.webp", "gang-art/Hailey.webp", "gang-art/Becky.webp", "gang-art/Christy.webp", "gang-art/Tarah.jpeg", "gang-art/Tarat.webp", "gang-art/Mother_of_Pongo_board.jpeg", "gang-art/Mother_of_Pongo_logo_landing.jpeg", "gang-art/Mam.jpeg", "gang-art/B1.webp", "gang-art/B2.webp", "gang-art/B3.webp", "gang-art/Busy_Bs_logo.webp", "gang-art/Busy_Bs_mask2.webp", "gang-art/warriors-red-splatter.svg", "index.html", "gang-art/bacon-lights.png", "gang-art/rebelz-fire.webp", "gang-art/warriors-bat.png", "gang-art/warriors-crowbar.png", "gang-art/warriors-gun.png", "gang-art/warriors-knuckles.png", "gang-art/Bjax.webp", "gang-art/Goose.webp", "gang-art/Pongo_Warriors_logo.webp", "gang-art/Rain.webp", "gang-art/run-down-street.jpeg", "gang-art/Cardigang_logo_v2.png", "gang-art/Pongo_Coin.png", "gang-art/DEFEATX.png", "gang-art/Bacon_Bros_logo_transparent.png", "gang-art/Belle.webp", "gang-art/Wallace.webp", "gang-art/Francis_1.webp", "gang-art/Francis_2.webp", "gang-art/Kevin.webp", "gang-art/merino-store.webp", "gang-art/pongo-precinct.webp", "gang-art/chain-link.jpg", "gang-art/hustlers-graffiti.svg", "gang-art/rebelz-overpass-haze.webp", "gang-art/T08-C12_Larry.webp", "gang-art/T08-C13_Jerry.png", "gang-art/T08-B04_Randys_Rebelz_transparent.png", "gang-art/T08-C11_Chucky_Rocks.png", "gang-art/T08-C10_Cool_Mike.png", "gang-art/T08-C09_Sir_Inglish.png", "gang-art/hustlers-blacktop.jpeg", "gang-art/T08-B05_Eternal_Three.png", "gang-art/T08-C04_Randy.png", "gang-art/River.jpeg", "gang-art/T08-C06_Kid.png", "gang-art/T08-C07_Psycho-T.png", "gang-art/T08-C08_Boosy.png", "pwa.js", "audio/jingle.wav", "audio/coin_reward.wav", "audio/purse_open.wav", "audio/loop.m4a", "audio/loop2.m4a", "audio/loop4.wav", "audio/loop5.m4a", "audio/victory.wav", "audio/pau_encounter.m4a", "audio/pau_encounter_final.m4a",  "portraits/A.jpg", "portraits/2.jpg", "portraits/3.jpg", "portraits/4.jpg", "portraits/5.jpg", "portraits/6.jpg", "portraits/7.jpg", "portraits/8.jpg", "portraits/9.jpg", "portraits/10.jpg", "portraits/J.jpg", "portraits/Q.jpg", "portraits/K.jpg", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "gang-art/blitz_association_badge.png", "gang-art/blitz_badge_gqf.png", "gang-art/blitz_badge_gsf.png", "gang-art/blitz_badge_gf.png", "game.txt", "qualification.html", "qualification-runner.mjs", "qualification-fixtures.mjs", "hai/mobile-qualification-host.mjs", "qualification.webmanifest", "audio/street_life.m4a",     "audio/raven.m4a", "gang-art/prologue-0187.webp", "gang-art/prologue-eternal-symbol.webp", "gang-art/prologue-0186.webp", "gang-art/prologue-mop.webp", "gang-art/mop-board-new.webp", "audio/cowboy_dreamin.m4a"].map(p=>new URL(p,scope).href);
const executable=new Map(Object.entries({"hai/native-assisted-worker.js":"14dd804eed8e3e27b4af5415a3f870e911e85da9d0aea73821f89a3a7a69e57e","hai/live-accounting.mjs":"ecf25def9b22f831626ebf1b71ce810aadfecb39fbed9018df51d748e8241739","hai/live-limits.mjs":"f997b7337c51ea95e95902e178659b2877308a3edc6fc39834a62e98e1d9619c","hai/live-ledger.mjs":"75d43cac6140a47ebf5148ac249a5caf85e331c1d6c671811e9fb664027dc244","hai/registration.mjs":"5062f690bbe178e9dc7edd95b6cb407dc138fd3265d9c4c639968719d0f3e848","hai/source-identity.mjs":"0e505c64e9ef508c215a716c3b66548281c8cbd203c3391e00a33034a3721998","hai/core/audit.mjs":"a9d1a55f19a68539c15299e65b9d8a5a95774c23c2e15f876271277b64415cf8","hai/core/bound-runner.mjs":"9b04cfe849606a161e1367bda2fd5a2b0f409df1826d9b11fd1ad2a379da8175","hai/core/capture.mjs":"f829c744df083af33d912bb8b2aee2bf5af7afbd07ddd65adab03fa589f7df6e","hai/core/guard.mjs":"3ee8116f504835d989c60c05acfa1ac2068c3575471b575fe70ef52397a8f824","hai/core/issued-observation.mjs":"e4217e5da9619e6c9380fba9a52989a5a178bda1773ac3f958689731cf1db691","hai/core/ledger.mjs":"75354af7d1d958dfac5ae09b2b043fdde13c36735b5cb2d41ec5876e89a51eb5","hai/core/ownership.mjs":"d34caa1569646c13d0054804612a40d559b9f96012e7b4cdb12edc580a089c62","hai/core/policy.mjs":"1beebb4e25e4feb830052707e936a513790415ec7f8a95217df30b96a62aa0f0","hai/core/provider.mjs":"21500d5661f23e252b9d47396073487f83327166bf12e1ef893574e48cb5d9c9","hai/core/reference-channel.mjs":"c62d802ede44654d6d18f9ed585f4aab37d51c2db6b14db3ed77d62ccf1dcb0d","hai/diagnostics.mjs":"ed8ddd399f8f170586306841884c6d0cbcb30960ebd956618edbb122b8b00712","hai/host.mjs":"53c4b7aa29b495953d0218ed3e49569c431c1315f344030f5e7c0fe363ed495f","hai/reference-view.mjs":"cd9da5f16b51ea1e582a4efc4b1cc6b566343c5eefe9ea23b91f7d1d5e1c8718","blitz-archives.js":"53e1773072a103835f07c18b697d7641c3a491ca9889963816eb403d6b6e9004","blitz.js":"3857cf5f926ff71e993f8a65beaddc232a95ebd05cb925f9f0533843f197fc57","blitz-worker.js":"35fee88c7a87d3b2d39a23257bb455ba9a2020f71ef1a5c8940b6e55f5e5b91c","index.html":"99651e221a5d723ce3a18eb16d4a9029d04fbd06da64ee1e880cdd25e03fd222","pwa.js":"2415f40d36de9f6948bdeb2f4b032c7e87ad1c9c75652672089c3c65960db05c","game.txt":"d4ce2d65af3081c13d7af21178fded258394aad9ea9376f06349844f6ff3370a","qualification.html":"04df07638e8d0e39c1836732ad5927d8b66724ab8003157835c3da0bb42f67b6","qualification-runner.mjs":"64df5a3fcfa9d32737bb676e2de86fdafd82b368a2e0d3f55628e0db67262007","qualification-fixtures.mjs":"a404d6b11b18ceb1476d1cdec54927dc5885fedb0d53ec8e44518c2689305da9","hai/mobile-qualification-host.mjs":"8818bb06d9d9564f4c6b5f5af9e6a51aab3c58802d7ac9c6dafc3641c7fdc904"}).map(([p,h])=>[new URL(p,scope).href,h]));
// Only authenticated executable resources block startup. Media and manifests cache on demand.
const qualificationOnly=new Set(['qualification.html','qualification-runner.mjs','qualification-fixtures.mjs','hai/mobile-qualification-host.mjs'].map(p=>new URL(p,scope).href));
const required=[...executable.keys()].filter(key=>!qualificationOnly.has(key));
const install={total:required.length,done:0,current:""};
const stats={digestChecks:0,digestBytes:0,recoveries:0,denials:0};
const denied=()=>{stats.denials++;return Response.error();};
self.addEventListener('message',event=>{if(event.data==='UI02-delivery-status'&&event.ports?.[0])event.ports[0].postMessage({version:cacheName,stats:{...stats},install:{...install}});});
async function checked(response,key){
 if(!response || response.status!==200 || response.redirected || response.type==='opaque')throw Error('delivery response invalid');
 const bytes=await response.arrayBuffer();
 stats.digestChecks++;stats.digestBytes+=bytes.byteLength;
 const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(h!==executable.get(key))throw Error('delivery digest mismatch');
 const headers=new Headers({'Content-Type':(key.endsWith('.html')||key===gameBytes)?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Pongo-Delivery':'alpha128-r10-public1.0','X-Pongo-SHA256':h});
 return new Response(bytes,{status:200,headers});
}
async function network(key){return fetch(new Request(key,{cache:'no-store',redirect:'error',credentials:'same-origin'}));}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 // Never claim existing clients or skip waiting. The cache is version-specific.
 const cache=await caches.open(cacheName);
 try{
 for(const key of required){install.current=new URL(key).pathname.split("/").pop();const r=await network(key);if(executable.has(key)){await cache.put(key,await checked(r,key));}else{if(!r.ok)throw Error('asset missing');await cache.put(key,r);}install.done++;}install.current="";
 }catch(e){await caches.delete(cacheName);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Activation follows native lifecycle; predecessor clients must have closed.
 for(const name of await caches.keys())if(['0.3.0-alpha128-r10-live1.0','0.3.0-alpha128-r10-guest0.1','0.3.0-alpha128-r10-m6.1','0.3.0-alpha128-r10','0.3.0-alpha128-r9','0.3.0-alpha128-r8','0.3.0-alpha128-r7','0.3.0-alpha128-r6','0.3.0-alpha128-r5','0.3.0-alpha128-r4','0.3.0-alpha128-r3','0.3.0-alpha128-r2','0.3.0-alpha128-r1','0.3.0-alpha128','0.3.0-alpha127','0.3.0-alpha126','0.3.0-alpha125','0.3.0-alpha124','0.3.0-alpha123-hai-xp-01','0.3.0-alpha123','0.3.0-alpha122','0.3.0-alpha121','0.3.0-alpha120','0.3.0-alpha119','0.3.0-alpha118','0.3.0-alpha117','0.3.0-alpha116','0.3.0-alpha115','0.3.0-alpha114','0.3.0-alpha113','0.3.0-alpha111','0.3.0-alpha112','0.3.0-alpha110','0.3.0-alpha109','0.3.0-alpha108','0.3.0-alpha107','0.3.0-alpha106','0.3.0-alpha105','0.3.0-alpha104','0.3.0-alpha103','0.3.0-alpha102','0.3.0-alpha101','0.3.0-alpha100','0.3.0-alpha99','0.3.0-alpha98','0.3.0-alpha97','0.3.0-alpha96-HAI-MOB01-C1-R1','0.3.0-alpha96-HAI-MOB01-C1','0.3.0-alpha95-Q1-R2','0.3.0-alpha90-UI01','0.3.0-alpha92-COMP01-PAGES1-PHR1','0.3.0-alpha92-COMP01-PAGES2-PHR1','0.3.0-alpha94-PHR1-PAGES2','0.3.0-alpha95-Q1','0.3.0-alpha95-Q1-R1'].some(v=>name===prefix+v))await caches.delete(name);
})()));
async function deliver(key){
 const cache=await caches.open(cacheName);
 if(executable.has(key)){
  try{return await checked(await cache.match(key),key);}catch(e){
   try{const safe=await checked(await network(key),key);await cache.put(key,safe.clone());stats.recoveries++;return safe;}catch(e){return denied();}
  }
 }
 const cached=await cache.match(key);if(cached)return cached;
 const fresh=await network(key);if(fresh.ok&&!fresh.redirected&&fresh.type!=='opaque'){try{await cache.put(key,fresh.clone());}catch(e){/* media cache quota must not block playback */}}return fresh;
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(u.origin!==new URL(scope).origin){event.respondWith(denied());return;}
 // This authenticated status is never cached, executable or a navigation.
 if(['https://127.0.0.1:18781/game/','https://pongo-private-stage.onrender.com/game/'].includes(scope)&&((u.href===scope+'mp-status'&&req.method==='GET')||([scope+'guest',scope+'logout'].includes(u.href)&&req.method==='POST'))&&req.destination===''&&req.mode==='same-origin'){
  event.respondWith(fetch(new Request(req,{cache:'no-store',redirect:'error',credentials:'same-origin'})));return
 }
 if(req.mode==='navigate'&&u.href===scope+'#guest')u.hash='';
 // WebKit can expose the fragment in a navigation FetchEvent. Accept only the
 // recovery marker on a canonical launcher URL, and still verify index.html.
 if(req.mode==='navigate'&&(u.href===scope+'#startup-recovery'||u.href===home+'#startup-recovery'))u.hash='';
 const virtualGame=u.href===gameLaunch&&req.mode==='navigate';
 const key=virtualGame?gameBytes:(u.href===scope&&req.mode==='navigate')?home:u.href;
 if(u.href===gameBytes||u.href===gameLaunch&&!virtualGame){event.respondWith(denied());return;}
 // Worker installation/update is browser-managed, not mediated by this fetch path.
 // Deny unlisted same-origin resources and aliases, including executable queries.
 if(req.method!=='GET'||!assets.includes(key)||(req.mode==='navigate'&&key!==home&&key!==new URL('qualification.html',scope).href&&!virtualGame)||(['script','worker','sharedworker','serviceworker','document','iframe','object','embed','audioworklet','paintworklet'].includes(req.destination)&&!executable.has(key))){event.respondWith(denied());return;}
 event.respondWith((async()=>{
  try{
  const response=await deliver(key);
  if(!executable.has(key)&&req.headers.has('range')&&/\.(wav|m4a)$/.test(u.pathname)){
   const bytes=await response.arrayBuffer(),m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range'));
   if(m){const start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),bytes.byteLength-1):bytes.byteLength-1;if(start<=end)return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':u.pathname.endsWith('.m4a')?'audio/mp4':'audio/wav','Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});}
   return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
  }
  return response;
  }catch(e){return denied();}
 })());
});
