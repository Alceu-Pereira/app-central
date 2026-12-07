import {
  dataHojeLocal,
  documentoVazioTiptap,
  ehDataISOValida,
  extrairTextoPlano,
  extrairWikiLinkIds,
  gerarId,
  normalizarListaTags,
} from './utils.js';

const DB_NAME = 'app-central-anotacoes';
const DB_VERSION = 1;
const STORE_NOTAS = 'notas';
const STORE_PASTAS = 'pastas';

let dbPromise = null;
let persistenciaSolicitada = false;

/**
 * Solicita persistência de armazenamento ao navegador para reduzir o risco
 * de limpeza automática dos dados do IndexedDB.
 */
export async function solicitarPersistenciaArmazenamento() {
  if (persistenciaSolicitada) return false;
  persistenciaSolicitada = true;
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignora silenciosamente caso o navegador bloqueie ou não suporte.
  }
  return false;
}

function abrirBanco() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não disponível neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NOTAS)) {
        const notasStore = db.createObjectStore(STORE_NOTAS, { keyPath: 'id' });
        notasStore.createIndex('pastaId', 'pastaId', { unique: false });
        notasStore.createIndex('excluida', 'excluida', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PASTAS)) {
        const pastasStore = db.createObjectStore(STORE_PASTAS, { keyPath: 'id' });
        pastasStore.createIndex('parentId', 'parentId', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Erro ao abrir o IndexedDB.'));
    };
  });

  return dbPromise;
}

function lerTudoStore(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

function normalizarNota(notaBruta) {
  const hoje = dataHojeLocal();
  const conteudo =
    notaBruta?.conteudo &&
    typeof notaBruta.conteudo === 'object' &&
    notaBruta.conteudo.type === 'doc'
      ? notaBruta.conteudo
      : documentoVazioTiptap();

  return {
    id:
      typeof notaBruta?.id === 'string' && notaBruta.id.trim()
        ? notaBruta.id.trim()
        : gerarId(),
    titulo: typeof notaBruta?.titulo === 'string' ? notaBruta.titulo : '',
    conteudo,
    textoPlano:
      typeof notaBruta?.textoPlano === 'string'
        ? notaBruta.textoPlano
        : extrairTextoPlano(conteudo),
    linksIds: Array.isArray(notaBruta?.linksIds)
      ? Array.from(new Set(notaBruta.linksIds.filter((x) => typeof x === 'string')))
      : extrairWikiLinkIds(conteudo),
    pastaId:
      typeof notaBruta?.pastaId === 'string' && notaBruta.pastaId.trim()
        ? notaBruta.pastaId.trim()
        : null,
    tags: normalizarListaTags(notaBruta?.tags),
    favorita: Boolean(notaBruta?.favorita),
    excluida: Boolean(notaBruta?.excluida),
    excluidaEm: ehDataISOValida(notaBruta?.excluidaEm)
      ? notaBruta.excluidaEm
      : null,
    tipoModelo:
      typeof notaBruta?.tipoModelo === 'string' ? notaBruta.tipoModelo : 'nota',
    dataDiaria: ehDataISOValida(notaBruta?.dataDiaria)
      ? notaBruta.dataDiaria
      : null,
    criadoEm: ehDataISOValida(notaBruta?.criadoEm) ? notaBruta.criadoEm : hoje,
    editadoEm: ehDataISOValida(notaBruta?.editadoEm) ? notaBruta.editadoEm : hoje,
    ordemAtualizacao:
      typeof notaBruta?.ordemAtualizacao === 'number' &&
      Number.isFinite(notaBruta.ordemAtualizacao)
        ? notaBruta.ordemAtualizacao
        : Date.now(),
  };
}

function normalizarPasta(pastaBruta) {
  const hoje = dataHojeLocal();
  return {
    id:
      typeof pastaBruta?.id === 'string' && pastaBruta.id.trim()
        ? pastaBruta.id.trim()
        : gerarId(),
    nome:
      typeof pastaBruta?.nome === 'string' && pastaBruta.nome.trim()
        ? pastaBruta.nome.trim()
        : 'Nova pasta',
    parentId:
      typeof pastaBruta?.parentId === 'string' && pastaBruta.parentId.trim()
        ? pastaBruta.parentId.trim()
        : null,
    criadoEm: ehDataISOValida(pastaBruta?.criadoEm)
      ? pastaBruta.criadoEm
      : hoje,
  };
}

/**
 * Inicializa o armazenamento e carrega notas e pastas.
 */
export async function carregarDados() {
  await solicitarPersistenciaArmazenamento();
  const db = await abrirBanco();
  const [notasBrutas, pastasBrutas] = await Promise.all([
    lerTudoStore(db, STORE_NOTAS),
    lerTudoStore(db, STORE_PASTAS),
  ]);

  const pastas = pastasBrutas.map(normalizarPasta);
  const pastaIdsValidas = new Set(pastas.map((p) => p.id));

  // Garante integridade caso uma pasta pai não exista mais
  const pastasSeguras = pastas.map((p) => ({
    ...p,
    parentId:
      p.parentId && p.parentId !== p.id && pastaIdsValidas.has(p.parentId)
        ? p.parentId
        : null,
  }));

  const notas = notasBrutas.map((n) => {
    const norm = normalizarNota(n);
    if (norm.pastaId && !pastaIdsValidas.has(norm.pastaId)) {
      norm.pastaId = null;
    }
    return norm;
  });

  return { notas, pastas: pastasSeguras };
}

/**
 * Salva ou atualiza uma nota no IndexedDB.
 */
export async function salvarNota(nota) {
  const db = await abrirBanco();
  const registro = normalizarNota(nota);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTAS, 'readwrite');
    tx.objectStore(STORE_NOTAS).put(registro);
    tx.oncomplete = () => resolve(registro);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Exclui definitivamente uma nota do IndexedDB.
 */
export async function excluirNotaDefinitivo(id) {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTAS, 'readwrite');
    tx.objectStore(STORE_NOTAS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Remove definitivamente uma lista de notas (esvaziar lixeira).
 */
export async function esvaziarLixeiraStorage(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTAS, 'readwrite');
    const store = tx.objectStore(STORE_NOTAS);
    for (const id of ids) {
      store.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Salva ou atualiza uma pasta no IndexedDB.
 */
export async function salvarPasta(pasta) {
  const db = await abrirBanco();
  const registro = normalizarPasta(pasta);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PASTAS, 'readwrite');
    tx.objectStore(STORE_PASTAS).put(registro);
    tx.oncomplete = () => resolve(registro);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Exclui pastas e atualiza notas afetadas (movidas para Inbox) em uma única transação.
 */
export async function excluirPastasEMoverNotas(pastaIds, notasAtualizadas) {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_PASTAS, STORE_NOTAS], 'readwrite');
    const pastasStore = tx.objectStore(STORE_PASTAS);
    const notasStore = tx.objectStore(STORE_NOTAS);

    for (const pid of pastaIds) {
      pastasStore.delete(pid);
    }
    for (const nota of notasAtualizadas) {
      notasStore.put(normalizarNota(nota));
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Valida o JSON de backup antes de substituir os dados locais.
 */
export function validarBackupAnotacoes(objeto) {
  if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) {
    return {
      valido: false,
      erro: 'O arquivo não contém um objeto JSON válido.',
    };
  }

  if (!Array.isArray(objeto.notas) || !Array.isArray(objeto.pastas)) {
    return {
      valido: false,
      erro: 'O backup precisa conter as listas "notas" e "pastas".',
    };
  }

  const pastasVistas = new Set();
  const pastasValidadas = [];
  for (let i = 0; i < objeto.pastas.length; i += 1) {
    const item = objeto.pastas[i];
    if (!item || typeof item !== 'object' || typeof item.nome !== 'string') {
      return {
        valido: false,
        erro: `Pasta inválida na posição ${i + 1}.`,
      };
    }
    const pastaNorm = normalizarPasta(item);
    if (pastasVistas.has(pastaNorm.id)) {
      return {
        valido: false,
        erro: `ID de pasta duplicado no backup (${pastaNorm.id}).`,
      };
    }
    pastasVistas.add(pastaNorm.id);
    pastasValidadas.push(pastaNorm);
  }

  // Limpa parentId órfão ou auto-referência e evita ciclos
  const pastaPorId = new Map(pastasValidadas.map((p) => [p.id, p]));
  for (const p of pastasValidadas) {
    if (!p.parentId || !pastaPorId.has(p.parentId) || p.parentId === p.id) {
      p.parentId = null;
      continue;
    }
    const visitados = new Set([p.id]);
    let cursor = pastaPorId.get(p.parentId);
    while (cursor) {
      if (visitados.has(cursor.id)) {
        p.parentId = null;
        break;
      }
      visitados.add(cursor.id);
      cursor = cursor.parentId ? pastaPorId.get(cursor.parentId) : null;
    }
  }

  const notasVistas = new Set();
  const notasValidadas = [];
  for (let i = 0; i < objeto.notas.length; i += 1) {
    const item = objeto.notas[i];
    if (!item || typeof item !== 'object') {
      return {
        valido: false,
        erro: `Nota inválida na posição ${i + 1}.`,
      };
    }
    if (
      item.conteudo !== undefined &&
      (typeof item.conteudo !== 'object' ||
        item.conteudo === null ||
        item.conteudo.type !== 'doc')
    ) {
      return {
        valido: false,
        erro: `Conteúdo inválido na nota "${item.titulo || i + 1}".`,
      };
    }
    const notaNorm = normalizarNota(item);
    if (notasVistas.has(notaNorm.id)) {
      return {
        valido: false,
        erro: `ID de nota duplicado no backup (${notaNorm.id}).`,
      };
    }
    if (notaNorm.pastaId && !pastaPorId.has(notaNorm.pastaId)) {
      notaNorm.pastaId = null;
    }
    notasVistas.add(notaNorm.id);
    notasValidadas.push(notaNorm);
  }

  return {
    valido: true,
    dados: {
      notas: notasValidadas,
      pastas: pastasValidadas,
    },
    resumo: {
      totalNotas: notasValidadas.filter((n) => !n.excluida).length,
      totalLixeira: notasValidadas.filter((n) => n.excluida).length,
      totalPastas: pastasValidadas.length,
    },
  };
}

/**
 * Substitui todas as notas e pastas no IndexedDB pelos dados validados de um backup.
 */
export async function substituirTudoStorage({ notas, pastas }) {
  const db = await abrirBanco();
  const notasNorm = notas.map(normalizarNota);
  const pastasNorm = pastas.map(normalizarPasta);

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NOTAS, STORE_PASTAS], 'readwrite');
    const notasStore = tx.objectStore(STORE_NOTAS);
    const pastasStore = tx.objectStore(STORE_PASTAS);

    notasStore.clear();
    pastasStore.clear();

    for (const pasta of pastasNorm) {
      pastasStore.put(pasta);
    }
    for (const nota of notasNorm) {
      notasStore.put(nota);
    }

    tx.oncomplete = () => resolve({ notas: notasNorm, pastas: pastasNorm });
    tx.onerror = () => reject(tx.error);
  });
}
