import {
  CheckSquare,
  Code2,
  FilePlus2,
  Heading1,
  Heading2,
  Heading3,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
} from 'lucide-react';

export const COMANDOS_BARRA = [
  {
    id: 'h1',
    titulo: 'Título 1',
    descricao: 'Seção principal (#)',
    palavrasChave: ['titulo', 'h1', 'heading'],
    icone: Heading1,
    executar: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    titulo: 'Título 2',
    descricao: 'Subtítulo (##)',
    palavrasChave: ['subtitulo', 'h2', 'heading'],
    icone: Heading2,
    executar: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    titulo: 'Título 3',
    descricao: 'Título menor (###)',
    palavrasChave: ['h3', 'heading'],
    icone: Heading3,
    executar: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bullet',
    titulo: 'Lista com marcadores',
    descricao: 'Itens simples (-)',
    palavrasChave: ['lista', 'bullet', 'topicos'],
    icone: List,
    executar: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'ordered',
    titulo: 'Lista numerada',
    descricao: 'Passos em ordem (1.)',
    palavrasChave: ['numerada', 'lista', 'ordered'],
    icone: ListOrdered,
    executar: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'task',
    titulo: 'Checklist de tarefas',
    descricao: 'Caixa para marcar ([])',
    palavrasChave: ['checklist', 'tarefa', 'todo', 'check'],
    icone: CheckSquare,
    executar: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'code',
    titulo: 'Bloco de código',
    descricao: 'Trecho formatado (```)',
    palavrasChave: ['codigo', 'code', 'bloco'],
    icone: Code2,
    executar: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'quote',
    titulo: 'Citação',
    descricao: 'Destaque de texto (>)',
    palavrasChave: ['citacao', 'quote'],
    icone: Quote,
    executar: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'hr',
    titulo: 'Linha divisória',
    descricao: 'Separador visual (---)',
    palavrasChave: ['divisor', 'linha', 'separador', 'hr'],
    icone: Minus,
    executar: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    id: 'wikilink',
    titulo: 'Link para outra nota',
    descricao: 'Conectar com [[nota]]',
    palavrasChave: ['link', 'wikilink', 'nota', 'referencia'],
    icone: Link2,
    executar: (editor) => editor.chain().focus().insertContent('[[').run(),
  },
];

export function filtrarComandosBarra(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return COMANDOS_BARRA;
  return COMANDOS_BARRA.filter(
    (cmd) =>
      cmd.titulo.toLowerCase().includes(q) ||
      cmd.descricao.toLowerCase().includes(q) ||
      cmd.palavrasChave.some((k) => k.includes(q))
  );
}

/**
 * Menu flutuante exibido ao digitar "/" (comandos de bloco) ou "[[" (links entre notas).
 */
export default function MenuFlutuanteEditor({
  menuAtivo,
  indiceSelecionado,
  onSelecionarIndice,
  onExecutarSlash,
  onSelecionarWikiLink,
  onCriarWikiLinkNovo,
}) {
  if (!menuAtivo) return null;

  const estiloPosicao = {
    top: `${menuAtivo.coords.top}px`,
    left: `${menuAtivo.coords.left}px`,
  };

  if (menuAtivo.tipo === 'slash') {
    const itens = menuAtivo.itens || [];
    return (
      <div
        style={estiloPosicao}
        className="fixed z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl"
      >
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Inserir bloco
        </div>
        {itens.length === 0 ? (
          <div className="px-2.5 py-2 text-xs text-slate-500">
            Nenhum bloco encontrado.
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto space-y-0.5">
            {itens.map((cmd, idx) => {
              const Icone = cmd.icone;
              const ativo = idx === indiceSelecionado;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onExecutarSlash(cmd);
                  }}
                  onMouseEnter={() => onSelecionarIndice(idx)}
                  className={[
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition',
                    ativo
                      ? 'bg-amber-500/15 text-amber-200'
                      : 'text-slate-200 hover:bg-slate-800',
                  ].join(' ')}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-950 text-slate-300">
                    <Icone className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {cmd.titulo}
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      {cmd.descricao}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (menuAtivo.tipo === 'wikilink') {
    const notasSugeridas = menuAtivo.notas || [];
    const termo = (menuAtivo.query || '').trim();
    const mostrarCriar =
      Boolean(termo) &&
      !notasSugeridas.some(
        (n) => (n.titulo || '').trim().toLowerCase() === termo.toLowerCase()
      );

    return (
      <div
        style={estiloPosicao}
        className="fixed z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl"
      >
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Link para nota
        </div>
        <div className="max-h-60 overflow-y-auto space-y-0.5">
          {notasSugeridas.map((nota, idx) => {
            const ativo = idx === indiceSelecionado;
            return (
              <button
                key={nota.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelecionarWikiLink(nota);
                }}
                onMouseEnter={() => onSelecionarIndice(idx)}
                className={[
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition',
                  ativo
                    ? 'bg-amber-500/15 text-amber-200'
                    : 'text-slate-200 hover:bg-slate-800',
                ].join(' ')}
              >
                <Link2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate font-medium">
                  {nota.titulo?.trim() || 'Sem título'}
                </span>
              </button>
            );
          })}

          {mostrarCriar && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onCriarWikiLinkNovo(termo);
              }}
              onMouseEnter={() => onSelecionarIndice(notasSugeridas.length)}
              className={[
                'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition',
                indiceSelecionado === notasSugeridas.length
                  ? 'bg-emerald-500/15 text-emerald-200'
                  : 'text-emerald-300 hover:bg-slate-800',
              ].join(' ')}
            >
              <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Criar "{termo}"</span>
            </button>
          )}

          {notasSugeridas.length === 0 && !mostrarCriar && (
            <div className="px-2.5 py-2 text-xs text-slate-500">
              Digite o nome da nota para buscar ou criar.
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
