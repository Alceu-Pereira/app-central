import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Plus,
  Tag,
  Upload,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  chaveMes,
  dataHojeISO,
  deslocarMes,
  formatarMoeda,
  mesAtual,
} from './formatters.js';
import {
  atualizarLancamento,
  criarCategoria,
  criarLancamento,
  excluirLancamento,
  exportarBackupJSON,
  importarDadosValidados,
  listarCategorias,
  listarLancamentos,
  removerCategoria,
  validarBackupJSON,
} from './storage.js';
import FormularioLancamentoModal from './components/FormularioLancamentoModal.jsx';
import ListaLancamentos from './components/ListaLancamentos.jsx';
import ModalCategorias from './components/ModalCategorias.jsx';
import ModalConfirmacao from './components/ModalConfirmacao.jsx';
import ResumoCategorias from './components/ResumoCategorias.jsx';
import ResumoMensal from './components/ResumoMensal.jsx';
import SeletorMes from './components/SeletorMes.jsx';

export default function FinancasApp() {
  const [categorias, setCategorias] = useState(() => listarCategorias());
  const [lancamentos, setLancamentos] = useState(() => listarLancamentos());
  const [periodo, setPeriodo] = useState(() => mesAtual());

  const [modalLancamentoAberto, setModalLancamentoAberto] = useState(false);
  const [lancamentoEdicao, setLancamentoEdicao] = useState(null);
  const [modalCategoriasAberto, setModalCategoriasAberto] = useState(false);

  const [lancamentoParaExcluir, setLancamentoParaExcluir] = useState(null);
  const [backupPendente, setBackupPendente] = useState(null);
  const [aviso, setAviso] = useState(null);

  const inputArquivoRef = useRef(null);

  const prefixoMes = chaveMes(periodo.ano, periodo.mes);

  const lancamentosDoMes = useMemo(
    () => lancamentos.filter((item) => item.data.startsWith(prefixoMes)),
    [lancamentos, prefixoMes]
  );

  const { receitasCentavos, despesasCentavos } = useMemo(() => {
    let receitas = 0;
    let despesas = 0;
    for (const item of lancamentosDoMes) {
      if (item.tipo === 'receita') {
        receitas += item.valorCentavos;
      } else {
        despesas += item.valorCentavos;
      }
    }
    return { receitasCentavos: receitas, despesasCentavos: despesas };
  }, [lancamentosDoMes]);

  function abrirNovoLancamento() {
    setLancamentoEdicao(null);
    setModalLancamentoAberto(true);
  }

  function abrirEdicaoLancamento(item) {
    setLancamentoEdicao(item);
    setModalLancamentoAberto(true);
  }

  function aoSalvarLancamento(dados) {
    if (lancamentoEdicao) {
      const res = atualizarLancamento(lancamentoEdicao.id, dados);
      if (res.ok) setLancamentos(res.lancamentos);
    } else {
      const res = criarLancamento(dados);
      if (res.ok) setLancamentos(res.lancamentos);
    }

    const [anoStr, mesStr] = dados.data.split('-');
    const anoSalvo = Number(anoStr);
    const mesSalvo = Number(mesStr);
    if (anoSalvo !== periodo.ano || mesSalvo !== periodo.mes) {
      setPeriodo({ ano: anoSalvo, mes: mesSalvo });
    }

    setModalLancamentoAberto(false);
    setLancamentoEdicao(null);
  }

  function confirmarExclusaoLancamento() {
    if (!lancamentoParaExcluir) return;
    const res = excluirLancamento(lancamentoParaExcluir.id);
    if (res.ok) {
      setLancamentos(res.lancamentos);
    }
    setLancamentoParaExcluir(null);
  }

  function aoCriarCategoria(dados) {
    const res = criarCategoria(dados);
    if (res.ok) {
      setCategorias(res.categorias);
    }
    return res;
  }

  function aoRemoverCategoria(categoriaId) {
    const res = removerCategoria(categoriaId);
    if (res.ok) {
      setCategorias(res.categorias);
    }
    return res;
  }

  function aoExportarBackup() {
    const json = exportarBackupJSON();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financas-backup-${dataHojeISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setAviso({
      tipo: 'sucesso',
      texto: 'Backup exportado com sucesso.',
    });
  }

  async function aoSelecionarArquivoBackup(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;

    try {
      const texto = await arquivo.text();
      const validacao = validarBackupJSON(texto);
      if (!validacao.valido) {
        setAviso({ tipo: 'erro', texto: validacao.erro });
        return;
      }
      setAviso(null);
      setBackupPendente({
        nomeArquivo: arquivo.name,
        dados: validacao.dados,
      });
    } catch {
      setAviso({
        tipo: 'erro',
        texto: 'Não foi possível ler o arquivo selecionado.',
      });
    }
  }

  function confirmarImportacaoBackup() {
    if (!backupPendente) return;
    const novoEstado = importarDadosValidados(backupPendente.dados);
    setCategorias(novoEstado.categorias);
    setLancamentos(novoEstado.lancamentos);
    setBackupPendente(null);
    setAviso({
      tipo: 'sucesso',
      texto: `Backup importado: ${novoEstado.lancamentos.length} lançamento(s) e ${novoEstado.categorias.length} categoria(s).`,
    });
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-400">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Finanças
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              Controle mensal de receitas, despesas e categorias.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={abrirNovoLancamento}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            <span>Novo lançamento</span>
          </button>

          <button
            type="button"
            onClick={() => setModalCategoriasAberto(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Tag className="h-4 w-4 text-sky-400" />
            <span>Categorias</span>
          </button>

          <button
            type="button"
            onClick={aoExportarBackup}
            title="Exportar backup em JSON"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Download className="h-4 w-4 text-slate-400" />
            <span className="hidden sm:inline">Exportar</span>
          </button>

          <button
            type="button"
            onClick={() => inputArquivoRef.current?.click()}
            title="Importar backup em JSON"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Upload className="h-4 w-4 text-slate-400" />
            <span className="hidden sm:inline">Importar</span>
          </button>

          <input
            ref={inputArquivoRef}
            type="file"
            accept=".json,application/json"
            onChange={aoSelecionarArquivoBackup}
            className="hidden"
          />
        </div>
      </header>

      {aviso && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            aviso.tipo === 'erro'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {aviso.tipo === 'erro' ? (
              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{aviso.texto}</span>
          </div>
          <button
            type="button"
            onClick={() => setAviso(null)}
            className="text-xs font-medium underline opacity-80 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      <SeletorMes
        ano={periodo.ano}
        mes={periodo.mes}
        onAnterior={() =>
          setPeriodo((p) => deslocarMes(p.ano, p.mes, -1))
        }
        onProximo={() =>
          setPeriodo((p) => deslocarMes(p.ano, p.mes, 1))
        }
        onHoje={() => setPeriodo(mesAtual())}
      />

      <ResumoMensal
        receitasCentavos={receitasCentavos}
        despesasCentavos={despesasCentavos}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ListaLancamentos
            lancamentosDoMes={lancamentosDoMes}
            categorias={categorias}
            onNovo={abrirNovoLancamento}
            onEditar={abrirEdicaoLancamento}
            onSolicitarExclusao={(item) => setLancamentoParaExcluir(item)}
          />
        </div>

        <div className="lg:col-span-1">
          <ResumoCategorias
            lancamentosDoMes={lancamentosDoMes}
            categorias={categorias}
          />
        </div>
      </div>

      <FormularioLancamentoModal
        aberto={modalLancamentoAberto}
        lancamentoEdicao={lancamentoEdicao}
        categorias={categorias}
        anoSelecionado={periodo.ano}
        mesSelecionado={periodo.mes}
        onSalvar={aoSalvarLancamento}
        onFechar={() => {
          setModalLancamentoAberto(false);
          setLancamentoEdicao(null);
        }}
      />

      <ModalCategorias
        aberto={modalCategoriasAberto}
        categorias={categorias}
        lancamentos={lancamentos}
        onCriar={aoCriarCategoria}
        onRemover={aoRemoverCategoria}
        onFechar={() => setModalCategoriasAberto(false)}
      />

      <ModalConfirmacao
        aberto={Boolean(lancamentoParaExcluir)}
        titulo="Excluir lançamento"
        mensagem={
          lancamentoParaExcluir
            ? `Tem certeza que deseja excluir "${lancamentoParaExcluir.descricao}" no valor de ${formatarMoeda(lancamentoParaExcluir.valorCentavos)}? Esta ação não pode ser desfeita.`
            : ''
        }
        textoConfirmar="Excluir"
        variante="perigo"
        onConfirmar={confirmarExclusaoLancamento}
        onCancelar={() => setLancamentoParaExcluir(null)}
      />

      <ModalConfirmacao
        aberto={Boolean(backupPendente)}
        titulo="Substituir dados pelo backup?"
        mensagem={
          backupPendente
            ? `O arquivo "${backupPendente.nomeArquivo}" contém ${backupPendente.dados.lancamentos.length} lançamento(s) e ${backupPendente.dados.categorias.length} categoria(s). Ao confirmar, todos os dados atuais serão substituídos.`
            : ''
        }
        textoConfirmar="Importar e substituir"
        variante="primario"
        onConfirmar={confirmarImportacaoBackup}
        onCancelar={() => setBackupPendente(null)}
      />
    </div>
  );
}
