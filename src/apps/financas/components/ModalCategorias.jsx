import { useState } from 'react';
import { Plus, Tag, Trash2, X } from 'lucide-react';

/**
 * Modal para criar e excluir categorias de despesas e receitas.
 */
export default function ModalCategorias({
  aberto,
  categorias,
  lancamentos,
  onCriar,
  onRemover,
  onFechar,
}) {
  const [tipo, setTipo] = useState('despesa');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');

  if (!aberto) return null;

  const contagemUso = new Map();
  for (const item of lancamentos) {
    contagemUso.set(
      item.categoriaId,
      (contagemUso.get(item.categoriaId) || 0) + 1
    );
  }

  const categoriasFiltradas = categorias.filter((c) => c.tipo === tipo);

  function aoCriar(e) {
    e.preventDefault();
    const resultado = onCriar({ nome, tipo });
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setNome('');
    setErro('');
  }

  function aoRemover(categoriaId) {
    const resultado = onRemover(categoriaId);
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setErro('');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-categorias-titulo"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-sky-400" />
            <h2
              id="modal-categorias-titulo"
              className="text-lg font-semibold text-white"
            >
              Gerenciar categorias
            </h2>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar categorias"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              setTipo('despesa');
              setErro('');
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              tipo === 'despesa'
                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Despesas
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo('receita');
              setErro('');
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              tipo === 'receita'
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Receitas
          </button>
        </div>

        <form onSubmit={aoCriar} className="mt-4 flex gap-2">
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder={`Nova categoria de ${tipo}...`}
            maxLength={40}
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" />
            <span>Criar</span>
          </button>
        </form>

        {erro && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200"
          >
            {erro}
          </p>
        )}

        <ul className="mt-4 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950/50">
          {categoriasFiltradas.length === 0 ? (
            <li className="px-4 py-4 text-center text-sm text-slate-400">
              Nenhuma categoria de {tipo}.
            </li>
          ) : (
            categoriasFiltradas.map((cat) => {
              const qtd = contagemUso.get(cat.id) || 0;
              return (
                <li
                  key={cat.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {cat.nome}
                    </p>
                    {qtd > 0 && (
                      <p className="text-[11px] text-slate-400">
                        {qtd} lançamento(s)
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => aoRemover(cat.id)}
                    aria-label={`Excluir categoria ${cat.nome}`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
