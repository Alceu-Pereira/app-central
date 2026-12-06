import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { subapps } from '../apps/registry.js';

/**
 * Tela inicial que exibe um card clicável para cada subapp registrado.
 */
export default function Home() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Seus subapps
        </h1>
        <p className="max-w-2xl text-sm text-slate-400 sm:text-base">
          Escolha uma ferramenta abaixo para abrir. Tudo fica organizado em um só
          lugar, no celular ou no computador.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subapps.map((app) => {
          const Icone = app.icone;
          return (
            <Link
              key={app.id}
              to={app.rota}
              className={`group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:-translate-y-0.5 hover:bg-slate-900 ${app.corCard || 'hover:border-slate-700'}`}
            >
              <div>
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${app.corIcone}`}
                >
                  {Icone && <Icone className="h-5 w-5" />}
                </div>

                <h2 className="mt-4 text-lg font-semibold text-white">
                  {app.nome}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  {app.descricao}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-slate-300 group-hover:text-white">
                <span>Abrir subapp</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
