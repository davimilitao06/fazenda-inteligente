/* ==========================================================
   Servidor do Fazenda Inteligente
   - GET  /api/sync?desde=N  : devolve tudo o que mudou na conta depois do contador N
   - POST /api/sync          : recebe as alterações feitas no aparelho (criar, editar, excluir)
   - GET  /api/eventos       : canal em tempo real (Server-Sent Events) que avisa quando algo muda
   - GET  /api/conta         : confere a sessão e devolve a identificação da conta
   - GET  /api/push/chave    : chave pública para o aparelho se inscrever nos avisos (notificações)
   - POST /api/push/assinar  : liga os avisos neste aparelho
   - POST /api/push/cancelar : desliga os avisos neste aparelho (ao sair da conta)
   - POST /api/push/teste    : manda agora uma notificação para os aparelhos da conta
   - POST /api/push/trocar   : o navegador renovou a inscrição do aparelho (sem login, pelo endereço antigo)

   Toda requisição precisa do token da conta (Netlify Identity) no cabeçalho Authorization.
   O token é conferido no próprio serviço de Identity: nunca confiamos no conteúdo dele sem checar.
   ========================================================== */
import type { Config, Context } from "@netlify/server";
import { sql } from "drizzle-orm";
import { db } from "../../db/index.ts";
import {
  FUSO_PADRAO, HORA_AVISO, agoraNoFuso, animaisDaConta, chavesVapid, enviarPush, fusoValido, resumoDoDia,
} from "../../lib/avisos.ts";

/* ---------- Limites ---------- */
const MAX_MUDANCAS = 200;               // alterações por envio
const MAX_CORPO = 4 * 1024 * 1024;      // 4 MB por envio
const MAX_REGISTRO = 256 * 1024;        // 256 KB por registro
const LIMITE_LEITURA = 1000;            // registros por resposta de leitura
const MAX_CANAIS = 20;                  // canais em tempo real abertos por instância
const DURACAO_CANAL = 10 * 60 * 1000;   // o aparelho reconecta a cada 10 min (com token novo)
const CHECAGEM_CANAL = 15 * 1000;       // confere no banco mudanças vindas de outras instâncias
const RE_COLECAO = /^[a-z][a-z0-9_-]{0,39}$/;
const RE_ID = /^[A-Za-z0-9_.:-]{1,100}$/;

/* ---------- Respostas ---------- */
const SEM_CACHE = { "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
const json = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), { status, headers: SEM_CACHE });
const falha = (status: number, erro: string) => json({ erro }, status);

class ErroHttp extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

/* ---------- Autenticação ---------- */
type Conta = { id: string; email: string };
const cacheTokens = new Map<string, { conta: Conta; expira: number }>();

function enderecoIdentity(req: Request, _context: Context): string {
  // Só em desenvolvimento local (netlify dev) dá para apontar para outro serviço de Identity.
  if (process.env.NETLIFY_DEV === "true" && process.env.IDENTITY_URL_LOCAL) return process.env.IDENTITY_URL_LOCAL;
  const base = process.env.URL || new URL(req.url).origin;
  return new URL("/.netlify/identity", base).href;
}

function expiracaoDoToken(token: string): number {
  try {
    const carga = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return typeof carga.exp === "number" ? carga.exp * 1000 : 0;
  } catch { return 0; }
}

async function contaDaRequisicao(req: Request, context: Context): Promise<Conta> {
  const cab = req.headers.get("authorization") || "";
  const token = cab.startsWith("Bearer ") ? cab.slice(7).trim() : "";
  if (!token || token.length > 8192) throw new ErroHttp(401, "Faça login para continuar.");

  const agora = Date.now();
  const guardado = cacheTokens.get(token);
  if (guardado && guardado.expira > agora) return guardado.conta;

  let res: Response;
  try {
    res = await fetch(`${enderecoIdentity(req, context)}/user`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ErroHttp(503, "Não foi possível conferir o login agora. Tente de novo em instantes.");
  }
  if (res.status === 401 || res.status === 403 || res.status === 404) throw new ErroHttp(401, "Sua sessão expirou. Entre de novo.");
  if (!res.ok) throw new ErroHttp(503, "O serviço de login está indisponível. Tente de novo em instantes.");
  const u = await res.json() as { id?: string; email?: string };
  if (!u || typeof u.id !== "string" || !u.id) throw new ErroHttp(401, "Sessão inválida. Entre de novo.");

  const conta = { id: u.id, email: String(u.email || "") };
  // Guarda por até 60 s (e nunca além da validade do token) para não consultar o Identity a cada pedido.
  const exp = expiracaoDoToken(token);
  const ate = Math.min(agora + 60_000, exp || agora + 60_000);
  if (ate > agora) {
    if (cacheTokens.size > 2000) cacheTokens.clear();
    cacheTokens.set(token, { conta, expira: ate });
  }
  return conta;
}

/* ---------- Banco: tudo roda dentro de uma transação ligada à conta (Row Level Security) ---------- */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function naConta<T>(uid: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${uid}, true)`);
    return fn(tx);
  });
}

function linhas<T = Record<string, unknown>>(r: unknown): T[] {
  if (Array.isArray(r)) return r as T[];
  const x = r as { rows?: T[] };
  return Array.isArray(x?.rows) ? x.rows : [];
}

/* ---------- Avisos entre canais abertos nesta instância ---------- */
const ouvintes = new Map<string, Set<() => void>>();
function avisar(uid: string) {
  ouvintes.get(uid)?.forEach((fn) => { try { fn(); } catch { /* ignora */ } });
}

/* ---------- GET /api/sync ---------- */
async function lerMudancas(req: Request, conta: Conta) {
  const url = new URL(req.url);
  const desde = Math.max(0, Math.floor(Number(url.searchParams.get("desde")) || 0));
  const lim = LIMITE_LEITURA;
  const rows = await naConta(conta.id, async (tx) => linhas<{
    colecao: string; id: string; dados: Record<string, unknown>; versao: number; excluido: boolean; seq: string | number;
  }>(await tx.execute(sql`
    select colecao, id, dados, versao, excluido, seq
      from registros
     where user_id = ${conta.id} and seq > ${desde}
     order by seq
     limit ${lim + 1}`)));
  const mais = rows.length > lim;
  const lista = rows.slice(0, lim).map((r) => ({
    colecao: r.colecao, id: r.id, dados: r.dados, versao: Number(r.versao), excluido: !!r.excluido,
  }));
  const cursor = lista.length ? Number(rows[lista.length - 1].seq) : desde;
  return json({ registros: lista, cursor, mais });
}

/* ---------- POST /api/sync ---------- */
type Mudanca = {
  op: string; colecao: string; id: string; base: number;
  excluir?: boolean; soCriar?: boolean; dados?: Record<string, unknown>; campos?: string[];
};
type Estado = { dados: Record<string, unknown>; versao: number; excluido: boolean; ultimaOp: string | null; existe: boolean };

function validar(m: unknown): Mudanca {
  const x = m as Mudanca;
  if (!x || typeof x !== "object") throw new ErroHttp(400, "Alteração inválida.");
  if (typeof x.op !== "string" || !x.op || x.op.length > 100) throw new ErroHttp(400, "Alteração sem identificação.");
  if (typeof x.colecao !== "string" || !RE_COLECAO.test(x.colecao)) throw new ErroHttp(400, "Tipo de registro inválido.");
  if (typeof x.id !== "string" || !RE_ID.test(x.id)) throw new ErroHttp(400, "Identificação de registro inválida.");
  const base = Number(x.base);
  if (!Number.isInteger(base) || base < 0) throw new ErroHttp(400, "Versão inválida.");
  if (!x.excluir) {
    if (!x.dados || typeof x.dados !== "object" || Array.isArray(x.dados)) throw new ErroHttp(400, "Registro sem dados.");
    if (JSON.stringify(x.dados).length > MAX_REGISTRO) throw new ErroHttp(413, "Registro grande demais.");
  }
  const campos = Array.isArray(x.campos) ? x.campos.filter((c) => typeof c === "string").slice(0, 200) : undefined;
  return { op: x.op, colecao: x.colecao, id: x.id, base, excluir: !!x.excluir, soCriar: !!x.soCriar, dados: x.dados, campos };
}

// Decide o resultado de uma alteração diante do que já está no banco.
function aplicar(atual: Estado | undefined, m: Mudanca): { novo: Estado | null; status: string } {
  if (atual && atual.ultimaOp === m.op) return { novo: null, status: "repetida" }; // reenvio: já gravada

  if (m.excluir) {
    if (!atual || !atual.existe) return { novo: null, status: "ok" };            // nunca chegou ao banco
    if (atual.excluido) return { novo: null, status: "ok" };
    return { novo: { ...atual, excluido: true, versao: atual.versao + 1, ultimaOp: m.op }, status: "ok" };
  }

  const dados = { ...(m.dados as Record<string, unknown>), id: m.id };
  // Cópia de dados antigos do aparelho: só cria; nunca sobrescreve nem traz de volta o que foi excluído.
  if (m.soCriar && atual && atual.existe) return { novo: null, status: "existente" };
  if (!atual || !atual.existe) {
    return { novo: { dados, versao: 1, excluido: false, ultimaOp: m.op, existe: true }, status: "ok" };
  }
  if (atual.excluido) {
    // Excluído em outro aparelho enquanto era editado aqui: a exclusão vale.
    // Se o aparelho já sabia da exclusão (ou é uma restauração de backup), o registro volta.
    if (m.base >= atual.versao || m.base === 0) {
      return { novo: { dados, versao: atual.versao + 1, excluido: false, ultimaOp: m.op, existe: true }, status: "ok" };
    }
    return { novo: null, status: "excluido" };
  }
  if (m.base === atual.versao || !m.campos) {
    return { novo: { dados, versao: atual.versao + 1, excluido: false, ultimaOp: m.op, existe: true }, status: "ok" };
  }
  // Edição simultânea em dois aparelhos: junta campo a campo.
  // Campos diferentes: as duas alterações ficam. Mesmo campo: vale a que chegou por último.
  const mesclado: Record<string, unknown> = { ...atual.dados };
  for (const c of m.campos) {
    if (c === "id") continue;
    if (Object.prototype.hasOwnProperty.call(dados, c)) (mesclado as Record<string, unknown>)[c] = (dados as Record<string, unknown>)[c];
    else delete mesclado[c];
  }
  mesclado.id = m.id;
  return { novo: { dados: mesclado, versao: atual.versao + 1, excluido: false, ultimaOp: m.op, existe: true }, status: "mesclado" };
}

async function gravarMudancas(req: Request, conta: Conta) {
  const tam = Number(req.headers.get("content-length") || 0);
  if (tam > MAX_CORPO) throw new ErroHttp(413, "Envio grande demais.");
  const texto = await req.text();
  if (texto.length > MAX_CORPO) throw new ErroHttp(413, "Envio grande demais.");
  let corpo: { mudancas?: unknown[] };
  try { corpo = JSON.parse(texto); } catch { throw new ErroHttp(400, "Conteúdo inválido."); }
  if (!corpo || !Array.isArray(corpo.mudancas)) throw new ErroHttp(400, "Nenhuma alteração enviada.");
  if (corpo.mudancas.length > MAX_MUDANCAS) throw new ErroHttp(413, `Envie no máximo ${MAX_MUDANCAS} alterações por vez.`);
  const mudancas = corpo.mudancas.map(validar);
  if (!mudancas.length) return json({ resultados: [] });

  const chave = (c: string, id: string) => `${c}\u0000${id}`;
  const resultados = await naConta(conta.id, async (tx) => {
    // Uma gravação por conta de cada vez: mantém o contador "seq" na ordem certa para a leitura.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${conta.id}))`);

    const chaves = [...new Set(mudancas.map((m) => chave(m.colecao, m.id)))];
    const existentes = linhas<{ colecao: string; id: string; dados: Record<string, unknown>; versao: number; excluido: boolean; ultima_op: string | null }>(
      await tx.execute(sql`
        select colecao, id, dados, versao, excluido, ultima_op
          from registros
         where user_id = ${conta.id}
           and (colecao, id) in (${sql.join(chaves.map((k) => { const [c, id] = k.split("\u0000"); return sql`(${c}, ${id})`; }), sql`, `)})
         for update`),
    );
    const estado = new Map<string, Estado>();
    existentes.forEach((r) => estado.set(chave(r.colecao, r.id), {
      dados: r.dados || {}, versao: Number(r.versao), excluido: !!r.excluido, ultimaOp: r.ultima_op, existe: true,
    }));

    const mudados = new Set<string>();
    const saida: Array<{ op: string; colecao: string; id: string; status: string; versao: number; excluido: boolean; dados: Record<string, unknown> | null }> = [];
    for (const m of mudancas) {
      const k = chave(m.colecao, m.id);
      const { novo, status } = aplicar(estado.get(k), m);
      if (novo) { estado.set(k, novo); mudados.add(k); }
      const final = estado.get(k);
      saida.push({
        op: m.op, colecao: m.colecao, id: m.id, status,
        versao: final ? final.versao : 0,
        excluido: final ? final.excluido : true,
        dados: final && !final.excluido ? final.dados : null,
      });
    }

    if (mudados.size) {
      const valores = [...mudados].map((k) => {
        const [colecao, id] = k.split("\u0000");
        const e = estado.get(k) as Estado;
        return sql`(${conta.id}, ${colecao}, ${id}, ${JSON.stringify(e.dados)}::jsonb, ${e.versao}, ${e.excluido}, ${e.ultimaOp})`;
      });
      await tx.execute(sql`
        insert into registros (user_id, colecao, id, dados, versao, excluido, ultima_op)
        values ${sql.join(valores, sql`, `)}
        on conflict (user_id, colecao, id) do update set
          dados = excluded.dados,
          versao = excluded.versao,
          excluido = excluded.excluido,
          ultima_op = excluded.ultima_op,
          seq = nextval(pg_get_serial_sequence('registros', 'seq')),
          atualizado_em = now()`);
    }
    return { saida, gravou: mudados.size > 0 };
  });

  if (resultados.gravou) avisar(conta.id);
  return json({ resultados: resultados.saida });
}

/* ---------- GET /api/eventos (tempo real) ---------- */
let canaisAbertos = 0;

async function ultimoSeq(uid: string): Promise<number> {
  const r = await naConta(uid, async (tx) => linhas<{ s: string | number | null }>(
    await tx.execute(sql`select max(seq) as s from registros where user_id = ${uid}`)));
  return Number(r[0]?.s || 0);
}

async function canalEventos(req: Request, conta: Conta) {
  if (canaisAbertos >= MAX_CANAIS) {
    // Muitos aparelhos conectados: o app passa a conferir de tempos em tempos.
    return new Response(JSON.stringify({ erro: "Canal cheio", alternativa: "consulta" }), {
      status: 503, headers: { ...SEM_CACHE, "retry-after": "60" },
    });
  }
  canaisAbertos++;
  const enc = new TextEncoder();
  let fechar = () => {};
  let fechado = false;

  const corpo = new ReadableStream<Uint8Array>({
    async start(c) {
      let visto = 0;
      try { visto = await ultimoSeq(conta.id); } catch { /* confere depois */ }
      const enviar = (txt: string) => { if (!fechado) { try { c.enqueue(enc.encode(txt)); } catch { fechar(); } } };
      const mudou = () => enviar(`event: mudou\ndata: {}\n\n`);
      const ouvinte = () => mudou();
      if (!ouvintes.has(conta.id)) ouvintes.set(conta.id, new Set());
      ouvintes.get(conta.id)!.add(ouvinte);

      const checagem = setInterval(async () => {
        enviar(`: ping\n\n`);
        try {
          const s = await ultimoSeq(conta.id);
          if (s > visto) { visto = s; mudou(); }
        } catch { /* tenta de novo no próximo ciclo */ }
      }, CHECAGEM_CANAL);
      const limite = setTimeout(() => fechar(), DURACAO_CANAL);

      fechar = () => {
        if (fechado) return;
        fechado = true;
        canaisAbertos = Math.max(0, canaisAbertos - 1);
        clearInterval(checagem); clearTimeout(limite);
        const set = ouvintes.get(conta.id);
        if (set) { set.delete(ouvinte); if (!set.size) ouvintes.delete(conta.id); }
        try { c.close(); } catch { /* já fechado */ }
      };
      req.signal?.addEventListener("abort", () => fechar());
      enviar(`retry: 3000\nevent: pronto\ndata: {}\n\n`);
    },
    cancel() { fechar(); },
  });

  return new Response(corpo, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}

/* ---------- Avisos por notificação (push) ---------- */
const MAX_APARELHOS = 20;   // aparelhos com avisos por conta
// Só os serviços de notificação dos navegadores (Chrome/Android, Firefox, Edge/Windows, Safari/iPhone).
const SERVICOS_PUSH = [".googleapis.com", ".mozilla.com", ".mozaws.net", ".notify.windows.com", ".push.apple.com"];
const RE_CHAVE = /^[A-Za-z0-9_-]+={0,2}$/;

type Assinatura = { endpoint: string; p256dh: string; auth: string };

function lerAssinatura(x: unknown): Assinatura {
  const a = x as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = typeof a?.endpoint === "string" ? a.endpoint : "";
  let url: URL;
  try { url = new URL(endpoint); } catch { throw new ErroHttp(400, "Inscrição de avisos inválida."); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || endpoint.length > 1024 || !SERVICOS_PUSH.some((s) => host.endsWith(s))) {
    throw new ErroHttp(400, "Este navegador usa um serviço de avisos que o app não reconhece.");
  }
  const p256dh = String(a.keys?.p256dh || ""), auth = String(a.keys?.auth || "");
  if (!RE_CHAVE.test(p256dh) || p256dh.length > 200 || !RE_CHAVE.test(auth) || auth.length > 100) {
    throw new ErroHttp(400, "Inscrição de avisos inválida.");
  }
  return { endpoint, p256dh, auth };
}

async function lerJson(req: Request): Promise<Record<string, unknown>> {
  const texto = await req.text();
  if (texto.length > 16 * 1024) throw new ErroHttp(413, "Envio grande demais.");
  try {
    const j = JSON.parse(texto);
    if (j && typeof j === "object") return j;
  } catch { /* abaixo */ }
  throw new ErroHttp(400, "Conteúdo inválido.");
}

async function chavePush() {
  const k = await chavesVapid();
  return json({ chave: k.publicKey, hora: HORA_AVISO });
}

async function assinarPush(req: Request, conta: Conta) {
  const corpo = await lerJson(req);
  const a = lerAssinatura(corpo.assinatura);
  const fuso = fusoValido(corpo.fuso) ? corpo.fuso : FUSO_PADRAO;
  // O mesmo aparelho pode trocar de conta: o endereço passa a ser da conta que entrou agora.
  await db.execute(sql`
    insert into avisos_push (endpoint, user_id, p256dh, auth, fuso)
    values (${a.endpoint}, ${conta.id}, ${a.p256dh}, ${a.auth}, ${fuso})
    on conflict (endpoint) do update set
      ultimo_dia = case when avisos_push.user_id = excluded.user_id then avisos_push.ultimo_dia else null end,
      user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
      fuso = excluded.fuso, falhas = 0, atualizado_em = now()`);
  // Limite de aparelhos por conta: os mais antigos saem.
  await db.execute(sql`
    delete from avisos_push where user_id = ${conta.id} and endpoint in (
      select endpoint from avisos_push where user_id = ${conta.id}
       order by atualizado_em desc offset ${MAX_APARELHOS})`);
  return json({ ok: true, hora: HORA_AVISO });
}

async function cancelarPush(req: Request, conta: Conta) {
  const corpo = await lerJson(req);
  const endpoint = typeof corpo.endpoint === "string" ? corpo.endpoint.slice(0, 1024) : "";
  if (endpoint) await db.execute(sql`delete from avisos_push where endpoint = ${endpoint} and user_id = ${conta.id}`);
  return json({ ok: true });
}

// Manda agora o aviso de hoje (ou uma mensagem de confirmação) para os aparelhos da conta.
async function testarPush(req: Request, conta: Conta) {
  const corpo = await lerJson(req).catch(() => ({} as Record<string, unknown>));
  const so = typeof corpo.endpoint === "string" ? corpo.endpoint : "";
  const lista = linhas<Assinatura & { fuso: string }>(await db.execute(sql`
    select endpoint, p256dh, auth, fuso from avisos_push where user_id = ${conta.id}`));
  const alvo = so ? lista.filter((a) => a.endpoint === so) : lista;
  if (!alvo.length) throw new ErroHttp(404, "Os avisos ainda não estão ligados neste aparelho.");
  const animais = await animaisDaConta(conta.id);
  let enviados = 0;
  await Promise.all(alvo.map(async (ap) => {
    const { dia, hora } = agoraNoFuso(ap.fuso);
    const resumo = resumoDoDia(animais, dia);
    const carga = resumo || {
      titulo: "Fazenda Inteligente: avisos ligados",
      corpo: `Tudo certo! Quando houver parto, secagem ou desmame, a notificação chega aqui por volta das ${HORA_AVISO}h, mesmo com o app fechado.`,
      tag: "avisos-teste",
      url: "./index.html#/calendario",
    };
    if ((await enviarPush(ap, carga)) === "ok") {
      enviados++;
      // O aviso de hoje já chegou: o envio automático não repete no mesmo dia.
      if (resumo && hora >= HORA_AVISO) {
        await db.execute(sql`update avisos_push set ultimo_dia = ${dia} where endpoint = ${ap.endpoint} and user_id = ${conta.id}`);
      }
    }
  }));
  if (!enviados) throw new ErroHttp(502, "O serviço de notificações do navegador não aceitou o aviso. Tente de novo em instantes.");
  return json({ ok: true, enviados });
}

// O navegador trocou a inscrição sozinho. Quem conhece o endereço antigo (só o próprio aparelho) pode trocá-lo.
async function trocarPush(req: Request) {
  const corpo = await lerJson(req);
  const antigo = typeof corpo.antigo === "string" ? corpo.antigo.slice(0, 1024) : "";
  const a = lerAssinatura(corpo.assinatura);
  if (!antigo) throw new ErroHttp(400, "Inscrição antiga não informada.");
  await db.execute(sql`
    update avisos_push set endpoint = ${a.endpoint}, p256dh = ${a.p256dh}, auth = ${a.auth}, falhas = 0, atualizado_em = now()
     where endpoint = ${antigo}
       and not exists (select 1 from avisos_push where endpoint = ${a.endpoint})`);
  return json({ ok: true });
}

/* ---------- Roteamento ---------- */
export default async (req: Request, context: Context) => {
  const { pathname } = new URL(req.url);
  try {
    if (pathname === "/api/saude") return json({ ok: true });
    const limpo = pathname.replace(/\/+$/, "");
    // Sem login: a chave pública é pública, e a troca só funciona para quem conhece o endereço antigo.
    if (req.method === "GET" && limpo === "/api/push/chave") return await chavePush();
    if (req.method === "POST" && limpo === "/api/push/trocar") return await trocarPush(req);
    const rota = `${req.method} ${pathname.replace(/\/+$/, "")}`;
    const rotas: Record<string, (r: Request, c: Conta) => Promise<Response>> = {
      "GET /api/sync": lerMudancas,
      "POST /api/sync": gravarMudancas,
      "GET /api/eventos": canalEventos,
      "GET /api/conta": async (_r, c) => json({ id: c.id, email: c.email }),
      "POST /api/push/assinar": assinarPush,
      "POST /api/push/cancelar": cancelarPush,
      "POST /api/push/teste": testarPush,
    };
    const fn = rotas[rota];
    if (!fn) return falha(404, "Endereço não encontrado.");
    const conta = await contaDaRequisicao(req, context);
    return await fn(req, conta);
  } catch (e) {
    if (e instanceof ErroHttp) return falha(e.status, e.message);
    console.error("Erro no servidor:", e);
    return falha(500, "Erro no servidor. Tente de novo em instantes.");
  }
};

export const config: Config = { path: ["/api/*"] };
