import {
  Archive,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  adicionarDias,
  calcularMetricasHabito,
  formatarDataBR,
} from '../dateUtils.js';
import { obterEstiloCor } from '../storage.js';

/**
 * Visão diária ("Hoje") com alternância para dias anteriores e bloqueio de dias futuros.
 */
export default function VisaoHoje({
  habitosAtivos,
  mapaRegistros,
  hojeISO,
  dataSelecionada,
  onSelecionarData,
  onAlternarHabito,
  onNovoHabito,
  onEditarHabito,
  onArquivarHabito,
  onSolicitarExclusao,
}) {
  const ehHoje = dataSelecionada === hojeISO;
  const ehFuturo = dataSelecionada > hojeISO;

  let feitosNoDia = 0;
  for (const h of habitosAtivos) {
    if (mapaRegistros.get(h.id)?.has(dataSelecionada)) {
      feitosNoDia += 1;
    }
  }

  function irParaDia(novaData) {
    if (!novaData) return;
    if (novaData > hojeISO) {
      onSelecionarData(hojeISO);
      return;
    }
    onSelecionarData(novaData);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => irParaDia(adicionarDias(dataSelecionada, -1))}
            aria-label="Dia anterior"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-2 text-center">
            <Calendar className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="text-sm font-semibold text-white sm:text-base">
              {ehHoje ? 'Hoje' : 'Dia'} • {formatarDataBR(dataSelecionada)}
            </span>
            {!ehHoje && (
              <button
                type="button"
                onClick={() => onSelecionarData(hojeISO)}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                Ir para hoje
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={ehHoje || ehFuturo}
            onClick={() => irParaDia(adicionarDias(dataSelecionada, 1))}
            aria-label="Próximo dia"
            title={ehHoje ? 'Dias futuros estão bloqueados' : 'Próximo dia'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-800/80 pt-2.5 sm:border-t-0 sm:pt-0">
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <span>Escolher dia:</span>
            <input
              type="date"
              max={hojeISO}
              value={dataSelecionada}
              onChange={(e) => irParaDia(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </label>

          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold tabular-nums text-slate-200">
            {feitosNoDia}/{habitosAtivos.length} feitos
          </span>
        </div>
      </div>

      {habitosAtivos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-10 text-center">
          <p className="text-sm text-slate-400">
            Você ainda não tem hábitos ativos cadastrados.
          </p>
          <button
            type="button"
            onClick={onNovoHabito}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Criar primeiro hábito</span>
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {habitosAtivos.map((habito) => {
            const datasSet = mapaRegistros.get(habito.id) || new Set();
            const feitoNoDia = datasSet.has(dataSelecionada);
            const estilo = obterEstiloCor(habito.cor);
            const metricas = calcularMetricasHabito(
              habito,
              datasSet,
              hojeISO
            );

            return (
              <li
                key={habito.id}
                className={`rounded-2xl border bg-slate-900/70 p-4 transition ${
                  feitoNoDia ? estilo.bordaAtiva : 'border-slate-800'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-3 w-3 shrink-0 rounded-full ${estilo.ponto}`}
                      />
                      <h3 className="truncate text-base font-semibold text-white sm:text-lg">
                        {habito.nome}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          metricas.sequenciaAtual > 0
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }`}
                      >
                        <Flame className="h-3.5 w-3.5" />
                        Sequência: {metricas.sequenciaAtual}{' '}
                        {metricas.sequenciaAtual === 1 ? 'dia' : 'dias'}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Trophy className="h-3.5 w-3.5 text-sky-400" />
                        Melhor: {metricas.melhorSequencia}{' '}
                        {metricas.melhorSequencia === 1 ? 'dia' : 'dias'}
                      </span>

                      <span className="tabular-nums">
                        Últimos {metricas.diasConsiderados30}d:{' '}
                        <strong className="font-semibold text-slate-200">
                          {metricas.percentual30Dias}%
                        </strong>{' '}
                        ({metricas.concluidos30}/{metricas.diasConsiderados30})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditarHabito(habito)}
                        aria-label={`Editar ${habito.nome}`}
                        title="Editar hábito"
                        className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onArquivarHabito(habito.id)}
                        aria-label={`Arquivar ${habito.nome}`}
                        title="Arquivar hábito (mantém o histórico)"
                        className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-800 hover:text-amber-300"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSolicitarExclusao(habito)}
                        aria-label={`Excluir ${habito.nome}`}
                        title="Excluir hábito e histórico"
                        className="rounded-xl p-2.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={ehFuturo}
                      onClick={() => onAlternarHabito(habito.id, dataSelecionada)}
                      className={`inline-flex min-h-12 min-w-32 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                        feitoNoDia
                          ? estilo.botaoAtivo
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
                      }`}
                    >
                      <Check
                        className={`h-4 w-4 ${
                          feitoNoDia ? 'opacity-100' : 'opacity-40'
                        }`}
                      />
                      <span>{feitoNoDia ? 'Feito' : 'Marcar'}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
