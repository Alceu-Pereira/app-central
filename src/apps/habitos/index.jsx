import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Download,
  Plus,
  Upload,
  XCircle,
} from 'lucide-react';
import { dataHojeLocal } from './dateUtils.js';
import {
  alternarRegistroHabito,
  atualizarHabito,
  carregarDadosHabitos,
  criarHabito,
  definirArquivadoHabito,
  excluirHabitoComHistorico,
  exportarBackupJSON,
  importarDadosValidados,
  validarBackupJSON,
} from './storage.js';
import FormularioHabitoModal from './components/FormularioHabitoModal.jsx';
import ModalArquivados from './components/ModalArquivados.jsx';
import ModalConfirmacao from './components/ModalConfirmacao.jsx';
import VisaoHoje from './components/VisaoHoje.jsx';
import VisaoSemana from './components/VisaoSemana.jsx';

export default function HabitosApp() {
  const [dados, setDados] = useState(() => carregarDadosHabitos());
  const [hojeISO, setHojeISO] = useState(() => dataHojeLocal());
  const [aba, setAba] = useState('hoje');

  const [dataSelecionadaHoje, setDataSelecionadaHoje] = useState(() =>
    dataHojeLocal()
  );
  const [dataSemanaRef, setDataSemanaRef] = useState(() => dataHojeLocal());

  const [modalHabitoAberto, setModalHabitoAberto] = useState(false);
  const [habitoEdicao, setHabitoEdicao] = useState(null);
  const [modalArquivadosAberto, setModalArquivadosAberto] = useState(false);

  const [habitoParaExcluir, setHabitoParaExcluir] = useState(null);
  const [backupPendente, setBackupPendente] = useState(null);
  const [aviso, setAviso] = useState(null);

  const inputArquivoRef = useRef(null);

  // Atualiza a data local caso a aba fique aberta após a meia-noite.
  useEffect(() => {
    function atualizarDiaLocal() {
      const novoHoje = dataHojeLocal();
      setHojeISO((anterior) => {
        if (anterior !== novoHoje) {
          setDataSelecionadaHoje((sel) =>
            sel === anterior ? novoHoje : sel
          );
          setDataSemanaRef((ref) => (ref === anterior ? novoHoje : ref));
        }
        return novoHoje;
      });
    }

    window.addEventListener('focus', atualizarDiaLocal);
    return () => window.removeEventListener('focus', atualizarDiaLocal);
  }, []);

  const mapaRegistros = useMemo(() => {
    const mapa = new Map();
    for (const reg of dados.registros) {
      if (!mapa.has(reg.habitoId)) {
        mapa.set(reg.habitoId, new Set());
      }
      mapa.get(reg.habitoId).add(reg.data);
    }
    return mapa;
  }, [dados.registros]);

  const habitosAtivos = useMemo(
    () => dados.habitos.filter((h) => !h.arquivado),
    [dados.habitos]
  );

  const habitosArquivados = useMemo(
    () => dados.habitos.filter((h) => h.arquivado),
    [dados.habitos]
  );

  function abrirNovoHabito() {
    setHabitoEdicao(null);
    setModalHabitoAberto(true);
  }

  function abrirEdicaoHabito(habito) {
    setHabitoEdicao(habito);
    setModalHabitoAberto(true);
  }

  function aoSalvarHabito(form) {
    const res = habitoEdicao
      ? atualizarHabito(habitoEdicao.id, form)
      : criarHabito(form);

    if (!res.ok) {
      setAviso({ tipo: 'erro', texto: res.erro });
      return;
    }

    setDados({ habitos: res.habitos, registros: res.registros });
    setModalHabitoAberto(false);
    setHabitoEdicao(null);
  }

  function aoAlternarHabito(habitoId, dataISO) {
    const res = alternarRegistroHabito(habitoId, dataISO);
    if (!res.ok) {
      setAviso({ tipo: 'erro', texto: res.erro });
      return;
    }
    setDados({ habitos: res.habitos, registros: res.registros });
  }

  function aoArquivarHabito(habitoId, arquivar) {
    const res = definirArquivadoHabito(habitoId, arquivar);
    if (!res.ok) return;
    setDados({ habitos: res.habitos, registros: res.registros });
    setAviso({
      tipo: 'sucesso',
      texto: arquivar
        ? 'Hábito arquivado. O histórico foi mantido.'
        : 'Hábito restaurado para a tela Hoje.',
    });
  }

  function confirmarExclusaoHabito() {
    if (!habitoParaExcluir) return;
    const res = excluirHabitoComHistorico(habitoParaExcluir.id);
    if (res.ok) {
      setDados({ habitos: res.habitos, registros: res.registros });
    }
    setHabitoParaExcluir(null);
  }

  function aoExportarBackup() {
    const json = exportarBackupJSON();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitos-backup-${dataHojeLocal()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setAviso({
      tipo: 'sucesso',
      texto: 'Backup de hábitos exportado com sucesso.',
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
    setDados(novoEstado);
    setBackupPendente(null);
    setAviso({
      tipo: 'sucesso',
      texto: `Backup importado: ${novoEstado.habitos.length} hábito(s) e ${novoEstado.registros.length} registro(s).`,
    });
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Hábitos
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              Acompanhe sua rotina diária, sequências e consistência.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={abrirNovoHabito}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            <span>Novo hábito</span>
          </button>

          <button
            type="button"
            onClick={() => setModalArquivadosAberto(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Archive className="h-4 w-4 text-amber-400" />
            <span>Arquivados</span>
            {habitosArquivados.length > 0 && (
              <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-xs tabular-nums text-slate-300">
                {habitosArquivados.length}
              </span>
            )}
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

      <div
        role="tablist"
        aria-label="Visualização de hábitos"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-1.5 sm:inline-grid sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'hoje'}
          onClick={() => setAba('hoje')}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition ${
            aba === 'hoje'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CalendarDays className="h-4 w-4 text-emerald-400" />
          <span>Hoje</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={aba === 'semana'}
          onClick={() => setAba('semana')}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition ${
            aba === 'semana'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CalendarRange className="h-4 w-4 text-emerald-400" />
          <span>Semana</span>
        </button>
      </div>

      {aba === 'hoje' ? (
        <VisaoHoje
          habitosAtivos={habitosAtivos}
          mapaRegistros={mapaRegistros}
          hojeISO={hojeISO}
          dataSelecionada={dataSelecionadaHoje}
          onSelecionarData={setDataSelecionadaHoje}
          onAlternarHabito={aoAlternarHabito}
          onNovoHabito={abrirNovoHabito}
          onEditarHabito={abrirEdicaoHabito}
          onArquivarHabito={(id) => aoArquivarHabito(id, true)}
          onSolicitarExclusao={(habito) => setHabitoParaExcluir(habito)}
        />
      ) : (
        <VisaoSemana
          habitosAtivos={habitosAtivos}
          mapaRegistros={mapaRegistros}
          hojeISO={hojeISO}
          dataSemanaRef={dataSemanaRef}
          onMudarSemana={setDataSemanaRef}
          onAlternarHabito={aoAlternarHabito}
          onNovoHabito={abrirNovoHabito}
        />
      )}

      <FormularioHabitoModal
        aberto={modalHabitoAberto}
        habitoEdicao={habitoEdicao}
        onSalvar={aoSalvarHabito}
        onFechar={() => {
          setModalHabitoAberto(false);
          setHabitoEdicao(null);
        }}
      />

      <ModalArquivados
        aberto={modalArquivadosAberto}
        habitosArquivados={habitosArquivados}
        mapaRegistros={mapaRegistros}
        hojeISO={hojeISO}
        onDesarquivar={(id) => aoArquivarHabito(id, false)}
        onSolicitarExclusao={(habito) => {
          setModalArquivadosAberto(false);
          setHabitoParaExcluir(habito);
        }}
        onFechar={() => setModalArquivadosAberto(false)}
      />

      <ModalConfirmacao
        aberto={Boolean(habitoParaExcluir)}
        titulo="Excluir hábito"
        mensagem={
          habitoParaExcluir
            ? `Tem certeza que deseja excluir "${habitoParaExcluir.nome}"? Todo o histórico de registros desse hábito também será apagado permanentemente.`
            : ''
        }
        textoConfirmar="Excluir hábito"
        variante="perigo"
        onConfirmar={confirmarExclusaoHabito}
        onCancelar={() => setHabitoParaExcluir(null)}
      />

      <ModalConfirmacao
        aberto={Boolean(backupPendente)}
        titulo="Substituir dados pelo backup?"
        mensagem={
          backupPendente
            ? `O arquivo "${backupPendente.nomeArquivo}" contém ${backupPendente.dados.habitos.length} hábito(s) e ${backupPendente.dados.registros.length} registro(s). Ao confirmar, os dados atuais serão substituídos.`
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
