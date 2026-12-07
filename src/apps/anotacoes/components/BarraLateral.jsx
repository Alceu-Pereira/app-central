import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  Lightbulb,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

function ItemPastaArvore({
  pasta,
  nivel,
  filhasPorPai,
  contagemPorPasta,
  visao,
  expandidas,
  onAlternarExpandida,
  onSelecionarPasta,
  onCriarSubpasta,
  onRenomearPasta,
  onSolicitarExcluirPasta,
}) {
  const filhas = filhasPorPai.get(pasta.id) || [];
  const temFilhas = filhas.length > 0;
  const aberta = expandidas.has(pasta.id);
  const selecionada =
    visao.tipo === 'pasta' && visao.pastaId === pasta.id;
  const qtd = contagemPorPasta.get(pasta.id) || 0;

  return (
    <div>
      <div
        className={[
          'group flex items-center gap-1 rounded-lg pr-1.5 py-1 text-sm transition',
          selecionada
            ? 'bg-amber-500/15 text-amber-200'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white',
        ].join(' ')}
        style={{ paddingLeft: `${8 + nivel * 14}px` }}
      >
        <button
          type="button"
          onClick={() => onAlternarExpandida(pasta.id)}
          aria-label={aberta ? 'Recolher subpastas' : 'Expandir subpastas'}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:text-slate-200 ${temFilhas ? 'cursor-pointer' : 'opacity-0 pointer-events-none'}`}
        >
          {aberta ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelecionarPasta(pasta.id)}
          className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-left cursor-pointer"
        >
          {aberta && temFilhas ? (
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          ) : (
            <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
          )}
          <span className="truncate text-xs font-medium">{pasta.nome}</span>
        </button>

        <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onCriarSubpasta(pasta)}
            title="Nova subpasta"
            className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <FolderPlus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onRenomearPasta(pasta)}
            title="Renomear pasta"
            className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onSolicitarExcluirPasta(pasta)}
            title="Excluir pasta"
            className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>

        <span className="ml-0.5 text-[11px] text-slate-500 group-hover:hidden">
          {qtd}
        </span>
      </div>

      {temFilhas && aberta && (
        <div className="mt-0.5 space-y-0.5">
          {filhas.map((filha) => (
            <ItemPastaArvore
              key={filha.id}
              pasta={filha}
              nivel={nivel + 1}
              filhasPorPai={filhasPorPai}
              contagemPorPasta={contagemPorPasta}
              visao={visao}
              expandidas={expandidas}
              onAlternarExpandida={onAlternarExpandida}
              onSelecionarPasta={onSelecionarPasta}
              onCriarSubpasta={onCriarSubpasta}
              onRenomearPasta={onRenomearPasta}
              onSolicitarExcluirPasta={onSolicitarExcluirPasta}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Barra lateral de navegação: captura rápida, modelos, visões, pastas em árvore, tags e backup.
 */
export default function BarraLateral({
  abertaMobile,
  onFecharMobile,
  notas,
  pastas,
  visao,
  tagFiltro,
  onSelecionarVisao,
  onSelecionarTag,
  onNovaNota,
  onAbrirNotaDiaria,
  onCriarPorModelo,
  onAbrirBuscaRapida,
  onCriarPastaRaiz,
  onCriarSubpasta,
  onRenomearPasta,
  onSolicitarExcluirPasta,
  onExportarZip,
  onExportarJson,
  onSelecionarArquivoJson,
}) {
  const [expandidas, setExpandidas] = useState(() => new Set());
  const fileInputRef = useRef(null);

  const contagens = useMemo(() => {
    let ativas = 0;
    let inbox = 0;
    let favoritas = 0;
    let lixeira = 0;
    const porPasta = new Map();
    const porTag = new Map();

    for (const n of notas) {
      if (n.excluida) {
        lixeira += 1;
        continue;
      }
      ativas += 1;
      if (!n.pastaId) inbox += 1;
      else porPasta.set(n.pastaId, (porPasta.get(n.pastaId) || 0) + 1);

      if (n.favorita) favoritas += 1;
      for (const t of n.tags || []) {
        porTag.set(t, (porTag.get(t) || 0) + 1);
      }
    }

    const tagsOrdenadas = Array.from(porTag.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'pt-BR')
    );

    return { ativas, inbox, favoritas, lixeira, porPasta, tagsOrdenadas };
  }, [notas]);

  const filhasPorPai = useMemo(() => {
    const mapa = new Map();
    for (const p of pastas) {
      const chave = p.parentId || null;
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(p);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    }
    return mapa;
  }, [pastas]);

  function alternarExpandida(id) {
    setExpandidas((prev) => {
      const proximo = new Set(prev);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });
  }

  function handleCriarSubpasta(pastaPai) {
    setExpandidas((prev) => new Set(prev).add(pastaPai.id));
    onCriarSubpasta(pastaPai);
  }

  const pastasRaiz = filhasPorPai.get(null) || [];

  const conteudo = (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      {/* Ações rápidas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between lg:hidden">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Navegação
          </span>
          <button
            type="button"
            onClick={onFecharMobile}
            aria-label="Fechar menu"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onNovaNota}
          className="flex w-full items-center justify-between rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Nova nota
          </span>
          <kbd className="rounded bg-amber-600/30 px-1.5 py-0.5 text-[10px] font-bold">
            Alt+N
          </kbd>
        </button>

        <button
          type="button"
          onClick={onAbrirBuscaRapida}
          className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:text-white transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            Ir para nota...
          </span>
          <kbd className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Modelos */}
      <div>
        <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Modelos
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onAbrirNotaDiaria}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-left text-xs font-medium text-slate-200 hover:border-amber-500/40 hover:text-amber-200 transition cursor-pointer"
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate">Hoje</span>
          </button>
          <button
            type="button"
            onClick={() => onCriarPorModelo('reuniao')}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-left text-xs font-medium text-slate-200 hover:border-amber-500/40 hover:text-amber-200 transition cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate">Reunião</span>
          </button>
          <button
            type="button"
            onClick={() => onCriarPorModelo('ideia')}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-left text-xs font-medium text-slate-200 hover:border-amber-500/40 hover:text-amber-200 transition cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-yellow-400" />
            <span className="truncate">Ideia</span>
          </button>
          <button
            type="button"
            onClick={() => onCriarPorModelo('tarefas')}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-left text-xs font-medium text-slate-200 hover:border-amber-500/40 hover:text-amber-200 transition cursor-pointer"
          >
            <ListChecks className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate">Tarefas</span>
          </button>
        </div>
      </div>

      {/* Visões */}
      <nav className="space-y-0.5" aria-label="Seções de notas">
        <ItemVisao
          ativo={visao.tipo === 'inbox'}
          icone={Inbox}
          rotulo="Caixa de entrada"
          quantidade={contagens.inbox}
          onClick={() => onSelecionarVisao({ tipo: 'inbox' })}
        />
        <ItemVisao
          ativo={visao.tipo === 'todas'}
          icone={FileText}
          rotulo="Todas as notas"
          quantidade={contagens.ativas}
          onClick={() => onSelecionarVisao({ tipo: 'todas' })}
        />
        <ItemVisao
          ativo={visao.tipo === 'favoritas'}
          icone={Star}
          rotulo="Favoritas"
          quantidade={contagens.favoritas}
          onClick={() => onSelecionarVisao({ tipo: 'favoritas' })}
        />
        <ItemVisao
          ativo={visao.tipo === 'lixeira'}
          icone={Trash2}
          rotulo="Lixeira"
          quantidade={contagens.lixeira}
          onClick={() => onSelecionarVisao({ tipo: 'lixeira' })}
        />
      </nav>

      {/* Pastas */}
      <div>
        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pastas
          </span>
          <button
            type="button"
            onClick={onCriarPastaRaiz}
            title="Nova pasta"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
        </div>

        {pastasRaiz.length === 0 ? (
          <p className="px-2 text-xs text-slate-500">
            Sem pastas ainda. Novas notas ficam na Caixa de entrada.
          </p>
        ) : (
          <div className="space-y-0.5">
            {pastasRaiz.map((pasta) => (
              <ItemPastaArvore
                key={pasta.id}
                pasta={pasta}
                nivel={0}
                filhasPorPai={filhasPorPai}
                contagemPorPasta={contagens.porPasta}
                visao={visao}
                expandidas={expandidas}
                onAlternarExpandida={alternarExpandida}
                onSelecionarPasta={(id) =>
                  onSelecionarVisao({ tipo: 'pasta', pastaId: id })
                }
                onCriarSubpasta={handleCriarSubpasta}
                onRenomearPasta={onRenomearPasta}
                onSolicitarExcluirPasta={onSolicitarExcluirPasta}
              />
            ))}
          </div>
        )}
      </div>

      {/* Tags */}
      <div>
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Tags
          </span>
          {tagFiltro && (
            <button
              type="button"
              onClick={() => onSelecionarTag(null)}
              className="text-[11px] text-amber-400 hover:underline cursor-pointer"
            >
              Limpar
            </button>
          )}
        </div>
        {contagens.tagsOrdenadas.length === 0 ? (
          <p className="px-2 text-xs text-slate-500">
            Adicione tags nas notas para filtrar rápido.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 px-1">
            {contagens.tagsOrdenadas.map(([tag, qtd]) => {
              const ativa = tagFiltro === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelecionarTag(ativa ? null : tag)}
                  className={[
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition cursor-pointer',
                    ativa
                      ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700',
                  ].join(' ')}
                >
                  <Tag className="h-2.5 w-2.5 opacity-70" />
                  <span>{tag}</span>
                  <span className="text-[10px] opacity-60">{qtd}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Exportação e Backup */}
      <div className="mt-auto border-t border-slate-800/80 pt-3 space-y-1.5">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Backup e exportação
        </div>
        <button
          type="button"
          onClick={onExportarZip}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <Archive className="h-3.5 w-3.5 text-amber-400" />
          <span>Exportar .md (ZIP)</span>
        </button>
        <button
          type="button"
          onClick={onExportarJson}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-sky-400" />
          <span>Exportar backup JSON</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5 text-emerald-400" />
          <span>Importar backup JSON</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            if (arquivo) onSelecionarArquivoJson(arquivo);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden lg:block rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        {conteudo}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {abertaMobile && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden bg-slate-950/80 backdrop-blur-sm"
          onClick={onFecharMobile}
        >
          <aside
            className="h-full w-72 max-w-[85vw] border-r border-slate-800 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {conteudo}
          </aside>
        </div>
      )}
    </>
  );
}

function ItemVisao({ ativo, icone: Icone, rotulo, quantidade, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
        ativo
          ? 'bg-amber-500/15 text-amber-200'
          : 'text-slate-300 hover:bg-slate-800/70 hover:text-white',
      ].join(' ')}
    >
      <span className="inline-flex items-center gap-2">
        <Icone className="h-3.5 w-3.5" />
        <span>{rotulo}</span>
      </span>
      <span className="text-[11px] opacity-70">{quantidade}</span>
    </button>
  );
}
