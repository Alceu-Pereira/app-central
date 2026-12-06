import { Archive, ArchiveRestore, Trash2, X } from 'lucide-react';
import { calcularMetricasHabito, formatarDataBR } from '../dateUtils.js';
import { obterEstiloCor } from '../storage.js';

/**
 * Modal para consultar hábitos arquivados, restaurar para a tela Hoje ou excluir definitivamente.
 */
export default function ModalArquivados({
  aberto,
  habitosArquivados,
  mapaRegistros,
  hojeISO,
  onDesarquivar,
  onSolicitarExclusao,
  onFechar,
}) {
  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-arquivados-titulo"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4 text-amber-400" />
            <h2
              id="modal-arquivados-titulo"
              className="text-lg font-semibold text-white"
            >
              Hábitos arquivados
            </h2>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar arquivados"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-400">
          Hábitos arquivados somem da tela principal, mas todo o histórico
          continua salvo.
        </p>

        {habitosArquivados.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-400">
            Nenhum hábito arquivado no momento.
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {habitosArquivados.map((habito) => {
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
                  className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${estilo.ponto}`}
                      />
                      <p className="truncate text-sm font-semibold text-white">
                        {habito.nome}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400">
                      Criado em {formatarDataBR(habito.criadoEm)} •{' '}
                      {metricas.totalHistorico} registro(s) • Melhor:{' '}
                      {metricas.melhorSequencia}d
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onDesarquivar(habito.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      <span>Restaurar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSolicitarExclusao(habito)}
                      aria-label={`Excluir ${habito.nome}`}
                      className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
