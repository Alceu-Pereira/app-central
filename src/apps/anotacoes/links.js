import { normalizarTituloComparacao } from './utils.js';

/**
 * Calcula o mapa de backlinks (targetNoteId -> lista de notas ativas que apontam para ela).
 */
export function calcularBacklinks(notas) {
  const mapa = new Map();
  const ativas = notas.filter((n) => !n.excluida);

  for (const nota of ativas) {
    const ids = Array.isArray(nota.linksIds) ? nota.linksIds : [];
    for (const destinoId of ids) {
      if (!destinoId || destinoId === nota.id) continue;
      if (!mapa.has(destinoId)) {
        mapa.set(destinoId, []);
      }
      mapa.get(destinoId).push(nota);
    }
  }

  for (const [destinoId, lista] of mapa.entries()) {
    lista.sort((a, b) => {
      if (a.editadoEm !== b.editadoEm) {
        return a.editadoEm > b.editadoEm ? -1 : 1;
      }
      return (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR');
    });
    mapa.set(destinoId, lista);
  }

  return mapa;
}

/**
 * Encontra uma nota ativa pelo título exato (ignorando maiúsculas/minúsculas).
 */
export function encontrarNotaPorTitulo(notas, titulo) {
  const alvo = normalizarTituloComparacao(titulo);
  if (!alvo) return null;
  return (
    notas.find(
      (n) => !n.excluida && normalizarTituloComparacao(n.titulo) === alvo
    ) || null
  );
}

/**
 * Atualiza todos os nós wikiLink sem ID (ou com título correspondente) dentro de um doc JSON.
 */
export function vincularWikiLinkNoDoc(doc, labelAlvo, novoId) {
  if (!doc || typeof doc !== 'object') return doc;
  const alvoNorm = normalizarTituloComparacao(labelAlvo);

  function transformar(no) {
    if (!no || typeof no !== 'object') return no;
    if (no.type === 'wikiLink') {
      const mesmoRotulo =
        normalizarTituloComparacao(no.attrs?.label) === alvoNorm;
      if (!no.attrs?.noteId && mesmoRotulo) {
        return {
          ...no,
          attrs: {
            ...no.attrs,
            noteId: novoId,
          },
        };
      }
      return no;
    }
    if (Array.isArray(no.content)) {
      return {
        ...no,
        content: no.content.map(transformar),
      };
    }
    return no;
  }

  return transformar(doc);
}
