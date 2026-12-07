import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import {
  ArrowUpRight,
  Bold,
  CheckSquare,
  Code2,
  Folder,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  Plus,
  Quote,
  RotateCcw,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import '../editor.css';
import {
  WikiLinkContext,
  WikiLinkExtension,
} from '../extensions/WikiLinkExtension.jsx';
import { encontrarNotaPorTitulo } from '../links.js';
import {
  extrairTextoPlano,
  extrairWikiLinkIds,
  formatarDataBR,
  normalizarTag,
} from '../utils.js';
import MenuFlutuanteEditor, {
  filtrarComandosBarra,
} from './MenuFlutuanteEditor.jsx';

function calcularPosicaoMenu(editor, pos) {
  try {
    const coords = editor.view.coordsAtPos(pos);
    const larguraMenu = 288;
    const alturaEstimada = 270;
    const left = Math.min(
      Math.max(12, coords.left),
      Math.max(12, window.innerWidth - larguraMenu - 12)
    );
    const cabeAbaixo = coords.bottom + alturaEstimada < window.innerHeight - 16;
    const top = cabeAbaixo
      ? coords.bottom + 6
      : Math.max(12, coords.top - alturaEstimada);
    return { top, left };
  } catch {
    return { top: 140, left: 40 };
  }
}

function detectarGatilhoNoCursor(editor) {
  if (!editor || editor.isDestroyed) return null;
  const { state } = editor;
  const { selection } = state;
  if (!selection.empty) return null;

  const { $from } = selection;
  if ($from.parent.type.name === 'codeBlock') return null;

  const textoAntes = $from.parent.textBetween(
    0,
    $from.parentOffset,
    undefined,
    '\ufffc'
  );

  // Prioriza gatilho [[ para link entre notas
  const matchWiki = textoAntes.match(/\[\[([^[\]\n]*)$/);
  if (matchWiki) {
    const from = selection.from - matchWiki[0].length;
    return {
      tipo: 'wikilink',
      query: matchWiki[1],
      range: { from, to: selection.from },
      coords: calcularPosicaoMenu(editor, selection.from),
    };
  }

  // Gatilho "/" no início da linha ou após espaço
  const matchSlash = textoAntes.match(/(?:^|\s)\/([^\s/]*)$/);
  if (matchSlash) {
    const textoSlash = `/${matchSlash[1]}`;
    const from = selection.from - textoSlash.length;
    return {
      tipo: 'slash',
      query: matchSlash[1],
      range: { from, to: selection.from },
      coords: calcularPosicaoMenu(editor, selection.from),
    };
  }

  return null;
}

/**
 * Monta lista plana de pastas com indentação para o seletor de pasta da nota.
 */
function montarOpcoesPastas(pastas) {
  const porPai = new Map();
  for (const p of pastas) {
    const chave = p.parentId || null;
    if (!porPai.has(chave)) porPai.set(chave, []);
    porPai.get(chave).push(p);
  }
  for (const lista of porPai.values()) {
    lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  const opcoes = [];
  function percorrer(parentId, nivel) {
    const filhas = porPai.get(parentId) || [];
    for (const pasta of filhas) {
      opcoes.push({
        id: pasta.id,
        rotulo: `${'— '.repeat(nivel)}${pasta.nome}`,
      });
      percorrer(pasta.id, nivel + 1);
    }
  }
  percorrer(null, 0);
  return opcoes;
}

export default function EditorNota({
  nota,
  notas,
  pastas,
  tagsExistentes,
  backlinks,
  statusSalvamento,
  onAtualizarNota,
  onAlternarFavorita,
  onMoverPasta,
  onSolicitarExcluir,
  onRestaurarNota,
  onSolicitarExcluirDefinitivo,
  onAbrirNota,
  onSolicitarCriarNotaLink,
  onCriarNotaDiretaLink,
  autoFocusTitulo = false,
}) {
  const [novaTag, setNovaTag] = useState('');
  const [menuAtivo, setMenuAtivo] = useState(null);
  const [indiceMenu, setIndiceMenu] = useState(0);

  const inputTituloRef = useRef(null);
  const notasRef = useRef(notas);
  notasRef.current = notas;

  const notaIdRef = useRef(nota?.id);
  notaIdRef.current = nota?.id;

  const mapaNotasPorId = useMemo(
    () => new Map(notas.map((n) => [n.id, n])),
    [notas]
  );

  const opcoesPastas = useMemo(() => montarOpcoesPastas(pastas), [pastas]);

  const contextWikiValue = useMemo(
    () => ({
      mapaNotasPorId,
      onAbrirNota,
      onSolicitarCriarNotaLink,
    }),
    [mapaNotasPorId, onAbrirNota, onSolicitarCriarNotaLink]
  );

  // Refs para o handler de teclado do ProseMirror enxergar o estado atual do menu
  const menuAtivoRef = useRef(null);
  const indiceMenuRef = useRef(0);
  const executarSlashRef = useRef(() => {});
  const selecionarWikiLinkRef = useRef(() => {});
  const criarWikiLinkNovoRef = useRef(() => {});

  const menuEnriquecido = useMemo(() => {
    if (!menuAtivo) return null;
    if (menuAtivo.tipo === 'slash') {
      return {
        ...menuAtivo,
        itens: filtrarComandosBarra(menuAtivo.query),
      };
    }
    if (menuAtivo.tipo === 'wikilink') {
      const q = (menuAtivo.query || '').trim().toLowerCase();
      const sugeridas = notas
        .filter((n) => !n.excluida && n.id !== nota?.id)
        .filter((n) =>
          q ? (n.titulo || 'Sem título').toLowerCase().includes(q) : true
        )
        .slice(0, 8);
      return {
        ...menuAtivo,
        notas: sugeridas,
      };
    }
    return null;
  }, [menuAtivo, notas, nota?.id]);

  menuAtivoRef.current = menuEnriquecido;
  indiceMenuRef.current = indiceMenu;

  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: !nota?.excluida,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
        }),
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        Placeholder.configure({
          placeholder:
            'Comece a escrever... Use # título, - lista, [] checklist, ``` código, / blocos ou [[nota]]',
        }),
        WikiLinkExtension.configure({
          resolverNotaPorTitulo: (titulo) =>
            encontrarNotaPorTitulo(notasRef.current, titulo),
        }),
      ],
      content: nota?.conteudo || { type: 'doc', content: [{ type: 'paragraph' }] },
      editorProps: {
        handleKeyDown: (_view, event) => {
          const ativo = menuAtivoRef.current;
          if (!ativo) return false;

          let totalOpcoes = 0;
          let temCriarNovo = false;
          if (ativo.tipo === 'slash') {
            totalOpcoes = ativo.itens.length;
          } else if (ativo.tipo === 'wikilink') {
            const termo = (ativo.query || '').trim();
            temCriarNovo =
              Boolean(termo) &&
              !ativo.notas.some(
                (n) =>
                  (n.titulo || '').trim().toLowerCase() === termo.toLowerCase()
              );
            totalOpcoes = ativo.notas.length + (temCriarNovo ? 1 : 0);
          }

          if (event.key === 'Escape') {
            event.preventDefault();
            setMenuAtivo(null);
            return true;
          }

          if (totalOpcoes === 0) return false;

          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setIndiceMenu((i) => (i + 1) % totalOpcoes);
            return true;
          }

          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setIndiceMenu((i) => (i - 1 + totalOpcoes) % totalOpcoes);
            return true;
          }

          if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault();
            const idx = Math.min(indiceMenuRef.current, totalOpcoes - 1);
            if (ativo.tipo === 'slash') {
              const cmd = ativo.itens[idx];
              if (cmd) executarSlashRef.current(cmd);
            } else if (ativo.tipo === 'wikilink') {
              if (idx < ativo.notas.length) {
                selecionarWikiLinkRef.current(ativo.notas[idx]);
              } else if (temCriarNovo) {
                criarWikiLinkNovoRef.current(ativo.query.trim());
              }
            }
            return true;
          }

          return false;
        },
      },
      onUpdate: ({ editor: ed }) => {
        const gatilho = detectarGatilhoNoCursor(ed);
        setMenuAtivo(gatilho);
        setIndiceMenu(0);

        const doc = ed.getJSON();
        const mapaTitulos = new Map(
          notasRef.current.map((n) => [n.id, n.titulo || 'Sem título'])
        );
        onAtualizarNota(notaIdRef.current, {
          conteudo: doc,
          textoPlano: extrairTextoPlano(doc, mapaTitulos),
          linksIds: extrairWikiLinkIds(doc),
        });
      },
      onSelectionUpdate: ({ editor: ed }) => {
        const gatilho = detectarGatilhoNoCursor(ed);
        setMenuAtivo(gatilho);
      },
    },
    [nota?.id]
  );

  // Sincroniza modo leitura quando a nota vai ou sai da lixeira
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.setEditable(!nota?.excluida);
    }
  }, [editor, nota?.excluida]);

  // Foca título quando acaba de criar uma nova nota
  useEffect(() => {
    if (autoFocusTitulo && inputTituloRef.current && !nota?.excluida) {
      inputTituloRef.current.focus();
      inputTituloRef.current.select();
    }
  }, [nota?.id, autoFocusTitulo, nota?.excluida]);

  function executarSlash(cmd) {
    if (!editor || !menuAtivo) return;
    editor.chain().focus().deleteRange(menuAtivo.range).run();
    cmd.executar(editor);
    setMenuAtivo(null);
  }

  function inserirWikiLinkNoRange(noteId, label) {
    if (!editor || !menuAtivo) return;
    editor
      .chain()
      .focus()
      .deleteRange(menuAtivo.range)
      .insertContent([
        {
          type: 'wikiLink',
          attrs: { noteId, label },
        },
        { type: 'text', text: ' ' },
      ])
      .run();
    setMenuAtivo(null);
  }

  function selecionarWikiLink(notaDestino) {
    inserirWikiLinkNoRange(
      notaDestino.id,
      notaDestino.titulo?.trim() || 'Sem título'
    );
  }

  async function criarWikiLinkNovo(titulo) {
    const novoId = await onCriarNotaDiretaLink(titulo);
    if (novoId) {
      inserirWikiLinkNoRange(novoId, titulo);
    }
  }

  executarSlashRef.current = executarSlash;
  selecionarWikiLinkRef.current = selecionarWikiLink;
  criarWikiLinkNovoRef.current = criarWikiLinkNovo;

  function handleAdicionarTag(e) {
    e.preventDefault();
    const tagLimpa = normalizarTag(novaTag);
    if (!tagLimpa || !nota) return;
    if (!nota.tags.includes(tagLimpa)) {
      onAtualizarNota(
        nota.id,
        { tags: [...nota.tags, tagLimpa] },
        { imediato: true }
      );
    }
    setNovaTag('');
  }

  function handleRemoverTag(tagRemover) {
    if (!nota) return;
    onAtualizarNota(
      nota.id,
      { tags: nota.tags.filter((t) => t !== tagRemover) },
      { imediato: true }
    );
  }

  if (!nota) {
    return null;
  }

  const sugestoesTags = (tagsExistentes || []).filter(
    (t) =>
      !nota.tags.includes(t) &&
      (!novaTag.trim() || t.includes(normalizarTag(novaTag)))
  );

  return (
    <WikiLinkContext.Provider value={contextWikiValue}>
      <div className="flex h-full flex-col">
        {/* Aviso caso a nota esteja na lixeira */}
        {nota.excluida && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            <span>
              Esta nota está na lixeira (somente leitura). Restaure para editar.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRestaurarNota(nota.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar
              </button>
              <button
                type="button"
                onClick={() => onSolicitarExcluirDefinitivo(nota)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir de vez
              </button>
            </div>
          </div>
        )}

        {/* Cabeçalho de metadados da nota */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative inline-flex items-center">
              <Folder className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <select
                aria-label="Pasta da nota"
                disabled={nota.excluida}
                value={nota.pastaId || ''}
                onChange={(e) =>
                  onMoverPasta(nota.id, e.target.value || null)
                }
                className="rounded-lg border border-slate-800 bg-slate-950 py-1 pl-8 pr-3 text-xs text-slate-200 focus:border-amber-500/60 focus:outline-none disabled:opacity-60"
              >
                <option value="">Caixa de entrada</option>
                {opcoesPastas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.rotulo}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-xs text-slate-500">
              Criada em {formatarDataBR(nota.criadoEm)} • Editada em{' '}
              {formatarDataBR(nota.editadoEm)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              {statusSalvamento === 'salvando'
                ? 'Salvando...'
                : statusSalvamento === 'pendente'
                  ? 'Alterações pendentes'
                  : 'Salvo'}
            </span>

            {!nota.excluida && (
              <>
                <button
                  type="button"
                  onClick={() => onAlternarFavorita(nota.id)}
                  title={
                    nota.favorita
                      ? 'Remover dos favoritos'
                      : 'Fixar nos favoritos'
                  }
                  className={[
                    'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer',
                    nota.favorita
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200',
                  ].join(' ')}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${nota.favorita ? 'fill-amber-400 text-amber-400' : ''}`}
                  />
                  <span className="hidden sm:inline">
                    {nota.favorita ? 'Favorita' : 'Favoritar'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSolicitarExcluir(nota)}
                  title="Mover para a lixeira"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Excluir</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Título da nota */}
        <input
          ref={inputTituloRef}
          type="text"
          disabled={nota.excluida}
          value={nota.titulo}
          placeholder="Sem título"
          onChange={(e) =>
            onAtualizarNota(nota.id, { titulo: e.target.value })
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              editor?.chain().focus().run();
            }
          }}
          className="mt-4 w-full bg-transparent text-2xl font-bold tracking-tight text-white placeholder-slate-600 focus:outline-none disabled:opacity-75"
        />

        {/* Tags */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-slate-500" />
          {nota.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-200"
            >
              #{tag}
              {!nota.excluida && (
                <button
                  type="button"
                  onClick={() => handleRemoverTag(tag)}
                  aria-label={`Remover tag ${tag}`}
                  className="rounded-full p-0.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}

          {!nota.excluida && (
            <form
              onSubmit={handleAdicionarTag}
              className="inline-flex items-center gap-1"
            >
              <input
                type="text"
                list="anotacoes-tags-sugestoes"
                value={novaTag}
                onChange={(e) => setNovaTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === ',') {
                    e.preventDefault();
                    handleAdicionarTag(e);
                  }
                }}
                placeholder="+ tag"
                className="w-24 rounded-full border border-dashed border-slate-700 bg-transparent px-2.5 py-0.5 text-xs text-slate-200 placeholder-slate-500 focus:w-32 focus:border-amber-500/60 focus:outline-none transition-all"
              />
              {novaTag.trim() && (
                <button
                  type="submit"
                  aria-label="Adicionar tag"
                  className="rounded-full bg-slate-800 p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                </button>
              )}
              <datalist id="anotacoes-tags-sugestoes">
                {sugestoesTags.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </form>
          )}
        </div>

        {/* Barra rápida de formatação */}
        {!nota.excluida && editor && (
          <div className="mt-3 flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1.5">
            <BotaoToolbar
              ativo={editor.isActive('heading', { level: 1 })}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 1 }).run()
              }
              titulo="Título 1 (#)"
            >
              <Heading1 className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('heading', { level: 2 })}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              titulo="Título 2 (##)"
            >
              <Heading2 className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('bold')}
              onClick={() => editor.chain().focus().toggleBold().run()}
              titulo="Negrito"
            >
              <Bold className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              titulo="Itálico"
            >
              <Italic className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <span className="mx-1 h-4 w-px bg-slate-800" />
            <BotaoToolbar
              ativo={editor.isActive('bulletList')}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              titulo="Lista (-)"
            >
              <List className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('taskList')}
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              titulo="Checklist ([])"
            >
              <CheckSquare className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('codeBlock')}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              titulo="Bloco de código (```)"
            >
              <Code2 className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={editor.isActive('blockquote')}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              titulo="Citação (>)"
            >
              <Quote className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <BotaoToolbar
              ativo={false}
              onClick={() => editor.chain().focus().insertContent('[[').run()}
              titulo="Inserir link entre notas ([[)"
            >
              <Link2 className="h-3.5 w-3.5" />
            </BotaoToolbar>
            <span className="ml-auto hidden px-2 text-[11px] text-slate-500 md:inline">
              Digite <kbd className="text-slate-300">/</kbd> para blocos ou{' '}
              <kbd className="text-slate-300">[[</kbd> para links
            </span>
          </div>
        )}

        {/* Área do editor */}
        <div className="anotacoes-editor mt-4 flex-1">
          <EditorContent editor={editor} />
        </div>

        {/* Backlinks */}
        <div className="mt-8 border-t border-slate-800/80 pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Link2 className="h-3.5 w-3.5 text-amber-400" />
            <span>Backlinks ({backlinks.length})</span>
          </div>
          {backlinks.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Nenhuma outra nota aponta para esta ainda. Use{' '}
              <code className="rounded bg-slate-800 px-1 py-0.5 text-slate-300">
                [[{nota.titulo?.trim() || 'nome da nota'}]]
              </code>{' '}
              em qualquer nota para criar uma conexão.
            </p>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {backlinks.map((origem) => (
                <button
                  key={origem.id}
                  type="button"
                  onClick={() => onAbrirNota(origem.id)}
                  className="group flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-left hover:border-amber-500/40 hover:bg-slate-900 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-200 group-hover:text-amber-300">
                      {origem.titulo?.trim() || 'Sem título'}
                    </div>
                    {origem.textoPlano && (
                      <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {origem.textoPlano}
                      </div>
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-400" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Menu flutuante de "/" ou "[[" */}
        <MenuFlutuanteEditor
          menuAtivo={menuEnriquecido}
          indiceSelecionado={indiceMenu}
          onSelecionarIndice={setIndiceMenu}
          onExecutarSlash={executarSlash}
          onSelecionarWikiLink={selecionarWikiLink}
          onCriarWikiLinkNovo={criarWikiLinkNovo}
        />
      </div>
    </WikiLinkContext.Provider>
  );
}

function BotaoToolbar({ ativo, onClick, titulo, children }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      title={titulo}
      className={[
        'flex h-7 w-7 items-center justify-center rounded-lg transition cursor-pointer',
        ativo
          ? 'bg-amber-500/20 text-amber-300'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
