/**
 * Utilitários de data local (AAAA-MM-DD), IDs, tags e texto para Anotações.
 */

export function gerarId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Retorna a data LOCAL de hoje como texto AAAA-MM-DD.
 */
export function dataHojeLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function ehDataISOValida(dataISO) {
  if (typeof dataISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) {
    return false;
  }
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const dt = new Date(ano, mes - 1, dia);
  return (
    dt.getFullYear() === ano &&
    dt.getMonth() === mes - 1 &&
    dt.getDate() === dia
  );
}

export function formatarDataBR(dataISO) {
  if (!ehDataISOValida(dataISO)) return dataISO || '';
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataRelativa(dataISO) {
  if (!ehDataISOValida(dataISO)) return '';
  const hoje = dataHojeLocal();
  if (dataISO === hoje) return 'Hoje';

  const [a, m, d] = hoje.split('-').map(Number);
  const ontem = new Date(a, m - 1, d - 1);
  const ontemISO = `${ontem.getFullYear()}-${String(ontem.getMonth() + 1).padStart(2, '0')}-${String(ontem.getDate()).padStart(2, '0')}`;
  if (dataISO === ontemISO) return 'Ontem';

  return formatarDataBR(dataISO);
}

export function normalizarTag(tag) {
  if (typeof tag !== 'string') return '';
  return tag
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
}

export function normalizarListaTags(tags) {
  if (!Array.isArray(tags)) return [];
  const vistas = new Set();
  const resultado = [];
  for (const t of tags) {
    const norm = normalizarTag(t);
    if (norm && !vistas.has(norm)) {
      vistas.add(norm);
      resultado.push(norm);
    }
  }
  return resultado;
}

export function normalizarTituloComparacao(titulo) {
  return String(titulo || '')
    .trim()
    .toLowerCase();
}

export function documentoVazioTiptap() {
  return {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  };
}

/**
 * Extrai texto plano de um documento JSON do Tiptap para busca e pré-visualização.
 */
export function extrairTextoPlano(doc, mapaTitulosPorId = null) {
  if (!doc || typeof doc !== 'object') return '';
  const partes = [];

  function percorrer(no) {
    if (!no || typeof no !== 'object') return;
    if (no.type === 'text' && typeof no.text === 'string') {
      partes.push(no.text);
      return;
    }
    if (no.type === 'wikiLink') {
      const id = no.attrs?.noteId;
      const tituloAtual = id && mapaTitulosPorId?.get(id);
      const rotulo = tituloAtual || no.attrs?.label || '';
      if (rotulo) partes.push(rotulo);
      return;
    }
    if (no.type === 'hardBreak') {
      partes.push('\n');
      return;
    }
    if (Array.isArray(no.content)) {
      for (const filho of no.content) {
        percorrer(filho);
      }
      if (
        no.type === 'paragraph' ||
        no.type === 'heading' ||
        no.type === 'blockquote' ||
        no.type === 'codeBlock' ||
        no.type === 'listItem' ||
        no.type === 'taskItem'
      ) {
        partes.push('\n');
      }
    }
  }

  percorrer(doc);
  return partes
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extrai todos os IDs de notas referenciados por nós wikiLink no documento.
 */
export function extrairWikiLinkIds(doc) {
  const ids = new Set();
  function percorrer(no) {
    if (!no || typeof no !== 'object') return;
    if (no.type === 'wikiLink' && no.attrs?.noteId) {
      ids.add(String(no.attrs.noteId));
    }
    if (Array.isArray(no.content)) {
      for (const filho of no.content) {
        percorrer(filho);
      }
    }
  }
  percorrer(doc);
  return Array.from(ids);
}

/**
 * Sanitiza um nome para ser usado com segurança como nome de arquivo ou pasta no ZIP.
 */
export function sanitizarNomeArquivo(nome, fallback = 'sem-titulo') {
  const limpo = String(nome || '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 80);
  return limpo || fallback;
}
