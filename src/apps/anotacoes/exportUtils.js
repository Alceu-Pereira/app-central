import JSZip from 'jszip';
import { dataHojeLocal, sanitizarNomeArquivo } from './utils.js';

/**
 * Serializa conteúdo inline do Tiptap para Markdown, resolvendo links [[ ]] pelo ID.
 */
function serializarInline(nodes, mapaNotasPorId) {
  if (!Array.isArray(nodes)) return '';

  return nodes
    .map((no) => {
      if (!no) return '';
      if (no.type === 'hardBreak') return '  \n';

      if (no.type === 'wikiLink') {
        const id = no.attrs?.noteId;
        const notaDestino = id ? mapaNotasPorId?.get(id) : null;
        const titulo =
          (notaDestino && (notaDestino.titulo || 'Sem título')) ||
          no.attrs?.label ||
          'Sem título';
        return `[[${titulo}]]`;
      }

      if (no.type === 'text') {
        let texto = no.text || '';
        const marks = Array.isArray(no.marks) ? no.marks : [];

        // Se tiver marca de código inline, aplica primeiro para evitar conflito com * ou ~
        const temCode = marks.some((m) => m.type === 'code');
        if (temCode) {
          const precisaCraseDupla = texto.includes('`');
          texto = precisaCraseDupla ? `\`\` ${texto} \`\`` : `\`${texto}\``;
        }

        for (const mark of marks) {
          if (mark.type === 'bold') {
            texto = `**${texto}**`;
          } else if (mark.type === 'italic') {
            texto = `*${texto}*`;
          } else if (mark.type === 'strike') {
            texto = `~~${texto}~~`;
          } else if (mark.type === 'link') {
            const href = mark.attrs?.href || '';
            texto = `[${texto}](${href})`;
          }
        }
        return texto;
      }

      if (Array.isArray(no.content)) {
        return serializarInline(no.content, mapaNotasPorId);
      }
      return '';
    })
    .join('');
}

function serializarBlocos(nodes, mapaNotasPorId, nivelLista = 0) {
  if (!Array.isArray(nodes)) return '';
  const blocos = [];

  for (const no of nodes) {
    if (!no) continue;

    switch (no.type) {
      case 'paragraph': {
        blocos.push(serializarInline(no.content, mapaNotasPorId));
        break;
      }

      case 'heading': {
        const nivel = Math.min(6, Math.max(1, no.attrs?.level || 1));
        const prefixo = '#'.repeat(nivel);
        blocos.push(`${prefixo} ${serializarInline(no.content, mapaNotasPorId)}`);
        break;
      }

      case 'bulletList': {
        const linhas = serializarItensLista(
          no.content,
          mapaNotasPorId,
          nivelLista,
          'bullet'
        );
        blocos.push(linhas.join('\n'));
        break;
      }

      case 'orderedList': {
        const inicio = typeof no.attrs?.start === 'number' ? no.attrs.start : 1;
        const linhas = serializarItensLista(
          no.content,
          mapaNotasPorId,
          nivelLista,
          'ordered',
          inicio
        );
        blocos.push(linhas.join('\n'));
        break;
      }

      case 'taskList': {
        const linhas = serializarItensLista(
          no.content,
          mapaNotasPorId,
          nivelLista,
          'task'
        );
        blocos.push(linhas.join('\n'));
        break;
      }

      case 'blockquote': {
        const interno = serializarBlocos(
          no.content,
          mapaNotasPorId,
          nivelLista
        );
        const linhas = interno
          .split('\n')
          .map((l) => (l ? `> ${l}` : '>'))
          .join('\n');
        blocos.push(linhas);
        break;
      }

      case 'codeBlock': {
        const linguagem = no.attrs?.language || '';
        const codigo = Array.isArray(no.content)
          ? no.content.map((c) => c.text || '').join('')
          : '';
        const cerca = codigo.includes('```') ? '````' : '```';
        blocos.push(`${cerca}${linguagem}\n${codigo}\n${cerca}`);
        break;
      }

      case 'horizontalRule': {
        blocos.push('---');
        break;
      }

      default: {
        if (Array.isArray(no.content)) {
          const texto = serializarBlocos(no.content, mapaNotasPorId, nivelLista);
          if (texto) blocos.push(texto);
        }
        break;
      }
    }
  }

  return blocos.join('\n\n').trim();
}

function serializarItensLista(
  itens,
  mapaNotasPorId,
  nivel,
  tipo,
  numeroInicial = 1
) {
  if (!Array.isArray(itens)) return [];
  const indent = '  '.repeat(nivel);
  const linhas = [];

  itens.forEach((item, idx) => {
    if (!item || !Array.isArray(item.content)) return;

    let marcador = '- ';
    if (tipo === 'ordered') {
      marcador = `${numeroInicial + idx}. `;
    } else if (tipo === 'task') {
      const marcado = Boolean(item.attrs?.checked);
      marcador = marcado ? '- [x] ' : '- [ ] ';
    }

    const primeiroBloco = item.content[0];
    const textoPrincipal =
      primeiroBloco && primeiroBloco.type === 'paragraph'
        ? serializarInline(primeiroBloco.content, mapaNotasPorId)
        : '';

    linhas.push(`${indent}${marcador}${textoPrincipal}`);

    for (let i = 1; i < item.content.length; i += 1) {
      const sub = item.content[i];
      if (!sub) continue;
      if (sub.type === 'bulletList') {
        linhas.push(
          ...serializarItensLista(sub.content, mapaNotasPorId, nivel + 1, 'bullet')
        );
      } else if (sub.type === 'orderedList') {
        linhas.push(
          ...serializarItensLista(
            sub.content,
            mapaNotasPorId,
            nivel + 1,
            'ordered',
            sub.attrs?.start || 1
          )
        );
      } else if (sub.type === 'taskList') {
        linhas.push(
          ...serializarItensLista(sub.content, mapaNotasPorId, nivel + 1, 'task')
        );
      } else {
        const extra = serializarBlocos([sub], mapaNotasPorId, nivel + 1);
        if (extra) {
          extra.split('\n').forEach((l) => linhas.push(`${indent}  ${l}`));
        }
      }
    }
  });

  return linhas;
}

/**
 * Converte uma nota completa (com metadados + conteúdo Tiptap) para texto Markdown.
 */
export function notaParaMarkdown(nota, mapaNotasPorId) {
  const titulo = nota.titulo?.trim() || 'Sem título';
  const tagsLista = Array.isArray(nota.tags) ? nota.tags : [];
  const frontmatterLinhas = [
    '---',
    `titulo: "${titulo.replace(/"/g, '\\"')}"`,
    `criadoEm: ${nota.criadoEm}`,
    `editadoEm: ${nota.editadoEm}`,
    `favorita: ${Boolean(nota.favorita)}`,
    `tags: [${tagsLista.map((t) => `"${t}"`).join(', ')}]`,
    '---',
  ];

  const corpo = serializarBlocos(nota.conteudo?.content || [], mapaNotasPorId);
  return `${frontmatterLinhas.join('\n')}\n\n# ${titulo}\n\n${corpo}\n`;
}

/**
 * Monta o caminho de pastas para uma pastaId respeitando a árvore completa.
 */
function obterCaminhoPasta(pastaId, mapaPastas) {
  if (!pastaId || !mapaPastas.has(pastaId)) {
    return ['Caixa de entrada'];
  }
  const segmentos = [];
  const visitados = new Set();
  let atual = mapaPastas.get(pastaId);

  while (atual && !visitados.has(atual.id)) {
    visitados.add(atual.id);
    segmentos.unshift(sanitizarNomeArquivo(atual.nome, 'Pasta'));
    atual = atual.parentId ? mapaPastas.get(atual.parentId) : null;
  }

  return segmentos.length > 0 ? segmentos : ['Caixa de entrada'];
}

function dispararDownloadBlob(blob, nomeArquivo) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exporta todas as notas ativas como arquivos .md dentro de um ZIP respeitando as pastas.
 */
export async function exportarNotasMarkdownZip(notas, pastas) {
  const zip = new JSZip();
  const mapaPastas = new Map(pastas.map((p) => [p.id, p]));
  const mapaNotasPorId = new Map(notas.map((n) => [n.id, n]));
  const notasAtivas = notas.filter((n) => !n.excluida);
  const caminhosUsados = new Set();

  for (const nota of notasAtivas) {
    const pastaSegmentos = obterCaminhoPasta(nota.pastaId, mapaPastas);
    const nomeBase = sanitizarNomeArquivo(nota.titulo, 'Sem titulo');
    const dir = pastaSegmentos.join('/');

    let candidato = `${dir}/${nomeBase}.md`;
    let contador = 2;
    while (caminhosUsados.has(candidato.toLowerCase())) {
      candidato = `${dir}/${nomeBase} (${contador}).md`;
      contador += 1;
    }
    caminhosUsados.add(candidato.toLowerCase());

    const markdown = notaParaMarkdown(nota, mapaNotasPorId);
    zip.file(candidato, markdown);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  dispararDownloadBlob(blob, `anotacoes-markdown-${dataHojeLocal()}.zip`);
}

/**
 * Exporta o backup completo (notas ativas, lixeira e pastas) em JSON.
 */
export function exportarBackupJSON(notas, pastas) {
  const payload = {
    app: 'app-central',
    subapp: 'anotacoes',
    versao: 1,
    exportadoEm: dataHojeLocal(),
    pastas,
    notas,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  dispararDownloadBlob(blob, `anotacoes-backup-${dataHojeLocal()}.json`);
}
