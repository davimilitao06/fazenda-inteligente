/* ==========================================================
   Envio de notificações push pelo padrão da web (sem biblioteca externa)
   - RFC 8291: o conteúdo vai cifrado (aes128gcm), só o aparelho consegue ler.
   - RFC 8292 (VAPID): o servidor assina cada envio com a sua chave.
   Funciona com Chrome/Android, Firefox, Edge e Safari (iPhone com o app instalado).
   ========================================================== */
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";

export type ChavesVapid = { publicKey: string; privateKey: string };
export type Inscricao = { endpoint: string; keys: { p256dh: string; auth: string } };
export type OpcoesEnvio = {
  vapidDetails: ChavesVapid & { subject: string };
  TTL?: number;
  urgency?: "very-low" | "low" | "normal" | "high";
  topic?: string;
  timeout?: number;
};

export class ErroPush extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) { super(message); this.statusCode = statusCode; }
}

const b64u = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64url");
const deB64u = (s: string) => Buffer.from(s.replace(/=+$/, ""), "base64url");

// Par de chaves P-256: a pública (65 bytes) vai para o aparelho; a privada fica só no servidor.
export function gerarChavesVapid(): ChavesVapid {
  const e = createECDH("prime256v1");
  e.generateKeys();
  return { publicKey: b64u(e.getPublicKey()), privateKey: b64u(e.getPrivateKey()) };
}

function cabecalhoVapid(endpoint: string, v: OpcoesEnvio["vapidDetails"]): string {
  const pub = deB64u(v.publicKey);
  const chave = createPrivateKey({
    key: { kty: "EC", crv: "P-256", d: v.privateKey.replace(/=+$/, ""), x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) },
    format: "jwk",
  });
  const cab = b64u(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const carga = b64u(Buffer.from(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: v.subject,
  })));
  const assinatura = sign("sha256", Buffer.from(`${cab}.${carga}`), { key: chave, dsaEncoding: "ieee-p1363" });
  return `vapid t=${cab}.${carga}.${b64u(assinatura)}, k=${v.publicKey.replace(/=+$/, "")}`;
}

// Cifra o conteúdo para o aparelho (um único bloco aes128gcm).
export function cifrar(texto: string, p256dh: string, auth: string): Buffer {
  const uaPub = deB64u(p256dh);
  const segredo = deB64u(auth);
  if (uaPub.length !== 65 || segredo.length < 16) throw new ErroPush(400, "Chaves do aparelho inválidas.");
  const ef = createECDH("prime256v1");
  ef.generateKeys();
  const asPub = ef.getPublicKey();
  const compartilhado = ef.computeSecret(uaPub);
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]);
  const ikm = Buffer.from(hkdfSync("sha256", compartilhado, segredo, info, 32));
  const sal = randomBytes(16);
  const cek = Buffer.from(hkdfSync("sha256", ikm, sal, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, sal, Buffer.from("Content-Encoding: nonce\0"), 12));
  const c = createCipheriv("aes-128-gcm", cek, nonce);
  const cifrado = Buffer.concat([c.update(Buffer.concat([Buffer.from(texto, "utf8"), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([sal, rs, Buffer.from([asPub.length]), asPub, cifrado]);
}

export async function enviarNotificacao(insc: Inscricao, texto: string, op: OpcoesEnvio): Promise<number> {
  const corpo = cifrar(texto, insc.keys.p256dh, insc.keys.auth);
  const cab: Record<string, string> = {
    authorization: cabecalhoVapid(insc.endpoint, op.vapidDetails),
    "content-encoding": "aes128gcm",
    "content-type": "application/octet-stream",
    ttl: String(Math.max(0, Math.floor(op.TTL ?? 43200))),
  };
  if (op.urgency) cab.urgency = op.urgency;
  if (op.topic) cab.topic = op.topic;
  let res: Response;
  try {
    res = await fetch(insc.endpoint, { method: "POST", headers: cab, body: new Uint8Array(corpo), signal: AbortSignal.timeout(op.timeout ?? 10_000) });
  } catch (e) {
    throw new ErroPush(0, `Sem resposta do serviço de notificações: ${(e as Error).message}`);
  }
  if (!res.ok) {
    let detalhe = "";
    try { detalhe = (await res.text()).slice(0, 200); } catch { /* sem corpo */ }
    throw new ErroPush(res.status, `Serviço de notificações respondeu ${res.status} ${detalhe}`.trim());
  }
  return res.status;
}
