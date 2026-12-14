/* Cache only the public application and image assets. Identity/admin responses stay on the network. */
importScripts('./versao.js');
const VERSION=self.BABORACE_VERSAO,CACHE=VERSION+'-publico';
const BASE=new URL('../',self.location).pathname;
const ASSETS=['./laboratorio.html','./laboratorio.css','./laboratorio.js','./cliente_rpc.js','./editor_programa.js',
    './programa_visual.js','./programa_visual.css','./campo_valor.js','./biblioteca_programas.js','./debug_cabecalho.js',
    './repositorio_programa.js','./mundo_visual.js','./miniatura_labirinto.js','./chegada.js','./configuracao_camera.js','./programa-core.js','./physics-core.js',
    './vendor/planck-1.4.2.min.js','./manifest.webmanifest','./icone.svg'];
const paths=new Set(ASSETS.map(x=>new URL(x,self.location).pathname));
function permitida(url){return url.origin===self.location.origin&&(paths.has(url.pathname)||
    ((url.pathname.startsWith(BASE+'php/imagens/')||url.pathname.startsWith(BASE+'fantasias/'))&&/\.(png|jpe?g|webp)$/i.test(url.pathname)));}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'}))))));
// Normal updates wait for old tabs to close. The explicit updater can activate sooner, without reloading other games.
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('baborace-lab-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
    const url=new URL(e.request.url);if(e.request.method!=='GET'||!permitida(url))return;
    e.respondWith((async()=>{
        const cache=await caches.open(CACHE),key=url.pathname;
        const saved=await cache.match(key);if(saved)return saved;
        const response=await fetch(e.request);if(response.ok)await cache.put(key,response.clone());return response;
    })());
});
self.addEventListener('message',e=>{
    if(e.data?.tipo==='versao_app'){e.ports[0]?.postMessage({versao:VERSION});return;}
    if(e.data?.tipo==='ativar_atualizacao'){
        if(e.source?.url&&new URL(e.source.url).pathname===new URL('./atualizar.html',self.location).pathname)e.waitUntil(self.skipWaiting());
        return;
    }
    if(e.data?.tipo!=='preparar'||!Array.isArray(e.data.urls))return;
    e.waitUntil((async()=>{
        const cache=await caches.open(CACHE),urls=e.data.urls.slice(0,128).map(x=>new URL(x,self.location)).filter(permitida);
        const results=await Promise.allSettled(urls.map(async url=>{if(!await cache.match(url.pathname)){const r=await fetch(url);if(!r.ok)throw Error('imagem');await cache.put(url.pathname,r);}}));
        e.ports[0]?.postMessage({ok:results.every(r=>r.status==='fulfilled')});
    })());
});
