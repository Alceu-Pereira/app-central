import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatarMesBR, mesAtual } from '../formatters.js';

/**
 * Controle de navegação entre meses (anterior, próximo e atalho para o mês atual).
 */
export default function SeletorMes({ ano, mes, onAnterior, onProximo, onHoje }) {
  const atual = mesAtual();
  const ehMesAtual = atual.ano === ano && atual.mes === mes;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-2 sm:p-2.5">
      <button
        type="button"
        onClick={onAnterior}
        aria-label="Mês anterior"
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2 px-2 text-center">
        <Calendar className="h-4 w-4 text-sky-400 shrink-0" />
        <span className="text-base font-semibold tracking-tight text-white sm:text-lg">
          {formatarMesBR(ano, mes)}
        </span>
        {!ehMesAtual && (
          <button
            type="button"
            onClick={onHoje}
            className="ml-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/20"
          >
            Hoje
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onProximo}
        aria-label="Próximo mês"
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
