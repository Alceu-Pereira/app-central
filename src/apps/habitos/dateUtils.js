const DIAS_SEMANA_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const NOMES_MESES_CURTOS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

function ehBissexto(ano) {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMes(ano, mes) {
  if (mes === 2) return ehBissexto(ano) ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

/**
 * Valida se uma string está no formato AAAA-MM-DD e corresponde a uma data real.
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
 * Retorna a data LOCAL de hoje como texto AAAA-MM-DD, sem usar UTC ou toISOString.
 */
export function dataHojeLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/**
 * Converte AAAA-MM-DD em número inteiro de dias civis (algoritmo de Howard Hinnant),
 * evitando completamente fuso horário e horários de verão.
 */
function paraDiaSerial(dataISO) {
  const [anoOrig, mesOrig, dia] = dataISO.split('-').map(Number);
  const ano = anoOrig - (mesOrig <= 2 ? 1 : 0);
  const era = Math.floor((ano >= 0 ? ano : ano - 399) / 400);
  const anoEra = ano - era * 400;
  const mesAdj = mesOrig + (mesOrig > 2 ? -3 : 9);
  const diaAno = Math.floor((153 * mesAdj + 2) / 5) + dia - 1;
  const diaEra =
    anoEra * 365 +
    Math.floor(anoEra / 4) -
    Math.floor(anoEra / 100) +
    diaAno;
  return era * 146097 + diaEra - 719468;
}

function deDiaSerial(serial) {
  const z = serial + 719468;
  const era = Math.floor((z >= 0 ? z : z - 146096) / 146097);
  const diaEra = z - era * 146097;
  const anoEra = Math.floor(
    (diaEra -
      Math.floor(diaEra / 1460) +
      Math.floor(diaEra / 36524) -
      Math.floor(diaEra / 146096)) /
      365
  );
  const anoBase = anoEra + era * 400;
  const diaAno =
    diaEra -
    (365 * anoEra + Math.floor(anoEra / 4) - Math.floor(anoEra / 100));
  const mp = Math.floor((5 * diaAno + 2) / 153);
  const dia = diaAno - Math.floor((153 * mp + 2) / 5) + 1;
  const mes = mp + (mp < 10 ? 3 : -9);
  const ano = anoBase + (mes <= 2 ? 1 : 0);

  return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/**
 * Soma ou subtrai dias inteiros a uma data texto AAAA-MM-DD.
 */
export function adicionarDias(dataISO, deltaDias) {
  return deDiaSerial(paraDiaSerial(dataISO) + deltaDias);
}

/**
 * Retorna o índice do dia da semana começando na segunda-feira (0 = Seg ... 6 = Dom).
 */
export function indiceDiaSemanaSegunda(dataISO) {
  // 1970-01-01 (serial 0) foi quinta-feira (índice 3 na semana começando na segunda).
  const serial = paraDiaSerial(dataISO);
  return (((serial + 3) % 7) + 7) % 7;
}

/**
 * Retorna os 7 dias (AAAA-MM-DD) da semana de segunda a domingo que contém dataReferenciaISO.
 */
export function obterDiasDaSemana(dataReferenciaISO) {
  const deslocamento = indiceDiaSemanaSegunda(dataReferenciaISO);
  const segunda = adicionarDias(dataReferenciaISO, -deslocamento);
  return Array.from({ length: 7 }, (_, idx) => {
    const data = adicionarDias(segunda, idx);
    const [, mes, dia] = data.split('-');
    return {
      data,
      rotuloDia: DIAS_SEMANA_CURTOS[idx],
      diaMes: `${dia}/${mes}`,
    };
  });
}

/**
 * Formata AAAA-MM-DD como DD/MM/AAAA.
 */
export function formatarDataBR(dataISO) {
  if (!ehDataISOValida(dataISO)) return dataISO || '';
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata o intervalo de uma semana em português (ex.: "30 nov – 06 dez 2026").
 */
export function formatarIntervaloSemana(diasSemana) {
  if (!diasSemana || diasSemana.length < 7) return '';
  const [anoIni, mesIni, diaIni] = diasSemana[0].data.split('-');
  const [anoFim, mesFim, diaFim] = diasSemana[6].data.split('-');
  const nomeMesIni = NOMES_MESES_CURTOS[Number(mesIni) - 1];
  const nomeMesFim = NOMES_MESES_CURTOS[Number(mesFim) - 1];

  if (anoIni === anoFim) {
    return `${diaIni} ${nomeMesIni} – ${diaFim} ${nomeMesFim} ${anoFim}`;
  }
  return `${diaIni} ${nomeMesIni} ${anoIni} – ${diaFim} ${nomeMesFim} ${anoFim}`;
}

/**
 * Retorna quantos dias se passaram entre inicioISO e fimISO (inclusive).
 */
export function diferencaDiasInclusiva(inicioISO, fimISO) {
  return paraDiaSerial(fimISO) - paraDiaSerial(inicioISO) + 1;
}

/**
 * Calcula sequência atual, melhor sequência e percentual dos últimos 30 dias
 * (considerando apenas a partir da data de criação do hábito).
 */
export function calcularMetricasHabito(habito, datasSet, hojeISO) {
  const datasValidas = Array.from(datasSet)
    .filter((d) => ehDataISOValida(d) && d <= hojeISO)
    .sort();

  const conjuntoValido = new Set(datasValidas);

  // Sequência atual: se hoje ainda não foi marcado, só quebra se ontem também não foi.
  let sequenciaAtual = 0;
  const ontemISO = adicionarDias(hojeISO, -1);
  let cursor = conjuntoValido.has(hojeISO)
    ? hojeISO
    : conjuntoValido.has(ontemISO)
      ? ontemISO
      : null;

  while (cursor && conjuntoValido.has(cursor)) {
    sequenciaAtual += 1;
    cursor = adicionarDias(cursor, -1);
  }

  // Melhor sequência em todo o histórico válido
  let melhorSequencia = 0;
  let corrente = 0;
  let anterior = null;

  for (const data of datasValidas) {
    if (anterior && adicionarDias(anterior, 1) === data) {
      corrente += 1;
    } else {
      corrente = 1;
    }
    if (corrente > melhorSequencia) {
      melhorSequencia = corrente;
    }
    anterior = data;
  }

  // Percentual dos últimos 30 dias, limitado à data de criação do hábito
  const inicioJanela30 = adicionarDias(hojeISO, -29);
  const criadoEm = ehDataISOValida(habito.criadoEm)
    ? habito.criadoEm
    : hojeISO;

  let inicioEfetivo =
    criadoEm > inicioJanela30 ? criadoEm : inicioJanela30;
  if (inicioEfetivo > hojeISO) {
    inicioEfetivo = hojeISO;
  }

  const totalDiasPeriodo = Math.max(
    1,
    Math.min(30, diferencaDiasInclusiva(inicioEfetivo, hojeISO))
  );

  let concluidosPeriodo = 0;
  for (const data of datasValidas) {
    if (data >= inicioEfetivo && data <= hojeISO) {
      concluidosPeriodo += 1;
    }
  }

  const percentual30Dias = Math.min(
    100,
    Math.round((concluidosPeriodo / totalDiasPeriodo) * 100)
  );

  return {
    sequenciaAtual,
    melhorSequencia,
    percentual30Dias,
    diasConsiderados30: totalDiasPeriodo,
    concluidos30: concluidosPeriodo,
    totalHistorico: datasValidas.length,
  };
}
