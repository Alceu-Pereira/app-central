import { Link, Route, Routes } from 'react-router-dom';
import { subapps } from './apps/registry.js';

function TelaInicialProvisoria() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-white">App Central</h1>
        <p className="text-slate-400">
          Roteamento pronto. {subapps.length} subapp(s) registrado(s).
        </p>
      </div>
    </main>
  );
}

function PaginaNaoEncontrada() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Página não encontrada</h1>
        <p className="text-slate-400">O endereço acessado não existe.</p>
        <Link
          to="/"
          className="inline-block rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition"
        >
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<TelaInicialProvisoria />} />
      {subapps.map((app) => {
        const Componente = app.componente;
        return <Route key={app.id} path={app.rota} element={<Componente />} />;
      })}
      <Route path="*" element={<PaginaNaoEncontrada />} />
    </Routes>
  );
}
