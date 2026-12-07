import { useEffect, useRef, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';

/**
 * Modal simples para criar ou renomear pasta.
 */
export default function ModalPasta({
  aberto,
  modo = 'criar',
  nomeInicial = '',
  nomePastaPai = null,
  onCancelar,
  onSalvar,
}) {
  const [nome, setNome] = useState(nomeInicial);
  const inputRef = useRef(null);

  useEffect(() => {
    if (aberto) {
      setNome(nomeInicial || '');
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 10);
    }
  }, [aberto, nomeInicial]);

  if (!aberto) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return;
    onSalvar(limpo);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-amber-400" />
            <h3 className="text-base font-semibold text-white">
              {modo === 'editar'
                ? 'Renomear pasta'
                : nomePastaPai
                  ? `Nova subpasta em "${nomePastaPai}"`
                  : 'Nova pasta'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            aria-label="Fechar modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome da pasta"
          maxLength={60}
          className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
        />

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!nome.trim()}
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
