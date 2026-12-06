import { ArrowDownCircle, ArrowUpCircle, Scale } from 'lucide-react';
import { formatarMoeda } from '../formatters.js';

/**
 * Cards de resumo mensal no topo: receitas, despesas e saldo colorido conforme sinal.
 */
export default function ResumoMensal({ receitasCentavos, despesasCentavos }) {
  const saldoCentavos = receitasCentavos - despesasCentavos;

  const estiloSaldo =
    saldoCentavos > 0
      ? {
          texto: 'text-emerald-400',
          borda: 'border-emerald-500/30',
          iconeBg: 'bg-emerald-500/15 text-emerald-400',
        }
      : saldoCentavos < 0
        ? {
            texto: 'text-rose-400',
            borda: 'border-rose-500/30',
            iconeBg: 'bg-rose-500/15 text-rose-400',
          }
        : {
            texto: 'text-slate-100',
            borda: 'border-slate-800',
            iconeBg: 'bg-slate-800 text-slate-300',
          };

  return (
    <section
      aria-label="Resumo do mês"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
    >
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Receitas
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <ArrowUpCircle className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-xl font-bold tabular-nums text-emerald-400 sm:text-2xl">
          {formatarMoeda(receitasCentavos)}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Despesas
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
            <ArrowDownCircle className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-xl font-bold tabular-nums text-rose-400 sm:text-2xl">
          {formatarMoeda(despesasCentavos)}
        </p>
      </div>

      <div
        className={`rounded-2xl border bg-slate-900/70 p-4 ${estiloSaldo.borda}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Saldo do mês
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${estiloSaldo.iconeBg}`}
          >
            <Scale className="h-4 w-4" />
          </span>
        </div>
        <p
          className={`mt-2 text-xl font-bold tabular-nums sm:text-2xl ${estiloSaldo.texto}`}
        >
          {formatarMoeda(saldoCentavos)}
        </p>
      </div>
    </section>
  );
}
