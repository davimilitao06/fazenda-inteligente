/* ==========================================================
   Login do produtor (Netlify Identity), empacotado para o navegador.
   Fica disponível em window.Conta para o app usar.
   ========================================================== */
import {
  AUTH_EVENTS, AuthError, MissingIdentityError, getUser, handleAuthCallback, login, logout,
  onAuthChange, refreshSession, requestPasswordRecovery, signup, updateUser,
} from '@netlify/identity';

const CHAVE_SESSAO = 'gotrue.user';
const PADRAO_RETORNO = /^#(confirmation_token|recovery_token|invite_token|email_change_token|access_token)=/;

function lerCookie(nome) {
  const m = new RegExp(`(?:^|; )${nome}=([^;]*)`).exec(document.cookie);
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
}
function gravarCookieToken(token) {
  const seguro = location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `nf_jwt=${encodeURIComponent(token)}; path=/; samesite=lax${seguro}`;
}
function sessaoGuardada() {
  try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null'); } catch (e) { return null; }
}

// O cookie do token é de sessão: some quando o navegador fecha. A sessão completa fica guardada
// no aparelho; aqui recolocamos o token para o login continuar valendo ao abrir o app de novo.
// Se o token já venceu, ele é renovado com segurança pelo serviço de Identity.
function restaurarCookie() {
  const s = sessaoGuardada();
  const token = s && s.token && s.token.access_token;
  if (token && !lerCookie('nf_jwt')) gravarCookieToken(token);
}

function paraConta(u) {
  if (!u) return null;
  return { id: u.id, email: u.email || '', nome: u.name || (u.userMetadata && u.userMetadata.full_name) || '' };
}

// Token atual para falar com o servidor do app (renova antes de vencer).
async function token() {
  try { await refreshSession(); } catch (e) { /* sem rede: usa o que tem */ }
  const s = sessaoGuardada();
  return lerCookie('nf_jwt') || (s && s.token && s.token.access_token) || '';
}

function mensagemErro(e, contexto) {
  if (e instanceof MissingIdentityError) return 'O login ainda não está disponível neste endereço.';
  const msg = String((e && e.message) || '').toLowerCase();
  const st = e && e.status;
  if (!navigator.onLine || /failed to fetch|network/.test(msg)) return 'Sem conexão com a internet. Confira a rede e tente de novo.';
  if (/not confirmed|confirm/.test(msg) && contexto === 'login') return 'Confirme o seu e-mail antes de entrar. Procure a mensagem que enviamos (veja também o spam).';
  if (contexto === 'login' && (st === 400 || st === 401 || /invalid/.test(msg))) return 'E-mail ou senha incorretos.';
  if (/already|registered|exists/.test(msg)) return 'Já existe uma conta com este e-mail. Use "Entrar" ou "Esqueci minha senha".';
  if (/password/.test(msg) && (st === 422 || /short|weak|length/.test(msg))) return 'A senha é muito fraca. Use pelo menos 8 caracteres.';
  if (st === 403) return 'O cadastro de novas contas está fechado neste app.';
  if (st === 429) return 'Muitas tentativas. Espere alguns minutos e tente de novo (confira também o seu e-mail).';
  if (st === 422) return 'Confira o e-mail e a senha digitados.';
  if (st === 404) return 'Conta não encontrada.';
  return (e && e.message) || 'Algo deu errado. Tente de novo.';
}

window.Conta = {
  EVENTOS: AUTH_EVENTS,
  temRetorno: () => PADRAO_RETORNO.test(location.hash),
  async atual() {
    restaurarCookie();
    try { await refreshSession(); } catch (e) { /* sem rede */ }
    return paraConta(await getUser());
  },
  async retorno() {
    if (!PADRAO_RETORNO.test(location.hash)) return null;
    const r = await handleAuthCallback();
    return r ? { tipo: r.type, conta: paraConta(r.user), token: r.token } : null;
  },
  async entrar(email, senha) { return paraConta(await login(email, senha)); },
  async criar(nome, email, senha) {
    const u = await signup(email, senha, { full_name: nome });
    return { conta: paraConta(u), confirmado: !!u.emailVerified || !!u.confirmedAt };
  },
  // Encerra a sessão. Sem internet, a sessão é apagada mesmo assim neste aparelho.
  async sair() {
    try { await logout(); } catch (e) { /* sem rede: limpa abaixo */ }
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) { /* ignora */ }
    document.cookie = 'nf_jwt=; path=/; max-age=0';
    document.cookie = 'nf_refresh=; path=/; max-age=0';
  },
  async recuperar(email) { await requestPasswordRecovery(email); },
  async novaSenha(senha) { return paraConta(await updateUser({ password: senha })); },
  async atualizarNome(nome) { return paraConta(await updateUser({ data: { full_name: nome } })); },
  aoMudar(fn) { return onAuthChange((ev, u) => fn(ev, paraConta(u))); },
  token,
  mensagemErro,
  AuthError,
};
