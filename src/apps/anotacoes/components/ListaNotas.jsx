import {
  FileText,
  Folder,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { formatarDataRelativa } from '../utils.js';

/**
 * Coluna de listagem de notas com busca instantânea, filtros ativos e ações da lixeira.
 */
export default function ListaNotas({
  tituloVisao,
  notas,
  notaAtivaId,
  mapaPastas,
  termoBusca,
  tagFiltro,
  ehLixeira,
  onAlterarTermoBusca,
  onLimparTag,
  onSelecionarNota,
  onNovaNota,
  onRestaurarNota,
  onSolicitarEsvaziarLixeira,
}) {
  return (
    <section className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      {/* Cabeçalho da lista + campo de busca */}
      <div className="border-b border-slate-800/80 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-sm font-semibold text-white">
            {tituloVisao}
          </h2>
          <span className="shrink-0 text-xs text-slate-500">
            {notas.length}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={termoBusca}
            onChange={(e) => onAlterarTermoBusca(e.target.value)}
            placeholder="Buscar notas..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
          {termoBusca && (
            <button
              type="button"
              onClick={() => onAlterarTermoBusca('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {tagFiltro && (
          <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-200">
            <span>Filtro: #{tagFiltro}</span>
            <button
              type="button"
              onClick={onLimparTag}
              className="rounded p-0.5 hover:bg-amber-500/20 cursor-pointer"
              aria-label="Remover filtro de tag"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {ehLixeira && notas.length > 0 && (
          <button
            type="button"
            onClick={onSolicitarEsvaziarLixeira}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Esvaziar lixeira
          </button>
        )}
      </div>

      {/* Lista rolável */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {notas.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <FileText className="h-8 w-8 text-slate-700" />
            <p className="mt-2 text-xs text-slate-400">
              {termoBusca || tagFiltro
                ? 'Nenhuma nota corresponde ao filtro atual.'
                : ehLixeira
                  ? 'A lixeira está vazia.'
                  : 'Nenhuma nota por aqui ainda.'}
            </p>
            {!ehLixeira && !termoBusca && !tagFiltro && (
              <button
                type="button"
                onClick={onNovaNota}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar primeira nota
              </button>
            )}
          </div>
        ) : (
          notas.map((nota) => {
            const selecionada = nota.id === notaAtivaId;
            const pasta = nota.pastaId ? mapaPastas.get(nota.pastaId) : null;
            return (
              <div
                key={nota.id}
                onClick={() => onSelecionarNota(nota.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelecionarNota(nota.id);
                  }
                }}
                className={[
                  'group rounded-xl border p-2.5 text-left transition cursor-pointer',
                  selecionada
                    ? 'border-amber-500/50 bg-amber-500/10'
                    : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-900',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {nota.favorita && (
                      <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                    )}
                    <h3 className="truncate text-sm font-semibold text-white">
                      {nota.titulo?.trim() || 'Sem título'}
                    </h3>
                  </div>

                  {ehLixeira && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRestaurarNota(nota.id);
                      }}
                      title="Restaurar nota"
                      className="rounded-md p-1 text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {nota.textoPlano && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {nota.textoPlano}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>{formatarDataRelativa(nota.editadoEm)}</span>
                  {pasta && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[120px] rounded bg-slate-800/80 px-1.5 py-0.5 text-slate-400">
                      <Folder className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{pasta.nome}</span>
                    </span>
                  )}
                  {(nota.tags || []).slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-800/60 px-1.5 py-0.5 text-slate-400"
                    >
                      #{tag}
                    </span>
                  ))}
                  {nota.tags?.length > 2 && (
                    <span className="text-slate-500">
                      +{nota.tags.length - 2}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
