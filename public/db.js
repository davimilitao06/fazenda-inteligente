/* ==========================================================
   Dados do app, ligados à conta do produtor.

   O banco oficial fica na nuvem (Netlify Database). Este arquivo guarda, no aparelho:
   - uma cópia dos registros da conta (para abrir rápido e funcionar sem internet);
   - a fila de alterações ainda não enviadas ao servidor (enviadas em ordem pela sincronização).

   Coleções usadas hoje: animais (rebanho, reprodução, partos, desmame), pesagens (leite),
   lancamentos (despesas e receitas), perfil (cadastro do produtor) e preferencias.
   Qualquer coleção nova é sincronizada do mesmo jeito, sem mudar o servidor.

   Os dados antigos, guardados só no aparelho (banco "fazenda-db"), nunca são apagados:
   eles são copiados para a conta com legado() + enviarLegado().
   ========================================================== */
const DB = (() => {
  const NOME = 'fazenda-nuvem';
  const VERSAO = 1;
  const COLECOES_BACKUP = ['animais', 'lancamentos', 'pesagens', 'perfil'];
  let conexao = null;
  let conta = null;
  const ouvintes = new Set();

  const novoId = () => (self.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const chave = (colecao, id) => `${colecao}\u0000${id}`;

  function abrir() {
    if (conexao) return Promise.resolve(conexao);
    return new Promise((resolve, reject) => {
      if (!self.indexedDB) { reject(new Error('Este navegador não permite guardar dados no aparelho.')); return; }
      const req = indexedDB.open(NOME, VERSAO);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('registros')) {
          const s = db.createObjectStore('registros', { keyPath: ['conta', 'colecao', 'id'] });
          s.createIndex('porColecao', ['conta', 'colecao']);
          s.createIndex('porConta', 'conta');
        }
        if (!db.objectStoreNames.contains('fila')) {
          const s = db.createObjectStore('fila', { keyPath: 'seq', autoIncrement: true });
          s.createIndex('porConta', 'conta');
        }
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'chave' });
      };
      req.onsuccess = () => {
        conexao = req.result;
        conexao.onversionchange = () => { conexao.close(); conexao = null; };
        resolve(conexao);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Feche as outras abas do app e tente de novo.'));
    });
  }

  // Executa uma transação e só resolve quando ela foi gravada de verdade.
  function transacao(lojas, modo, fn) {
    return abrir().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(lojas, modo);
      let resultado;
      Promise.resolve(fn(t)).then((r) => { resultado = r; }, (e) => { try { t.abort(); } catch (x) { /* já fechada */ } reject(e); });
      t.oncomplete = () => resolve(resultado);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Operação cancelada.'));
    }));
  }
  const pedir = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

  async function lerMeta(k) {
    const r = await transacao('meta', 'readonly', (t) => pedir(t.objectStore('meta').get(k)));
    return r ? r.valor : undefined;
  }
  const gravarMeta = (k, valor) => transacao('meta', 'readwrite', (t) => { t.objectStore('meta').put({ chave: k, valor }); });

  // O service worker não passa pelo login: ele usa a última conta aberta no aparelho.
  async function exigirConta() {
    if (!conta) conta = (await lerMeta('contaAtual')) || null;
    if (!conta) throw new Error('Entre na sua conta para ver os dados.');
    return conta;
  }

  function avisar(tipo) { ouvintes.forEach((fn) => { try { fn(tipo); } catch (e) { /* ignora */ } }); }

  // Campos que mudaram entre duas versões (usados para juntar edições feitas ao mesmo tempo em aparelhos diferentes).
  function camposAlterados(antes, depois) {
    const ks = new Set([...Object.keys(antes || {}), ...Object.keys(depois || {})]);
    return [...ks].filter((k) => k !== 'id' && JSON.stringify((antes || {})[k]) !== JSON.stringify((depois || {})[k]));
  }

  // Grava no aparelho e coloca na fila de envio, tudo numa única transação.
  async function registrar(t, colecao, obj, opcoes = {}) {
    const reg = t.objectStore('registros');
    const id = obj.id == null || obj.id === '' ? novoId() : String(obj.id);
    const dados = { ...copia(obj), id };
    const atual = await pedir(reg.get([conta, colecao, id]));
    const base = opcoes.base != null ? opcoes.base : (atual ? atual.versao : 0);
    const campos = atual && !atual.excluido ? camposAlterados(atual.dados, dados) : Object.keys(dados).filter((k) => k !== 'id');
    if (atual && !atual.excluido && !campos.length && !opcoes.forcar) return id; // nada mudou
    reg.put({ conta, colecao, id, dados, versao: atual ? atual.versao : 0, excluido: false });
    const op = { conta, op: novoId(), colecao, id, base, dados, campos: opcoes.semCampos ? undefined : campos };
    if (opcoes.soCriar) op.soCriar = true;
    t.objectStore('fila').add(op);
    return id;
  }
  async function marcarExcluido(t, colecao, id) {
    const reg = t.objectStore('registros');
    const atual = await pedir(reg.get([conta, colecao, String(id)]));
    if (!atual || atual.excluido) return;
    reg.put({ ...atual, excluido: true });
    t.objectStore('fila').add({ conta, op: novoId(), colecao, id: String(id), base: atual.versao, excluir: true });
  }

  async function registrosDaConta(t) {
    return pedir(t.objectStore('registros').index('porConta').getAll(conta));
  }
  async function filaDaConta(t) {
    return pedir(t.objectStore('fila').index('porConta').getAll(conta));
  }

  /* ---------- Dados antigos (guardados só neste aparelho, antes das contas) ---------- */
  function abrirLegado() {
    return new Promise((resolve) => {
      if (!self.indexedDB) return resolve(null);
      let criando = false;
      const req = indexedDB.open('fazenda-db');
      // Se o banco antigo não existe, cancela: não cria um banco vazio.
      req.onupgradeneeded = () => { criando = true; try { req.transaction.abort(); } catch (e) { /* ignora */ } };
      req.onsuccess = () => {
        const db = req.result;
        if (criando) { db.close(); return resolve(null); }
        resolve(db);
      };
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    });
  }
  async function lerLegado() {
    const db = await abrirLegado();
    if (!db) return null;
    try {
      const lojas = ['animais', 'lancamentos', 'pesagens', 'perfil'].filter((l) => db.objectStoreNames.contains(l));
      if (!lojas.length) return null;
      const t = db.transaction(lojas, 'readonly');
      const dados = {};
      await Promise.all(lojas.map(async (l) => { dados[l] = await pedir(t.objectStore(l).getAll()); }));
      ['animais', 'lancamentos', 'pesagens', 'perfil'].forEach((l) => { if (!dados[l]) dados[l] = []; });
      return dados;
    } catch (e) { return null; } finally { db.close(); }
  }

  // Troca os números antigos (1, 2, 3...) por identificações únicas, mantendo as ligações:
  // pesagem -> animal, cria -> mãe, animal vendido -> lançamento da venda.
  function converterIds(dados, prefixo) {
    const mapa = { animais: new Map(), lancamentos: new Map(), pesagens: new Map() };
    const letra = { animais: 'a', lancamentos: 'l', pesagens: 'p' };
    const novo = (loja, id) => {
      if (id == null || id === '') return id;
      if (typeof id === 'string' && /^[A-Za-z0-9_.:-]{1,100}$/.test(id) && !/^\d+$/.test(id)) return id; // já é uma identificação única
      const numero = /^\d{1,15}$/.test(String(id)) ? String(id) : `x${mapa[loja].size + 1}`;
      if (!mapa[loja].has(String(id))) mapa[loja].set(String(id), `${prefixo}-${letra[loja]}${numero}`);
      return mapa[loja].get(String(id));
    };
    const animais = (dados.animais || []).map((a) => {
      const x = { ...a, id: novo('animais', a.id), status: a.status || 'ativo' };
      if (a.maeId != null) x.maeId = novo('animais', a.maeId);
      if (a.lancamentoId != null) x.lancamentoId = novo('lancamentos', a.lancamentoId);
      return x;
    });
    const lancamentos = (dados.lancamentos || []).map((l) => {
      const x = { ...l, id: novo('lancamentos', l.id) };
      if (l.origemAnimalId != null) x.origemAnimalId = novo('animais', l.origemAnimalId);
      return x;
    });
    const pesagens = (dados.pesagens || []).map((p) => ({ ...p, id: novo('pesagens', p.id), animalId: novo('animais', p.animalId) }));
    const perfil = (dados.perfil || []).map((p) => ({ ...p, id: p.id || 'produtor' }));
    return { animais, lancamentos, pesagens, perfil };
  }

  async function dispositivo() {
    let d = await lerMeta('dispositivo');
    if (!d) { d = novoId().replace(/-/g, '').slice(0, 10); await gravarMeta('dispositivo', d); }
    return d;
  }

  return {
    novoId,

    /* ---------- Conta ---------- */
    async usarConta(id) {
      conta = id || null;
      await gravarMeta('contaAtual', conta);
    },
    conta: () => conta,
    aoMudar(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },

    /* ---------- Leitura ---------- */
    async todos(colecao) {
      await exigirConta();
      const lista = await transacao('registros', 'readonly', (t) => pedir(t.objectStore('registros').index('porColecao').getAll([conta, colecao])));
      return lista.filter((r) => !r.excluido).map((r) => r.dados);
    },
    async obter(colecao, id) {
      await exigirConta();
      const r = await transacao('registros', 'readonly', (t) => pedir(t.objectStore('registros').get([conta, colecao, String(id)])));
      return r && !r.excluido ? r.dados : undefined;
    },

    /* ---------- Escrita (vai para a fila e é enviada à nuvem) ---------- */
    async salvar(colecao, obj) {
      await exigirConta();
      const id = await transacao(['registros', 'fila'], 'readwrite', (t) => registrar(t, colecao, obj));
      avisar('local');
      return id;
    },
    // Grava vários registros de uma vez: ou grava todos, ou nenhum.
    async salvarLote(colecao, lista) {
      await exigirConta();
      const ids = await transacao(['registros', 'fila'], 'readwrite', async (t) => {
        const r = [];
        for (const obj of lista) r.push(await registrar(t, colecao, obj));
        return r;
      });
      avisar('local');
      return ids;
    },
    async excluir(colecao, id) {
      await exigirConta();
      await transacao(['registros', 'fila'], 'readwrite', (t) => marcarExcluido(t, colecao, id));
      avisar('local');
    },
    async excluirVarios(colecao, ids) {
      await exigirConta();
      await transacao(['registros', 'fila'], 'readwrite', async (t) => { for (const id of ids) await marcarExcluido(t, colecao, id); });
      avisar('local');
    },

    // Apaga todos os dados da conta (em todos os aparelhos).
    async limpar() {
      await exigirConta();
      await transacao(['registros', 'fila'], 'readwrite', async (t) => {
        const todos = await registrosDaConta(t);
        for (const r of todos) if (!r.excluido) await marcarExcluido(t, r.colecao, r.id);
      });
      avisar('local');
    },

    /* ---------- Backup em arquivo ---------- */
    async exportar() {
      await exigirConta();
      const todos = await transacao('registros', 'readonly', (t) => registrosDaConta(t));
      const saida = { app: 'minha-fazenda', versao: 2, exportadoEm: new Date().toISOString(), animais: [], lancamentos: [], pesagens: [], perfil: [], outros: {} };
      todos.filter((r) => !r.excluido).forEach((r) => {
        if (COLECOES_BACKUP.includes(r.colecao)) saida[r.colecao].push(r.dados);
        else (saida.outros[r.colecao] = saida.outros[r.colecao] || []).push(r.dados);
      });
      return saida;
    },

    // Substitui os dados da conta pelos do backup (backups antigos, com números, também servem).
    // Backups sem o cadastro do produtor mantêm o cadastro atual.
    async importar(dados) {
      await exigirConta();
      const prefixo = `bk${novoId().replace(/-/g, '').slice(0, 8)}`;
      const conv = converterIds(dados, prefixo);
      const colecoes = Array.isArray(dados.perfil) ? COLECOES_BACKUP : ['animais', 'lancamentos', 'pesagens'];
      const outros = dados.outros && typeof dados.outros === 'object' ? dados.outros : {};
      Object.keys(outros).forEach((c) => { if (Array.isArray(outros[c])) { conv[c] = outros[c]; colecoes.push(c); } });
      await transacao(['registros', 'fila'], 'readwrite', async (t) => {
        const atuais = (await registrosDaConta(t)).filter((r) => colecoes.includes(r.colecao) && !r.excluido);
        const ficam = new Set();
        for (const c of colecoes) for (const obj of conv[c] || []) {
          const id = await registrar(t, c, obj, { base: 0, semCampos: true, forcar: true });
          ficam.add(chave(c, id));
        }
        for (const r of atuais) if (!ficam.has(chave(r.colecao, r.id))) await marcarExcluido(t, r.colecao, r.id);
      });
      avisar('local');
    },

    /* ---------- Migração dos dados antigos deste aparelho ---------- */
    async legado() {
      const dados = await lerLegado();
      if (!dados) return null;
      const total = dados.animais.length + dados.lancamentos.length + dados.pesagens.length + dados.perfil.length;
      if (!total) return null;
      const enviado = await lerMeta('legadoEnviado');
      return { dados, total, animais: dados.animais.length, lancamentos: dados.lancamentos.length, pesagens: dados.pesagens.length, perfil: dados.perfil.length, enviado: enviado || null };
    },
    // Copia os dados antigos para a conta. Pode ser repetido sem duplicar nada:
    // cada registro antigo ganha sempre a mesma identificação, e o que já existe na conta não é sobrescrito.
    async enviarLegado() {
      await exigirConta();
      const dados = await lerLegado();
      if (!dados) return 0;
      const conv = converterIds(dados, `legado-${await dispositivo()}`);
      let n = 0;
      await transacao(['registros', 'fila'], 'readwrite', async (t) => {
        const reg = t.objectStore('registros');
        for (const c of COLECOES_BACKUP) for (const obj of conv[c]) {
          const existe = await pedir(reg.get([conta, c, String(obj.id)]));
          if (existe) continue;
          await registrar(t, c, obj, { base: 0, soCriar: true, semCampos: true });
          n++;
        }
      });
      await gravarMeta('legadoEnviado', { conta, em: new Date().toISOString(), registros: n });
      avisar('local');
      return n;
    },

    /* ---------- Usado pela sincronização ---------- */
    async pendentes(limite = 100) {
      if (!conta) return [];
      const fila = await transacao('fila', 'readonly', (t) => filaDaConta(t));
      return fila.filter((o) => !o.rejeitada).sort((a, b) => a.seq - b.seq).slice(0, limite);
    },
    async contarPendentes() {
      if (!conta) return 0;
      const fila = await transacao('fila', 'readonly', (t) => filaDaConta(t));
      return fila.filter((o) => !o.rejeitada).length;
    },
    async rejeitar(ops) {
      await transacao('fila', 'readwrite', (t) => { ops.forEach((o) => t.objectStore('fila').put({ ...o, rejeitada: true })); });
    },
    // Resposta do servidor para as alterações enviadas: tira da fila e grava a versão oficial.
    async confirmarEnvio(ops, resultados) {
      const porOp = new Map(resultados.map((r) => [r.op, r]));
      let removidosEmOutro = 0;
      await transacao(['registros', 'fila'], 'readwrite', async (t) => {
        const fila = t.objectStore('fila');
        ops.forEach((o) => { if (porOp.has(o.op)) fila.delete(o.seq); });
        const restantes = new Set((await filaDaConta(t)).filter((o) => !o.rejeitada).map((o) => chave(o.colecao, o.id)));
        const reg = t.objectStore('registros');
        for (const r of resultados) {
          if (r.status === 'excluido') removidosEmOutro++;
          if (restantes.has(chave(r.colecao, r.id))) continue; // ainda há alteração deste registro na fila
          if (r.excluido) {
            const atual = await pedir(reg.get([conta, r.colecao, r.id]));
            if (atual) reg.put({ ...atual, versao: r.versao, excluido: true });
          } else if (r.dados) {
            reg.put({ conta, colecao: r.colecao, id: r.id, dados: r.dados, versao: r.versao, excluido: false });
          }
        }
      });
      return { removidosEmOutro };
    },
    // Registros que vieram da nuvem (feitos em outros aparelhos).
    async aplicarRemotos(lista, cursor) {
      let mudou = false;
      await transacao(['registros', 'fila', 'meta'], 'readwrite', async (t) => {
        const pend = new Set((await filaDaConta(t)).filter((o) => !o.rejeitada).map((o) => chave(o.colecao, o.id)));
        const reg = t.objectStore('registros');
        for (const r of lista) {
          if (pend.has(chave(r.colecao, r.id))) continue; // a alteração deste aparelho ainda vai ser enviada
          const atual = await pedir(reg.get([conta, r.colecao, r.id]));
          if (atual && atual.versao >= r.versao && atual.excluido === r.excluido) continue;
          if (r.excluido) {
            if (atual && !atual.excluido) mudou = true;
            reg.put({ conta, colecao: r.colecao, id: r.id, dados: atual ? atual.dados : {}, versao: r.versao, excluido: true });
          } else {
            if (!atual || atual.excluido || JSON.stringify(atual.dados) !== JSON.stringify(r.dados)) mudou = true;
            reg.put({ conta, colecao: r.colecao, id: r.id, dados: r.dados, versao: r.versao, excluido: false });
          }
        }
        t.objectStore('meta').put({ chave: `cursor:${conta}`, valor: cursor });
      });
      if (mudou) avisar('remoto');
      return mudou;
    },
    cursor: async () => (conta ? (await lerMeta(`cursor:${conta}`)) || 0 : 0),

    // Ao sair da conta: tira deste aparelho a cópia dos dados (eles continuam na nuvem).
    // Alterações que ainda não foram enviadas ficam guardadas e seguem quando a pessoa entrar de novo.
    async esquecerCopia() {
      if (!conta) return;
      const c = conta;
      await transacao(['registros', 'meta'], 'readwrite', async (t) => {
        const reg = t.objectStore('registros');
        const lista = await pedir(reg.index('porConta').getAllKeys(c));
        lista.forEach((k) => reg.delete(k));
        t.objectStore('meta').delete(`cursor:${c}`);
        t.objectStore('meta').put({ chave: 'contaAtual', valor: null });
      });
      conta = null;
    },
  };
})();
