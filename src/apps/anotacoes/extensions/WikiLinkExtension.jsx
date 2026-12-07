import { createContext, useContext } from 'react';
import { InputRule, Node, mergeAttributes } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { FilePlus2, Link2 } from 'lucide-react';

/**
 * Contexto React para resolver em tempo real o título atual e clique dos nós [[WikiLink]].
 */
export const WikiLinkContext = createContext({
  mapaNotasPorId: new Map(),
  onAbrirNota: () => {},
  onSolicitarCriarNotaLink: () => {},
});

function WikiLinkNodeView({ node, updateAttributes, editor }) {
  const { mapaNotasPorId, onAbrirNota, onSolicitarCriarNotaLink } =
    useContext(WikiLinkContext);

  const noteId = node.attrs?.noteId || null;
  const labelFallback = node.attrs?.label || 'Nota sem título';
  const notaDestino = noteId ? mapaNotasPorId.get(noteId) : null;

  const existeAtiva = Boolean(notaDestino && !notaDestino.excluida);
  const naLixeira = Boolean(notaDestino && notaDestino.excluida);
  const tituloExibido = notaDestino
    ? notaDestino.titulo?.trim() || 'Sem título'
    : labelFallback;

  function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();

    if (notaDestino) {
      onAbrirNota(notaDestino.id);
      return;
    }

    onSolicitarCriarNotaLink(tituloExibido, (novoId) => {
      if (novoId && editor && !editor.isDestroyed) {
        updateAttributes({ noteId: novoId, label: tituloExibido });
      }
    });
  }

  return (
    <NodeViewWrapper as="span" className="inline-block align-baseline mx-0.5">
      <button
        type="button"
        onClick={handleClick}
        title={
          existeAtiva
            ? `Abrir "${tituloExibido}"`
            : naLixeira
              ? `"${tituloExibido}" está na lixeira (clique para abrir)`
              : `Nota "${tituloExibido}" não existe — clique para criar`
        }
        className={[
          'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.88em] font-medium transition cursor-pointer select-none',
          existeAtiva
            ? 'border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            : naLixeira
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              : 'border-dashed border-slate-600 bg-slate-800/70 text-slate-300 hover:border-amber-400/60 hover:text-amber-200',
        ].join(' ')}
      >
        {existeAtiva || naLixeira ? (
          <Link2 className="h-3 w-3 shrink-0 opacity-80" />
        ) : (
          <FilePlus2 className="h-3 w-3 shrink-0 opacity-80" />
        )}
        <span>{tituloExibido}</span>
        {naLixeira && <span className="text-[0.8em] opacity-75">(lixeira)</span>}
      </button>
    </NodeViewWrapper>
  );
}

/**
 * Extensão Tiptap para links entre notas [[nome da nota]] armazenados pelo ID da nota.
 */
export const WikiLinkExtension = Node.create({
  name: 'wikiLink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addOptions() {
    return {
      resolverNotaPorTitulo: () => null,
    };
  },

  addAttributes() {
    return {
      noteId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-note-id') || null,
        renderHTML: (attrs) =>
          attrs.noteId ? { 'data-note-id': attrs.noteId } : {},
      },
      label: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-label') || '',
        renderHTML: (attrs) =>
          attrs.label ? { 'data-label': attrs.label } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-wiki-link]' }];
  },

  renderHTML({ HTMLAttributes, node }) {
    const label = node.attrs?.label || 'Nota';
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-wiki-link': '' }),
      `[[${label}]]`,
    ];
  },

  renderText({ node }) {
    return `[[${node.attrs?.label || ''}]]`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(WikiLinkNodeView);
  },

  addInputRules() {
    const resolver = this.options.resolverNotaPorTitulo;
    return [
      new InputRule({
        find: /\[\[([^[\]\n]+)\]\]$/,
        handler: ({ state, range, match }) => {
          const textoBruto = (match[1] || '').trim();
          if (!textoBruto) return null;

          const encontrada = resolver ? resolver(textoBruto) : null;
          const tr = state.tr;
          const node = this.type.create({
            noteId: encontrada ? encontrada.id : null,
            label: encontrada ? encontrada.titulo || textoBruto : textoBruto,
          });
          tr.replaceWith(range.from, range.to, node);
        },
      }),
    ];
  },
});
