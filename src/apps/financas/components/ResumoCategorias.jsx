import { PieChart } from 'lucide-react';
import { formatarMoeda } from '../formatters.js';

/**
 * Exibe o total gasto por categoria no mês selecionado, ordenado do maior para o menor.
 */
export default function ResumoCategorias({ lancamentosDoMes, categorias }) {
  const mapaCategorias = new Map(categorias.map((c) => [c.id, c.nome]));
  const totaisPorCategoria = new Map();
  let totalDespesas = 0;

  for (const item of lancamentosDoMes) {
    if (item.tipo !== 'despesa') continue;
    totalDespesas += item.valorCentavos;
    const anterior = totaisPorCategoria.get(item.categoriaId) || 0;
    totaisPorCategoria.set(item.categoriaId, anterior + item.valorCentavos);
  }

  const itens = Array.from(totaisPorCategoria.entries())
    .map(([categoriaId, totalCentavos]) => ({
      categoriaId,
      nome: mapaCategorias.get(categoriaId) || 'Sem categoria',
      totalCentavos,
      percentual:
        totalDespesas > 0
          ? Math.round((totalCentavos / totalDespesas) * 100)
          : 0,
    }))
    .sort((a, b) => b.totalCentavos - a.totalCentavos);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PieChart className="h-4 w-4 text-sky-400" />
          <h2 className="text-base font-semibold text-white">
            Gastos por categoria
          </h2>
        </div>
        {totalDespesas > 0 && (
          <span className="text-xs font-medium tabular-nums text-slate-400">
            Total: {formatarMoeda(totalDespesas)}
          </span>
        )}
      </div>

      {itens.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">
          Nenhuma despesa registrada neste mês.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {itens.map((cat) => (
            <li key={cat.categoriaId} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-medium text-slate-200">
                  {cat.nome}
                </span>
                <span className="shrink-0 tabular-nums text-slate-300">
                  <strong className="font-semibold text-white">
                    {formatarMoeda(cat.totalCentavos)}
                  </strong>{' '}
                  <span className="text-xs text-slate-400">
                    ({cat.percentual}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${Math.max(cat.percentual, 2)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
