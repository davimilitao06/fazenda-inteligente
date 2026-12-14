/* ==========================================================
   Avisos por notificação (push), enviados pelo servidor
   Usado pelo servidor do app (/api/push/...) e pelo envio diário
   automático (netlify/functions/avisos-diarios.mts).

   As contas do calendário repetem as de public/calendario.js
   (que roda no aparelho). Se mudar uma, mude a outra também.
   ========================================================== */
import { sql } from "drizzle-orm";
import { enviarNotificacao, gerarChavesVapid } from "./webpush.ts";
import { db } from "../db/index.ts";

/* ---------- Ajustes ---------- */
export const HORA_AVISO = 7;           // o aviso do dia sai a partir das 7h no horário do aparelho
export const FUSO_PADRAO = "America/Sao_Paulo";
const VALIDADE_PUSH = 12 * 3600;       // um aviso não entregue em 12 h é descartado
const MAX_FALHAS = 10;                 // aparelho que falha 10 vezes seguidas sai da lista

/* ---------- Calendário (mesmas regras de public/calendario.js) ---------- */
const GESTACAO_DIAS = 283;
const SECAGEM_ANTES_DIAS = 60;
const CATS_VACA = ["lactacao", "seca", "prenha"];
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

type Animal = Record<string, unknown> & { id?: string; nome?: string; categoria?: string };
type Evento = { tipo: "parto" | "secagem" | "desmame"; data: string; dias: number; animal: Animal };

const pad = (n: number) => String(n).padStart(2, "0");
const ehData = (s: unknown): s is string => typeof s === "string" && RE_DATA.test(s);
function addDias(iso: string, n: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d + n));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}
function diasEntre(de: string, ate: string): number {
  const ms = (s: string) => { const [a, m, d] = s.split("-").map(Number); return Date.UTC(a, m - 1, d); };
  return Math.round((ms(ate) - ms(de)) / 86400000);
}
const ehVaca = (a: Animal) => CATS_VACA.includes(String(a.categoria));
const ehBezerro = (a: Animal) => a.categoria === "bezerra" || a.categoria === "bezerro";

function partoDe(a: Animal): string {
  if (!ehVaca(a)) return "";
  if (ehData(a.repData)) return addDias(a.repData, GESTACAO_DIAS);
  return ehData(a.previsaoParto) ? a.previsaoParto : "";
}
function secagemDe(a: Animal): string {
  if (a.categoria !== "lactacao" && a.categoria !== "prenha") return "";
  const p = partoDe(a);
  return p ? addDias(p, -SECAGEM_ANTES_DIAS) : "";
}
function desmameDe(a: Animal): string {
  if (!ehBezerro(a) || a.desmamado || !ehData(a.nascimento)) return "";
  const n = Number(a.desmameDias);
  return Number.isInteger(n) && n > 0 ? addDias(a.nascimento, n) : "";
}

const ORDEM_TIPO = { secagem: 0, parto: 1, desmame: 2 };
export function eventosDoRebanho(animais: Animal[], hoje: string): Evento[] {
  const ev: Evento[] = [];
  animais.filter((a) => (a.status || "ativo") === "ativo").forEach((a) => {
    const parto = partoDe(a), secagem = secagemDe(a), desmame = desmameDe(a);
    if (parto) ev.push({ tipo: "parto", data: parto, dias: diasEntre(hoje, parto), animal: a });
    if (secagem) ev.push({ tipo: "secagem", data: secagem, dias: diasEntre(hoje, secagem), animal: a });
    if (desmame) ev.push({ tipo: "desmame", data: desmame, dias: diasEntre(hoje, desmame), animal: a });
  });
  return ev.sort((x, y) =>
    x.data.localeCompare(y.data) || ORDEM_TIPO[x.tipo] - ORDEM_TIPO[y.tipo] ||
    String(x.animal.nome || "").localeCompare(String(y.animal.nome || ""), "pt-BR"));
}

function tituloEvento(e: Evento): string {
  const nome = String(e.animal.nome || "animal sem nome");
  if (e.tipo === "parto") return `Parto de ${nome}`;
  if (e.tipo === "secagem") return `Secar ${nome}`;
  return `Desmamar ${nome}`;
}
function prazoTexto(dias: number): string {
  if (dias < 0) return `atrasado ${-dias} ${-dias === 1 ? "dia" : "dias"}`;
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  return `em ${dias} dias`;
}

export type Carga = { titulo: string; corpo: string; tag: string; url: string };

// Mesmo texto da notificação feita no aparelho: o que vence hoje, amanhã ou está atrasado.
export function resumoDoDia(animais: Animal[], hoje: string): Carga | null {
  const lista = eventosDoRebanho(animais, hoje).filter((e) => e.dias <= 1);
  if (!lista.length) return null;
  const linhas = lista.slice(0, 4).map((e) => {
    const p = prazoTexto(e.dias);
    return `${p.charAt(0).toUpperCase() + p.slice(1)}: ${tituloEvento(e)}`;
  });
  if (lista.length > 4) linhas.push(`e mais ${lista.length - 4}`);
  return {
    titulo: lista.length === 1 ? "Fazenda Inteligente: 1 aviso" : `Fazenda Inteligente: ${lista.length} avisos`,
    corpo: linhas.join("\n"),
    tag: `avisos-${hoje}`,
    url: "./index.html#/calendario",
  };
}

/* ---------- Horário do aparelho ---------- */
export function fusoValido(fuso: unknown): fuso is string {
  if (typeof fuso !== "string" || !fuso || fuso.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: fuso }); return true; } catch { return false; }
}

// Dia (AAAA-MM-DD) e hora (0 a 23) de agora no fuso horário do aparelho.
export function agoraNoFuso(fuso: string, quando = new Date()): { dia: string; hora: number } {
  const tz = fusoValido(fuso) ? fuso : FUSO_PADRAO;
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(quando);
  const p = (t: string) => partes.find((x) => x.type === t)?.value || "00";
  return { dia: `${p("year")}-${p("month")}-${p("day")}`, hora: Number(p("hour")) % 24 };
}

/* ---------- Banco ---------- */
export function linhas<T = Record<string, unknown>>(r: unknown): T[] {
  if (Array.isArray(r)) return r as T[];
  const x = r as { rows?: T[] };
  return Array.isArray(x?.rows) ? x.rows : [];
}

// Animais da conta. A tabela de registros só deixa ler as linhas da conta informada (Row Level Security).
export async function animaisDaConta(uid: string): Promise<Animal[]> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${uid}, true)`);
    const r = linhas<{ dados: Animal }>(await tx.execute(sql`
      select dados from registros
       where user_id = ${uid} and colecao = 'animais' and not excluido`));
    return r.map((x) => x.dados).filter((a) => a && typeof a === "object");
  });
}

/* ---------- Chaves que assinam os avisos (VAPID) ---------- */
type Chaves = { publicKey: string; privateKey: string };
let chavesGuardadas: Chaves | null = null;

// Criadas sozinhas no primeiro uso e guardadas no banco. Sempre as mesmas para todos os servidores.
export async function chavesVapid(): Promise<Chaves> {
  if (chavesGuardadas) return chavesGuardadas;
  const ler = async () => linhas<{ valor: Chaves }>(
    await db.execute(sql`select valor from config_servidor where nome = 'vapid'`))[0]?.valor;
  let k = await ler();
  if (!k) {
    const novas = gerarChavesVapid();
    await db.execute(sql`
      insert into config_servidor (nome, valor) values ('vapid', ${JSON.stringify(novas)}::jsonb)
      on conflict (nome) do nothing`);
    k = await ler(); // se outro servidor criou ao mesmo tempo, vale a que ficou gravada
  }
  if (!k || !k.publicKey || !k.privateKey) throw new Error("Chaves dos avisos indisponíveis.");
  chavesGuardadas = { publicKey: k.publicKey, privateKey: k.privateKey };
  return chavesGuardadas;
}

/* ---------- Envio ---------- */
export type Aparelho = { endpoint: string; p256dh: string; auth: string };
export type Resultado = "ok" | "expirado" | "erro";

function remetente(): string {
  const url = process.env.URL || "";
  return /^https:\/\//.test(url) ? url : "https://fazenda-inteligente.netlify.app";
}

export async function enviarPush(ap: Aparelho, carga: Carga): Promise<Resultado> {
  const k = await chavesVapid();
  try {
    await enviarNotificacao(
      { endpoint: ap.endpoint, keys: { p256dh: ap.p256dh, auth: ap.auth } },
      JSON.stringify(carga),
      {
        vapidDetails: { subject: remetente(), publicKey: k.publicKey, privateKey: k.privateKey },
        TTL: VALIDADE_PUSH,
        urgency: "high",
        topic: "avisos-do-dia",   // um aviso novo substitui o antigo que ainda não foi entregue
        timeout: 10_000,
      },
    );
    await db.execute(sql`update avisos_push set falhas = 0 where endpoint = ${ap.endpoint} and falhas <> 0`);
    return "ok";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    // O aparelho cancelou os avisos, desinstalou o app ou limpou o navegador: sai da lista.
    if (status === 404 || status === 410) {
      await db.execute(sql`delete from avisos_push where endpoint = ${ap.endpoint}`);
      return "expirado";
    }
    console.warn("Falha ao enviar aviso", status || (e as Error).message);
    await db.execute(sql`
      delete from avisos_push where endpoint = ${ap.endpoint} and falhas + 1 >= ${MAX_FALHAS}`);
    await db.execute(sql`update avisos_push set falhas = falhas + 1 where endpoint = ${ap.endpoint}`);
    return "erro";
  }
}

/* ---------- Envio diário (todas as contas) ---------- */
type Linha = Aparelho & { user_id: string; fuso: string; ultimo_dia: string | null };

// Para cada aparelho em que já passou da hora do aviso e o aviso de hoje ainda não saiu:
// confere o calendário da conta e manda a notificação (só quando há algo para hoje, amanhã ou atrasado).
// Para antes do tempo limite; o que faltar sai na próxima rodada.
export async function rodadaDiaria(tempoMaxMs = 22_000): Promise<{ contas: number; enviados: number; pendentes: number }> {
  const inicio = Date.now();
  const agora = new Date();
  const todos = linhas<Linha>(await db.execute(sql`
    select endpoint, user_id, p256dh, auth, fuso, ultimo_dia from avisos_push order by user_id`));
  const porConta = new Map<string, Array<Linha & { dia: string }>>();
  for (const l of todos) {
    const { dia, hora } = agoraNoFuso(l.fuso, agora);
    if (hora < HORA_AVISO || l.ultimo_dia === dia) continue;
    if (!porConta.has(l.user_id)) porConta.set(l.user_id, []);
    porConta.get(l.user_id)!.push({ ...l, dia });
  }

  const fila = [...porConta.entries()];
  let enviados = 0, contas = 0;
  const trabalhador = async () => {
    for (;;) {
      if (Date.now() - inicio > tempoMaxMs) return;
      const item = fila.shift();
      if (!item) return;
      const [uid, aparelhos] = item;
      contas++;
      try {
        const animais = await animaisDaConta(uid);
        await Promise.all(aparelhos.map(async (ap) => {
          // Marca o dia antes de enviar: duas rodadas ao mesmo tempo nunca mandam o mesmo aviso duas vezes.
          const marcado = linhas(await db.execute(sql`
            update avisos_push set ultimo_dia = ${ap.dia}, atualizado_em = now()
             where endpoint = ${ap.endpoint} and user_id = ${uid} and ultimo_dia is distinct from ${ap.dia}
            returning endpoint`));
          if (!marcado.length) return;
          const carga = resumoDoDia(animais, ap.dia);
          if (carga && (await enviarPush(ap, carga)) === "ok") enviados++;
        }));
      } catch (e) {
        console.error("Erro nos avisos de uma conta", e);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, trabalhador));
  return { contas, enviados, pendentes: fila.length };
}
