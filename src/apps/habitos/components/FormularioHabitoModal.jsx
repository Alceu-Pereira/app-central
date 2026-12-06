import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { PALETA_CORES } from '../storage.js';

/**
 * Modal responsivo para cadastrar ou editar nome e cor de um hábito.
 */
export default function FormularioHabitoModal({
  aberto,
  habitoEdicao,
  onSalvar,
  onFechar,
}) {
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState(PALETA_CORES[0].id);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!aberto) return;
    if (habitoEdicao) {
      setNome(habitoEdicao.nome);
      setCor(habitoEdicao.cor);
    } else {
      setNome('');
      setCor(PALETA_CORES[0].id);
    }
    setErro('');
  }, [aberto, habitoEdicao]);

  if (!aberto) return null;

  function aoEnviar(e) {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro('Informe um nome para o hábito.');
      return;
    }
    onSalvar({ nome: nomeLimpo, cor });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-habito-titulo"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:max-w-md sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="modal-habito-titulo"
            className="text-lg font-semibold text-white"
          >
            {habitoEdicao ? 'Editar hábito' : 'Novo hábito'}
          </h2>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar formulário"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={aoEnviar} className="mt-4 space-y-4" noValidate>
          <div>
            <label
              htmlFor="habito-nome"
              className="block text-xs font-medium text-slate-300"
            >
              Nome do hábito
            </label>
            <input
              id="habito-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Ler 20 páginas, Beber 2L de água, Treinar"
              maxLength={60}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300">
              Cor
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {PALETA_CORES.map((item) => {
                const selecionada = cor === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCor(item.id)}
                    aria-label={item.nome}
                    aria-pressed={selecionada}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                      selecionada
                        ? 'border-white/60 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${item.ponto}`}
                    >
                      {selecionada && (
                        <Check className="h-3 w-3 text-slate-950 stroke-[3]" />
                      )}
                    </span>
                    <span className="truncate">{item.nome}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {erro && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              {erro}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onFechar}
              className="rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              {habitoEdicao ? 'Salvar alterações' : 'Criar hábito'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
