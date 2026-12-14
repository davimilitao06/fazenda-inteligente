/* ==========================================================
   Sincronização entre aparelhos
   1. Envia a fila de alterações feitas neste aparelho (em ordem, sem duplicar).
   2. Busca na nuvem tudo o que mudou desde a última vez (feito em outros aparelhos).
   3. Mantém um canal em tempo real aberto: quando outro aparelho grava algo, este busca na hora.
   Sem internet, as alterações ficam na fila e seguem sozinhas quando a conexão volta.
   ========================================================== */
const Sync = (() => {
  const LOTE = 100;
  const ESPERAS = [2000, 5000, 15000, 30000, 60000];
  const CONFERIR_A_CADA = 90 * 1000;

  let ativo = false;
  let rodando = null;
  let deNovo = false;
  let timer = null;
  let tentativas = 0;
  let periodico = null;
  let canal = null;          // AbortController do canal em tempo real
  let esperaCanal = 1000;
  let timerCanal = null;
  let bc = null;
  const ouvintes = new Set();
  const st = { fase: 'parado', pendentes: 0, erro: '', ultima: null, tempoReal: false };

  class ErroSync extends Error { constructor(status, msg) { super(msg); this.status = status; } }

  function publicar(mudancas) {
    Object.assign(st, mudancas);
    const foto = { ...st };
    delete st.aviso; // avisos aparecem uma vez só
    ouvintes.forEach((fn) => { try { fn(foto); } catch (e) { /* ignora */ } });
  }

  async function chamar(caminho, opcoes = {}, repetir = true) {
    const token = await Conta.token();
    if (!token) throw new ErroSync(401, 'Sessão encerrada.');
    let res;
    try {
      res = await fetch(caminho, {
        ...opcoes,
        cache: 'no-store',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(opcoes.headers || {}) },
      });
    } catch (e) {
      throw new ErroSync(0, navigator.onLine ? 'Não foi possível falar com o servidor.' : 'Sem internet.');
    }
    if (res.status === 401 && repetir) return chamar(caminho, opcoes, false); // token renovado na segunda tentativa
    if (!res.ok) {
      let msg = `Erro ${res.status}`;
      try { msg = (await res.json()).erro || msg; } catch (e) { /* sem corpo */ }
      throw new ErroSync(res.status, msg);
    }
    return res;
  }

  async function enviarLote(ops) {
    const corpo = ops.map(({ op, colecao, id, base, excluir, soCriar, dados, campos }) => ({ op, colecao, id, base, excluir, soCriar, dados, campos }));
    const res = await chamar('/api/sync', { method: 'POST', body: JSON.stringify({ mudancas: corpo }) });
    return (await res.json()).resultados || [];
  }

  async function enviar() {
    let removidos = 0;
    for (;;) {
      const ops = await DB.pendentes(LOTE);
      if (!ops.length) break;
      let resultados;
      try {
        resultados = await enviarLote(ops);
      } catch (e) {
        // Algum registro com problema: envia um por um e separa só o que o servidor recusa.
        if ((e.status === 400 || e.status === 413) && ops.length > 1) {
          for (const o of ops) {
            try {
              const r = await enviarLote([o]);
              removidos += (await DB.confirmarEnvio([o], r)).removidosEmOutro;
            } catch (e2) {
              if (e2.status === 400 || e2.status === 413) { console.warn('Alteração recusada pelo servidor', o, e2); await DB.rejeitar([o]); } else throw e2;
            }
          }
          continue;
        }
        if (e.status === 400 || e.status === 413) { console.warn('Alteração recusada pelo servidor', ops, e); await DB.rejeitar(ops); continue; }
        throw e;
      }
      removidos += (await DB.confirmarEnvio(ops, resultados)).removidosEmOutro;
      publicar({ pendentes: await DB.contarPendentes() });
    }
    return removidos;
  }

  async function receber() {
    let mudou = false;
    for (let i = 0; i < 200; i++) {
      const desde = await DB.cursor();
      const res = await chamar(`/api/sync?desde=${encodeURIComponent(desde)}`);
      const r = await res.json();
      if (await DB.aplicarRemotos(r.registros || [], r.cursor || desde)) mudou = true;
      if (!r.mais) break;
    }
    return mudou;
  }

  async function ciclo() {
    // Várias abas abertas: só uma sincroniza por vez.
    const tarefa = async () => {
      const removidos = await enviar();
      const mudou = await receber();
      return { removidos, mudou };
    };
    if (navigator.locks && navigator.locks.request) return navigator.locks.request(`fazenda-sync-${DB.conta()}`, tarefa);
    return tarefa();
  }

  async function rodar() {
    if (!ativo) return;
    if (rodando) { deNovo = true; return rodando; }
    clearTimeout(timer);
    publicar({ fase: 'sincronizando', pendentes: await DB.contarPendentes() });
    rodando = (async () => {
      try {
        const { removidos, mudou } = await ciclo();
        tentativas = 0;
        publicar({ fase: 'ok', erro: '', ultima: new Date(), pendentes: await DB.contarPendentes() });
        if (removidos) publicar({ aviso: removidos === 1 ? 'Um registro que você alterou tinha sido excluído em outro aparelho.' : `${removidos} registros que você alterou tinham sido excluídos em outro aparelho.` });
        if (mudou && bc) bc.postMessage('mudou');
      } catch (e) {
        if (!ativo) return;
        if (e.status === 401) { publicar({ fase: 'sessao', erro: 'Sua sessão expirou. Entre de novo para continuar sincronizando.' }); return; }
        const offline = !navigator.onLine || e.status === 0;
        publicar({ fase: offline ? 'offline' : 'erro', erro: e.message || 'Falha ao sincronizar.', pendentes: await DB.contarPendentes().catch(() => st.pendentes) });
        const espera = ESPERAS[Math.min(tentativas, ESPERAS.length - 1)];
        tentativas++;
        if (!offline) timer = setTimeout(rodar, espera);
      } finally {
        rodando = null;
        if (deNovo && ativo) { deNovo = false; setTimeout(rodar, 0); }
      }
    })();
    return rodando;
  }

  let adiado = null;
  function agora(atraso = 250) {
    clearTimeout(adiado);
    adiado = setTimeout(rodar, atraso);
  }

  /* ---------- Tempo real ---------- */
  function fecharCanal() {
    clearTimeout(timerCanal);
    if (canal) { canal.abort(); canal = null; }
    if (st.tempoReal) publicar({ tempoReal: false });
  }
  function reabrirCanal(espera) {
    clearTimeout(timerCanal);
    if (!ativo || document.hidden || !navigator.onLine) return;
    timerCanal = setTimeout(abrirCanal, espera);
  }
  async function abrirCanal() {
    if (!ativo || canal || document.hidden || !navigator.onLine) return;
    const ctrl = new AbortController();
    canal = ctrl;
    try {
      const token = await Conta.token();
      if (!token) throw new Error('sem sessão');
      const res = await fetch('/api/eventos', { headers: { authorization: `Bearer ${token}`, accept: 'text/event-stream' }, cache: 'no-store', signal: ctrl.signal });
      if (!res.ok || !res.body) {
        canal = null;
        // Canal cheio ou indisponível: segue conferindo de tempos em tempos e tenta de novo depois.
        return reabrirCanal(res.status === 503 ? 120000 : Math.min(esperaCanal *= 2, 60000));
      }
      publicar({ tempoReal: true });
      esperaCanal = 1000;
      const leitor = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const bloco = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const ev = (/^event: *(.+)$/m.exec(bloco) || [])[1];
          if (ev === 'mudou' || ev === 'pronto') agora(ev === 'pronto' ? 50 : 150);
        }
      }
    } catch (e) {
      if (ctrl.signal.aborted) return;
    }
    if (canal === ctrl) canal = null;
    publicar({ tempoReal: false });
    // O servidor encerra o canal de tempos em tempos; reconecta com um token novo.
    reabrirCanal(esperaCanal);
    esperaCanal = Math.min(esperaCanal * 2, 30000);
  }

  /* ---------- Eventos do navegador ---------- */
  const aoVoltarRede = () => { tentativas = 0; agora(50); abrirCanal(); };
  const aoPerderRede = () => { fecharCanal(); publicar({ fase: 'offline', erro: 'Sem internet.' }); };
  const aoVisibilidade = () => {
    if (document.hidden) { fecharCanal(); return; }
    agora(50); abrirCanal();
  };

  return {
    ErroSync,
    estado: () => ({ ...st }),
    aoEstado(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },
    agora,
    iniciar(aoMudarOutraAba) {
      if (ativo) return;
      ativo = true;
      tentativas = 0;
      window.addEventListener('online', aoVoltarRede);
      window.addEventListener('offline', aoPerderRede);
      document.addEventListener('visibilitychange', aoVisibilidade);
      if ('BroadcastChannel' in window) {
        bc = new BroadcastChannel(`fazenda-${DB.conta()}`);
        bc.onmessage = () => { if (aoMudarOutraAba) aoMudarOutraAba(); };
      }
      periodico = setInterval(() => { if (!document.hidden && navigator.onLine) rodar(); }, CONFERIR_A_CADA);
      if (!navigator.onLine) publicar({ fase: 'offline', erro: 'Sem internet.' });
      rodar();
      abrirCanal();
    },
    // Avisa as outras abas deste aparelho na hora e envia para a nuvem.
    mudouAqui() {
      if (bc) bc.postMessage('mudou');
      DB.contarPendentes().then((n) => publicar({ pendentes: n })).catch(() => {});
      agora();
    },
    parar() {
      ativo = false;
      clearTimeout(timer); clearTimeout(adiado); clearInterval(periodico);
      fecharCanal();
      window.removeEventListener('online', aoVoltarRede);
      window.removeEventListener('offline', aoPerderRede);
      document.removeEventListener('visibilitychange', aoVisibilidade);
      if (bc) { bc.close(); bc = null; }
      publicar({ fase: 'parado', erro: '', tempoReal: false });
    },
    // Espera terminar o envio em andamento (usado antes de sair da conta).
    async terminar() { if (rodando) { try { await rodando; } catch (e) { /* ignora */ } } },
  };
})();
