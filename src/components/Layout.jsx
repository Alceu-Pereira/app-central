import { Home as HomeIcon, LayoutGrid } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { subapps } from '../apps/registry.js';

function estiloLinkNavegacao({ isActive }) {
  return [
    'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition',
    isActive
      ? 'bg-slate-800 text-white shadow-sm'
      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200',
  ].join(' ');
}

/**
 * Estrutura principal (casca) exibida em todas as telas do app.
 */
export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 self-start text-base font-bold tracking-tight text-white hover:opacity-90 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950">
              <LayoutGrid className="h-4 w-4" />
            </span>
            <span>App Central</span>
          </Link>

          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
          >
            <NavLink to="/" end className={estiloLinkNavegacao}>
              <HomeIcon className="h-4 w-4" />
              <span>Início</span>
            </NavLink>

            {subapps.map((app) => {
              const Icone = app.icone;
              return (
                <NavLink
                  key={app.id}
                  to={app.rota}
                  className={estiloLinkNavegacao}
                >
                  {Icone && <Icone className="h-4 w-4" />}
                  <span>{app.nome}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        App Central • Feito para centralizar seus subapps pessoais
      </footer>
    </div>
  );
}
