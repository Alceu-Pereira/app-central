import { Link, Route, Routes } from 'react-router-dom';
import { subapps } from './apps/registry.js';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';

function PaginaNaoEncontrada() {
  return (
    <div className="mx-auto max-w-md py-16 text-center space-y-4">
      <h1 className="text-2xl font-bold text-white">Página não encontrada</h1>
      <p className="text-sm text-slate-400">
        O endereço acessado não corresponde a nenhum subapp.
      </p>
      <Link
        to="/"
        className="inline-block rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition"
      >
        Voltar ao início
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        {subapps.map((app) => {
          const Componente = app.componente;
          return (
            <Route
              key={app.id}
              path={`${app.rota}/*`}
              element={<Componente />}
            />
          );
        })}
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}
