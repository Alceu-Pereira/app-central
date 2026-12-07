import {
  dataHojeLocal,
  documentoVazioTiptap,
  extrairTextoPlano,
  extrairWikiLinkIds,
  formatarDataBR,
  gerarId,
  normalizarListaTags,
} from './utils.js';

function paragrafo(texto = '') {
  return texto
    ? { type: 'paragraph', content: [{ type: 'text', text: texto }] }
    : { type: 'paragraph' };
}

function tituloH2(texto) {
  return {
    type: 'heading',
    attrs: { level: 2 },
    content: [{ type: 'text', text: texto }],
  };
}

function listaTarefas(itens) {
  return {
    type: 'taskList',
    content: itens.map((item) => ({
      type: 'taskItem',
      attrs: { checked: false },
      content: [paragrafo(item)],
    })),
  };
}

function listaMarcadores(itens) {
  return {
    type: 'bulletList',
    content: itens.map((item) => ({
      type: 'listItem',
      content: [paragrafo(item)],
    })),
  };
}

export const MODELOS_NOTA = [
  {
    id: 'diaria',
    nome: 'Nota diária',
    descricao: 'Cria ou abre a nota de hoje com um clique.',
  },
  {
    id: 'reuniao',
    nome: 'Reunião',
    descricao: 'Participantes, pauta, decisões e próximos passos.',
  },
  {
    id: 'ideia',
    nome: 'Ideia',
    descricao: 'Contexto, resumo da ideia e experimentos.',
  },
  {
    id: 'tarefas',
    nome: 'Lista de tarefas',
    descricao: 'Checklist rápido para acompanhar entregas.',
  },
];

/**
 * Cria um objeto de nota novo pronto para salvar.
 */
export function criarNotaNova({
  titulo = '',
  conteudo = null,
  pastaId = null,
  tags = [],
  favorita = false,
  tipoModelo = 'nota',
  dataDiaria = null,
} = {}) {
  const hoje = dataHojeLocal();
  const doc = conteudo || documentoVazioTiptap();
  return {
    id: gerarId(),
    titulo,
    conteudo: doc,
    textoPlano: extrairTextoPlano(doc),
    linksIds: extrairWikiLinkIds(doc),
    pastaId,
    tags: normalizarListaTags(tags),
    favorita: Boolean(favorita),
    excluida: false,
    excluidaEm: null,
    tipoModelo,
    dataDiaria,
    criadoEm: hoje,
    editadoEm: hoje,
    ordemAtualizacao: Date.now(),
  };
}

/**
 * Gera uma nova nota a partir de um dos modelos disponíveis.
 */
export function criarNotaPorModelo(modeloId, pastaId = null) {
  const hoje = dataHojeLocal();
  const dataBR = formatarDataBR(hoje);

  switch (modeloId) {
    case 'diaria':
      return criarNotaNova({
        titulo: `Diário - ${dataBR}`,
        pastaId,
        tags: ['diaria'],
        tipoModelo: 'diaria',
        dataDiaria: hoje,
        conteudo: {
          type: 'doc',
          content: [
            tituloH2('Prioridades de hoje'),
            listaTarefas(['Definir foco principal do dia', 'Revisar pendências']),
            tituloH2('Registro rápido'),
            paragrafo(''),
            tituloH2('Resumo do dia'),
            paragrafo(''),
          ],
        },
      });

    case 'reuniao':
      return criarNotaNova({
        titulo: `Reunião - ${dataBR}`,
        pastaId,
        tags: ['reuniao'],
        tipoModelo: 'reuniao',
        conteudo: {
          type: 'doc',
          content: [
            tituloH2('Participantes'),
            listaMarcadores(['']),
            tituloH2('Pauta'),
            listaMarcadores(['']),
            tituloH2('Decisões'),
            listaMarcadores(['']),
            tituloH2('Próximos passos'),
            listaTarefas(['']),
          ],
        },
      });

    case 'ideia':
      return criarNotaNova({
        titulo: 'Nova ideia',
        pastaId,
        tags: ['ideia'],
        tipoModelo: 'ideia',
        conteudo: {
          type: 'doc',
          content: [
            tituloH2('Problema ou oportunidade'),
            paragrafo(''),
            tituloH2('Como funcionaria'),
            paragrafo(''),
            tituloH2('Próximos passos'),
            listaTarefas(['Validar hipótese inicial']),
          ],
        },
      });

    case 'tarefas':
      return criarNotaNova({
        titulo: 'Lista de tarefas',
        pastaId,
        tags: ['tarefas'],
        tipoModelo: 'tarefas',
        conteudo: {
          type: 'doc',
          content: [
            tituloH2('A fazer'),
            listaTarefas(['Primeira tarefa', 'Segunda tarefa']),
          ],
        },
      });

    default:
      return criarNotaNova({ pastaId });
  }
}
