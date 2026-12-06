import { dataHojeLocal, ehDataISOValida } from './dateUtils.js';

const STORAGE_KEY = 'app-central:habitos:v1';

export const PALETA_CORES = [
  {
    id: 'emerald',
    nome: 'Esmeralda',
    ponto: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    botaoAtivo: 'bg-emerald-500 text-slate-950 border-emerald-400',
    bordaAtiva: 'border-emerald-500/40',
    barra: 'bg-emerald-500',
  },
  {
    id: 'sky',
    nome: 'Azul céu',
    ponto: 'bg-sky-400',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    botaoAtivo: 'bg-sky-500 text-slate-950 border-sky-400',
    bordaAtiva: 'border-sky-500/40',
    barra: 'bg-sky-500',
  },
  {
    id: 'violet',
    nome: 'Violeta',
    ponto: 'bg-violet-400',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    botaoAtivo: 'bg-violet-500 text-slate-950 border-violet-400',
    bordaAtiva: 'border-violet-500/40',
    barra: 'bg-violet-500',
  },
  {
    id: 'amber',
    nome: 'Âmbar',
    ponto: 'bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    botaoAtivo: 'bg-amber-400 text-slate-950 border-amber-300',
    bordaAtiva: 'border-amber-500/40',
    barra: 'bg-amber-400',
  },
  {
    id: 'rose',
    nome: 'Rosa',
    ponto: 'bg-rose-400',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    botaoAtivo: 'bg-rose-500 text-white border-rose-400',
    bordaAtiva: 'border-rose-500/40',
    barra: 'bg-rose-500',
  },
  {
    id: 'teal',
    nome: 'Turquesa',
    ponto: 'bg-teal-400',
    badge: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    botaoAtivo: 'bg-teal-400 text-slate-950 border-teal-300',
    bordaAtiva: 'border-teal-500/40',
    barra: 'bg-teal-400',
  },
  {
    id: 'indigo',
    nome: 'Índigo',
    ponto: 'bg-indigo-400',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    botaoAtivo: 'bg-indigo-500 text-white border-indigo-400',
    bordaAtiva: 'border-indigo-500/40',
    barra: 'bg-indigo-500',
  },
  {
    id: 'orange',
    nome: 'Laranja',
    ponto: 'bg-orange-400',
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    botaoAtivo: 'bg-orange-500 text-slate-950 border-orange-400',
    bordaAtiva: 'border-orange-500/40',
    barra: 'bg-orange-500',
  },
];

const IDS_CORES = new Set(PALETA_CORES.map((c) => c.id));

export function obterEstiloCor(corId) {
  return PALETA_CORES.find((c) => c.id === corId) || PALETA_CORES[0];
}

function carregarEstado() {
  try {
    const bruto = window.localStorage.getItem(STORAGE_KEY);
    if (!bruto) {
      return { habitos: [], registros: [] };
    }
    const parsed = JSON.parse(bruto);
    return {
      habitos: Array.isArray(parsed?.habitos) ? parsed.habitos : [],
      registros: Array.isArray(parsed?.registros) ? parsed.registros : [],
    };
  } catch {
    return { habitos: [], registros: [] };
  }
}

function salvarEstado(estado) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

/**
 * Carrega hábitos e registros armazenados.
 */
export function carregarDadosHabitos() {
  return carregarEstado();
}

/**
 * Cadastra um novo hábito com ID único (crypto.randomUUID) e data local de criação.
 */
export function criarHabito({ nome, cor }) {
  const nomeLimpo = String(nome || '').trim();
  if (!nomeLimpo) {
    return { ok: false, erro: 'Informe o nome do hábito.' };
  }
  const corValida = IDS_CORES.has(cor) ? cor : PALETA_CORES[0].id;

  const estado = carregarEstado();
  const novo = {
    id: crypto.randomUUID(),
    nome: nomeLimpo,
    cor: corValida,
    arquivado: false,
    criadoEm: dataHojeLocal(),
  };

  estado.habitos.push(novo);
  salvarEstado(estado);
  return { ok: true, habito: novo, ...estado };
}

/**
 * Atualiza nome e cor de um hábito existente.
 */
export function atualizarHabito(habitoId, { nome, cor }) {
  const nomeLimpo = String(nome || '').trim();
  if (!nomeLimpo) {
    return { ok: false, erro: 'Informe o nome do hábito.' };
  }
  const corValida = IDS_CORES.has(cor) ? cor : PALETA_CORES[0].id;

  const estado = carregarEstado();
  const indice = estado.habitos.findIndex((h) => h.id === habitoId);
  if (indice === -1) {
    return { ok: false, erro: 'Hábito não encontrado.' };
  }

  estado.habitos[indice] = {
    ...estado.habitos[indice],
    nome: nomeLimpo,
    cor: corValida,
  };
  salvarEstado(estado);
  return { ok: true, habito: estado.habitos[indice], ...estado };
}

/**
 * Alterna o estado de arquivamento de um hábito, preservando todo o histórico.
 */
export function definirArquivadoHabito(habitoId, arquivado) {
  const estado = carregarEstado();
  const indice = estado.habitos.findIndex((h) => h.id === habitoId);
  if (indice === -1) {
    return { ok: false, erro: 'Hábito não encontrado.' };
  }

  estado.habitos[indice] = {
    ...estado.habitos[indice],
    arquivado: Boolean(arquivado),
  };
  salvarEstado(estado);
  return { ok: true, ...estado };
}

/**
 * Exclui definitivamente um hábito e todos os seus registros de histórico.
 */
export function excluirHabitoComHistorico(habitoId) {
  const estado = carregarEstado();
  estado.habitos = estado.habitos.filter((h) => h.id !== habitoId);
  estado.registros = estado.registros.filter((r) => r.habitoId !== habitoId);
  salvarEstado(estado);
  return { ok: true, ...estado };
}

/**
 * Marca ou desmarca um hábito em uma data AAAA-MM-DD, bloqueando datas futuras.
 */
export function alternarRegistroHabito(habitoId, dataISO) {
  if (!ehDataISOValida(dataISO)) {
    return { ok: false, erro: 'Data inválida.' };
  }

  const hojeISO = dataHojeLocal();
  if (dataISO > hojeISO) {
    return { ok: false, erro: 'Não é possível registrar dias futuros.' };
  }

  const estado = carregarEstado();
  const existeHabito = estado.habitos.some((h) => h.id === habitoId);
  if (!existeHabito) {
    return { ok: false, erro: 'Hábito não encontrado.' };
  }

  const indice = estado.registros.findIndex(
    (r) => r.habitoId === habitoId && r.data === dataISO
  );

  if (indice >= 0) {
    estado.registros.splice(indice, 1);
  } else {
    estado.registros.push({ habitoId, data: dataISO });
  }

  salvarEstado(estado);
  return { ok: true, ...estado };
}

/**
 * Gera string JSON formatada para backup dos hábitos e registros.
 */
export function exportarBackupJSON() {
  const estado = carregarEstado();
  const payload = {
    aplicativo: 'app-central-habitos',
    versao: 1,
    exportadoEmDataLocal: dataHojeLocal(),
    habitos: estado.habitos,
    registros: estado.registros,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Valida estrutura, IDs, cores e datas de um backup JSON antes da importação.
 */
export function validarBackupJSON(textoJSON) {
  let dados;
  try {
    dados = JSON.parse(textoJSON);
  } catch {
    return { valido: false, erro: 'O arquivo não é um JSON válido.' };
  }

  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return { valido: false, erro: 'Estrutura de backup inválida.' };
  }

  if (!Array.isArray(dados.habitos) || !Array.isArray(dados.registros)) {
    return {
      valido: false,
      erro: 'O backup precisa conter as listas "habitos" e "registros".',
    };
  }

  const idsHabitos = new Set();
  const habitosNormalizados = [];

  for (const hab of dados.habitos) {
    if (
      !hab ||
      typeof hab.id !== 'string' ||
      !hab.id.trim() ||
      typeof hab.nome !== 'string' ||
      !hab.nome.trim() ||
      !ehDataISOValida(hab.criadoEm)
    ) {
      return {
        valido: false,
        erro: 'Há hábito(s) inválido(s) no backup (verifique id, nome e data de criação AAAA-MM-DD).',
      };
    }

    if (idsHabitos.has(hab.id)) {
      return {
        valido: false,
        erro: 'Há hábitos com IDs duplicados no arquivo de backup.',
      };
    }

    idsHabitos.add(hab.id);
    habitosNormalizados.push({
      id: hab.id,
      nome: hab.nome.trim(),
      cor: IDS_CORES.has(hab.cor) ? hab.cor : PALETA_CORES[0].id,
      arquivado: Boolean(hab.arquivado),
      criadoEm: hab.criadoEm,
    });
  }

  const chavesUnicas = new Set();
  const registrosNormalizados = [];

  for (const reg of dados.registros) {
    if (
      !reg ||
      typeof reg.habitoId !== 'string' ||
      !idsHabitos.has(reg.habitoId) ||
      !ehDataISOValida(reg.data)
    ) {
      return {
        valido: false,
        erro: 'Há registro(s) inválido(s) ou sem hábito correspondente no backup.',
      };
    }

    const chave = `${reg.habitoId}:${reg.data}`;
    if (chavesUnicas.has(chave)) continue;
    chavesUnicas.add(chave);

    registrosNormalizados.push({
      habitoId: reg.habitoId,
      data: reg.data,
    });
  }

  return {
    valido: true,
    dados: {
      habitos: habitosNormalizados,
      registros: registrosNormalizados,
    },
  };
}

/**
 * Substitui os dados atuais pelos dados validados de um backup.
 */
export function importarDadosValidados(dados) {
  const estado = {
    habitos: dados.habitos,
    registros: dados.registros,
  };
  salvarEstado(estado);
  return estado;
}
