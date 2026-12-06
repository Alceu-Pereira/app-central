import { ehDataISOValida } from './formatters.js';

const STORAGE_KEY = 'app-central:financas:v1';

const CATEGORIAS_PADRAO_DESPESA = [
  'Mercado',
  'Água e luz',
  'Gasolina',
  'Internet',
  'Celular',
  'Assinaturas',
  'Outros',
];

const CATEGORIAS_PADRAO_RECEITA = ['Salário', 'Outras receitas'];

function criarCategoriasIniciais() {
  const despesas = CATEGORIAS_PADRAO_DESPESA.map((nome) => ({
    id: crypto.randomUUID(),
    nome,
    tipo: 'despesa',
  }));
  const receitas = CATEGORIAS_PADRAO_RECEITA.map((nome) => ({
    id: crypto.randomUUID(),
    nome,
    tipo: 'receita',
  }));
  return [...despesas, ...receitas];
}

function carregarEstado() {
  try {
    const bruto = window.localStorage.getItem(STORAGE_KEY);
    if (!bruto) {
      const inicial = {
        categorias: criarCategoriasIniciais(),
        lancamentos: [],
      };
      salvarEstado(inicial);
      return inicial;
    }

    const parsed = JSON.parse(bruto);
    const categorias = Array.isArray(parsed?.categorias)
      ? parsed.categorias
      : criarCategoriasIniciais();
    const lancamentos = Array.isArray(parsed?.lancamentos)
      ? parsed.lancamentos
      : [];

    return { categorias, lancamentos };
  } catch {
    return {
      categorias: criarCategoriasIniciais(),
      lancamentos: [],
    };
  }
}

function salvarEstado(estado) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

/**
 * Lista todas as categorias cadastradas (inicializando padrões na primeira execução).
 */
export function listarCategorias() {
  return carregarEstado().categorias;
}

/**
 * Cria uma nova categoria de receita ou despesa, evitando nomes duplicados no mesmo tipo.
 */
export function criarCategoria({ nome, tipo }) {
  const nomeLimpo = String(nome || '').trim();
  if (!nomeLimpo) {
    return { ok: false, erro: 'Informe o nome da categoria.' };
  }
  if (tipo !== 'despesa' && tipo !== 'receita') {
    return { ok: false, erro: 'Tipo de categoria inválido.' };
  }

  const estado = carregarEstado();
  const jaExiste = estado.categorias.some(
    (cat) =>
      cat.tipo === tipo &&
      cat.nome.localeCompare(nomeLimpo, 'pt-BR', { sensitivity: 'base' }) === 0
  );

  if (jaExiste) {
    return { ok: false, erro: 'Já existe uma categoria com esse nome.' };
  }

  const nova = {
    id: crypto.randomUUID(),
    nome: nomeLimpo,
    tipo,
  };

  estado.categorias.push(nova);
  salvarEstado(estado);
  return { ok: true, categoria: nova, categorias: estado.categorias };
}

/**
 * Remove uma categoria apenas se ela não possuir lançamentos vinculados.
 */
export function removerCategoria(categoriaId) {
  const estado = carregarEstado();
  const vinculados = estado.lancamentos.filter(
    (item) => item.categoriaId === categoriaId
  ).length;

  if (vinculados > 0) {
    return {
      ok: false,
      erro: `Não é possível excluir: há ${vinculados} lançamento(s) usando esta categoria. Edite ou exclua esses lançamentos antes.`,
    };
  }

  estado.categorias = estado.categorias.filter((cat) => cat.id !== categoriaId);
  salvarEstado(estado);
  return { ok: true, categorias: estado.categorias };
}

/**
 * Lista todos os lançamentos salvos.
 */
export function listarLancamentos() {
  return carregarEstado().lancamentos;
}

/**
 * Cria um novo lançamento com ID único (crypto.randomUUID).
 */
export function criarLancamento({
  tipo,
  descricao,
  valorCentavos,
  data,
  categoriaId,
}) {
  const estado = carregarEstado();
  const novo = {
    id: crypto.randomUUID(),
    tipo,
    descricao: descricao.trim(),
    valorCentavos,
    data,
    categoriaId,
  };

  estado.lancamentos.push(novo);
  salvarEstado(estado);
  return { ok: true, lancamento: novo, lancamentos: estado.lancamentos };
}

/**
 * Atualiza um lançamento existente mantendo seu ID.
 */
export function atualizarLancamento(
  id,
  { tipo, descricao, valorCentavos, data, categoriaId }
) {
  const estado = carregarEstado();
  const indice = estado.lancamentos.findIndex((item) => item.id === id);
  if (indice === -1) {
    return { ok: false, erro: 'Lançamento não encontrado.' };
  }

  const atualizado = {
    ...estado.lancamentos[indice],
    tipo,
    descricao: descricao.trim(),
    valorCentavos,
    data,
    categoriaId,
  };

  estado.lancamentos[indice] = atualizado;
  salvarEstado(estado);
  return { ok: true, lancamento: atualizado, lancamentos: estado.lancamentos };
}

/**
 * Exclui um lançamento pelo ID.
 */
export function excluirLancamento(id) {
  const estado = carregarEstado();
  estado.lancamentos = estado.lancamentos.filter((item) => item.id !== id);
  salvarEstado(estado);
  return { ok: true, lancamentos: estado.lancamentos };
}

/**
 * Gera uma string JSON formatada com todos os dados para backup.
 */
export function exportarBackupJSON() {
  const estado = carregarEstado();
  const payload = {
    aplicativo: 'app-central-financas',
    versao: 1,
    exportadoEm: new Date().toISOString(),
    categorias: estado.categorias,
    lancamentos: estado.lancamentos,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Valida a estrutura e integridade de um arquivo JSON de backup antes de substituir os dados.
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

  if (!Array.isArray(dados.categorias) || dados.categorias.length === 0) {
    return {
      valido: false,
      erro: 'O backup precisa conter uma lista válida de categorias.',
    };
  }

  if (!Array.isArray(dados.lancamentos)) {
    return {
      valido: false,
      erro: 'O backup precisa conter uma lista válida de lançamentos.',
    };
  }

  const idsCategorias = new Set();
  const mapaCategorias = new Map();

  for (const cat of dados.categorias) {
    if (
      !cat ||
      typeof cat.id !== 'string' ||
      !cat.id.trim() ||
      typeof cat.nome !== 'string' ||
      !cat.nome.trim() ||
      (cat.tipo !== 'despesa' && cat.tipo !== 'receita')
    ) {
      return {
        valido: false,
        erro: 'Há categoria(s) com formato inválido no arquivo de backup.',
      };
    }
    if (idsCategorias.has(cat.id)) {
      return {
        valido: false,
        erro: 'Há categorias com IDs duplicados no backup.',
      };
    }
    idsCategorias.add(cat.id);
    mapaCategorias.set(cat.id, {
      id: cat.id,
      nome: cat.nome.trim(),
      tipo: cat.tipo,
    });
  }

  const idsLancamentos = new Set();
  const lancamentosNormalizados = [];

  for (const item of dados.lancamentos) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id.trim() ||
      (item.tipo !== 'despesa' && item.tipo !== 'receita') ||
      typeof item.descricao !== 'string' ||
      !item.descricao.trim() ||
      !Number.isInteger(item.valorCentavos) ||
      item.valorCentavos <= 0 ||
      !ehDataISOValida(item.data) ||
      typeof item.categoriaId !== 'string'
    ) {
      return {
        valido: false,
        erro: 'Há lançamento(s) inválido(s) no arquivo de backup (verifique valores em centavos, datas AAAA-MM-DD e descrições).',
      };
    }

    if (idsLancamentos.has(item.id)) {
      return {
        valido: false,
        erro: 'Há lançamentos com IDs duplicados no backup.',
      };
    }

    const cat = mapaCategorias.get(item.categoriaId);
    if (!cat || cat.tipo !== item.tipo) {
      return {
        valido: false,
        erro: 'Há lançamento(s) apontando para categoria inexistente ou de tipo incompatível.',
      };
    }

    idsLancamentos.add(item.id);
    lancamentosNormalizados.push({
      id: item.id,
      tipo: item.tipo,
      descricao: item.descricao.trim(),
      valorCentavos: item.valorCentavos,
      data: item.data,
      categoriaId: item.categoriaId,
    });
  }

  return {
    valido: true,
    dados: {
      categorias: Array.from(mapaCategorias.values()),
      lancamentos: lancamentosNormalizados,
    },
  };
}

/**
 * Substitui os dados salvos pelos dados já validados de um backup.
 */
export function importarDadosValidados(dados) {
  const estado = {
    categorias: dados.categorias,
    lancamentos: dados.lancamentos,
  };
  salvarEstado(estado);
  return estado;
}
