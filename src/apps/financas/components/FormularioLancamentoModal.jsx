import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  centavosParaInput,
  chaveMes,
  dataHojeISO,
  ehDataISOValida,
  mesAtual,
  parseValorParaCentavos,
} from '../formatters.js';

function dataInicialParaMes(ano, mes) {
  const atual = mesAtual();
  if (atual.ano === ano && atual.mes === mes) {
    return dataHojeISO();
  }
  return `${chaveMes(ano, mes)}-01`;
}

/**
 * Modal responsivo para criar ou editar um lançamento de receita ou despesa.
 */
export default function FormularioLancamentoModal({
  aberto,
  lancamentoEdicao,
  categorias,
  anoSelecionado,
  mesSelecionado,
  onSalvar,
  onFechar,
}) {
  const [tipo, setTipo] = useState('despesa');
  const [descricao, setDescricao] = useState('');
  const [valorTexto, setValorTexto] = useState('');
  const [data, setData] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!aberto) return;

    if (lancamentoEdicao) {
      setTipo(lancamentoEdicao.tipo);
      setDescricao(lancamentoEdicao.descricao);
      setValorTexto(centavosParaInput(lancamentoEdicao.valorCentavos));
      setData(lancamentoEdicao.data);
      setCategoriaId(lancamentoEdicao.categoriaId);
    } else {
      const tipoInicial = 'despesa';
      const primeiraCategoria = categorias.find((c) => c.tipo === tipoInicial);
      setTipo(tipoInicial);
      setDescricao('');
      setValorTexto('');
      setData(dataInicialParaMes(anoSelecionado, mesSelecionado));
      setCategoriaId(primeiraCategoria?.id || '');
    }
    setErro('');
  }, [aberto, lancamentoEdicao, categorias, anoSelecionado, mesSelecionado]);

  if (!aberto) return null;

  const categoriasDoTipo = categorias.filter((c) => c.tipo === tipo);

  function aoTrocarTipo(novoTipo) {
    setTipo(novoTipo);
    setErro('');
    const primeira = categorias.find((c) => c.tipo === novoTipo);
    setCategoriaId(primeira?.id || '');
  }

  function aoEnviar(e) {
    e.preventDefault();

    const descricaoLimpa = descricao.trim();
    if (!descricaoLimpa) {
      setErro('Informe uma descrição para o lançamento.');
      return;
    }

    const resultadoValor = parseValorParaCentavos(valorTexto);
    if (!resultadoValor.valido) {
      setErro(resultadoValor.erro);
      return;
    }

    if (!ehDataISOValida(data)) {
      setErro('Informe uma data válida no formato AAAA-MM-DD.');
      return;
    }

    if (!categoriaId || !categoriasDoTipo.some((c) => c.id === categoriaId)) {
      setErro('Selecione uma categoria válida.');
      return;
    }

    onSalvar({
      tipo,
      descricao: descricaoLimpa,
      valorCentavos: resultadoValor.centavos,
      data,
      categoriaId,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-lancamento-titulo"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="modal-lancamento-titulo"
            className="text-lg font-semibold text-white"
          >
            {lancamentoEdicao ? 'Editar lançamento' : 'Novo lançamento'}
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
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => aoTrocarTipo('despesa')}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                tipo === 'despesa'
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Despesa
            </button>
            <button
              type="button"
              onClick={() => aoTrocarTipo('receita')}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                tipo === 'receita'
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Receita
            </button>
          </div>

          <div>
            <label
              htmlFor="lancamento-descricao"
              className="block text-xs font-medium text-slate-300"
            >
              Descrição
            </label>
            <input
              id="lancamento-descricao"
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: Supermercado, Conta de luz, Salário"
              maxLength={80}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lancamento-valor"
                className="block text-xs font-medium text-slate-300"
              >
                Valor (R$)
              </label>
              <input
                id="lancamento-valor"
                type="text"
                inputMode="decimal"
                value={valorTexto}
                onChange={(e) => setValorTexto(e.target.value)}
                placeholder="Ex.: 12,50"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm tabular-nums text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lancamento-data"
                className="block text-xs font-medium text-slate-300"
              >
                Data
              </label>
              <input
                id="lancamento-data"
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lancamento-categoria"
              className="block text-xs font-medium text-slate-300"
            >
              Categoria
            </label>
            {categoriasDoTipo.length === 0 ? (
              <p className="mt-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                Nenhuma categoria de {tipo} cadastrada. Crie uma em
                &ldquo;Categorias&rdquo; antes de salvar.
              </p>
            ) : (
              <select
                id="lancamento-categoria"
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {categoriasDoTipo.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome}
                  </option>
                ))}
              </select>
            )}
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
              disabled={categoriasDoTipo.length === 0}
              className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {lancamentoEdicao ? 'Salvar alterações' : 'Adicionar lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
