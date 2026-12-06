import { AlertTriangle, X } from 'lucide-react';

/**
 * Diálogo de confirmação reutilizável para exclusão de hábito ou importação de backup.
 */
export default function ModalConfirmacao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  variante = 'perigo',
  onConfirmar,
  onCancelar,
}) {
  if (!aberto) return null;

  const estiloBotao =
    variante === 'perigo'
      ? 'bg-rose-600 text-white hover:bg-rose-500'
      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-habitos-confirmacao-titulo"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h3
              id="modal-habitos-confirmacao-titulo"
              className="text-base font-semibold text-white"
            >
              {titulo}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            aria-label="Fechar confirmação"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {mensagem}
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${estiloBotao}`}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
