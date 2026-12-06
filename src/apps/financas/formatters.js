const FORMATADOR_BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/**
 * Formata um valor inteiro em centavos para moeda brasileira (ex.: "R$ 1.234,56").
 */
export function formatarMoeda(centavos) {
  const valor = Number.isFinite(centavos) ? centavos / 100 : 0;
  return FORMATADOR_BRL.format(valor);
}

/**
 * Converte um valor inteiro em centavos para texto editável com vírgula (ex.: "12,50").
 */
export function centavosParaInput(centavos) {
  if (!Number.isInteger(centavos) || centavos <= 0) {
    return '';
  }
  const reais = Math.floor(centavos / 100);
  const resto = String(centavos % 100).padStart(2, '0');
  return `${reais},${resto}`;
}

/**
 * Converte texto digitado em R$ (com vírgula decimal, ex.: "12,50" ou "1.234,56")
 * para número inteiro em centavos, rejeitando vazio, texto inválido e valor <= 0.
 */
export function parseValorParaCentavos(texto) {
  if (typeof texto !== 'string') {
    return { valido: false, erro: 'Informe um valor em reais.' };
  }

  const limpo = texto.replace(/^R\$\s*/i, '').trim();
  if (!limpo) {
    return { valido: false, erro: 'Informe um valor em reais.' };
  }

  if (limpo.startsWith('-')) {
    return { valido: false, erro: 'O valor deve ser maior que zero.' };
  }

  const padraoBR = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$|^,\d{1,2}$/;
  if (!padraoBR.test(limpo)) {
    return {
      valido: false,
      erro: 'Valor inválido. Use apenas números e vírgula para centavos (ex.: 12,50).',
    };
  }

  const [parteReais = '0', parteCentavos = ''] = limpo.split(',');
  const reaisSemPontos = parteReais.replace(/\./g, '') || '0';
  const centavosPad = parteCentavos.padEnd(2, '0');

  const reaisNum = Number(reaisSemPontos);
  const centavosNum = Number(centavosPad);
  const totalCentavos = reaisNum * 100 + centavosNum;

  if (!Number.isSafeInteger(totalCentavos)) {
    return { valido: false, erro: 'O valor informado é muito alto.' };
  }

  if (totalCentavos <= 0) {
    return { valido: false, erro: 'O valor deve ser maior que zero.' };
  }

  return { valido: true, centavos: totalCentavos };
}

/**
 * Retorna a data local de hoje no formato texto AAAA-MM-DD, sem deslocamento de fuso.
 */
export function dataHojeISO() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/**
 * Retorna o ano e mês atuais (1 a 12) no fuso local.
 */
export function mesAtual() {
  const agora = new Date();
  return {
    ano: agora.getFullYear(),
    mes: agora.getMonth() + 1,
  };
}

/**
 * Desloca um par { ano, mes } por delta meses (+1 ou -1) sem usar Date.
 */
export function deslocarMes(ano, mes, delta) {
  const total = ano * 12 + (mes - 1) + delta;
  const novoAno = Math.floor(total / 12);
  const novoMes = (total % 12) + 1;
  return { ano: novoAno, mes: novoMes };
}

/**
 * Gera a chave textual AAAA-MM para filtrar datas AAAA-MM-DD.
 */
export function chaveMes(ano, mes) {
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

function diasNoMes(ano, mes) {
  if (mes === 2) {
    const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
    return bissexto ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

/**
 * Valida se uma string está estritamente no formato AAAA-MM-DD e representa um dia válido.
 */
export function ehDataISOValida(dataISO) {
  if (typeof dataISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) {
    return false;
  }
  const [anoStr, mesStr, diaStr] = dataISO.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);

  if (mes < 1 || mes > 12) return false;
  if (dia < 1 || dia > diasNoMes(ano, mes)) return false;
  return true;
}

/**
 * Formata uma data texto AAAA-MM-DD para o padrão brasileiro DD/MM/AAAA sem Date.
 */
export function formatarDataBR(dataISO) {
  if (!ehDataISOValida(dataISO)) {
    return dataISO || '';
  }
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata ano e mês (1..12) no padrão brasileiro (ex.: "Dezembro de 2026").
 */
export function formatarMesBR(ano, mes) {
  const nome = NOMES_MESES[mes - 1] || '';
  return `${nome} de ${ano}`;
}
