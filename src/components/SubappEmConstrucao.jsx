import { ArrowLeft, Hammer } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Tela provisória reutilizável para subapps que ainda estão em desenvolvimento.
 */
export default function SubappEmConstrucao({
  titulo,
  descricao,
  icone: Icone,
  corIcone = 'bg-slate-800 text-slate-200 border-slate-700',
  proximosPassos = [],
}) {
  return (
    <section className="mx-auto max-w-2xl py-6 sm:py-10">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${corIcone}`}
            >
              {Icone && <Icone className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{titulo}</h1>
              <p className="text-sm text-slate-400">{descricao}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            <Hammer className="h-3.5 w-3.5" />
            Em construção
          </span>
        </div>

        <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-sm text-slate-300">
          Este subapp ainda está na fase inicial. Quando você quiser começar a
          desenvolvê-lo, basta editar os arquivos dentro da pasta própria dele.
        </div>

        {proximosPassos.length > 0 && (
          <div className="mt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ideias previstas para este módulo
            </h2>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-300">
              {proximosPassos.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para a tela inicial
          </Link>
        </div>
      </div>
    </section>
  );
}
