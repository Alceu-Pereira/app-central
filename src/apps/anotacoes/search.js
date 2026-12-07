import MiniSearch from 'minisearch';

/**
 * Cria o índice MiniSearch para busca instantânea por título, conteúdo e tags.
 */
export function criarIndiceBusca(notas) {
  const miniSearch = new MiniSearch({
    fields: ['titulo', 'textoPlano', 'tagsText'],
    storeFields: ['id'],
    searchOptions: {
      prefix: true,
      fuzzy: 0.2,
      boost: {
        titulo: 3,
        tagsText: 2,
        textoPlano: 1,
      },
    },
  });

  const documentos = notas
    .filter((n) => !n.excluida)
    .map((n) => ({
      id: n.id,
      titulo: n.titulo || 'Sem título',
      textoPlano: n.textoPlano || '',
      tagsText: Array.isArray(n.tags) ? n.tags.join(' ') : '',
    }));

  if (documentos.length > 0) {
    miniSearch.addAll(documentos);
  }

  return miniSearch;
}

/**
 * Ordenação padrão: favoritas fixadas no topo, depois mais recentes primeiro.
 */
export function ordenarNotasPadrao(notas) {
  return [...notas].sort((a, b) => {
    if (Boolean(a.favorita) !== Boolean(b.favorita)) {
      return a.favorita ? -1 : 1;
    }
    if (a.editadoEm !== b.editadoEm) {
      return a.editadoEm > b.editadoEm ? -1 : 1;
    }
    return (b.ordemAtualizacao || 0) - (a.ordemAtualizacao || 0);
  });
}

/**
 * Executa busca instantânea com suporte a filtro de tag e ordenação.
 */
export function buscarNotas(indice, notas, { termo = '', tag = null } = {}) {
  const consulta = termo.trim();
  const notasFiltradasPorTag = tag
    ? notas.filter((n) => Array.isArray(n.tags) && n.tags.includes(tag))
    : notas;

  if (!consulta) {
    return ordenarNotasPadrao(notasFiltradasPorTag);
  }

  if (!indice) {
    const q = consulta.toLowerCase();
    return ordenarNotasPadrao(
      notasFiltradasPorTag.filter(
        (n) =>
          (n.titulo || '').toLowerCase().includes(q) ||
          (n.textoPlano || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.includes(q))
      )
    );
  }

  const resultados = indice.search(consulta);
  const pontuacaoPorId = new Map(resultados.map((r, idx) => [r.id, idx]));

  const encontradas = notasFiltradasPorTag.filter((n) =>
    pontuacaoPorId.has(n.id)
  );

  // Mantém favoritas no topo se empatarem, senão prioriza relevância do MiniSearch
  return encontradas.sort((a, b) => {
    const posA = pontuacaoPorId.get(a.id) ?? Infinity;
    const posB = pontuacaoPorId.get(b.id) ?? Infinity;
    return posA - posB;
  });
}
