import { AlertTriangle, X } from 'lucide-react';

/**
 * Modal genérico de confirmação para ações destrutivas ou substituições de backup.
 */
export default function ModalConfirmacao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  variante = 'perigo',
  onCancelar,
  onConfirmar,
}) {
  if (!aberto) return null;

  const estiloBotao =
    variante === 'perigo'
      ? 'bg-rose-500 text-white hover:bg-rose-400'
      : 'bg-amber-500 text-slate-950 hover:bg-amber-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={[
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                variante === 'perigo'
                  ? 'border-rose-500/30 bg-rose-500/15 text-rose-400'
                  : 'border-amber-500/30 bg-amber-500/15 text-amber-400',
              ].join(' ')}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <h3 className="text-base font-semibold text-white">{titulo}</h3>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            aria-label="Fechar modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {mensagem}
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${estiloBotao}`}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
