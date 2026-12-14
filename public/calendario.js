/* ==========================================================
   Datas e calendário do rebanho
   Só contas com datas, sem mexer na tela. É usado pelo app e
   também pelo service worker (sw.js) para os avisos.
   ========================================================== */
const GESTACAO_DIAS = 283;       // dias entre a inseminação/cobertura e o parto
const SECAGEM_ANTES_DIAS = 60;   // secagem: 2 meses antes do parto
const CATS_VACA = ['lactacao', 'seca', 'prenha'];

const pad = (n) => String(n).padStart(2, '0');

// Datas são guardadas como texto AAAA-MM-DD no horário local do aparelho.
function dataISO(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseISO(s) { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); }
function addDias(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return dataISO(d); }
function diasAte(iso) { return Math.round((parseISO(iso) - parseISO(dataISO())) / 86400000); }

const ehAtivo = (a) => (a.status || 'ativo') === 'ativo';
const ehVaca = (a) => CATS_VACA.includes(a.categoria);
const ehBezerro = (a) => a.categoria === 'bezerra' || a.categoria === 'bezerro';

// Previsão do parto: vem da data de inseminação/cobertura; se não houver,
// usa a data que o produtor informou à mão (vaca prenha cadastrada sem inseminação).
function partoDe(a) {
  if (!ehVaca(a)) return '';
  if (a.repData) return addDias(a.repData, GESTACAO_DIAS);
  return a.previsaoParto || '';
}
// Secagem só faz sentido para vaca que ainda está dando leite (em lactação ou prenha).
function secagemDe(a) {
  if (a.categoria !== 'lactacao' && a.categoria !== 'prenha') return '';
  const p = partoDe(a);
  return p ? addDias(p, -SECAGEM_ANTES_DIAS) : '';
}
// Desmame: nascimento + dias escolhidos no cadastro, até o produtor marcar como desmamado.
function desmameDe(a) {
  if (!ehBezerro(a) || a.desmamado || !a.nascimento) return '';
  const n = Number(a.desmameDias);
  return Number.isInteger(n) && n > 0 ? addDias(a.nascimento, n) : '';
}

const ORDEM_TIPO = { secagem: 0, parto: 1, desmame: 2 };
function eventosDoRebanho(animais) {
  const ev = [];
  animais.filter(ehAtivo).forEach((a) => {
    const parto = partoDe(a), secagem = secagemDe(a), desmame = desmameDe(a);
    if (parto) ev.push({ tipo: 'parto', data: parto, animal: a });
    if (secagem) ev.push({ tipo: 'secagem', data: secagem, animal: a });
    if (desmame) ev.push({ tipo: 'desmame', data: desmame, animal: a });
  });
  ev.forEach((e) => { e.dias = diasAte(e.data); });
  return ev.sort((x, y) =>
    x.data.localeCompare(y.data) || ORDEM_TIPO[x.tipo] - ORDEM_TIPO[y.tipo] ||
    x.animal.nome.localeCompare(y.animal.nome, 'pt-BR'));
}

function tituloEvento(e) {
  if (e.tipo === 'parto') return `Parto de ${e.animal.nome}`;
  if (e.tipo === 'secagem') return `Secar ${e.animal.nome}`;
  return `Desmamar ${e.animal.nome}`;
}
function prazoTexto(dias, curto = false) {
  if (dias < 0) return curto ? `atrasado ${-dias} d` : `atrasado ${-dias} ${-dias === 1 ? 'dia' : 'dias'}`;
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  return curto ? `em ${dias} d` : `em ${dias} dias`;
}

// Texto da notificação do aparelho (eventos de hoje, de amanhã e atrasados).
function resumoAvisos(eventos) {
  const linhas = eventos.slice(0, 4).map((e) => {
    const p = prazoTexto(e.dias);
    return `${p.charAt(0).toUpperCase() + p.slice(1)}: ${tituloEvento(e)}`;
  });
  if (eventos.length > 4) linhas.push(`e mais ${eventos.length - 4}`);
  return {
    titulo: eventos.length === 1 ? 'Fazenda Inteligente: 1 aviso' : `Fazenda Inteligente: ${eventos.length} avisos`,
    corpo: linhas.join('\n'),
  };
}
