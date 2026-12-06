import {
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
} from 'lucide-react';
import {
  adicionarDias,
  calcularMetricasHabito,
  formatarIntervaloSemana,
  obterDiasDaSemana,
} from '../dateUtils.js';
import { obterEstiloCor } from '../storage.js';

/**
 * Visão semanal (segunda a domingo) com navegação entre semanas e bloqueio de dias futuros.
 */
export default function VisaoSemana({
  habitosAtivos,
  mapaRegistros,
  hojeISO,
  dataSemanaRef,
  onMudarSemana,
  onAlternarHabito,
  onNovoHabito,
}) {
  const diasSemana = obterDiasDaSemana(dataSemanaRef);
  const diasSemanaAtual = obterDiasDaSemana(hojeISO);
  const ehSemanaAtual = diasSemana[0].data === diasSemanaAtual[0].data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <button
          type="button"
          onClick={() => onMudarSemana(adicionarDias(dataSemanaRef, -7))}
          aria-label="Semana anterior"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-2 px-2 text-center">
          <CalendarRange className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="text-sm font-semibold text-white sm:text-base">
            {formatarIntervaloSemana(diasSemana)}
          </span>
          {!ehSemanaAtual && (
            <button
              type="button"
              onClick={() => onMudarSemana(hojeISO)}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              Semana atual
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onMudarSemana(adicionarDias(dataSemanaRef, 7))}
          aria-label="Próxima semana"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {habitosAtivos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-10 text-center">
          <p className="text-sm text-slate-400">
            Nenhum hábito ativo para exibir na semana.
          </p>
          <button
            type="button"
            onClick={onNovoHabito}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Criar hábito</span>
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {habitosAtivos.map((habito) => {
            const datasSet = mapaRegistros.get(habito.id) || new Set();
            const estilo = obterEstiloCor(habito.cor);
            const metricas = calcularMetricasHabito(
              habito,
              datasSet,
              hojeISO
            );

            return (
              <li
                key={habito.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-3 w-3 shrink-0 rounded-full ${estilo.ponto}`}
                    />
                    <h3 className="truncate text-base font-semibold text-white">
                      {habito.nome}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
                    <span>
                      Seq.:{' '}
                      <strong className="text-amber-300">
                        {metricas.sequenciaAtual}d
                      </strong>
                    </span>
                    <span>
                      30d:{' '}
                      <strong className="text-slate-200">
                        {metricas.percentual30Dias}%
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {diasSemana.map((dia) => {
                    const ehFuturo = dia.data > hojeISO;
                    const ehHoje = dia.data === hojeISO;
                    const feito = datasSet.has(dia.data);

                    return (
                      <button
                        key={dia.data}
                        type="button"
                        disabled={ehFuturo}
                        onClick={() => onAlternarHabito(habito.id, dia.data)}
                        aria-label={`${habito.nome} em ${dia.rotuloDia} ${dia.diaMes}: ${
                          ehFuturo
                            ? 'dia futuro bloqueado'
                            : feito
                              ? 'feito'
                              : 'não feito'
                        }`}
                        title={
                          ehFuturo
                            ? 'Dia futuro bloqueado'
                            : `${dia.rotuloDia} (${dia.diaMes})`
                        }
                        className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 transition ${
                          ehFuturo
                            ? 'cursor-not-allowed border-slate-800/50 bg-slate-950/30 text-slate-600 opacity-45'
                            : feito
                              ? `${estilo.botaoAtivo} active:scale-95`
                              : `border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-700 hover:bg-slate-800 active:scale-95 ${
                                  ehHoje ? 'ring-1 ring-emerald-500/40' : ''
                                }`
                        }`}
                      >
                        <span className="text-[10px] font-semibold uppercase leading-none opacity-80">
                          {dia.rotuloDia}
                        </span>
                        <span className="text-[11px] tabular-nums leading-none opacity-75">
                          {dia.diaMes.slice(0, 2)}
                        </span>
                        {ehFuturo ? (
                          <Lock className="h-3.5 w-3.5 opacity-60" />
                        ) : (
                          <Check
                            className={`h-4 w-4 ${
                              feito ? 'opacity-100' : 'opacity-25'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
