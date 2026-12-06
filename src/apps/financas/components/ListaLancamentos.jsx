import { ListOrdered, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatarDataBR, formatarMoeda } from '../formatters.js';

/**
 * Lista os lançamentos do mês selecionado com ações de editar e excluir.
 */
export default function ListaLancamentos({
  lancamentosDoMes,
  categorias,
  onNovo,
  onEditar,
  onSolicitarExclusao,
}) {
  const mapaCategorias = new Map(categorias.map((c) => [c.id, c.nome]));

  const ordenados = [...lancamentosDoMes].sort((a, b) =>
    b.data.localeCompare(a.data)
  );

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListOrdered className="h-4 w-4 text-sky-400" />
          <h2 className="text-base font-semibold text-white">
            Lançamentos do mês
          </h2>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
            {ordenados.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onNovo}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 sm:hidden"
        >
          <Plus className="h-4 w-4" />
          <span>Novo</span>
        </button>
      </div>

      {ordenados.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center">
          <p className="text-sm text-slate-400">
            Nenhum lançamento neste mês ainda.
          </p>
          <button
            type="button"
            onClick={onNovo}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar primeiro lançamento</span>
          </button>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-800/80">
          {ordenados.map((item) => {
            const ehReceita = item.tipo === 'receita';
            const nomeCategoria =
              mapaCategorias.get(item.categoriaId) || 'Sem categoria';

            return (
              <li
                key={item.id}
                className="flex flex-col gap-2.5 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        ehReceita
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {nomeCategoria}
                    </span>
                    <span className="text-xs tabular-nums text-slate-400">
                      {formatarDataBR(item.data)}
                    </span>
                  </div>
                  <p className="truncate text-sm font-medium text-white">
                    {item.descricao}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={`text-sm font-bold tabular-nums sm:text-base ${
                      ehReceita ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {ehReceita ? '+' : '-'} {formatarMoeda(item.valorCentavos)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditar(item)}
                      aria-label={`Editar ${item.descricao}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSolicitarExclusao(item)}
                      aria-label={`Excluir ${item.descricao}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
