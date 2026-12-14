/* Service worker: guarda os arquivos do app para abrir sem internet e
   mostra os avisos do calendário que o servidor envia (notificações push),
   mesmo com o app fechado.
   Para forçar todos os aparelhos a pegarem uma versão nova, mude o número abaixo. */
const VERSAO = 'fazenda-v12';
const ARQUIVOS = [
  './', 'index.html', 'styles.css', 'calendario.js', 'identidade.js', 'db.js', 'sincronizacao.js', 'app.js', 'manifest.webmanifest',
  'icons/logo.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

importScripts('calendario.js', 'db.js');

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Abre rápido com o que está guardado e atualiza em segundo plano para a próxima vez.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Dados da conta e login nunca passam pelo cache: vão sempre direto ao servidor.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((guardado) => {
      const rede = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copia = res.clone();
            caches.open(VERSAO).then((c) => c.put(req, copia));
          }
          return res;
        })
        .catch(() => guardado || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
      return guardado || rede;
    })
  );
});

/* ---------- Avisos do calendário ---------- */
// Mostra uma notificação com o que vence hoje, amanhã ou já está atrasado.
async function verificarDatas() {
  if (!self.Notification || Notification.permission !== 'granted') return;
  let animais;
  try { animais = await DB.todos('animais'); } catch (e) { return; } // ninguém entrou na conta neste aparelho
  const lista = eventosDoRebanho(animais).filter((e) => e.dias <= 1);
  if (!lista.length) return;
  const msg = resumoAvisos(lista);
  await self.registration.showNotification(msg.titulo, {
    body: msg.corpo,
    icon: 'icons/icon-192.png',
    tag: `avisos-${dataISO()}`,      // mesmo dia = mesma notificação, sem repetir
    data: { url: './index.html#/calendario' },
  });
}

// Aviso enviado pelo servidor: chega como uma mensagem, mesmo com o app fechado.
self.addEventListener('push', (e) => {
  let msg = {};
  try { msg = e.data ? e.data.json() : {}; } catch (err) { msg = { corpo: e.data ? e.data.text() : '' }; }
  const titulo = msg.titulo || 'Fazenda Inteligente';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: msg.corpo || 'Abra o calendário para ver os avisos do rebanho.',
    icon: 'icons/icon-192.png',
    tag: msg.tag || `avisos-${dataISO()}`,
    renotify: true,                   // toca e vibra de novo, como uma mensagem nova
    requireInteraction: true,         // no computador, fica na tela até o produtor ver
    vibrate: [200, 100, 200],
    data: { url: msg.url || './index.html#/calendario' },
  }));
});

// O navegador trocou a inscrição deste aparelho: avisa o servidor para continuar recebendo.
self.addEventListener('pushsubscriptionchange', (e) => {
  const antigo = e.oldSubscription && e.oldSubscription.endpoint;
  if (!antigo) return; // o app inscreve de novo na próxima vez que abrir
  e.waitUntil((async () => {
    let nova = e.newSubscription;
    if (!nova) {
      const r = await fetch('/api/push/chave', { cache: 'no-store' });
      if (!r.ok) return;
      const { chave } = await r.json();
      nova = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(chave) });
    }
    await fetch('/api/push/trocar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ antigo, assinatura: nova.toJSON() }),
    });
  })().catch(() => { /* o app inscreve de novo ao abrir */ }));
});

function chaveBytes(b64) {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

// Reserva: em alguns aparelhos (Android, app instalado) o navegador também acorda o app de tempos em tempos.
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'verificar-datas') e.waitUntil(verificarDatas());
});
self.addEventListener('message', (e) => {
  if (e.data && e.data.tipo === 'verificar-datas') e.waitUntil(verificarDatas());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      const aberta = janelas.find((j) => 'focus' in j);
      if (aberta) return aberta.focus().then((j) => (j && j.navigate ? j.navigate(url) : undefined));
      return self.clients.openWindow(url);
    })
  );
});
