import { NotebookPen } from 'lucide-react';

/**
 * Ponto de entrada inicial do subapp Anotações.
 */
export default function AnotacoesApp() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
          <NotebookPen className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-white">Anotações</h1>
          <p className="text-sm text-slate-400">
            Subapp em construção — estrutura inicial registrada.
          </p>
        </div>
      </div>
    </div>
  );
}
