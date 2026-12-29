/*
 * Campo 300 no aparelho: abre rápido e joga o Solo sem internet.
 * Este arquivo é um modelo: o vite.config.js preenche as listas a cada build.
 *
 * - A página vem da internet sempre que dá, para todos jogarem a mesma versão.
 *   A cópia guardada só entra sem internet ou com ela muito lenta, e só é
 *   trocada depois que a versão nova inteira já está no aparelho.
 * - Na pasta assets o nome traz um código do conteúdo: o que está guardado nunca envelhece.
 */
const ENTRY = 'assets/index-LdpKHxNB.js', CORE = ["assets/barlow-semi-condensed-latin-500-normal-G0uxJNrM.woff2","assets/chakra-petch-latin-500-normal-BR1ody1F.woff2","assets/chakra-petch-latin-700-normal-CnDBPjkL.woff2","assets/char-corre-Cgv9uxTb.webp","assets/char-mascarado-C8I41Ue-.webp","assets/char-operador-aHqDKB5j.webp","assets/char-tatuado-cb_vCi-q.webp","assets/char-tunica-DK2t_fky.webp","assets/index-DjyE505I.css","assets/index-LdpKHxNB.js","assets/mapa-campo-tpbMlBn8.webp","assets/mapa-galpao-OpHzseZ_.webp","assets/mapa-vale-DRrmwIQ8.webp"], MORE = ["assets/ak-CpBlo6Au.glb","assets/bundler-Bh_vsukO.js","assets/campo-CVfl4Pea.js","assets/campo-g-DqPehDb0.pak","assets/campo-p-bYRHRE9-.pak","assets/cloud-B7wJNuZM.js","assets/corre-XXlqc1uG.glb","assets/fflate.module-DlMosshk.js","assets/galpao-DjNyF-n7.js","assets/galpao-TNztizt5.pak","assets/mascarado-D0YFdQ2c.glb","assets/tatuado-oppGzTnS.glb","assets/texturas-CZLvSbnX.js","assets/texturas-g-11sozNGQ.pak","assets/texturas-p-BHHMEMGn.pak","assets/tunica-geMngP8T.glb"], LOOSE = ['./', 'baixar.html', 'privacidade.html', ...["icons/apple-180.png","icons/icon-192.png","icons/icon-32.png","icons/icon-48.png","icons/icon-512.png","icons/site.webmanifest"]];
const SHELL = 'campo300-pagina', FILES = 'campo300-arquivos', WAIT = 4000;
const full = (p) => new URL(p, self.registration.scope).href, sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Baixa o que ainda falta de uma lista, dois por vez. */
async function store(list, tell) {
  const c = await caches.open(FILES), todo = []; let done = 0; for (const p of list) if (!(await c.match(full(p)))) todo.push(p); const total = todo.length;
  const one = async () => { while (todo.length) { const p = todo.shift(), r = await fetch(full(p)); if (r.status !== 200) throw new Error(p); await c.put(full(p), r); tell?.(++done / total); } };
  await Promise.all([one(), one()]);
}

self.addEventListener('install', (e) => e.waitUntil((async () => {
  await store(CORE); const s = await caches.open(SHELL), got = await Promise.all(LOOSE.map((p) => fetch(full(p), { cache: 'no-cache' })));
  if (got.some((r) => r.status !== 200) || !(await got[0].clone().text()).includes(ENTRY)) throw new Error('página de outra versão'); // publicação ainda se espalhando: tenta de novo na próxima visita
  await Promise.all(LOOSE.map((p, i) => s.put(full(p), got[i]))); await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('message', (e) => {
  const d = e.data || {}, say = (m) => e.source?.postMessage(m);
  // o jogo instalado pede para guardar tudo: personagens, mapas (celular: pacotes `-p`; computador: `-g`) e o resto
  if (d.guardar) e.waitUntil(store([...CORE, ...MORE.filter((f) => !/-[gp]-[\w-]+\.pak$/.test(f) || f.includes(d.leve ? '-p-' : '-g-'))], (k) => say({ guardado: k })).then(() => say({ guardado: 1, pronto: true })).catch(() => say({ falhou: true })));
  // uma página desta mesma versão está aberta: os arquivos das anteriores já podem sair
  if (d.limpar === ENTRY) e.waitUntil((async () => { const keep = new Set([...CORE, ...MORE].map(full)), c = await caches.open(FILES); for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r); })());
});

/** Página e ícones: internet primeiro; a cópia guardada é a reserva. */
async function fresh(url, path) {
  const s = await caches.open(SHELL), old = await s.match(full(!path || path === 'index.html' ? './' : path)), net = fetch(url, { cache: 'no-cache', credentials: 'same-origin' }); if (!old) return net;
  net.catch(() => {}); try { const r = await Promise.race([net, sleep(WAIT)]); return r?.ok ? r : old; } catch { return old; }
}
/** Arquivos com código no nome: o que está guardado vale para sempre. */
async function file(r) {
  const c = await caches.open(FILES), hit = await c.match(r.url, { ignoreVary: true }); if (hit) return hit;
  const res = await fetch(r); if (res.status === 200) c.put(r.url, res.clone()).catch(() => {}); return res;
}

self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return; const path = r.url.slice(self.registration.scope.length).replace(/[?#].*/, '');
  if (!path || path === 'index.html' || LOOSE.includes(path)) e.respondWith(fresh(r.url, path)); else if (path.startsWith('assets/') && !r.headers.has('range')) e.respondWith(file(r)); // o APK e o resto passam direto
});
