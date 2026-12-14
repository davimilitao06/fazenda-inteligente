'use strict';
/* ==========================================================
   Fazenda Inteligente: gestão de rebanho leiteiro
   Telas: Início, Rebanho, Leite (pesagem), Calendário, Financeiro, Backup, Configurações
   ========================================================== */

/* ---------- Configurações ---------- */
const CATEGORIAS = {
  lactacao: { rotulo: 'Vaca em lactação', plural: 'Em lactação', desc: 'Produzindo leite', avatar: '🐄' },
  seca:     { rotulo: 'Vaca seca',        plural: 'Secas',       desc: 'Fora da lactação', avatar: '🐄' },
  prenha:   { rotulo: 'Vaca prenha',      plural: 'Prenhas',     desc: 'Gestante',         avatar: '🐄' },
  bezerra:  { rotulo: 'Bezerra',          plural: 'Bezerras',    desc: 'Fêmea jovem',      avatar: '🐮' },
  bezerro:  { rotulo: 'Bezerro',          plural: 'Bezerros',    desc: 'Macho jovem',      avatar: '🐮' },
};
const ORDEM_CAT = ['lactacao', 'seca', 'prenha', 'bezerra', 'bezerro'];

const CAT_FIN = {
  despesa: [
    ['Ração e alimentação', '🌾'], ['Medicamentos e vacinas', '💉'], ['Veterinário', '🩺'],
    ['Mão de obra', '👷'], ['Energia e água', '💡'], ['Combustível', '⛽'],
    ['Manutenção e reparos', '🔧'], ['Impostos e taxas', '🧾'], ['Compra de animais', '🐄'], ['Outros', '📦'],
  ],
  receita: [['Venda de leite', '🥛'], ['Venda de animais', '🐄'], ['Outras receitas', '💰']],
};
const iconeFin = (tipo, nome) => (CAT_FIN[tipo].find((c) => c[0] === nome) || [null, '📦'])[1];

const ICONES = {
  inicio: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  rebanho: '<path d="M20 12l-8 8-9-9V4h7z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
  leite: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  financeiro: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.6-1.2M12 6.5V8m0 8v1.5"/>',
  backup: '<path d="M12 4v11m0 0l-4-4m4 4l4-4"/><path d="M4 19h16"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  lixeira: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  esq: '<path d="M15 5l-7 7 7 7"/>',
  dir: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  baixar: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16"/>',
  subir: '<path d="M12 16V5m0 0L8 9m4-4l4 4M4 19h16"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.4-3.8 4.3-5.8 7.5-5.8s6.1 2 7.5 5.8"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  lua: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
  nuvem: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5z"/>',
  sincronizar: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/>',
};
const ico = (nome, tam = 22) =>
  `<svg class="ico" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`;

const NAV = [
  { rota: 'inicio', rotulo: 'Início' },
  { rota: 'rebanho', rotulo: 'Rebanho' },
  { rota: 'leite', rotulo: 'Leite' },
  { rota: 'calendario', rotulo: 'Calendário' },
  { rota: 'financeiro', rotulo: 'Financeiro' },
  { rota: 'backup', rotulo: 'Backup' },
  { rota: 'configuracoes', rotulo: 'Configurações' },
];

/* ---------- Utilitários ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const soma = (lista, campo) => lista.reduce((s, x) => s + (x[campo] || 0), 0);
// dataISO, parseISO, addDias, diasAte, pad e as regras do calendário vêm de calendario.js
function fmtData(s) { if (!s) return ''; const [a, m, d] = s.split('-'); return `${d}/${m}/${a}`; }
function fmtDataLonga(s) {
  const t = parseISO(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function nomeMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function moverMes(mes, delta) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

// Idade: o cadastro pede anos e meses, e o app guarda a data de nascimento aproximada,
// assim a idade continua correta com o passar do tempo.
function mesesDesde(nasc) {
  const n = parseISO(nasc), h = new Date();
  let meses = (h.getFullYear() - n.getFullYear()) * 12 + (h.getMonth() - n.getMonth());
  if (h.getDate() < n.getDate()) meses--;
  return Math.max(0, meses);
}
function idadeEmAnosMeses(nasc) {
  if (!nasc) return { anos: '', meses: '' };
  const t = mesesDesde(nasc);
  return { anos: Math.floor(t / 12), meses: t % 12 };
}
function idadeTexto(nasc) {
  if (!nasc) return 'Idade não informada';
  const dias = -diasAte(nasc);
  if (dias < 60) return dias <= 0 ? 'Nasceu hoje' : `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  const { anos, meses } = idadeEmAnosMeses(nasc);
  const p = [];
  if (anos) p.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`);
  if (meses || !anos) p.push(`${meses} ${meses === 1 ? 'mês' : 'meses'}`);
  return p.join(' e ');
}
function nascimentoPorIdade(anos, meses) {
  const h = new Date();
  const d = new Date(h.getFullYear(), h.getMonth() - (anos * 12 + meses), 1);
  const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(h.getDate(), ultimoDia));
  return dataISO(d);
}

// Números: dinheiro é guardado em centavos e leite em gramas (inteiros, sem erro de arredondamento).
function parseMoeda(txt) {
  let s = String(txt ?? '').trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
function parsePeso(txt) {
  const s = String(txt ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
const brl = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtNum = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const fmtKg = (gramas) => `${fmtNum(gramas / 1000)} kg`;
const numParaInput = (n) => String(n).replace('.', ',');

/* ---------- Estado ---------- */
function turnoAtual() { return new Date().getHours() < 12 ? 'manha' : 'tarde'; }
const NOME_TURNO = { manha: 'Manhã', tarde: 'Tarde' };

const estado = {
  animais: [], lancamentos: [], pesagens: [],
  abaRebanho: 'ativos', filtroCat: 'todas', busca: '',
  mesFin: dataISO().slice(0, 7),
  mesCal: dataISO().slice(0, 7), diaCal: '', filtroCal: 'todos',
  dataLeite: dataISO(), turno: turnoAtual(), filtroLeite: 'todas',
  instalador: null, protegido: null, perfil: null,
  conta: null,             // conta do produtor (Netlify Identity)
  telaConta: 'entrar',     // entrar, criar, esqueci, enviado, confirmar, nova-senha
  emailConta: '',
  avisoConta: '',
  carregando: false,       // primeira sincronização deste aparelho com a conta
  sync: { fase: 'parado', pendentes: 0, erro: '', tempoReal: false },
  legado: null,            // dados antigos guardados só neste aparelho
  push: '',                // avisos enviados pelo servidor: '', 'ligado', 'sem-suporte', 'iphone', 'erro'
  testandoPush: false,
};

const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true });
const ativos = () => estado.animais.filter((a) => a.status === 'ativo');
const baixas = () => estado.animais.filter((a) => a.status !== 'ativo');
const lactantes = () => ativos().filter((a) => a.categoria === 'lactacao').sort(porNome);
const animalPorId = (id) => estado.animais.find((a) => a.id === id);

async function carregar() {
  if (!estado.conta) { estado.animais = []; estado.lancamentos = []; estado.pesagens = []; estado.perfil = null; return; }
  const [a, l, p, perfil, aparencia] = await Promise.all([
    DB.todos('animais'), DB.todos('lancamentos'), DB.todos('pesagens'), DB.obter('perfil', 'produtor'),
    DB.obter('preferencias', 'aparencia'),
  ]);
  a.forEach((x) => { if (!x.status) x.status = 'ativo'; });
  estado.animais = a; estado.lancamentos = l; estado.pesagens = p;
  estado.perfil = perfil || null;
  // A cor da interface escolhida em um aparelho vale para todos os aparelhos da conta.
  if (aparencia && TEMAS[aparencia.tema] && aparencia.tema !== temaAtual()) aplicarTema(aparencia.tema);
}
async function atualizar() { await carregar(); render(); }

function pesagemDe(animalId, dia, turno) {
  return estado.pesagens.find((p) => p.animalId === animalId && p.data === dia && p.turno === turno);
}
function resumoMes(mes) {
  const itens = estado.lancamentos.filter((l) => l.data.startsWith(mes));
  const despesas = soma(itens.filter((l) => l.tipo === 'despesa'), 'valor');
  const receitas = soma(itens.filter((l) => l.tipo === 'receita'), 'valor');
  return { itens, despesas, receitas, saldo: receitas - despesas };
}

/* ---------- Avisos, janelas e confirmação ---------- */
function toast(msg, tipo = 'ok') {
  $$('#toasts .toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.setAttribute('role', 'status');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('saindo'); setTimeout(() => el.remove(), 300); }, tipo === 'erro' ? 5000 : 2600);
}
function erro(e) {
  console.error(e);
  toast(`Algo deu errado: ${e && e.message ? e.message : e}`, 'erro');
}

function abrirModal(html, { classe = '', aoFechar = null } = {}) {
  fecharModal();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.id = 'overlay';
  ov._aoFechar = aoFechar;
  ov.innerHTML = `<div class="janela ${classe}" role="dialog" aria-modal="true">${html}</div>`;
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) fecharModal(); });
  document.body.appendChild(ov);
  document.body.classList.add('travado');
  return ov.firstElementChild;
}
function fecharModal() {
  const ov = $('#overlay');
  if (ov) { const cb = ov._aoFechar; ov.remove(); if (cb) cb(); }
  document.body.classList.remove('travado');
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });

const topoModal = (titulo) =>
  `<div class="janela-topo"><h2>${titulo}</h2><button type="button" class="btn-icone" data-acao="fechar" aria-label="Fechar">${ico('fechar')}</button></div>`;

function confirmar({ titulo, texto, ok = 'Confirmar', perigo = false }) {
  return new Promise((resolve) => {
    const j = abrirModal(
      `<h2>${esc(titulo)}</h2><p class="texto-modal">${esc(texto)}</p>
       <div class="acoes"><button class="btn" data-r="0">Cancelar</button>
       <button class="btn ${perigo ? 'perigo' : 'primario'}" data-r="1">${esc(ok)}</button></div>`,
      { classe: 'pequena', aoFechar: () => resolve(false) });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      resolve(b.dataset.r === '1');
      fecharModal();
    });
  });
}

/* ---------- Componentes ---------- */
const brincoHTML = (n) => (n ? `<span class="brinco">${esc(n)}</span>` : '');
// " (brinco 0123)" quando o animal tem brinco; vazio quando o produtor não informou.
const comBrinco = (a) => (a.brinco ? ` (brinco ${esc(a.brinco)})` : '');
// Procura outro animal ativo com o mesmo brinco (brinco em branco nunca conflita).
const brincoRepetido = (brinco, idIgnorar = null) => {
  const b = String(brinco || '').trim().toLowerCase();
  return b ? ativos().find((x) => x.id !== idIgnorar && String(x.brinco || '').toLowerCase() === b) : null;
};
const seloCat = (c) => `<span class="selo cat-${c}">${CATEGORIAS[c].rotulo}</span>`;
const vazio = (emoji, titulo, texto, botao = '') =>
  `<div class="vazio"><div class="vazio-emoji">${emoji}</div><h3>${titulo}</h3><p>${texto}</p>${botao}</div>`;
const linhaInfo = (rotulo, valor) => (valor ? `<div class="info-linha"><dt>${rotulo}</dt><dd>${valor}</dd></div>` : '');

/* ==========================================================
   TELA: INÍCIO
   ========================================================== */
function viewInicio() {
  const lista = ativos();
  const cont = Object.fromEntries(ORDEM_CAT.map((c) => [c, lista.filter((a) => a.categoria === c).length]));
  const hoje = dataISO();
  const doDia = estado.pesagens.filter((p) => p.data === hoje);
  const lac = lactantes();
  const idsLac = new Set(lac.map((a) => a.id));
  const pesadasHoje = new Set(doDia.filter((p) => idsLac.has(p.animalId)).map((p) => p.animalId)).size;

  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const iso = dataISO(d);
    dias.push({ iso, g: soma(estado.pesagens.filter((p) => p.data === iso), 'gramas'), rot: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] });
  }
  const maxG = Math.max(1, ...dias.map((d) => d.g));

  const mes = resumoMes(hoje.slice(0, 7));
  const proximos = eventosDoRebanho(estado.animais).filter((e) => e.dias <= 30);
  const urgentes = proximos.some((e) => e.dias <= 1);
  const painelCal = proximos.length ? painelCalendario(proximos) : '';

  const h = new Date().getHours();
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const dataHoje = fmtDataLonga(hoje);
  const perfil = estado.perfil;

  const leg = estado.legado;
  const lembreteBackup = leg && !leg.enviado ? `<div class="aviso">
      <div><strong>Há dados antigos guardados só neste aparelho.</strong>
      <span>${leg.animais} ${leg.animais === 1 ? 'animal' : 'animais'}, ${leg.lancamentos} ${leg.lancamentos === 1 ? 'lançamento' : 'lançamentos'} e ${leg.pesagens} ${leg.pesagens === 1 ? 'pesagem' : 'pesagens'}. Envie para a sua conta para ver em todos os aparelhos.</span></div>
      <button class="btn" data-acao="enviar-legado">${ico('nuvem', 18)} Enviar para a conta</button></div>` : '';

  const avisoCadastro = perfil ? '' : `<div class="aviso aviso-cadastro">
      <div><strong>Complete o seu cadastro.</strong>
      <span>Informe o seu nome e o nome da fazenda para personalizar o app.</span></div>
      <button class="btn primario" data-acao="editar-perfil">${ico('usuario', 18)} Fazer cadastro</button></div>`;

  return `
  <section class="pagina">
    <header class="cabecalho cabecalho-inicio">
      <div>
        <p class="sobre-titulo">${dataHoje}</p>
        <h1>${saudacao}${perfil ? `, <span class="destaque-nome">${esc(primeiroNome(perfil.produtor))}</span>` : ''}!</h1>
        <p class="sub">${perfil ? `Resumo do dia em <b>${esc(perfil.fazenda)}</b>` : 'Resumo do dia na fazenda'}</p>
      </div>
      <button class="perfil-topo" data-acao="editar-perfil" aria-label="${perfil ? 'Meu cadastro' : 'Fazer cadastro'}">
        ${perfil ? esc(iniciais(perfil.produtor)) : ico('usuario', 22)}</button>
    </header>
    ${avisoCadastro}
    ${lembreteBackup}

    <div class="painel rebanho-resumo">
      <div class="rebanho-topo">
        <div class="rebanho-total">
          <span class="rotulo-hero">${perfil ? esc(perfil.fazenda) : 'Seu rebanho'}</span>
          <div><span class="numero-grande" data-contar="${lista.length}">${lista.length}</span>
          <span>${lista.length === 1 ? 'animal no rebanho' : 'animais no rebanho'}</span></div>
        </div>
        <button class="btn hero-btn" data-acao="novo-animal">${ico('mais', 20)} Novo animal</button>
      </div>
      <div class="cats">
        ${ORDEM_CAT.map((c) => `
          <button class="cat-box cat-${c}" data-acao="ir-cat" data-cat="${c}">
            <i class="cat-ponto"></i><b data-contar="${cont[c]}">${cont[c]}</b><span>${CATEGORIAS[c].plural}</span>
          </button>`).join('')}
      </div>
    </div>

    <div class="atalhos">
      <button class="atalho" data-acao="ir" data-rota="leite"><span class="atalho-ico a-leite">${ico('leite', 22)}</span><span><b>Pesar leite</b><small>Ordenha da ${turnoAtual() === 'manha' ? 'manhã' : 'tarde'}</small></span></button>
      <button class="atalho" data-acao="novo-lanc" data-tipo="despesa"><span class="atalho-ico a-despesa">${ico('financeiro', 22)}</span><span><b>Nova despesa</b><small>Anotar um gasto</small></span></button>
      <button class="atalho" data-acao="novo-lanc" data-tipo="receita"><span class="atalho-ico a-receita">${ico('mais', 22)}</span><span><b>Nova receita</b><small>Venda de leite e animais</small></span></button>
      <button class="atalho" data-acao="ir" data-rota="calendario"><span class="atalho-ico a-cal">${ico('calendario', 22)}</span><span><b>Calendário</b><small>Partos, secagem e desmame</small></span></button>
    </div>
    ${urgentes ? painelCal : ''}

    <div class="duas-colunas">
      <div class="painel">
        <div class="painel-topo"><h2>Leite de hoje</h2><button class="link" data-acao="ir" data-rota="leite">Abrir pesagem</button></div>
        ${lac.length === 0
          ? `<p class="suave">Nenhuma vaca em lactação cadastrada ainda.</p>`
          : `<div class="leite-hoje"><span class="numero-medio">${fmtNum(soma(doDia, 'gramas') / 1000)}</span><span class="un">kg</span></div>
             <p class="suave">${pesadasHoje} de ${lac.length} vacas pesadas hoje</p>`}
        <div class="mini-barras" aria-label="Leite dos últimos 7 dias">
          ${dias.map((d) => `<div class="mb" title="${fmtData(d.iso)}: ${fmtKg(d.g)}">
            <div class="mb-trilho"><i style="height:${Math.max(3, Math.round(d.g / maxG * 100))}%" class="${d.iso === hoje ? 'hoje' : ''}"></i></div>
            <small>${d.rot}</small></div>`).join('')}
        </div>
      </div>

      <div class="painel">
        <div class="painel-topo"><h2>${nomeMes(hoje.slice(0, 7))}</h2><button class="link" data-acao="ir" data-rota="financeiro">Abrir financeiro</button></div>
        <dl class="fin-mini">
          <div><dt>Despesas</dt><dd class="neg">${brl(mes.despesas)}</dd></div>
          <div><dt>Receitas</dt><dd class="pos">${brl(mes.receitas)}</dd></div>
          <div class="total"><dt>Saldo</dt><dd class="${mes.saldo < 0 ? 'neg' : 'pos'}">${brl(mes.saldo)}</dd></div>
        </dl>
      </div>
    </div>

    ${urgentes ? '' : painelCal}
  </section>`;
}

/* ==========================================================
   TELA: REBANHO
   ========================================================== */
function viewRebanho() {
  return `
  <section class="pagina">
    <header class="cabecalho">
      <div><h1>Rebanho</h1><p class="sub">Todos os animais da fazenda</p></div>
      <button class="btn primario" data-acao="novo-animal">${ico('mais', 20)} Novo animal</button>
    </header>
    <div class="abas-seg" role="tablist">
      <button role="tab" class="${estado.abaRebanho === 'ativos' ? 'on' : ''}" data-acao="aba-rebanho" data-aba="ativos">No rebanho <span>${ativos().length}</span></button>
      <button role="tab" class="${estado.abaRebanho === 'baixas' ? 'on' : ''}" data-acao="aba-rebanho" data-aba="baixas">Baixas <span>${baixas().length}</span></button>
    </div>
    ${estado.abaRebanho === 'ativos' ? `<div class="chips">${chipsCatHTML()}</div>` : ''}
    <label class="busca">${ico('busca', 20)}
      <input id="busca" type="search" placeholder="Buscar por nome ou brinco" value="${esc(estado.busca)}" data-muda="busca" autocomplete="off">
    </label>
    <div class="painel sem-pad" id="lista-animais">${listaAnimaisHTML()}</div>
  </section>`;
}

function chipsCatHTML() {
  const l = ativos();
  const chip = (cat, rot, n) =>
    `<button class="chip ${estado.filtroCat === cat ? 'on' : ''}" data-acao="filtro-cat" data-cat="${cat}">${rot} <span>${n}</span></button>`;
  return chip('todas', 'Todos', l.length) +
    ORDEM_CAT.map((c) => chip(c, CATEGORIAS[c].plural, l.filter((a) => a.categoria === c).length)).join('');
}

function subLinhaAnimal(a) {
  let s = idadeTexto(a.nascimento);
  if (a.status === 'ativo') {
    const p = partoDe(a), d = desmameDe(a);
    if (p) s += `, parto previsto ${fmtData(p).slice(0, 5)}`;
    if (d) s += `, desmame ${fmtData(d).slice(0, 5)}`;
  }
  return s;
}

function listaAnimaisHTML() {
  const q = estado.busca.trim().toLowerCase();
  const emBaixas = estado.abaRebanho === 'baixas';
  let lista = emBaixas ? baixas() : ativos();
  if (!emBaixas && estado.filtroCat !== 'todas') lista = lista.filter((a) => a.categoria === estado.filtroCat);
  if (q) lista = lista.filter((a) => a.nome.toLowerCase().includes(q) || String(a.brinco || '').toLowerCase().includes(q));

  if (!lista.length) {
    if (q) return vazio('🔎', 'Nada encontrado', 'Nenhum animal com esse nome ou brinco. Confira a busca ou o filtro.');
    if (emBaixas) return vazio('📋', 'Nenhuma baixa registrada', 'Quando um animal for vendido ou morrer, ele aparece aqui com a data e o motivo.');
    if (estado.filtroCat !== 'todas') return vazio('🐄', 'Nenhum animal nesta categoria', 'Escolha outra categoria ou cadastre um novo animal.');
    return vazio('🐄', 'Seu rebanho está vazio', 'Cadastre o primeiro animal. Só o nome e a categoria são obrigatórios; brinco, idade e o resto você preenche se quiser.',
      `<button class="btn primario" data-acao="novo-animal">${ico('mais', 20)} Cadastrar animal</button>`);
  }

  if (emBaixas) lista.sort((a, b) => (b.dataSaida || '').localeCompare(a.dataSaida || ''));
  else lista.sort(porNome);

  return `<ul class="linhas">${lista.map((a) => {
    const motivo = a.status === 'vendido'
      ? `<span class="selo vendido">Vendido em ${fmtData(a.dataSaida)}</span>`
      : a.status === 'morreu' ? `<span class="selo morreu">Morreu em ${fmtData(a.dataSaida)}</span>` : seloCat(a.categoria);
    return `<li><button class="linha-btn" data-acao="ver-animal" data-id="${a.id}">
      <span class="avatar cat-${a.categoria}">${CATEGORIAS[a.categoria].avatar}</span>
      <span class="linha-info"><b>${esc(a.nome)}</b><small>${subLinhaAnimal(a)}</small></span>
      ${brincoHTML(a.brinco)}
      <span class="so-desktop">${motivo}</span>
    </button></li>`;
  }).join('')}</ul>`;
}

/* ---------- Detalhe do animal ---------- */
const tituloRepro = (a) => (a.repTipo === 'cobertura' ? 'Cobertura' : 'Inseminação');
const prazoData = (iso) => `${fmtData(iso)}, ${prazoTexto(diasAte(iso))}`;

// Datas do calendário que dizem respeito a este animal
function blocoDatas(a) {
  const l = [];
  if (ehVaca(a)) {
    if (a.repData) l.push(linhaInfo(tituloRepro(a), fmtData(a.repData)));
    const parto = partoDe(a);
    if (parto) l.push(linhaInfo('Previsão do parto', prazoData(parto)));
    const sec = secagemDe(a);
    if (sec) l.push(linhaInfo('Data de secagem', prazoData(sec)));
    if (a.ultimoParto) l.push(linhaInfo('Último parto', fmtData(a.ultimoParto)));
  }
  if (ehBezerro(a)) {
    l.push(linhaInfo('Nascimento', fmtData(a.nascimento)));
    if (a.desmamado) l.push(linhaInfo('Desmamado em', fmtData(a.dataDesmame)));
    else if (desmameDe(a)) {
      l.push(linhaInfo('Desmame programado', `${a.desmameDias} dias de vida`));
      l.push(linhaInfo('Data do desmame', prazoData(desmameDe(a))));
    }
    const mae = a.maeId ? animalPorId(a.maeId) : null;
    if (mae) l.push(linhaInfo('Mãe', `${esc(mae.nome)}${mae.brinco ? `, brinco ${esc(mae.brinco)}` : ''}`));
  }
  return l.join('');
}

// Botões de ação rápida: o principal fica em destaque quando a data já chegou
function botoesRapidos(a) {
  const b = [];
  if (ehVaca(a)) {
    const parto = partoDe(a);
    if (parto || a.categoria === 'prenha') {
      b.push(`<button class="btn ${parto && diasAte(parto) <= 14 ? 'primario' : ''}" data-acao="registrar-parto" data-id="${a.id}">Registrar parto</button>`);
    }
    if (a.categoria !== 'seca') {
      const sec = secagemDe(a);
      b.push(`<button class="btn ${sec && diasAte(sec) <= 0 ? 'primario' : ''}" data-acao="secar" data-id="${a.id}">Passar para seca</button>`);
    }
    if (a.repData || a.previsaoParto) b.push(`<button class="btn" data-acao="remover-repro" data-id="${a.id}">Não emprenhou</button>`);
  }
  if (ehBezerro(a) && !a.desmamado) {
    const d = desmameDe(a);
    b.push(`<button class="btn ${d && diasAte(d) <= 0 ? 'primario' : ''}" data-acao="desmamar" data-id="${a.id}">Marcar como desmamado</button>`);
  }
  return b.length ? `<div class="acoes rapidas">${b.join('')}</div>` : '';
}

function detalheAnimal(id) {
  const a = animalPorId(id);
  if (!a) return;
  const ativo = a.status === 'ativo';
  const hist = a.categoria === 'lactacao' && ativo
    ? estado.pesagens.filter((p) => p.animalId === a.id)
        .sort((x, y) => (y.data + y.turno).localeCompare(x.data + x.turno)).slice(0, 5)
    : [];

  let saida = '';
  if (!ativo) {
    saida = `<div class="faixa ${a.status}"><b>${a.status === 'vendido' ? 'Vendido' : 'Morreu'} em ${fmtData(a.dataSaida)}</b></div>
      <dl class="info">
        ${a.status === 'vendido' ? linhaInfo('Valor da venda', a.valorVenda ? brl(a.valorVenda) : '') + linhaInfo('Comprador', esc(a.comprador)) : linhaInfo('Causa', esc(a.causa))}
        ${linhaInfo('Observações da baixa', esc(a.obsSaida))}
      </dl>`;
  }

  abrirModal(`
    ${topoModal(esc(a.nome))}
    <div class="ficha-topo">${brincoHTML(a.brinco)} ${ativo ? seloCat(a.categoria) : `<span class="selo cat-${a.categoria}">Era: ${CATEGORIAS[a.categoria].rotulo}</span>`}</div>
    ${saida}
    <dl class="info">
      ${linhaInfo('Idade', idadeTexto(a.nascimento))}
      ${ativo ? blocoDatas(a) : ''}
      ${linhaInfo('Observações', esc(a.obs))}
      ${linhaInfo('Cadastrado em', a.criadoEm ? fmtData(a.criadoEm.slice(0, 10)) : '')}
    </dl>
    ${hist.length ? `<h3 class="sub-titulo">Últimas pesagens de leite</h3>
      <ul class="linhas compacta">${hist.map((p) => `<li class="linha-fixa"><span>${fmtData(p.data)}, ${NOME_TURNO[p.turno].toLowerCase()}</span><b>${fmtKg(p.gramas)}</b></li>`).join('')}</ul>` : ''}
    ${ativo ? botoesRapidos(a) : ''}
    <div class="acoes">
      ${ativo
        ? `<button class="btn" data-acao="editar-animal" data-id="${a.id}">${ico('editar', 18)} Editar</button>
           <button class="btn perigo-suave" data-acao="baixa-animal" data-id="${a.id}">${ico('lixeira', 18)} Excluir do rebanho</button>`
        : `<button class="btn" data-acao="reativar" data-id="${a.id}">Voltar ao rebanho</button>
           <button class="btn perigo-suave" data-acao="excluir-definitivo" data-id="${a.id}">${ico('lixeira', 18)} Apagar registro</button>`}
    </div>`);
}

/* ---------- Cadastro e edição de animal ---------- */
function formAnimal(id) {
  const a = id ? animalPorId(id) : null;
  const cat = a ? a.categoria : '';
  const idade = a ? idadeEmAnosMeses(a.nascimento) : { anos: '', meses: '' };
  const hoje = dataISO();
  const cobertura = !!(a && a.repTipo === 'cobertura');
  abrirModal(`
    ${topoModal(a ? 'Editar animal' : 'Novo animal')}
    <form data-form="animal" data-id="${a ? a.id : ''}" novalidate>
      <div class="campo"><label for="f-nome">Nome do animal</label>
        <input id="f-nome" name="nome" type="text" placeholder="Ex.: Mimosa" value="${esc(a && a.nome)}" maxlength="40" autocomplete="off"></div>
      <div class="campo"><label for="f-brinco">Número do brinco (opcional)</label>
        <input id="f-brinco" name="brinco" type="text" class="campo-brinco" placeholder="Ex.: 0123" value="${esc(a && a.brinco)}" maxlength="20" autocomplete="off"></div>
      <fieldset class="campo"><legend>Categoria</legend>
        <div class="opcoes">
          ${ORDEM_CAT.map((c) => `<label class="opcao cat-${c}">
            <input type="radio" name="categoria" value="${c}" data-muda="animal-form" ${cat === c ? 'checked' : ''}>
            <span><b>${CATEGORIAS[c].rotulo}</b><small>${CATEGORIAS[c].desc}</small></span></label>`).join('')}
        </div></fieldset>
      <div class="campo" id="idade-adulto"><label>Idade (opcional)</label>
        <div class="par">
          <div class="com-sufixo"><input name="anos" type="number" inputmode="numeric" min="0" max="40" placeholder="0" value="${idade.anos}" aria-label="Anos"><span>anos</span></div>
          <div class="com-sufixo"><input name="meses" type="number" inputmode="numeric" min="0" max="11" placeholder="0" value="${idade.meses}" aria-label="Meses"><span>meses</span></div>
        </div></div>
      <div class="campo" id="idade-bezerro" hidden><label for="f-nasc">Data de nascimento (opcional)</label>
        <input id="f-nasc" name="nascimento" type="date" max="${hoje}" value="${esc(a ? a.nascimento : '')}" data-muda="animal-form" data-live></div>
      <div class="campo"><label for="f-obs">Observações (opcional)</label>
        <textarea id="f-obs" name="obs" rows="2" maxlength="300" placeholder="Raça, pelagem, origem...">${esc(a && a.obs)}</textarea></div>

      <div class="bloco" id="bloco-repro" hidden>
        <h3>Reprodução</h3>
        <div class="campo"><label for="f-ultimo-parto">Data do último parto (opcional)</label>
          <input id="f-ultimo-parto" name="ultimoParto" type="date" max="${hoje}" value="${esc(a && a.ultimoParto)}"></div>
        <label class="marcar"><input type="checkbox" name="inseminada" data-muda="animal-form" ${a && a.repData ? 'checked' : ''}><span>Foi inseminada ou coberta</span></label>
        <div id="repro-detalhe" hidden>
          <div class="opcoes duas">
            <label class="opcao"><input type="radio" name="repTipo" value="inseminacao" data-muda="animal-form" ${cobertura ? '' : 'checked'}><span><b>Inseminação</b><small>Artificial</small></span></label>
            <label class="opcao"><input type="radio" name="repTipo" value="cobertura" data-muda="animal-form" ${cobertura ? 'checked' : ''}><span><b>Cobertura</b><small>Monta natural</small></span></label>
          </div>
          <div class="campo"><label for="f-rep-data">Data da inseminação ou cobertura</label>
            <input id="f-rep-data" name="repData" type="date" max="${hoje}" value="${esc(a && a.repData)}" data-muda="animal-form" data-live></div>
          <div class="previa" id="repro-previa" aria-live="polite"></div>
        </div>
        <div class="campo" id="parto-manual" hidden><label for="f-parto">Previsão do parto (se já souber)</label>
          <input id="f-parto" name="parto" type="date" value="${esc(a && a.previsaoParto)}"></div>
      </div>

      <div class="bloco" id="bloco-desmame" hidden>
        <h3>Desmame</h3>
        <div class="campo"><label for="f-desmame">Desmamar com quantos dias de vida?</label>
          <div class="com-sufixo"><input id="f-desmame" name="desmameDias" type="number" inputmode="numeric" min="1" max="365" placeholder="Ex.: 60" value="${a && a.desmameDias ? a.desmameDias : ''}" data-muda="animal-form" data-live><span>dias</span></div></div>
        <div class="previa" id="desmame-previa" aria-live="polite"></div>
      </div>

      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes"><button type="button" class="btn" data-acao="fechar">Cancelar</button>
        <button type="submit" class="btn primario">${a ? 'Salvar alterações' : 'Cadastrar animal'}</button></div>
    </form>`);
  atualizarFormAnimal();
  setTimeout(() => { const el = $('#f-nome'); if (el && !a) el.focus(); }, 60);
}

// Mostra só os campos que valem para a categoria escolhida e calcula as prévias de data.
function atualizarFormAnimal() {
  const f = $('form[data-form=animal]');
  if (!f) return;
  const marcada = f.querySelector('input[name=categoria]:checked');
  const cat = marcada ? marcada.value : '';
  const vaca = CATS_VACA.includes(cat);
  const bez = cat === 'bezerra' || cat === 'bezerro';
  const ins = f.elements.inseminada.checked;
  $('#idade-adulto').hidden = bez;
  $('#idade-bezerro').hidden = !bez;
  $('#bloco-repro').hidden = !vaca;
  $('#bloco-desmame').hidden = !bez;
  $('#repro-detalhe').hidden = !ins;
  $('#parto-manual').hidden = !(cat === 'prenha' && !ins);

  const rep = f.elements.repData.value;
  let html = '';
  if (vaca && ins && rep) {
    const parto = addDias(rep, GESTACAO_DIAS);
    html = `<dl><div><dt>Previsão do parto</dt><dd>${prazoData(parto)}</dd></div>`;
    if (cat !== 'seca') html += `<div><dt>Data de secagem</dt><dd>${prazoData(addDias(parto, -SECAGEM_ANTES_DIAS))}</dd></div>`;
    html += `</dl><small>Contado com ${GESTACAO_DIAS} dias de gestação. Se a vaca não emprenhar, edite o animal e desmarque a inseminação.</small>`;
  }
  $('#repro-previa').innerHTML = html;

  const nasc = f.elements.nascimento.value;
  const dias = parseInt(f.elements.desmameDias.value, 10);
  let h2 = '';
  if (bez && !nasc && dias > 0) {
    h2 = '<small>Sem a data de nascimento o app não calcula a data do desmame. Você pode informar depois.</small>';
  } else if (bez && nasc && dias > 0) {
    const d = addDias(nasc, dias);
    h2 = diasAte(d) < 0
      ? `<b>Essa data já passou (${fmtData(d)}).</b><small>Se o bezerro já foi desmamado, deixe o campo em branco.</small>`
      : `<dl><div><dt>Data do desmame</dt><dd>${prazoData(d)}</dd></div></dl>`;
  }
  $('#desmame-previa').innerHTML = h2;
}

async function salvarAnimal(f) {
  const fd = new FormData(f);
  const id = f.dataset.id || null;
  const nome = (fd.get('nome') || '').trim();
  const brinco = (fd.get('brinco') || '').trim();
  const categoria = fd.get('categoria');
  const falha = (m) => { const e = $('#erro-form'); e.textContent = m; e.hidden = false; };

  if (!nome) return falha('Informe o nome do animal.');
  if (!categoria) return falha('Escolha a categoria do animal.');
  const vaca = CATS_VACA.includes(categoria);
  const bez = categoria === 'bezerra' || categoria === 'bezerro';
  const antigo = id ? animalPorId(id) : null;

  // Idade: bezerro informa a data de nascimento; os demais, anos e meses.
  let nascimento;
  if (bez) {
    nascimento = fd.get('nascimento') || '';
    if (nascimento > dataISO()) return falha('A data de nascimento não pode ser no futuro.');
    if (nascimento && diasAte(nascimento) < -730) return falha('Esse bezerro teria mais de 2 anos. Confira a data ou escolha outra categoria.');
  } else {
    const anosTxt = String(fd.get('anos') || '').trim();
    const mesesTxt = String(fd.get('meses') || '').trim();
    // Idade em branco: o produtor preferiu não informar.
    if (anosTxt === '' && mesesTxt === '') nascimento = '';
    else {
      const anos = anosTxt === '' ? 0 : Number(anosTxt);
      const meses = mesesTxt === '' ? 0 : Number(mesesTxt);
      if (!Number.isInteger(anos) || anos < 0 || anos > 40) return falha('Os anos devem ser um número inteiro de 0 a 40.');
      if (!Number.isInteger(meses) || meses < 0 || meses > 11) return falha('Os meses devem ser um número inteiro de 0 a 11.');
      nascimento = nascimentoPorIdade(anos, meses);
      if (antigo && antigo.nascimento) {
        const atual = idadeEmAnosMeses(antigo.nascimento);
        if (atual.anos === anos && atual.meses === meses) nascimento = antigo.nascimento;
      }
    }
  }

  // Reprodução (vacas)
  let repTipo = '', repData = '', previsaoParto = '';
  // Último parto: opcional. Em branco, a vaca fica sem essa informação.
  let ultimoParto = antigo ? antigo.ultimoParto || '' : '';
  if (vaca) {
    ultimoParto = fd.get('ultimoParto') || '';
    if (ultimoParto > dataISO()) return falha('A data do último parto não pode ser no futuro.');
    if (ultimoParto && nascimento && ultimoParto < nascimento) return falha('A data do último parto não pode ser antes do nascimento da vaca. Confira a data ou a idade.');
    if (fd.get('inseminada')) {
      repTipo = fd.get('repTipo') === 'cobertura' ? 'cobertura' : 'inseminacao';
      repData = fd.get('repData') || '';
      if (!repData) return falha('Informe a data da inseminação ou cobertura.');
      if (repData > dataISO()) return falha('A data da inseminação ou cobertura não pode ser no futuro.');
      if (diasAte(repData) < -300) return falha('Essa data é muito antiga (mais de 300 dias). Confira o ano.');
    } else if (categoria === 'prenha') {
      previsaoParto = fd.get('parto') || '';
    }
  }

  // Desmame (bezerros)
  let desmameDias = null;
  if (bez) {
    const t = String(fd.get('desmameDias') || '').trim();
    if (t !== '') {
      const n = Number(t);
      if (!Number.isInteger(n) || n < 1 || n > 365) return falha('Os dias do desmame devem ser um número inteiro de 1 a 365.');
      desmameDias = n;
    }
  }

  const repetido = brincoRepetido(brinco, id);
  if (repetido) return falha(`O brinco ${brinco} já está cadastrado para ${repetido.nome}.`);

  const obj = {
    ...(antigo || {}),
    nome, brinco, categoria, nascimento,
    repTipo, repData, previsaoParto, desmameDias, ultimoParto,
    obs: (fd.get('obs') || '').trim(),
    status: antigo ? antigo.status : 'ativo',
    criadoEm: antigo ? antigo.criadoEm : new Date().toISOString(),
  };
  if (!bez) { delete obj.desmamado; delete obj.dataDesmame; }
  await DB.salvar('animais', obj);
  fecharModal();
  const parto = partoDe(obj);
  toast(antigo ? 'Alterações salvas'
    : parto ? `${nome} cadastrado. Parto previsto para ${fmtData(parto)}.` : `${nome} cadastrado no rebanho`);
  await atualizar();
}

/* ---------- Parto, secagem e desmame ---------- */
function formParto(id) {
  const a = animalPorId(id);
  if (!a) return;
  const hoje = dataISO();
  abrirModal(`
    ${topoModal('Registrar parto')}
    <form data-form="parto" data-id="${a.id}" novalidate>
      <p class="texto-modal"><b>${esc(a.nome)}</b>${comBrinco(a)} volta a ser vaca em lactação.</p>
      <div class="campo"><label for="f-data-parto">Data do parto</label>
        <input id="f-data-parto" name="data" type="date" value="${hoje}" max="${hoje}"></div>
      <fieldset class="campo"><legend>Cria</legend>
        <div class="opcoes">
          <label class="opcao cat-bezerra"><input type="radio" name="cria" value="bezerra" data-muda="parto-cria" checked><span><b>Bezerra</b><small>Fêmea</small></span></label>
          <label class="opcao cat-bezerro"><input type="radio" name="cria" value="bezerro" data-muda="parto-cria"><span><b>Bezerro</b><small>Macho</small></span></label>
          <label class="opcao"><input type="radio" name="cria" value="nenhuma" data-muda="parto-cria"><span><b>Sem cria para registrar</b><small>Nasceu morta ou não entra no rebanho</small></span></label>
        </div></fieldset>
      <div id="bloco-cria">
        <div class="campo"><label for="f-cria-nome">Nome da cria</label>
          <input id="f-cria-nome" name="criaNome" type="text" maxlength="40" autocomplete="off"></div>
        <div class="campo"><label for="f-cria-brinco">Número do brinco da cria (opcional)</label>
          <input id="f-cria-brinco" name="criaBrinco" type="text" class="campo-brinco" maxlength="20" autocomplete="off"></div>
        <div class="campo"><label for="f-cria-desmame">Desmamar com quantos dias de vida? (opcional)</label>
          <div class="com-sufixo"><input id="f-cria-desmame" name="criaDesmame" type="number" inputmode="numeric" min="1" max="365" placeholder="Ex.: 60"><span>dias</span></div></div>
      </div>
      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes"><button type="button" class="btn" data-acao="fechar">Cancelar</button>
        <button type="submit" class="btn primario">Registrar parto</button></div>
    </form>`);
}

async function salvarParto(f) {
  const fd = new FormData(f);
  const a = animalPorId(f.dataset.id);
  const data = fd.get('data');
  const cria = fd.get('cria');
  const falha = (m) => { const e = $('#erro-form'); e.textContent = m; e.hidden = false; };
  if (!data) return falha('Informe a data do parto.');
  if (data > dataISO()) return falha('A data do parto não pode ser no futuro.');

  let novaCria = null;
  if (cria !== 'nenhuma') {
    const nome = (fd.get('criaNome') || '').trim();
    const brinco = (fd.get('criaBrinco') || '').trim();
    if (!nome) return falha('Informe o nome da cria.');
    const repetido = brincoRepetido(brinco);
    if (repetido) return falha(`O brinco ${brinco} já está cadastrado para ${repetido.nome}.`);
    let desmameDias = null;
    const t = String(fd.get('criaDesmame') || '').trim();
    if (t !== '') {
      const n = Number(t);
      if (!Number.isInteger(n) || n < 1 || n > 365) return falha('Os dias do desmame devem ser um número inteiro de 1 a 365.');
      desmameDias = n;
    }
    novaCria = {
      nome, brinco, categoria: cria, nascimento: data, status: 'ativo', desmameDias, maeId: a.id,
      obs: '', repTipo: '', repData: '', previsaoParto: '', criadoEm: new Date().toISOString(),
    };
  }
  const mae = { ...a, categoria: 'lactacao', ultimoParto: data, repTipo: '', repData: '', previsaoParto: '' };
  await DB.salvarLote('animais', novaCria ? [mae, novaCria] : [mae]);
  fecharModal();
  toast(novaCria ? `Parto registrado. ${novaCria.nome} entrou no rebanho.` : 'Parto registrado');
  await atualizar();
}

async function secarVaca(id) {
  const a = animalPorId(id);
  const ok = await confirmar({
    titulo: `Passar ${a.nome} para vaca seca?`,
    texto: 'Ela deixa de aparecer na pesagem do leite. A previsão do parto continua no calendário.',
    ok: 'Passar para seca',
  });
  if (!ok) return;
  await DB.salvar('animais', { ...a, categoria: 'seca' });
  fecharModal(); toast(`${a.nome} agora é vaca seca`); await atualizar();
}

async function removerRepro(id) {
  const a = animalPorId(id);
  const ok = await confirmar({
    titulo: `Remover a inseminação de ${a.nome}?`,
    texto: 'Use quando a vaca não emprenhou ou perdeu a cria. A previsão de parto e a data de secagem saem do calendário.',
    ok: 'Remover', perigo: true,
  });
  if (!ok) return;
  await DB.salvar('animais', { ...a, repTipo: '', repData: '', previsaoParto: '' });
  fecharModal(); toast('Inseminação removida. Revise a categoria da vaca, se precisar.'); await atualizar();
}

async function desmamarBezerro(id) {
  const a = animalPorId(id);
  const ok = await confirmar({
    titulo: `Marcar ${a.nome} como desmamado?`,
    texto: 'O aviso de desmame sai do calendário.',
    ok: 'Marcar como desmamado',
  });
  if (!ok) return;
  await DB.salvar('animais', { ...a, desmamado: true, dataDesmame: dataISO() });
  fecharModal(); toast(`${a.nome} foi desmamado`); await atualizar();
}

/* ---------- Excluir do rebanho (vendido ou morreu) ---------- */
function formBaixa(id) {
  const a = animalPorId(id);
  if (!a) return;
  abrirModal(`
    ${topoModal('Excluir do rebanho')}
    <form data-form="baixa" data-id="${a.id}" novalidate>
      <p class="texto-modal">O que aconteceu com <b>${esc(a.nome)}</b>${comBrinco(a)}?</p>
      <div class="opcoes duas">
        <label class="opcao op-vendido"><input type="radio" name="motivo" value="vendido" data-muda="motivo"><span><b>Foi vendido</b><small>Saiu da fazenda</small></span></label>
        <label class="opcao op-morreu"><input type="radio" name="motivo" value="morreu" data-muda="motivo"><span><b>Morreu</b><small>Registrar a perda</small></span></label>
      </div>
      <div class="campo"><label for="f-data-saida">Data</label>
        <input id="f-data-saida" name="data" type="date" value="${dataISO()}" max="${dataISO()}"></div>
      <div id="bloco-vendido" hidden>
        <div class="campo"><label for="f-valor">Valor da venda em R$ (opcional)</label>
          <input id="f-valor" name="valor" type="text" inputmode="decimal" placeholder="Ex.: 3.500,00" autocomplete="off"></div>
        <div class="campo"><label for="f-comprador">Comprador (opcional)</label>
          <input id="f-comprador" name="comprador" type="text" maxlength="60" autocomplete="off"></div>
        <label class="marcar"><input type="checkbox" name="lancar" checked><span>Lançar o valor como receita no financeiro</span></label>
      </div>
      <div id="bloco-morreu" hidden>
        <div class="campo"><label for="f-causa">Causa (opcional)</label>
          <input id="f-causa" name="causa" type="text" maxlength="80" placeholder="Ex.: doença, acidente, parto" autocomplete="off"></div>
      </div>
      <div class="campo"><label for="f-obs-saida">Observações (opcional)</label>
        <textarea id="f-obs-saida" name="obs" rows="2" maxlength="300"></textarea></div>
      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes"><button type="button" class="btn" data-acao="fechar">Cancelar</button>
        <button type="submit" class="btn perigo">Confirmar exclusão</button></div>
    </form>`);
}

async function salvarBaixa(f) {
  const fd = new FormData(f);
  const a = animalPorId(f.dataset.id);
  const motivo = fd.get('motivo');
  const data = fd.get('data');
  const falha = (m) => { const e = $('#erro-form'); e.textContent = m; e.hidden = false; };
  if (!motivo) return falha('Escolha se o animal foi vendido ou se morreu.');
  if (!data) return falha('Informe a data.');

  const obj = { ...a, status: motivo, dataSaida: data, obsSaida: (fd.get('obs') || '').trim() };
  if (motivo === 'vendido') {
    const txt = String(fd.get('valor') || '').trim();
    let centavos = 0;
    if (txt) {
      const n = parseMoeda(txt);
      if (Number.isNaN(n) || n < 0) return falha('Valor da venda inválido. Use números, como 3500 ou 3.500,00.');
      centavos = Math.round(n * 100);
    }
    obj.valorVenda = centavos;
    obj.comprador = (fd.get('comprador') || '').trim();
    if (centavos > 0 && fd.get('lancar')) {
      const idLanc = await DB.salvar('lancamentos', {
        tipo: 'receita', data, categoria: 'Venda de animais', valor: centavos,
        descricao: `Venda de ${a.nome}${a.brinco ? ` (brinco ${a.brinco})` : ''}`, obs: obj.comprador ? `Comprador: ${obj.comprador}` : '',
        origemAnimalId: a.id,
      });
      obj.lancamentoId = idLanc;
    }
  } else {
    obj.causa = (fd.get('causa') || '').trim();
  }
  await DB.salvar('animais', obj);
  fecharModal();
  toast(motivo === 'vendido' ? `${a.nome} saiu do rebanho como vendido` : `${a.nome} saiu do rebanho: registrado como morte`);
  await atualizar();
}

/* ==========================================================
   TELA: LEITE (pesagem)
   ========================================================== */
function viewLeite() {
  const { dataLeite: dia, turno } = estado;
  const lac = lactantes();
  const idsLac = new Set(lac.map((a) => a.id));
  const doTurno = estado.pesagens.filter((p) => p.data === dia && p.turno === turno);
  const pesadasIds = new Set(doTurno.filter((p) => idsLac.has(p.animalId)).map((p) => p.animalId));
  const totalTurno = soma(doTurno, 'gramas');
  const pct = lac.length ? Math.round(pesadasIds.size / lac.length * 100) : 0;

  const filtro = estado.filtroLeite;
  const mostrar = lac.filter((a) => filtro === 'todas' || (filtro === 'faltam' ? !pesadasIds.has(a.id) : pesadasIds.has(a.id)));
  const chip = (k, r, n) => `<button class="chip ${filtro === k ? 'on' : ''}" data-acao="filtro-leite" data-f="${k}">${r} <span>${n}</span></button>`;

  const datas = [...new Set(estado.pesagens.map((p) => p.data))].sort().reverse().slice(0, 14);
  const historico = datas.map((d) => {
    const dp = estado.pesagens.filter((p) => p.data === d);
    return { d, manha: soma(dp.filter((p) => p.turno === 'manha'), 'gramas'), tarde: soma(dp.filter((p) => p.turno === 'tarde'), 'gramas'), total: soma(dp, 'gramas'), vacas: new Set(dp.map((p) => p.animalId)).size };
  });

  return `
  <section class="pagina">
    <header class="cabecalho"><div><h1>Pesagem do leite</h1><p class="sub">Toque na vaca para anotar quanto ela deu</p></div></header>

    <div class="painel painel-leite">
      <div class="controles-leite">
        <label class="campo-data">Data
          <input id="leite-data" type="date" value="${dia}" max="${dataISO()}" data-muda="leite-data"></label>
        <div class="seg" role="group" aria-label="Ordenha">
          <button class="${turno === 'manha' ? 'on' : ''}" data-acao="turno" data-turno="manha">Manhã</button>
          <button class="${turno === 'tarde' ? 'on' : ''}" data-acao="turno" data-turno="tarde">Tarde</button>
        </div>
      </div>
      <div class="total-leite">
        <div><span class="numero-grande">${fmtNum(totalTurno / 1000)}</span><span class="un">kg</span></div>
        <p>${lac.length ? `${pesadasIds.size} de ${lac.length} vacas pesadas na ordenha da ${turno === 'manha' ? 'manhã' : 'tarde'}` : 'Nenhuma vaca em lactação'}</p>
      </div>
      <div class="barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    </div>

    ${lac.length === 0
      ? vazio('🥛', 'Nenhuma vaca em lactação', 'A pesagem lista as vacas cadastradas na categoria “Vaca em lactação”. Cadastre uma ou mude a categoria de uma vaca existente.',
          `<button class="btn primario" data-acao="novo-animal">${ico('mais', 20)} Cadastrar vaca</button>`)
      : `<div class="chips">${chip('todas', 'Todas', lac.length)}${chip('faltam', 'Faltam pesar', lac.length - pesadasIds.size)}${chip('pesadas', 'Já pesadas', pesadasIds.size)}</div>
         ${mostrar.length === 0
            ? vazio(filtro === 'faltam' ? '✅' : '🥛', filtro === 'faltam' ? 'Todas as vacas foram pesadas' : 'Nenhuma vaca pesada ainda', filtro === 'faltam' ? 'Nada pendente nesta ordenha.' : 'Toque em “Todas” e escolha uma vaca para começar.')
            : `<div class="grade-vacas">${mostrar.map((a) => {
                const p = pesagemDe(a.id, dia, turno);
                return `<button class="vaca ${p ? 'pesada' : ''}" data-acao="pesar" data-id="${a.id}">
                  <span class="furo" aria-hidden="true"></span>
                  ${a.brinco
                    ? `<span class="vaca-num">${esc(a.brinco)}</span><span class="vaca-nome">${esc(a.nome)}</span>`
                    : `<span class="vaca-num sem-brinco">${esc(a.nome)}</span>`}
                  <span class="vaca-leite">${p ? `${ico('check', 16)} ${fmtKg(p.gramas)}` : 'Toque para pesar'}</span>
                </button>`;
              }).join('')}</div>`}`}

    ${historico.length ? `
    <div class="painel">
      <div class="painel-topo"><h2>Produção dos últimos dias</h2></div>
      <ul class="linhas">
        ${historico.map((h) => `<li><button class="linha-btn" data-acao="ir-dia" data-dia="${h.d}">
          <span class="linha-info"><b>${fmtDataLonga(h.d)}</b><small>Manhã ${fmtKg(h.manha)}, tarde ${fmtKg(h.tarde)}, ${h.vacas} ${h.vacas === 1 ? 'vaca' : 'vacas'}</small></span>
          <b class="valor-dia">${fmtKg(h.total)}</b></button></li>`).join('')}
      </ul>
    </div>` : ''}
  </section>`;
}

function abrirPesagem(id) {
  const a = animalPorId(id);
  if (!a) return;
  const { dataLeite: dia, turno } = estado;
  const atual = pesagemDe(id, dia, turno);
  const ultima = estado.pesagens
    .filter((p) => p.animalId === id && !(p.data === dia && p.turno === turno))
    .sort((x, y) => (y.data + y.turno).localeCompare(x.data + x.turno))[0];
  abrirModal(`
    ${topoModal(esc(a.nome))}
    <div class="ficha-topo">${brincoHTML(a.brinco)}<span class="suave">${fmtData(dia)}, ordenha da ${turno === 'manha' ? 'manhã' : 'tarde'}</span></div>
    <form data-form="pesagem" data-id="${a.id}" novalidate>
      <div class="campo"><label for="f-peso">Leite pesado</label>
        <div class="com-sufixo grande"><input id="f-peso" name="peso" type="text" inputmode="decimal" placeholder="0,0" autocomplete="off" value="${atual ? numParaInput(atual.gramas / 1000) : ''}"><span>kg</span></div></div>
      ${ultima ? `<p class="suave">Última pesagem: <b>${fmtKg(ultima.gramas)}</b> em ${fmtData(ultima.data)}</p>` : ''}
      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes pilha">
        <button type="submit" name="a" value="proxima" class="btn primario">Salvar e ir para a próxima</button>
        <button type="submit" name="a" value="salvar" class="btn">Salvar</button>
        ${atual ? `<button type="button" class="btn perigo-suave" data-acao="remover-pesagem" data-id="${atual.id}">Remover esta pesagem</button>` : ''}
      </div>
    </form>`, { classe: 'pequena' });
  setTimeout(() => { const el = $('#f-peso'); if (el) { el.focus(); el.select(); } }, 80);
}

async function salvarPesagem(f, botao) {
  const fd = new FormData(f);
  const id = f.dataset.id;
  const { dataLeite: dia, turno } = estado;
  const falha = (m) => { const e = $('#erro-form'); e.textContent = m; e.hidden = false; };
  const kg = parsePeso(fd.get('peso'));
  if (Number.isNaN(kg)) return falha('Digite o peso do leite, por exemplo 12,5.');
  if (kg <= 0) return falha('O peso precisa ser maior que zero.');
  if (kg > 100) return falha('Esse valor parece alto demais para uma vaca. Confira se digitou certo.');
  const existente = pesagemDe(id, dia, turno);
  await DB.salvar('pesagens', { ...(existente || {}), animalId: id, data: dia, turno, gramas: Math.round(kg * 1000) });
  await carregar();
  fecharModal();
  if (botao && botao.value === 'proxima') {
    const lista = lactantes();
    const pos = lista.findIndex((a) => a.id === id);
    const proxima = [...lista.slice(pos + 1), ...lista.slice(0, pos)].find((a) => !pesagemDe(a.id, dia, turno));
    render();
    if (proxima) abrirPesagem(proxima.id);
    else toast('Todas as vacas desta ordenha foram pesadas');
  } else {
    toast('Pesagem salva');
    render();
  }
}

/* ==========================================================
   TELA: CALENDÁRIO (partos, secagens e desmames) e avisos
   ========================================================== */
const TIPOS_EV = {
  parto:   { plural: 'Partos',   icone: '🍼' },
  secagem: { plural: 'Secagens', icone: '⏳' },
  desmame: { plural: 'Desmames', icone: '🌾' },
};

function subtituloEvento(e) {
  const a = e.animal;
  let resto;
  if (e.tipo === 'parto') resto = a.repData ? `${tituloRepro(a).toLowerCase()} em ${fmtData(a.repData)}` : 'previsão informada no cadastro';
  else if (e.tipo === 'secagem') resto = `parto previsto para ${fmtData(partoDe(a))}`;
  else resto = `${a.desmameDias} dias de vida`;
  return a.brinco ? `Brinco ${esc(a.brinco)}, ${resto}` : resto.charAt(0).toUpperCase() + resto.slice(1);
}

function eventoLinhaHTML(e) {
  const t = TIPOS_EV[e.tipo];
  const cls = e.dias < 0 ? 'alerta' : e.dias === 0 ? 'hoje' : '';
  return `<li><button class="linha-btn ev-${e.tipo}" data-acao="ver-animal" data-id="${e.animal.id}">
    <span class="ev-ico" aria-hidden="true">${t.icone}</span>
    <span class="linha-info"><b>${esc(tituloEvento(e))}</b><small>${subtituloEvento(e)}</small></span>
    <span class="ev-quando"><span class="selo ${cls}">${prazoTexto(e.dias, true)}</span><small>${fmtData(e.data)}</small></span>
  </button></li>`;
}

// Painel do Início: eventos atrasados e dos próximos 30 dias
function painelCalendario(lista) {
  const urgente = lista.some((e) => e.dias <= 1);
  return `<div class="painel ${urgente ? 'destaque-cal' : ''}">
    <div class="painel-topo"><h2>${urgente ? 'Precisa de atenção' : 'Calendário dos próximos 30 dias'}</h2>
      <button class="link" data-acao="ir" data-rota="calendario">Abrir calendário</button></div>
    <ul class="linhas">${lista.slice(0, 6).map(eventoLinhaHTML).join('')}</ul>
    ${lista.length > 6 ? `<p class="suave pequeno mais-cal">e mais ${lista.length - 6} no calendário</p>` : ''}
  </div>`;
}

function cartaoAvisos() {
  if (!('Notification' in window)) {
    if (ehIphone() && !instaladoComoApp()) return cartaoIphone();
    return '';
  }
  if (Notification.permission === 'denied') {
    return `<div class="aviso"><div><strong>Os avisos estão bloqueados</strong>
      <span>Para receber avisos, libere as notificações deste site nas configurações do navegador ou do celular.</span></div></div>`;
  }
  if (Notification.permission !== 'granted') {
    return `<div class="aviso"><div><strong>Receba avisos no celular</strong>
      <span>O app manda uma notificação, como uma mensagem, quando for dia de parto, secagem ou desmame. Ela chega todo dia de manhã, mesmo com o app fechado.</span></div>
      <button class="btn primario" data-acao="ativar-avisos">Ativar avisos</button></div>`;
  }
  if (estado.push === 'ligado') {
    return `<div class="aviso aviso-cadastro"><div><strong>Avisos ligados neste aparelho</strong>
      <span>A notificação chega por volta das ${HORA_AVISO_PUSH}h, mesmo com o app fechado, quando houver algo para hoje, para amanhã ou atrasado.</span></div>
      <button class="btn" data-acao="testar-avisos" ${estado.testandoPush ? 'disabled' : ''}>${estado.testandoPush ? 'Enviando…' : 'Enviar aviso de teste'}</button></div>`;
  }
  if (estado.push === 'iphone' || (estado.push === 'sem-suporte' && ehIphone())) return cartaoIphone();
  if (estado.push === 'sem-suporte') {
    return `<div class="aviso"><div><strong>Este navegador só avisa com o app aberto</strong>
      <span>Para receber a notificação com o app fechado, use o Chrome, o Edge ou o Firefox, ou instale o app no celular.</span></div></div>`;
  }
  if (estado.push === 'erro') {
    return `<div class="aviso"><div><strong>Os avisos com o app fechado ainda não foram ligados</strong>
      <span>Confira a internet e tente de novo.</span></div>
      <button class="btn primario" data-acao="ativar-avisos">Tentar de novo</button></div>`;
  }
  return '';
}

function cartaoIphone() {
  return `<div class="aviso"><div><strong>No iPhone, instale o app para receber avisos</strong>
    <span>No Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Abra o app pelo ícone novo e toque em "Ativar avisos" aqui no Calendário (iOS 16.4 ou mais novo).</span></div></div>`;
}

function viewCalendario() {
  const todos = eventosDoRebanho(estado.animais);
  const filtro = estado.filtroCal;
  const lista = filtro === 'todos' ? todos : todos.filter((e) => e.tipo === filtro);
  const cab = `<header class="cabecalho"><div><h1>Calendário</h1><p class="sub">Partos, secagens e desmames do rebanho</p></div></header>`;

  if (!todos.length) {
    return `<section class="pagina">${cab}${cartaoAvisos()}
      <div class="painel">${vazio('📅', 'Nenhuma data no calendário ainda',
        'Informe a inseminação ou cobertura das vacas e os dias de desmame dos bezerros. O app calcula o parto e a secagem e avisa quando chegar o dia.',
        `<button class="btn primario" data-acao="novo-animal">${ico('mais', 20)} Cadastrar animal</button>`)}</div></section>`;
  }

  const atencao = lista.filter((e) => e.dias <= 7);
  const contar = (t) => todos.filter((e) => e.tipo === t).length;
  const chip = (k, r, n) => `<button class="chip ${filtro === k ? 'on' : ''}" data-acao="filtro-cal" data-f="${k}">${r} <span>${n}</span></button>`;

  // Grade do mês
  const mes = estado.mesCal;
  const [ano, m] = mes.split('-').map(Number);
  const diasNoMes = new Date(ano, m, 0).getDate();
  const inicio = new Date(ano, m - 1, 1).getDay();
  const hoje = dataISO();
  const porDia = {};
  lista.forEach((e) => { (porDia[e.data] = porDia[e.data] || []).push(e); });
  let celulas = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => `<span class="cal-sem">${d}</span>`).join('');
  for (let i = 0; i < inicio; i++) celulas += '<span></span>';
  for (let d = 1; d <= diasNoMes; d++) {
    const iso = `${mes}-${pad(d)}`;
    const ev = porDia[iso] || [];
    const tipos = [...new Set(ev.map((e) => e.tipo))];
    const rotulo = ev.length ? `${fmtDataLonga(iso)}: ${ev.length} ${ev.length === 1 ? 'evento' : 'eventos'}` : fmtDataLonga(iso);
    celulas += `<button class="cal-dia ${ev.length ? 'tem' : ''} ${iso === hoje ? 'hoje' : ''} ${iso === estado.diaCal ? 'sel' : ''}" data-acao="dia-cal" data-dia="${iso}" aria-label="${rotulo}" aria-pressed="${iso === estado.diaCal}"><span>${d}</span><span class="pontos">${tipos.map((t) => `<i class="p-${t}"></i>`).join('')}</span></button>`;
  }

  const doRecorte = estado.diaCal ? lista.filter((e) => e.data === estado.diaCal) : lista.filter((e) => e.data.startsWith(mes));
  const tituloLista = estado.diaCal ? fmtDataLonga(estado.diaCal) : nomeMes(mes);
  const vazioLista = estado.diaCal ? 'Nenhum evento neste dia.' : `Nenhum evento em ${nomeMes(mes)}.`;

  return `
  <section class="pagina">
    ${cab}
    ${cartaoAvisos()}
    ${atencao.length ? `<div class="painel ${atencao.some((e) => e.dias <= 1) ? 'destaque-cal' : ''}">
      <div class="painel-topo"><h2>Precisa de atenção</h2><span class="suave pequeno">Atrasados e próximos 7 dias</span></div>
      <ul class="linhas">${atencao.map(eventoLinhaHTML).join('')}</ul></div>` : ''}
    <div class="chips">${chip('todos', 'Todos', todos.length)}${chip('parto', 'Partos', contar('parto'))}${chip('secagem', 'Secagens', contar('secagem'))}${chip('desmame', 'Desmames', contar('desmame'))}</div>
    <div class="cal-layout">
      <div class="painel">
        <div class="seletor-mes">
          <button class="btn-icone" data-acao="mes-cal" data-delta="-1" aria-label="Mês anterior">${ico('esq')}</button>
          <strong>${nomeMes(mes)}</strong>
          <button class="btn-icone" data-acao="mes-cal" data-delta="1" aria-label="Próximo mês">${ico('dir')}</button>
        </div>
        <div class="cal-grade">${celulas}</div>
        <div class="legenda">
          <span><i class="p-parto"></i>Parto</span><span><i class="p-secagem"></i>Secagem</span><span><i class="p-desmame"></i>Desmame</span>
          <button class="link" data-acao="hoje-cal">Ir para hoje</button>
        </div>
        <p class="suave pequeno">Parto: ${GESTACAO_DIAS} dias depois da inseminação ou cobertura. Secagem: ${SECAGEM_ANTES_DIAS} dias antes do parto. Desmame: dias de vida definidos no cadastro do bezerro.</p>
      </div>
      <div class="painel sem-pad">
        <div class="painel-topo com-pad"><h2>${tituloLista}</h2>${estado.diaCal ? `<button class="link" data-acao="dia-cal" data-dia="${estado.diaCal}">Ver o mês todo</button>` : ''}</div>
        ${doRecorte.length ? `<ul class="linhas">${doRecorte.map(eventoLinhaHTML).join('')}</ul>` : `<p class="vazio-mini">${vazioLista}</p>`}
      </div>
    </div>
  </section>`;
}

/* ---------- Avisos no aparelho ---------- */
const HORA_AVISO_PUSH = 7; // mesma hora do envio automático do servidor
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instaladoComoApp = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

// Aviso mostrado na hora em que o app abre. Só é usado quando o aparelho não recebe os avisos do servidor.
async function avisarNoAparelho(forcar = false) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (estado.push === 'ligado' && !forcar) return; // o servidor já manda a notificação do dia
    const lista = eventosDoRebanho(estado.animais).filter((e) => e.dias <= 1);
    if (!lista.length) return;
    const assinatura = `${dataISO()}|${lista.map((e) => e.tipo + e.animal.id).join(',')}`;
    try { if (!forcar && localStorage.getItem('ultimoAviso') === assinatura) return; } catch (e) { /* ignora */ }
    const msg = resumoAvisos(lista);
    const opcoes = { body: msg.corpo, icon: 'icons/icon-192.png', tag: `avisos-${dataISO()}`, data: { url: './index.html#/calendario' } };
    const reg = await registroSW();
    if (reg) await reg.showNotification(msg.titulo, opcoes); else new Notification(msg.titulo, opcoes);
    try { localStorage.setItem('ultimoAviso', assinatura); } catch (e) { /* ignora */ }
  } catch (e) { console.warn('Não foi possível mostrar o aviso.', e); }
}

async function registroSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 4000))]);
}

// Reserva: em alguns aparelhos (Android, app instalado) o navegador acorda o app de tempos em tempos.
async function registrarAvisosSegundoPlano() {
  try {
    if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg && 'periodicSync' in reg) await reg.periodicSync.register('verificar-datas', { minInterval: 12 * 3600 * 1000 });
  } catch (e) { /* sem verificação em segundo plano */ }
}

async function apiPush(caminho, corpo) {
  const token = await Conta.token();
  if (!token) throw new Error('Entre na sua conta para ligar os avisos.');
  const res = await fetch(caminho, {
    method: 'POST', cache: 'no-store',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(corpo || {}),
  });
  let j = {};
  try { j = await res.json(); } catch (e) { /* sem corpo */ }
  if (!res.ok) throw new Error(j.erro || `Erro ${res.status}`);
  return j;
}

function chaveBytes(b64) {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function mesmaChave(inscricao, chave) {
  try {
    const atual = inscricao.options && inscricao.options.applicationServerKey;
    if (!atual) return true;
    const a = new Uint8Array(atual), b = chaveBytes(chave);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  } catch (e) { return true; }
}

// Inscreve este aparelho para receber as notificações do servidor (mesmo com o app fechado).
// Roda ao ativar os avisos e sempre que o app abre, para manter a inscrição e o fuso horário em dia.
async function ligarPush() {
  if (!estado.conta || !('Notification' in window) || Notification.permission !== 'granted') return false;
  const reg = await registroSW();
  if (!reg || !('pushManager' in reg)) {
    estado.push = ehIphone() && !instaladoComoApp() ? 'iphone' : 'sem-suporte';
    return false;
  }
  try {
    const r = await fetch('/api/push/chave', { cache: 'no-store' });
    if (!r.ok) throw new Error(`Erro ${r.status}`);
    const { chave } = await r.json();
    let insc = await reg.pushManager.getSubscription();
    if (insc && !mesmaChave(insc, chave)) { await insc.unsubscribe(); insc = null; }
    if (!insc) insc = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(chave) });
    let fuso = 'America/Sao_Paulo';
    try { fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || fuso; } catch (e) { /* padrão */ }
    await apiPush('/api/push/assinar', { assinatura: insc.toJSON(), fuso });
    estado.push = 'ligado';
    return true;
  } catch (e) {
    console.warn('Não foi possível ligar os avisos com o app fechado.', e);
    estado.push = navigator.onLine ? 'erro' : estado.push;
    return false;
  }
}

// Ao sair da conta: este aparelho para de receber os avisos dela.
async function desligarPush(avisarServidor) {
  estado.push = '';
  try {
    const reg = await registroSW();
    const insc = reg && 'pushManager' in reg ? await reg.pushManager.getSubscription() : null;
    if (!insc) return;
    if (avisarServidor) { try { await apiPush('/api/push/cancelar', { endpoint: insc.endpoint }); } catch (e) { /* o servidor limpa sozinho */ } }
    await insc.unsubscribe();
  } catch (e) { /* ignora */ }
}

async function ativarAvisos() {
  if (!('Notification' in window)) {
    return toast(ehIphone() ? 'No iPhone, instale o app na Tela de Início para receber avisos.' : 'Este navegador não permite avisos.', 'erro');
  }
  const r = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (r === 'granted') {
    const ok = await ligarPush();
    await registrarAvisosSegundoPlano();
    if (ok) {
      toast('Avisos ligados. Enviando uma notificação de teste…');
      await testarAvisos(true);
    } else {
      toast(estado.push === 'erro' ? 'Não foi possível ligar os avisos agora. Confira a internet e tente de novo.' : 'Avisos ativados só com o app aberto neste navegador.', estado.push === 'erro' ? 'erro' : 'ok');
      await avisarNoAparelho(true);
    }
  } else {
    toast('Os avisos não foram ativados. Libere as notificações deste site nas configurações do navegador.', 'erro');
  }
  render();
}

// Pede ao servidor para mandar agora a notificação para este aparelho.
async function testarAvisos(silencioso = false) {
  estado.testandoPush = true;
  if (!silencioso) render();
  try {
    const reg = await registroSW();
    const insc = reg && 'pushManager' in reg ? await reg.pushManager.getSubscription() : null;
    if (!insc) { estado.push = ''; await ligarPush(); }
    await apiPush('/api/push/teste', { endpoint: insc ? insc.endpoint : '' });
    if (!silencioso) toast('Aviso enviado. A notificação aparece em alguns segundos.');
  } catch (e) {
    toast(e.message || 'Não foi possível enviar o aviso de teste.', 'erro');
  } finally {
    estado.testandoPush = false;
    render();
  }
}

/* ==========================================================
   TELA: FINANCEIRO
   ========================================================== */
function viewFinanceiro() {
  const mes = estado.mesFin;
  const r = resumoMes(mes);
  const porCat = {};
  r.itens.filter((l) => l.tipo === 'despesa').forEach((l) => { porCat[l.categoria] = (porCat[l.categoria] || 0) + l.valor; });
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);

  const ordenados = [...r.itens].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const grupos = [];
  ordenados.forEach((l) => {
    const g = grupos[grupos.length - 1];
    if (g && g.data === l.data) g.itens.push(l); else grupos.push({ data: l.data, itens: [l] });
  });

  return `
  <section class="pagina">
    <header class="cabecalho">
      <div><h1>Financeiro</h1><p class="sub">Despesas e receitas da fazenda</p></div>
      <div class="grupo-btn">
        <button class="btn primario" data-acao="novo-lanc" data-tipo="despesa">${ico('mais', 20)} Despesa</button>
        <button class="btn" data-acao="novo-lanc" data-tipo="receita">${ico('mais', 20)} Receita</button>
      </div>
    </header>

    <div class="seletor-mes">
      <button class="btn-icone" data-acao="mes" data-delta="-1" aria-label="Mês anterior">${ico('esq')}</button>
      <strong>${nomeMes(mes)}</strong>
      <button class="btn-icone" data-acao="mes" data-delta="1" aria-label="Próximo mês">${ico('dir')}</button>
    </div>

    <div class="tres">
      <div class="painel"><span class="rot">Despesas</span><b class="valor neg">${brl(r.despesas)}</b></div>
      <div class="painel"><span class="rot">Receitas</span><b class="valor pos">${brl(r.receitas)}</b></div>
      <div class="painel destaque-saldo"><span class="rot">Saldo do mês</span><b class="valor ${r.saldo < 0 ? 'neg' : 'pos'}">${brl(r.saldo)}</b></div>
    </div>

    ${cats.length ? `<div class="painel">
      <div class="painel-topo"><h2>Para onde foi o dinheiro</h2></div>
      <ul class="por-cat">${cats.map(([nome, v]) => `<li>
        <div class="por-cat-topo"><span>${iconeFin('despesa', nome)} ${esc(nome)}</span><b>${brl(v)}</b></div>
        <div class="barra fina"><i style="width:${Math.max(2, Math.round(v / r.despesas * 100))}%"></i></div></li>`).join('')}</ul>
    </div>` : ''}

    <div class="painel sem-pad">
      ${grupos.length === 0
        ? vazio('🧾', 'Nenhum lançamento neste mês', 'Anote a primeira despesa, como ração, vacina ou energia, para acompanhar os gastos.',
            `<button class="btn primario" data-acao="novo-lanc" data-tipo="despesa">${ico('mais', 20)} Anotar despesa</button>`)
        : grupos.map((g) => `
          <div class="dia-grupo"><h3>${fmtDataLonga(g.data)}</h3>
          <ul class="linhas">${g.itens.map((l) => `<li><button class="linha-btn" data-acao="editar-lanc" data-id="${l.id}">
            <span class="lanc-ico">${iconeFin(l.tipo, l.categoria)}</span>
            <span class="linha-info"><b>${esc(l.descricao)}</b><small>${esc(l.categoria)}</small></span>
            <b class="valor-lanc ${l.tipo === 'despesa' ? 'neg' : 'pos'}">${l.tipo === 'despesa' ? '−' : '+'} ${brl(l.valor)}</b>
          </button></li>`).join('')}</ul></div>`).join('')}
    </div>
  </section>`;
}

function opcoesCategoria(tipo, selecionada) {
  return CAT_FIN[tipo].map(([n]) => `<option ${n === selecionada ? 'selected' : ''}>${esc(n)}</option>`).join('');
}

function formLanc(tipoInicial, id) {
  const l = id ? estado.lancamentos.find((x) => x.id === id) : null;
  const tipo = l ? l.tipo : tipoInicial;
  abrirModal(`
    ${topoModal(l ? 'Editar lançamento' : 'Novo lançamento')}
    <form data-form="lanc" data-id="${l ? l.id : ''}" novalidate>
      <div class="opcoes duas">
        <label class="opcao op-despesa"><input type="radio" name="tipo" value="despesa" data-muda="lanc-tipo" ${tipo === 'despesa' ? 'checked' : ''}><span><b>Despesa</b><small>Dinheiro que saiu</small></span></label>
        <label class="opcao op-receita"><input type="radio" name="tipo" value="receita" data-muda="lanc-tipo" ${tipo === 'receita' ? 'checked' : ''}><span><b>Receita</b><small>Dinheiro que entrou</small></span></label>
      </div>
      <div class="campo"><label for="f-desc">Descrição</label>
        <input id="f-desc" name="descricao" type="text" maxlength="80" placeholder="Ex.: Saco de ração 40 kg" value="${esc(l && l.descricao)}" autocomplete="off"></div>
      <div class="par">
        <div class="campo"><label for="f-valor">Valor em R$</label>
          <input id="f-valor" name="valor" type="text" inputmode="decimal" placeholder="0,00" value="${l ? numParaInput((l.valor / 100).toFixed(2)) : ''}" autocomplete="off"></div>
        <div class="campo"><label for="f-data">Data</label>
          <input id="f-data" name="data" type="date" value="${l ? l.data : dataISO()}"></div>
      </div>
      <div class="campo"><label for="f-cat">Categoria</label>
        <select id="f-cat" name="categoria">${opcoesCategoria(tipo, l && l.categoria)}</select></div>
      <div class="campo"><label for="f-obs-l">Observações (opcional)</label>
        <textarea id="f-obs-l" name="obs" rows="2" maxlength="300">${esc(l && l.obs)}</textarea></div>
      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes">
        ${l ? `<button type="button" class="btn perigo-suave" data-acao="excluir-lanc" data-id="${l.id}">${ico('lixeira', 18)} Excluir</button>` : `<button type="button" class="btn" data-acao="fechar">Cancelar</button>`}
        <button type="submit" class="btn primario">${l ? 'Salvar alterações' : 'Salvar lançamento'}</button>
      </div>
    </form>`);
  setTimeout(() => { const el = $('#f-desc'); if (el && !l) el.focus(); }, 60);
}

async function salvarLanc(f) {
  const fd = new FormData(f);
  const id = f.dataset.id || null;
  const falha = (m) => { const e = $('#erro-form'); e.textContent = m; e.hidden = false; };
  const descricao = (fd.get('descricao') || '').trim();
  const n = parseMoeda(fd.get('valor'));
  const data = fd.get('data');
  if (!descricao) return falha('Descreva o lançamento, por exemplo “Ração” ou “Vacina”.');
  if (Number.isNaN(n)) return falha('Digite o valor, como 150 ou 1.250,90.');
  if (n <= 0) return falha('O valor precisa ser maior que zero.');
  if (!data) return falha('Informe a data.');
  const antigo = id ? estado.lancamentos.find((x) => x.id === id) : null;
  await DB.salvar('lancamentos', {
    ...(antigo || {}), tipo: fd.get('tipo'), descricao, valor: Math.round(n * 100), data,
    categoria: fd.get('categoria'), obs: (fd.get('obs') || '').trim(),
  });
  estado.mesFin = data.slice(0, 7);
  fecharModal();
  toast(antigo ? 'Lançamento atualizado' : 'Lançamento salvo');
  await atualizar();
}

/* ==========================================================
   TELA: BACKUP
   ========================================================== */
const emModoApp = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

function viewBackup() {
  let ultimo = '';
  try { const u = localStorage.getItem('ultimoBackup'); if (u) ultimo = new Date(Number(u)).toLocaleDateString('pt-BR'); } catch (e) { /* ignora */ }
  const instalar = emModoApp()
    ? `<p class="suave">Você já está usando o app instalado.</p>`
    : estado.instalador
      ? `<button class="btn primario" data-acao="instalar">Instalar neste aparelho</button>`
      : `<ul class="passos">
          <li><b>Android (Chrome):</b> menu ⋮ e depois “Instalar app”.</li>
          <li><b>iPhone (Safari):</b> botão Compartilhar e depois “Adicionar à Tela de Início”.</li>
          <li><b>Computador (Chrome ou Edge):</b> ícone de instalar na barra de endereço.</li></ul>
         <p class="suave">Se a opção não aparecer, abra o app pelo link publicado (com https).</p>`;
  return `
  <section class="pagina estreita">
    <header class="cabecalho"><div><h1>Backup e dados</h1><p class="sub">Seus registros ficam na nuvem, ligados à sua conta</p></div></header>

    <div class="painel painel-perfil">
      <span class="avatar-perfil grande">${estado.perfil ? esc(iniciais(estado.perfil.produtor)) : ico('usuario', 26)}</span>
      <div class="perfil-txt">
        ${estado.perfil
          ? `<b>${esc(estado.perfil.produtor)}</b><small>${esc(estado.perfil.fazenda)}</small>`
          : '<b>Cadastro não feito</b><small>Informe o nome do produtor e da fazenda</small>'}
      </div>
      <button class="btn" data-acao="editar-perfil">${estado.perfil ? `${ico('editar', 18)} Editar` : `${ico('usuario', 18)} Fazer cadastro`}</button>
    </div>

    <div class="painel">
      <div class="painel-topo"><h2>Cópia de segurança</h2></div>
      <p>Seus dados já ficam guardados na nuvem e aparecem em todos os aparelhos em que você entrar. Se quiser uma cópia extra, baixe o arquivo. ${ultimo ? `Último backup: <b>${ultimo}</b>.` : ''}</p>
      <div class="acoes esquerda">
        <button class="btn primario" data-acao="exportar">${ico('baixar', 18)} Baixar backup</button>
        <button class="btn" data-acao="importar">${ico('subir', 18)} Restaurar de um arquivo</button>
        <input type="file" id="arq-backup" accept="application/json,.json" data-muda="importar" hidden>
      </div>
      <p class="suave pequeno">Restaurar substitui todos os dados da conta pelos do arquivo, em todos os aparelhos. Backups antigos também servem.</p>
    </div>
    ${painelLegado()}

    <div class="painel">
      <div class="painel-topo"><h2>Instalar como app</h2></div>
      ${instalar}
    </div>

    <div class="painel">
      <div class="painel-topo"><h2>Armazenamento</h2></div>
      <dl class="info">
        ${linhaInfo('Animais no rebanho', String(ativos().length))}
        ${linhaInfo('Baixas registradas', String(baixas().length))}
        ${linhaInfo('Lançamentos financeiros', String(estado.lancamentos.length))}
        ${linhaInfo('Pesagens de leite', String(estado.pesagens.length))}
        ${linhaInfo('Sincronização', textoSync().titulo)}
        ${linhaInfo('Alterações aguardando envio', String(estado.sync.pendentes || 0))}
        ${estado.protegido === null ? '' : linhaInfo('Proteção contra limpeza automática', estado.protegido ? 'Ativada' : 'Não garantida pelo navegador')}
        ${'Notification' in window ? linhaInfo('Avisos no aparelho', Notification.permission === 'granted' ? (estado.push === 'ligado' ? 'Ativados (chegam com o app fechado)' : 'Ativados (só com o app aberto)') : Notification.permission === 'denied' ? 'Bloqueados' : 'Desativados') : ''}
      </dl>
    </div>

    <div class="painel zona-perigo">
      <div class="painel-topo"><h2>Apagar tudo</h2></div>
      <p>Remove animais, financeiro e pesagens da sua conta, em todos os aparelhos. Faça um backup antes.</p>
      <button class="btn perigo-suave" data-acao="apagar-tudo">${ico('lixeira', 18)} Apagar todos os dados</button>
    </div>
  </section>`;
}

async function exportarBackup() {
  const dados = await DB.exportar();
  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `fazenda-backup-${dataISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  try { localStorage.setItem('ultimoBackup', String(Date.now())); } catch (e) { /* ignora */ }
  toast('Backup baixado. Guarde o arquivo em um lugar seguro.');
  render();
}

async function importarArquivo(input) {
  const arq = input.files[0];
  input.value = '';
  if (!arq) return;
  let dados;
  try { dados = JSON.parse(await arq.text()); } catch (e) { return toast('Esse arquivo não é um backup válido.', 'erro'); }
  if (!dados || dados.app !== 'minha-fazenda' || !Array.isArray(dados.animais) || !Array.isArray(dados.lancamentos) || !Array.isArray(dados.pesagens)) {
    return toast('Esse arquivo não é um backup deste app.', 'erro');
  }
  const ok = await confirmar({
    titulo: 'Restaurar este backup?',
    texto: `O arquivo tem ${dados.animais.length} animais, ${dados.lancamentos.length} lançamentos e ${dados.pesagens.length} pesagens. Todos os dados atuais da conta serão substituídos, em todos os aparelhos.`,
    ok: 'Restaurar', perigo: true,
  });
  if (!ok) return;
  await DB.importar(dados);
  toast('Backup restaurado');
  await atualizar();
}

function confirmarApagarTudo() {
  abrirModal(`
    <h2>Apagar todos os dados?</h2>
    <p class="texto-modal">Isso remove todo o rebanho, o financeiro e as pesagens da sua conta, em todos os aparelhos, e não tem como desfazer. Para continuar, digite <b>APAGAR</b>.</p>
    <form data-form="apagar" novalidate>
      <div class="campo"><input name="palavra" type="text" autocomplete="off" autocapitalize="characters" aria-label="Digite APAGAR"></div>
      <p class="erro-form" id="erro-form" role="alert" hidden></p>
      <div class="acoes"><button type="button" class="btn" data-acao="fechar">Cancelar</button>
        <button type="submit" class="btn perigo">Apagar tudo</button></div>
    </form>`, { classe: 'pequena' });
}

/* ==========================================================
   CADASTRO DO PRODUTOR (fica salvo na conta, junto com o backup)
   ========================================================== */
function primeiroNome(nome) { return String(nome || '').trim().split(/\s+/)[0] || ''; }
function iniciais(nome) {
  const p = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return ((p[0][0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
function cadastroAdiado() { try { return localStorage.getItem('cadastroDepois') === '1'; } catch (e) { return false; } }
const precisaCadastro = () => !estado.perfil && !cadastroAdiado();

const camposPerfil = (p = {}) => `
  <div class="campo"><label for="f-produtor">Nome do produtor</label>
    <input id="f-produtor" name="produtor" type="text" maxlength="80" autocomplete="name" autocapitalize="words"
      placeholder="Ex.: João da Silva" value="${esc(p.produtor)}" required></div>
  <div class="campo"><label for="f-fazenda">Nome da fazenda</label>
    <input id="f-fazenda" name="fazenda" type="text" maxlength="80" autocomplete="organization" autocapitalize="words"
      placeholder="Ex.: Fazenda Boa Esperança" value="${esc(p.fazenda)}" required></div>
  <p class="erro-form" role="alert" hidden></p>`;

function viewBoasVindas() {
  return `
  <section class="pagina boas-vindas">
    <div class="bv-cartao">
      <div class="bv-arte">
        <div class="bv-marca"><img src="icons/logo.svg" width="52" height="52" alt=""><span>Fazenda Inteligente</span></div>
        <h1>Sua fazenda leiteira na palma da mão.</h1>
        <p>Rebanho, leite, calendário e financeiro em um só lugar, em todos os seus aparelhos.</p>
        <ul class="bv-lista">
          <li><span>🐄</span> Rebanho organizado pelo número do brinco</li>
          <li><span>🥛</span> Pesagem do leite em cada ordenha</li>
          <li><span>📅</span> Partos, secagem e desmame calculados sozinhos</li>
        </ul>
      </div>
      <form class="bv-form" data-form="perfil" novalidate>
        <span class="passo">Primeiro passo</span>
        <h2>Faça o seu cadastro</h2>
        <p class="suave">Leva menos de um minuto. Os dados ficam guardados na sua conta.</p>
        ${camposPerfil({ produtor: estado.conta ? estado.conta.nome : '' })}
        <button type="submit" class="btn primario largo">Começar ${ico('dir', 20)}</button>
        <div class="bv-rodape">
          <button type="button" class="link" data-acao="importar">Já tenho um backup</button>
          <button type="button" class="link suave-link" data-acao="pular-cadastro">Fazer depois</button>
          <input type="file" id="arq-backup" accept="application/json,.json" data-muda="importar" hidden>
        </div>
      </form>
    </div>
  </section>`;
}

function formPerfil() {
  const p = estado.perfil || {};
  abrirModal(`${topoModal(estado.perfil ? 'Meu cadastro' : 'Fazer cadastro')}
    <form data-form="perfil" novalidate>
      <p class="texto-modal">Esses dados aparecem no app em todos os seus aparelhos e vão junto no backup.</p>
      ${camposPerfil(estado.perfil ? p : { produtor: estado.conta ? estado.conta.nome : '' })}
      <div class="acoes"><button type="button" class="btn" data-acao="fechar">Cancelar</button>
        <button type="submit" class="btn primario">${ico('check', 18)} Salvar</button></div>
    </form>`, { classe: 'pequena' });
  const campo = $('#f-produtor');
  if (campo && matchMedia('(min-width: 640px)').matches) campo.focus();
}

async function salvarPerfil(f) {
  const d = new FormData(f);
  const limpo = (k) => String(d.get(k) || '').trim().replace(/\s+/g, ' ');
  const produtor = limpo('produtor'), fazenda = limpo('fazenda');
  const falta = !produtor ? 'produtor' : !fazenda ? 'fazenda' : '';
  if (falta) {
    const e = $('.erro-form', f);
    e.textContent = falta === 'produtor' ? 'Informe o nome do produtor.' : 'Informe o nome da fazenda.';
    e.hidden = false;
    $(`[name="${falta}"]`, f).focus();
    return;
  }
  const novo = !estado.perfil;
  const agora = new Date().toISOString();
  const perfil = { id: 'produtor', produtor, fazenda, criadoEm: (estado.perfil && estado.perfil.criadoEm) || agora, atualizadoEm: agora };
  await DB.salvar('perfil', perfil);
  estado.perfil = perfil;
  try { localStorage.removeItem('cadastroDepois'); } catch (e) { /* ignora */ }
  fecharModal();
  toast(novo ? `Tudo pronto, ${primeiroNome(produtor)}!` : 'Cadastro atualizado');
  if (novo && f.closest('.boas-vindas')) ir('inicio');
  render();
}

function perfilLateralHTML() {
  const p = estado.perfil;
  return p
    ? `<span class="avatar-perfil">${esc(iniciais(p.produtor))}</span>
       <span class="perfil-txt"><b>${esc(p.produtor)}</b><small>${esc(p.fazenda)}</small></span>${ico('editar', 18)}`
    : `<span class="avatar-perfil">${ico('usuario', 20)}</span>
       <span class="perfil-txt"><b>Fazer cadastro</b><small>Produtor e fazenda</small></span>${ico('dir', 18)}`;
}

// Números que "contam" até o valor quando a tela abre.
function animarNumeros(raiz) {
  if (!window.requestAnimationFrame || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-contar]', raiz).forEach((el) => {
    const fim = Number(el.dataset.contar);
    if (!Number.isFinite(fim) || fim <= 1) return;
    const t0 = performance.now(), dur = Math.min(900, 450 + fim * 8);
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = String(Math.round(fim * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(passo);
    };
    el.textContent = '0';
    requestAnimationFrame(passo);
  });
}

/* ==========================================================
   TELA: CONFIGURAÇÕES (tema claro ou escuro)
   ========================================================== */
const TEMAS = {
  claro: { rotulo: 'Modo claro', desc: 'Fundo claro, bom sob o sol', icone: 'sol', cor: '#17432f', esquema: 'only light' },
  escuro: { rotulo: 'Modo escuro', desc: 'Fundo escuro, descansa a vista', icone: 'lua', cor: '#0b1611', esquema: 'only dark' },
};
function temaAtual() {
  try { return localStorage.getItem('tema') === 'escuro' ? 'escuro' : 'claro'; } catch (e) { return 'claro'; }
}
// Troca as cores do app na hora. Fica guardada neste aparelho (para abrir já na cor certa) e na conta.
function aplicarTema(tema) {
  const t = TEMAS[tema] ? tema : 'claro';
  const raiz = document.documentElement;
  if (t === 'escuro') raiz.setAttribute('data-tema', 'escuro'); else raiz.removeAttribute('data-tema');
  const esquema = $('meta[name="color-scheme"]');
  if (esquema) esquema.content = TEMAS[t].esquema;
  const barra = $('meta[name="theme-color"]');
  if (barra) barra.content = TEMAS[t].cor;
  try { localStorage.setItem('tema', t); } catch (e) { /* sem localStorage: vale só até fechar */ }
}

function viewConfiguracoes() {
  const atual = temaAtual();
  const opcao = (t) => {
    const d = TEMAS[t];
    const on = t === atual;
    return `<button type="button" class="tema-opcao${on ? ' on' : ''}" data-acao="tema" data-tema="${t}" role="radio" aria-checked="${on}">
      <span class="previa-tema previa-${t === 'escuro' ? 'escura' : 'clara'}" aria-hidden="true">
        <i class="pt-lado"></i>
        <span class="pt-corpo"><i class="pt-titulo"></i><i class="pt-cartao"></i><i class="pt-cartao curto"></i></span>
      </span>
      <span class="tema-nome">${ico(d.icone, 20)}<span>${d.rotulo}<small>${d.desc}</small></span>
        <span class="tema-check">${ico('check', 14)}</span></span>
    </button>`;
  };
  return `
  <section class="pagina estreita">
    <header class="cabecalho"><div><h1>Configurações</h1><p class="sub">Ajuste o app do seu jeito</p></div></header>

    <div class="painel">
      <div class="painel-topo"><h2>Cor da interface</h2></div>
      <div class="temas" role="radiogroup" aria-label="Cor da interface">${opcao('claro')}${opcao('escuro')}</div>
      <p class="suave pequeno" style="margin-top:14px">A escolha fica guardada na sua conta e vale para o computador, o tablet e o celular.</p>
    </div>
    ${painelConta()}
  </section>`;
}

/* ==========================================================
   CONTA DO PRODUTOR (Netlify Identity) e SINCRONIZAÇÃO
   ========================================================== */
const SENHA_MIN = 8;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function viewCarregando(texto = 'Buscando os dados da sua conta…') {
  return `<section class="pagina boas-vindas"><div class="carregando-conta" role="status">
    <img src="icons/logo.svg" width="64" height="64" alt="">
    <span class="girando" aria-hidden="true"></span>
    <p>${esc(texto)}</p></div></section>`;
}

function viewConta() {
  const m = estado.telaConta;
  const email = esc(estado.emailConta);
  const aviso = estado.avisoConta ? `<p class="aviso-conta" role="status">${esc(estado.avisoConta)}</p>` : '';
  const abas = `<div class="abas-seg abas-conta" role="tablist">
      <button type="button" role="tab" class="${m === 'entrar' ? 'on' : ''}" data-acao="tela-conta" data-tela="entrar">Entrar</button>
      <button type="button" role="tab" class="${m === 'criar' ? 'on' : ''}" data-acao="tela-conta" data-tela="criar">Criar conta</button></div>`;
  const campoEmail = (auto = 'email') => `<div class="campo"><label for="f-email">E-mail</label>
      <input id="f-email" name="email" type="email" inputmode="email" autocomplete="${auto}" autocapitalize="none" spellcheck="false" maxlength="120" value="${email}" placeholder="voce@exemplo.com" required></div>`;
  const campoSenha = (nome, rotulo, auto) => `<div class="campo"><label for="f-${nome}">${rotulo}</label>
      <input id="f-${nome}" name="${nome}" type="password" autocomplete="${auto}" minlength="${SENHA_MIN}" maxlength="128" required></div>`;
  const erroForm = '<p class="erro-form" id="erro-form" role="alert" hidden></p>';

  let form;
  if (m === 'criar') {
    form = `<form class="bv-form" data-form="criar" novalidate>${abas}
      <h2>Crie a sua conta</h2>
      <p class="suave">Uma conta só para acessar a fazenda no computador, no tablet e no celular.</p>${aviso}
      <div class="campo"><label for="f-nome">Seu nome</label>
        <input id="f-nome" name="nome" type="text" autocomplete="name" autocapitalize="words" maxlength="80" placeholder="Ex.: João da Silva" required></div>
      ${campoEmail()}
      ${campoSenha('senha', `Senha (pelo menos ${SENHA_MIN} caracteres)`, 'new-password')}
      ${campoSenha('senha2', 'Repita a senha', 'new-password')}
      ${erroForm}
      <button type="submit" class="btn primario largo">Criar conta ${ico('dir', 20)}</button>
    </form>`;
  } else if (m === 'esqueci') {
    form = `<form class="bv-form" data-form="esqueci" novalidate>
      <span class="passo">Recuperar senha</span>
      <h2>Esqueceu a senha?</h2>
      <p class="suave">Digite o e-mail da sua conta. Enviaremos um link para você criar uma senha nova.</p>${aviso}
      ${campoEmail()}
      ${erroForm}
      <button type="submit" class="btn primario largo">Enviar link</button>
      <div class="bv-rodape"><button type="button" class="link" data-acao="tela-conta" data-tela="entrar">${ico('esq', 16)} Voltar para entrar</button></div>
    </form>`;
  } else if (m === 'enviado' || m === 'confirmar') {
    const titulo = m === 'enviado' ? 'Confira o seu e-mail' : 'Confirme o seu e-mail';
    const texto = m === 'enviado'
      ? `Se existir uma conta com <b>${email}</b>, você vai receber um link para criar uma senha nova. Abra o link neste aparelho.`
      : `Enviamos um link de confirmação para <b>${email}</b>. Abra o link para ativar a conta e entrar no app.`;
    form = `<div class="bv-form">
      <span class="passo">Quase lá</span>
      <h2>${titulo}</h2>
      <p class="texto-modal">${texto}</p>
      <p class="suave pequeno">Não chegou? Veja a caixa de spam. Um novo e-mail só pode ser enviado depois de alguns minutos.</p>
      <button type="button" class="btn primario largo" data-acao="tela-conta" data-tela="entrar">Ir para entrar</button>
    </div>`;
  } else if (m === 'nova-senha') {
    form = `<form class="bv-form" data-form="nova-senha" novalidate>
      <span class="passo">Nova senha</span>
      <h2>Crie uma senha nova</h2>
      <p class="suave">Ela vale para todos os aparelhos em que você usa o app.</p>${aviso}
      ${campoSenha('senha', `Nova senha (pelo menos ${SENHA_MIN} caracteres)`, 'new-password')}
      ${campoSenha('senha2', 'Repita a nova senha', 'new-password')}
      ${erroForm}
      <button type="submit" class="btn primario largo">${ico('check', 18)} Salvar nova senha</button>
    </form>`;
  } else {
    form = `<form class="bv-form" data-form="entrar" novalidate>${abas}
      <h2>Entre na sua conta</h2>
      <p class="suave">Use o mesmo e-mail e senha em todos os seus aparelhos.</p>${aviso}
      ${campoEmail()}
      ${campoSenha('senha', 'Senha', 'current-password')}
      ${erroForm}
      <button type="submit" class="btn primario largo">Entrar ${ico('dir', 20)}</button>
      <div class="bv-rodape">
        <button type="button" class="link" data-acao="tela-conta" data-tela="esqueci">Esqueci minha senha</button>
        <button type="button" class="link suave-link" data-acao="tela-conta" data-tela="criar">Criar conta</button>
      </div>
    </form>`;
  }
  return `
  <section class="pagina boas-vindas">
    <div class="bv-cartao">
      <div class="bv-arte">
        <div class="bv-marca"><img src="icons/logo.svg" width="52" height="52" alt=""><span>Fazenda Inteligente</span></div>
        <h1>Sua fazenda em todos os aparelhos.</h1>
        <p>Cadastre no computador e veja no celular. Tudo fica guardado na nuvem, ligado à sua conta.</p>
        <ul class="bv-lista">
          <li><span>☁️</span> Dados salvos na nuvem, sem perder nada</li>
          <li><span>📱</span> Computador, tablet e celular sempre iguais</li>
          <li><span>🔒</span> Só você vê as informações da sua fazenda</li>
        </ul>
      </div>
      ${form}
    </div>
  </section>`;
}

function falhaForm(f, msg, campo) {
  const e = $('#erro-form', f) || $('.erro-form', f);
  if (e) { e.textContent = msg; e.hidden = false; }
  if (campo) { const c = $(`[name="${campo}"]`, f); if (c) c.focus(); }
}
// Trava o botão enquanto fala com o servidor, para não enviar duas vezes.
async function comBotao(f, texto, fn) {
  const b = $('button[type="submit"]', f);
  const antes = b ? b.innerHTML : '';
  if (b) { b.disabled = true; b.textContent = texto; }
  try { return await fn(); } finally { if (b && b.isConnected) { b.disabled = false; b.innerHTML = antes; } }
}

async function entrarConta(f) {
  const d = new FormData(f);
  const email = String(d.get('email') || '').trim().toLowerCase();
  const senha = String(d.get('senha') || '');
  estado.emailConta = email;
  if (!RE_EMAIL.test(email)) return falhaForm(f, 'Digite um e-mail válido.', 'email');
  if (!senha) return falhaForm(f, 'Digite a sua senha.', 'senha');
  await comBotao(f, 'Entrando…', async () => {
    try {
      const conta = await Conta.entrar(email, senha);
      estado.avisoConta = '';
      await abrirConta(conta);
      toast(`Bem-vindo, ${primeiroNome(conta.nome) || conta.email}!`);
    } catch (e) { falhaForm(f, Conta.mensagemErro(e, 'login')); }
  });
}

async function criarConta(f) {
  const d = new FormData(f);
  const nome = String(d.get('nome') || '').trim().replace(/\s+/g, ' ');
  const email = String(d.get('email') || '').trim().toLowerCase();
  const senha = String(d.get('senha') || '');
  estado.emailConta = email;
  if (!nome) return falhaForm(f, 'Digite o seu nome.', 'nome');
  if (!RE_EMAIL.test(email)) return falhaForm(f, 'Digite um e-mail válido.', 'email');
  if (senha.length < SENHA_MIN) return falhaForm(f, `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`, 'senha');
  if (senha !== String(d.get('senha2') || '')) return falhaForm(f, 'As duas senhas não são iguais.', 'senha2');
  await comBotao(f, 'Criando conta…', async () => {
    try {
      const r = await Conta.criar(nome, email, senha);
      if (r.confirmado && r.conta) {
        await abrirConta(r.conta);
        toast(`Conta criada. Bem-vindo, ${primeiroNome(nome)}!`);
      } else {
        estado.telaConta = 'confirmar';
        render();
      }
    } catch (e) { falhaForm(f, Conta.mensagemErro(e, 'criar')); }
  });
}

async function pedirNovaSenha(f) {
  const email = String(new FormData(f).get('email') || '').trim().toLowerCase();
  estado.emailConta = email;
  if (!RE_EMAIL.test(email)) return falhaForm(f, 'Digite um e-mail válido.', 'email');
  await comBotao(f, 'Enviando…', async () => {
    try {
      await Conta.recuperar(email);
      estado.telaConta = 'enviado';
      render();
    } catch (e) {
      // Não conta se o e-mail existe ou não: mostra a mesma tela.
      if (e && e.status === 404) { estado.telaConta = 'enviado'; render(); return; }
      falhaForm(f, Conta.mensagemErro(e, 'recuperar'));
    }
  });
}

async function salvarNovaSenha(f) {
  const d = new FormData(f);
  const senha = String(d.get('senha') || '');
  if (senha.length < SENHA_MIN) return falhaForm(f, `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`, 'senha');
  if (senha !== String(d.get('senha2') || '')) return falhaForm(f, 'As duas senhas não são iguais.', 'senha2');
  await comBotao(f, 'Salvando…', async () => {
    try {
      await Conta.novaSenha(senha);
      estado.telaConta = 'entrar';
      toast('Senha nova salva');
      if (estado.conta) { render(); Sync.agora(0); } else render();
    } catch (e) { falhaForm(f, Conta.mensagemErro(e, 'senha')); }
  });
}

// Links que chegam por e-mail (confirmação da conta e recuperação de senha).
async function processarRetorno() {
  try {
    const r = await Conta.retorno();
    history.replaceState(null, '', `${location.pathname}#/inicio`);
    if (!r) return null;
    if (r.tipo === 'recovery') { estado.telaConta = 'nova-senha'; return r.conta; }
    if (r.tipo === 'confirmation') toast('E-mail confirmado. Sua conta está pronta.');
    return r.conta;
  } catch (e) {
    history.replaceState(null, '', `${location.pathname}#/inicio`);
    estado.avisoConta = 'O link expirou ou já foi usado. Entre com a sua senha ou peça um link novo.';
    return null;
  }
}

async function abrirConta(conta) {
  const trocou = estado.conta && estado.conta.id !== conta.id;
  if (trocou) Sync.parar();
  estado.conta = conta;
  estado.emailConta = conta.email || estado.emailConta;
  if (estado.telaConta !== 'nova-senha') estado.telaConta = 'entrar';
  await DB.usarConta(conta.id);
  estado.carregando = (await DB.cursor()) === 0;
  await carregar();
  render();
  Sync.iniciar(() => atualizarRemoto());
  ligarPush().then(() => { if (rotaAtual() === 'calendario') render(); });
  if (!estado.carregando) { verificarLegado(); avisarNoAparelho(); }
}

// Limpa a sessão deste aparelho e volta para a tela de entrar.
async function fecharSessaoLocal(aviso = '') {
  Sync.parar();
  await desligarPush(false);
  fecharModal();
  try { await DB.esquecerCopia(); } catch (e) { console.warn(e); }
  estado.conta = null; estado.legado = null; estado.carregando = false;
  estado.telaConta = 'entrar'; estado.avisoConta = aviso;
  await carregar();
  render();
}

async function sairDaConta() {
  const pend = await DB.contarPendentes();
  const ok = await confirmar({
    titulo: 'Sair da conta?',
    texto: pend
      ? `${pend} ${pend === 1 ? 'alteração ainda não foi enviada' : 'alterações ainda não foram enviadas'} para a nuvem. Elas ficam guardadas neste aparelho e são enviadas quando você entrar de novo.`
      : 'Seus dados continuam guardados na nuvem. Para ver de novo, é só entrar com o seu e-mail e senha.',
    ok: 'Sair',
  });
  if (!ok) return;
  if (pend && navigator.onLine) { Sync.agora(0); await new Promise((r) => setTimeout(r, 400)); await Sync.terminar(); }
  await desligarPush(true);
  await Conta.sair();
  await fecharSessaoLocal();
  toast('Você saiu da conta');
}

/* ---------- Mudanças vindas de outros aparelhos ---------- */
let timerRemoto = null;
function atualizarRemoto() {
  clearTimeout(timerRemoto);
  timerRemoto = setTimeout(async () => {
    if (!estado.conta) return;
    try { await carregar(); renderPreservandoFoco(); } catch (e) { console.warn(e); }
  }, 120);
}
// Redesenha a tela sem tirar o cursor do campo em que a pessoa está digitando.
function renderPreservandoFoco() {
  const ativo = document.activeElement;
  const id = ativo && ativo.id && $('#view').contains(ativo) ? ativo.id : '';
  const ini = id && 'selectionStart' in ativo ? ativo.selectionStart : null;
  render();
  if (!id) return;
  const novo = document.getElementById(id);
  if (!novo) return;
  novo.focus({ preventScroll: true });
  try { if (ini != null) novo.setSelectionRange(ini, ini); } catch (e) { /* campo sem seleção */ }
}

function aoEstadoSync(s) {
  const antes = estado.sync;
  estado.sync = s;
  if (s.aviso) toast(s.aviso, 'erro');
  if (s.fase === 'sessao' && antes.fase !== 'sessao' && estado.conta) {
    toast(s.erro, 'erro');
    estado.avisoConta = 'Sua sessão expirou. Entre de novo para continuar. Nada do que você fez foi perdido.';
    Sync.parar();
    Conta.sair().finally(() => { estado.conta = null; estado.telaConta = 'entrar'; carregar().then(render); });
    return;
  }
  if (estado.carregando && ['ok', 'erro', 'offline'].includes(s.fase)) {
    estado.carregando = false;
    carregar().then(() => { render(); verificarLegado(); avisarNoAparelho(); }).catch(erro);
    return;
  }
  mostrarSync();
  if (rotaAtual() === 'configuracoes' || rotaAtual() === 'backup') {
    const p = $('#painel-sync');
    if (p) p.outerHTML = painelSyncHTML();
  }
}

function textoSync() {
  const s = estado.sync;
  const pend = s.pendentes || 0;
  const n = pend === 1 ? '1 alteração aguardando' : `${pend} alterações aguardando`;
  if (s.fase === 'offline') return { classe: 'offline', titulo: 'Sem internet', detalhe: pend ? `${n}. Envia sozinho quando a conexão voltar.` : 'Os dados aparecem assim que a conexão voltar.' };
  if (s.fase === 'erro') return { classe: 'erro', titulo: 'Não sincronizou', detalhe: pend ? `${n}. Tentando de novo…` : 'Tentando de novo…' };
  if (s.fase === 'sincronizando') return { classe: 'andando', titulo: 'Sincronizando…', detalhe: pend ? n : 'Conferindo a nuvem' };
  if (s.fase === 'ok' && pend) return { classe: 'andando', titulo: 'Enviando…', detalhe: n };
  if (s.fase === 'ok') return { classe: 'ok', titulo: 'Sincronizado', detalhe: s.tempoReal ? 'Atualiza na hora em todos os aparelhos' : 'Salvo na nuvem' };
  return { classe: 'parado', titulo: 'Conectando…', detalhe: '' };
}

function mostrarSync() {
  const el = $('#estado-sync');
  if (!el) return;
  if (!estado.conta) { el.hidden = true; return; }
  const t = textoSync();
  el.hidden = false;
  el.className = `estado-sync ${t.classe}`;
  el.innerHTML = `<i class="ponto-sync" aria-hidden="true"></i><span><b>${esc(t.titulo)}</b>${t.detalhe ? `<small>${esc(t.detalhe)}</small>` : ''}</span>`;
  const sair = $('#sair-lateral');
  if (sair) { sair.hidden = false; sair.innerHTML = `${ico('sair', 18)}<span>Sair <small>${esc(estado.conta.email)}</small></span>`; }
}

function painelSyncHTML() {
  const t = textoSync();
  const ult = estado.sync.ultima ? new Date(estado.sync.ultima).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div id="painel-sync" class="linha-sync estado-sync ${t.classe}">
      <i class="ponto-sync" aria-hidden="true"></i>
      <span><b>${esc(t.titulo)}</b><small>${esc(t.detalhe)}${ult ? ` · última vez às ${ult}` : ''}</small></span>
      <button class="btn" data-acao="sincronizar-agora">${ico('sincronizar', 18)} Sincronizar agora</button>
    </div>`;
}

function painelConta() {
  const c = estado.conta;
  if (!c) return '';
  return `
    <div class="painel">
      <div class="painel-topo"><h2>Conta e sincronização</h2></div>
      <div class="painel-perfil">
        <span class="avatar-perfil grande">${esc(iniciais(c.nome || c.email))}</span>
        <div class="perfil-txt"><b>${esc(c.nome || 'Produtor')}</b><small>${esc(c.email)}</small></div>
        <button class="btn perigo-suave" data-acao="sair">${ico('sair', 18)} Sair da conta</button>
      </div>
      ${painelSyncHTML()}
      <p class="suave pequeno">Entre com este e-mail e senha em qualquer aparelho para ver os mesmos dados. O que você cadastra, edita ou exclui aparece nos outros aparelhos sozinho. Sem internet, o app guarda as alterações e envia quando a conexão voltar.</p>
    </div>`;
}

/* ---------- Dados antigos deste aparelho (antes das contas) ---------- */
async function verificarLegado() {
  try {
    const leg = await DB.legado();
    estado.legado = leg ? { animais: leg.animais, lancamentos: leg.lancamentos, pesagens: leg.pesagens, perfil: leg.perfil, total: leg.total, enviado: leg.enviado } : null;
    if (!estado.legado) return;
    if (!estado.legado.enviado && !$('#overlay')) {
      const l = estado.legado;
      const ok = await confirmar({
        titulo: 'Levar os dados deste aparelho para a sua conta?',
        texto: `Encontramos dados guardados só neste aparelho: ${l.animais} ${l.animais === 1 ? 'animal' : 'animais'}, ${l.lancamentos} ${l.lancamentos === 1 ? 'lançamento' : 'lançamentos'} e ${l.pesagens} ${l.pesagens === 1 ? 'pesagem' : 'pesagens'}${l.perfil ? ', além do cadastro do produtor' : ''}. Eles serão copiados para a nuvem e vão aparecer em todos os aparelhos. Nada é apagado deste aparelho.`,
        ok: 'Enviar para minha conta',
      });
      if (ok) await enviarLegado(); else render();
    } else if (['inicio', 'backup'].includes(rotaAtual())) render();
  } catch (e) { console.warn('Não foi possível ler os dados antigos.', e); }
}

async function enviarLegado() {
  const n = await DB.enviarLegado();
  const leg = await DB.legado();
  estado.legado = leg ? { ...estado.legado, enviado: leg.enviado } : null;
  toast(n ? `${n} ${n === 1 ? 'registro copiado' : 'registros copiados'} para a sua conta` : 'Esses dados já estão na sua conta');
  await atualizar();
}

function painelLegado() {
  const l = estado.legado;
  if (!l) return '';
  const quando = l.enviado ? new Date(l.enviado.em).toLocaleDateString('pt-BR') : '';
  return `
    <div class="painel">
      <div class="painel-topo"><h2>Dados antigos deste aparelho</h2></div>
      <p>Antes das contas, este aparelho guardava ${l.animais} ${l.animais === 1 ? 'animal' : 'animais'}, ${l.lancamentos} ${l.lancamentos === 1 ? 'lançamento' : 'lançamentos'} e ${l.pesagens} ${l.pesagens === 1 ? 'pesagem' : 'pesagens'}.
      ${l.enviado ? `Eles foram copiados para a conta em <b>${quando}</b>.` : 'Eles ainda <b>não</b> estão na sua conta.'}</p>
      <div class="acoes esquerda"><button class="btn ${l.enviado ? '' : 'primario'}" data-acao="enviar-legado">${ico('nuvem', 18)} ${l.enviado ? 'Conferir de novo' : 'Enviar para a minha conta'}</button></div>
      <p class="suave pequeno">Pode repetir sem medo: nada é duplicado e o que já está na conta não é sobrescrito. A cópia antiga continua guardada neste aparelho.</p>
    </div>`;
}

/* ==========================================================
   Navegação, eventos e inicialização
   ========================================================== */
const ROTAS = { inicio: viewInicio, rebanho: viewRebanho, leite: viewLeite, calendario: viewCalendario, financeiro: viewFinanceiro, backup: viewBackup, configuracoes: viewConfiguracoes };
const rotaAtual = () => { const r = location.hash.replace(/^#\/?/, ''); return ROTAS[r] ? r : 'inicio'; };
const ir = (rota) => { location.hash = `#/${rota}`; };

let ultimaTela = null;
function render() {
  const semConta = !estado.conta || estado.telaConta === 'nova-senha';
  const carregando = !semConta && estado.carregando;
  const cadastro = !semConta && !carregando && precisaCadastro();
  document.body.classList.toggle('sem-cadastro', semConta || carregando || cadastro);
  const rota = rotaAtual();
  const tela = semConta ? `conta-${estado.telaConta}` : carregando ? 'carregando' : cadastro ? 'boas-vindas' : rota;
  const nova = tela !== ultimaTela;
  ultimaTela = tela;
  const y = window.scrollY;
  const view = $('#view');
  view.innerHTML = semConta ? viewConta() : carregando ? viewCarregando() : cadastro ? viewBoasVindas() : ROTAS[rota]();
  // A animação de entrada só roda quando a tela muda, não a cada atualização.
  if (nova && view.firstElementChild) { view.firstElementChild.classList.add('entrando'); animarNumeros(view); }
  const lat = $('#perfil-lateral');
  if (lat) lat.innerHTML = perfilLateralHTML();
  mostrarSync();
  const pendentes = eventosDoRebanho(estado.animais).filter((e) => e.dias <= 0).length;
  $$('.selo-nav').forEach((b) => { b.hidden = !pendentes; b.textContent = pendentes > 9 ? '9+' : String(pendentes); });
  $$('[data-rota]').forEach((a) => {
    const on = a.dataset.rota === rota;
    a.classList.toggle('ativa', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, y);
}

const ACOES = {
  fechar: () => fecharModal(),
  ir: (el) => ir(el.dataset.rota),
  'ir-cat': (el) => { estado.abaRebanho = 'ativos'; estado.filtroCat = el.dataset.cat; estado.busca = ''; ir('rebanho'); },
  'novo-animal': () => formAnimal(),
  'ver-animal': (el) => detalheAnimal(el.dataset.id),
  'editar-animal': (el) => formAnimal(el.dataset.id),
  'baixa-animal': (el) => formBaixa(el.dataset.id),
  'aba-rebanho': (el) => { estado.abaRebanho = el.dataset.aba; render(); },
  'filtro-cat': (el) => { estado.filtroCat = el.dataset.cat; render(); },
  reativar: async (el) => {
    const a = animalPorId(el.dataset.id);
    const conflito = brincoRepetido(a.brinco, a.id);
    if (conflito) return toast(`Não dá para voltar: o brinco ${a.brinco} já é de ${conflito.nome}.`, 'erro');
    const ok = await confirmar({
      titulo: `Voltar ${a.nome} ao rebanho?`,
      texto: a.lancamentoId ? 'O lançamento de venda feito no financeiro será removido.' : 'O animal volta para a lista do rebanho.',
      ok: 'Voltar ao rebanho',
    });
    if (!ok) return;
    if (a.lancamentoId) await DB.excluir('lancamentos', a.lancamentoId);
    const novo = { ...a, status: 'ativo' };
    ['dataSaida', 'valorVenda', 'comprador', 'causa', 'obsSaida', 'lancamentoId'].forEach((k) => delete novo[k]);
    await DB.salvar('animais', novo);
    fecharModal(); toast(`${a.nome} voltou ao rebanho`); await atualizar();
  },
  'excluir-definitivo': async (el) => {
    const a = animalPorId(el.dataset.id);
    const ok = await confirmar({ titulo: 'Apagar o registro?', texto: `${a.nome} e o histórico de pesagens dele serão apagados para sempre.`, ok: 'Apagar', perigo: true });
    if (!ok) return;
    const pes = estado.pesagens.filter((p) => p.animalId === a.id);
    await DB.excluirVarios('pesagens', pes.map((p) => p.id));
    await DB.excluir('animais', a.id);
    fecharModal(); toast('Registro apagado'); await atualizar();
  },
  pesar: (el) => abrirPesagem(el.dataset.id),
  'remover-pesagem': async (el) => {
    await DB.excluir('pesagens', el.dataset.id);
    fecharModal(); toast('Pesagem removida'); await atualizar();
  },
  turno: (el) => { estado.turno = el.dataset.turno; render(); },
  'filtro-leite': (el) => { estado.filtroLeite = el.dataset.f; render(); },
  'ir-dia': (el) => { estado.dataLeite = el.dataset.dia; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  mes: (el) => { estado.mesFin = moverMes(estado.mesFin, Number(el.dataset.delta)); render(); },
  'novo-lanc': (el) => formLanc(el.dataset.tipo || 'despesa'),
  'editar-lanc': (el) => formLanc(null, el.dataset.id),
  'excluir-lanc': async (el) => {
    const ok = await confirmar({ titulo: 'Excluir este lançamento?', texto: 'Ele deixa de contar nos totais do mês.', ok: 'Excluir', perigo: true });
    if (!ok) return;
    await DB.excluir('lancamentos', el.dataset.id);
    fecharModal(); toast('Lançamento excluído'); await atualizar();
  },
  'registrar-parto': (el) => formParto(el.dataset.id),
  secar: (el) => secarVaca(el.dataset.id),
  'remover-repro': (el) => removerRepro(el.dataset.id),
  desmamar: (el) => desmamarBezerro(el.dataset.id),
  'dia-cal': (el) => { estado.diaCal = estado.diaCal === el.dataset.dia ? '' : el.dataset.dia; render(); },
  'mes-cal': (el) => { estado.mesCal = moverMes(estado.mesCal, Number(el.dataset.delta)); estado.diaCal = ''; render(); },
  'hoje-cal': () => { estado.mesCal = dataISO().slice(0, 7); estado.diaCal = dataISO(); render(); },
  'filtro-cal': (el) => { estado.filtroCal = el.dataset.f; render(); },
  'ativar-avisos': () => ativarAvisos(),
  'testar-avisos': () => testarAvisos(),
  tema: async (el) => {
    const t = el.dataset.tema;
    if (t === temaAtual()) return;
    aplicarTema(t);
    render();
    toast(t === 'escuro' ? 'Modo escuro ativado' : 'Modo claro ativado');
    await DB.salvar('preferencias', { id: 'aparencia', tema: t });
  },
  'editar-perfil': () => formPerfil(),
  'pular-cadastro': () => {
    try { localStorage.setItem('cadastroDepois', '1'); } catch (e) { /* ignora */ }
    render(); window.scrollTo(0, 0);
  },
  exportar: () => exportarBackup(),
  'tela-conta': (el) => { estado.telaConta = el.dataset.tela; estado.avisoConta = ''; render(); window.scrollTo(0, 0); },
  sair: () => sairDaConta(),
  'sincronizar-agora': () => { Sync.agora(0); toast('Sincronizando…'); },
  'enviar-legado': () => enviarLegado(),
  importar: () => $('#arq-backup').click(),
  'apagar-tudo': () => confirmarApagarTudo(),
  instalar: async () => {
    const ev = estado.instalador;
    if (!ev) return;
    ev.prompt();
    await ev.userChoice;
    estado.instalador = null;
    render();
  },
};

const FORMS = {
  animal: salvarAnimal,
  baixa: salvarBaixa,
  pesagem: salvarPesagem,
  lanc: salvarLanc,
  parto: salvarParto,
  perfil: salvarPerfil,
  entrar: entrarConta,
  criar: criarConta,
  esqueci: pedirNovaSenha,
  'nova-senha': salvarNovaSenha,
  apagar: async (f) => {
    if (String(new FormData(f).get('palavra')).trim().toUpperCase() !== 'APAGAR') {
      const e = $('#erro-form'); e.textContent = 'Digite a palavra APAGAR para confirmar.'; e.hidden = false; return;
    }
    await DB.limpar();
    try { localStorage.removeItem('ultimoBackup'); localStorage.removeItem('cadastroDepois'); } catch (e) { /* ignora */ }
    fecharModal(); toast('Todos os dados foram apagados'); await atualizar();
  },
};

const MUDAS = {
  busca: (el) => { estado.busca = el.value; $('#lista-animais').innerHTML = listaAnimaisHTML(); },
  'animal-form': () => atualizarFormAnimal(),
  'parto-cria': (el) => { $('#bloco-cria').hidden = el.value === 'nenhuma'; },
  motivo: (el) => { $('#bloco-vendido').hidden = el.value !== 'vendido'; $('#bloco-morreu').hidden = el.value !== 'morreu'; },
  'leite-data': (el) => { if (el.value) { estado.dataLeite = el.value; render(); } },
  'lanc-tipo': (el) => { $('#f-cat').innerHTML = opcoesCategoria(el.value); },
  importar: (el) => importarArquivo(el),
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const fn = ACOES[el.dataset.acao];
  if (fn) { e.preventDefault(); Promise.resolve(fn(el, e)).catch(erro); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  Promise.resolve(FORMS[f.dataset.form](f, e.submitter)).catch(erro);
});
function aoMudar(e) {
  const el = e.target.closest('[data-muda]');
  if (!el) return;
  const fn = MUDAS[el.dataset.muda];
  if (fn) Promise.resolve(fn(el)).catch(erro);
}
document.addEventListener('change', aoMudar);
document.addEventListener('input', (e) => { if (e.target.matches('[data-muda="busca"], [data-live]')) aoMudar(e); });

window.addEventListener('hashchange', () => { fecharMenu(); fecharModal(); render(); window.scrollTo(0, 0); });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); estado.instalador = e; if (rotaAtual() === 'backup') render(); });
window.addEventListener('appinstalled', () => { estado.instalador = null; toast('App instalado'); if (rotaAtual() === 'backup') render(); });

function montarNavegacao() {
  const links = NAV.map((n) => `<a href="#/${n.rota}" data-rota="${n.rota}">${ico(n.rota, 24)}<span>${n.rotulo}</span>${n.rota === 'calendario' ? '<i class="selo-nav" hidden></i>' : ''}</a>`).join('');
  $('#nav-lateral').innerHTML = links;
  $('#fechar-menu').innerHTML = ico('fechar');
}

/* ---------- Menu do celular (botão de três traços) ---------- */
const celular = window.matchMedia('(max-width: 899px)');
const menuAberto = () => document.body.classList.contains('menu-aberto');
function abrirMenu() {
  document.body.classList.add('menu-aberto');
  $('#btn-menu').setAttribute('aria-expanded', 'true');
  $('#btn-menu').setAttribute('aria-label', 'Fechar menu');
  $('#view').inert = true;
  const ativo = $('#nav-lateral a.ativa') || $('#nav-lateral a');
  if (ativo) setTimeout(() => ativo.focus({ preventScroll: true }), 60);
}
function fecharMenu({ devolverFoco = false } = {}) {
  if (!menuAberto()) return;
  document.body.classList.remove('menu-aberto');
  $('#btn-menu').setAttribute('aria-expanded', 'false');
  $('#btn-menu').setAttribute('aria-label', 'Abrir menu');
  $('#view').inert = false;
  if (devolverFoco) $('#btn-menu').focus({ preventScroll: true });
}
$('#btn-menu').addEventListener('click', () => (menuAberto() ? fecharMenu() : abrirMenu()));
$('#fechar-menu').addEventListener('click', () => fecharMenu({ devolverFoco: true }));
$('#menu-fundo').addEventListener('click', () => fecharMenu());
// Ao escolher uma tela ou abrir o cadastro, o menu se recolhe sozinho.
$('#menu-lateral').addEventListener('click', (e) => { if (e.target.closest('a, [data-acao]')) fecharMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuAberto()) fecharMenu({ devolverFoco: true }); });
celular.addEventListener('change', () => fecharMenu());

async function iniciar() {
  montarNavegacao();
  Conta.aoMudar((ev, conta) => {
    // Login ou logout feito em outra aba deste aparelho.
    if (ev === Conta.EVENTOS.LOGOUT && estado.conta) fecharSessaoLocal('Você saiu da conta em outra aba.');
    if (ev === Conta.EVENTOS.LOGIN && !estado.conta && conta) abrirConta(conta).catch(erro);
  });
  DB.aoMudar((tipo) => {
    if (tipo === 'local') Sync.mudouAqui();
    else atualizarRemoto();
  });
  Sync.aoEstado(aoEstadoSync);

  let conta = null;
  try {
    if (Conta.temRetorno()) {
      $('#view').innerHTML = viewCarregando('Confirmando…');
      conta = await processarRetorno();
    }
    if (!conta) conta = await Conta.atual();
  } catch (e) { console.warn('Não foi possível conferir a sessão.', e); }

  try {
    if (conta) await abrirConta(conta);
    else render();
  } catch (e) {
    $('#view').innerHTML = `<section class="pagina">${vazio('⚠️', 'Não foi possível abrir os dados', esc(e.message || 'O navegador bloqueou o armazenamento local. Tente sair do modo privado ou liberar o armazenamento do site.'))}</section>`;
    return;
  }
  try {
    if (navigator.storage && navigator.storage.persist) {
      estado.protegido = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    }
  } catch (e) { /* ignora */ }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').then(() => registrarAvisosSegundoPlano()).catch(() => { /* sem modo offline */ });
  }
}
iniciar();
