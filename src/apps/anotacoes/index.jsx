import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Menu,
  NotebookPen,
  Plus,
  Search,
} from 'lucide-react';
import BarraLateral from './components/BarraLateral.jsx';
import EditorNota from './components/EditorNota.jsx';
import ListaNotas from './components/ListaNotas.jsx';
import ModalBuscaRapida from './components/ModalBuscaRapida.jsx';
import ModalConfirmacao from './components/ModalConfirmacao.jsx';
import ModalPasta from './components/ModalPasta.jsx';
import { exportarBackupJSON, exportarNotasMarkdownZip } from './exportUtils.js';
import { calcularBacklinks, vincularWikiLinkNoDoc } from './links.js';
import { buscarNotas, criarIndiceBusca } from './search.js';
import {
  carregarDados,
  esvaziarLixeiraStorage,
  excluirNotaDefinitivo,
  excluirPastasEMoverNotas,
  salvarNota,
  salvarPasta,
  substituirTudoStorage,
  validarBackupAnotacoes,
} from './storage.js';
import { criarNotaNova, criarNotaPorModelo } from './templates.js';
import {
  dataHojeLocal,
  extrairTextoPlano,
  extrairWikiLinkIds,
  gerarId,
} from './utils.js';

const DEBOUNCE_SALVAMENTO_MS = 450;

export default function AnotacoesApp() {
  const [notas, setNotas] = useState([]);
  const [pastas, setPastas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [avisoMensagem, setAvisoMensagem] = useState(null);

  const [visao, setVisao] = useState({ tipo: 'inbox' });
  const [tagFiltro, setTagFiltro] = useState(null);
  const [termoBusca, setTermoBusca] = useState('');
  const [notaAtivaId, setNotaAtivaId] = useState(null);
  const [autoFocusTituloId, setAutoFocusTituloId] = useState(null);
  const [statusSalvamento, setStatusSalvamento] = useState('salvo');

  // Responsividade no celular
  const [menuLateralAberto, setMenuLateralAberto] = useState(false);
  const [telaMobile, setTelaMobile] = useState('lista');

  // Modais
  const [buscaRapidaAberta, setBuscaRapidaAberta] = useState(false);
  const [modalPasta, setModalPasta] = useState(null);
  const [modalConfirmacao, setModalConfirmacao] = useState(null);

  // Controle de salvamento automático com debounce e flush imediato
  const notasRef = useRef(notas);
  notasRef.current = notas;
  const pendentesRef = useRef(new Map());
  const timerSalvamentoRef = useRef(null);

  const flushSalvamentoPendente = useCallback(async () => {
    if (timerSalvamentoRef.current) {
      clearTimeout(timerSalvamentoRef.current);
      timerSalvamentoRef.current = null;
    }
    const entries = Array.from(pendentesRef.current.values());
    if (entries.length === 0) return;
    pendentesRef.current.clear();

    setStatusSalvamento('salvando');
    try {
      await Promise.all(entries.map((n) => salvarNota(n)));
      setStatusSalvamento('salvo');
    } catch {
      setStatusSalvamento('pendente');
    }
  }, []);

  // Carrega dados do IndexedDB ao montar
  useEffect(() => {
    let cancelado = false;
    carregarDados()
      .then(({ notas: n, pastas: p }) => {
        if (cancelado) return;
        setNotas(n);
        setPastas(p);
        const primeiraAtiva = n.find((item) => !item.excluida);
        if (primeiraAtiva) {
          setNotaAtivaId(primeiraAtiva.id);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setErroCarga(
            'Não foi possível acessar o IndexedDB neste navegador.'
          );
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  // Garante flush ao fechar aba, esconder página ou sair do subapp
  useEffect(() => {
    function handlePageHide() {
      void flushSalvamentoPendente();
    }
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        void flushSalvamentoPendente();
      }
    }

    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void flushSalvamentoPendente();
    };
  }, [flushSalvamentoPendente]);

  function mostrarAviso(texto, tipo = 'sucesso') {
    setAvisoMensagem({ texto, tipo });
    setTimeout(() => {
      setAvisoMensagem((atual) =>
        atual?.texto === texto ? null : atual
      );
    }, 3500);
  }

  const mapaPastas = useMemo(
    () => new Map(pastas.map((p) => [p.id, p])),
    [pastas]
  );

  const notasAtivas = useMemo(
    () => notas.filter((n) => !n.excluida),
    [notas]
  );

  const indiceBusca = useMemo(
    () => criarIndiceBusca(notasAtivas),
    [notasAtivas]
  );

  const backlinksPorNota = useMemo(
    () => calcularBacklinks(notas),
    [notas]
  );

  const tagsExistentes = useMemo(() => {
    const conjunto = new Set();
    for (const n of notasAtivas) {
      for (const t of n.tags || []) conjunto.add(t);
    }
    return Array.from(conjunto).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [notasAtivas]);

  const notasNaVisao = useMemo(() => {
    if (visao.tipo === 'lixeira') {
      const naLixeira = notas.filter((n) => n.excluida);
      const filtradas = tagFiltro
        ? naLixeira.filter((n) => (n.tags || []).includes(tagFiltro))
        : naLixeira;
      const q = termoBusca.trim().toLowerCase();
      return filtradas
        .filter(
          (n) =>
            !q ||
            (n.titulo || '').toLowerCase().includes(q) ||
            (n.textoPlano || '').toLowerCase().includes(q)
        )
        .sort((a, b) => (b.ordemAtualizacao || 0) - (a.ordemAtualizacao || 0));
    }

    let base = notasAtivas;
    if (visao.tipo === 'inbox') {
      base = notasAtivas.filter((n) => !n.pastaId);
    } else if (visao.tipo === 'favoritas') {
      base = notasAtivas.filter((n) => n.favorita);
    } else if (visao.tipo === 'pasta') {
      base = notasAtivas.filter((n) => n.pastaId === visao.pastaId);
    }

    return buscarNotas(indiceBusca, base, {
      termo: termoBusca,
      tag: tagFiltro,
    });
  }, [notas, notasAtivas, visao, tagFiltro, termoBusca, indiceBusca]);

  const tituloVisao = useMemo(() => {
    switch (visao.tipo) {
      case 'inbox':
        return 'Caixa de entrada';
      case 'favoritas':
        return 'Favoritas';
      case 'lixeira':
        return 'Lixeira';
      case 'pasta':
        return mapaPastas.get(visao.pastaId)?.nome || 'Pasta';
      default:
        return 'Todas as notas';
    }
  }, [visao, mapaPastas]);

  const notaAtiva = useMemo(
    () => notas.find((n) => n.id === notaAtivaId) || null,
    [notas, notaAtivaId]
  );

  const atualizarNota = useCallback(
    (id, patch, { imediato = false } = {}) => {
      if (!id) return;
      const hoje = dataHojeLocal();
      let notaAtualizada = null;

      setNotas((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          notaAtualizada = {
            ...n,
            ...patch,
            editadoEm: hoje,
            ordemAtualizacao: Date.now(),
          };
          return notaAtualizada;
        })
      );

      // Lê primeiro de pendentesRef para não perder alterações consecutivas antes do re-render
      const baseRef =
        pendentesRef.current.get(id) ||
        notasRef.current.find((n) => n.id === id);
      if (baseRef) {
        notaAtualizada = {
          ...baseRef,
          ...patch,
          editadoEm: hoje,
          ordemAtualizacao: Date.now(),
        };
      }

      if (!notaAtualizada) return;
      pendentesRef.current.set(id, notaAtualizada);

      if (imediato) {
        void flushSalvamentoPendente();
      } else {
        setStatusSalvamento('pendente');
        if (timerSalvamentoRef.current) {
          clearTimeout(timerSalvamentoRef.current);
        }
        timerSalvamentoRef.current = setTimeout(() => {
          void flushSalvamentoPendente();
        }, DEBOUNCE_SALVAMENTO_MS);
      }
    },
    [flushSalvamentoPendente]
  );

  const selecionarNota = useCallback(
    async (id) => {
      await flushSalvamentoPendente();
      setAutoFocusTituloId(null);
      setNotaAtivaId(id);
      setTelaMobile('editor');
    },
    [flushSalvamentoPendente]
  );

  const criarNovaNota = useCallback(
    async (opcoes = {}) => {
      await flushSalvamentoPendente();
      const pastaDestino =
        opcoes.pastaId !== undefined
          ? opcoes.pastaId
          : visao.tipo === 'pasta'
            ? visao.pastaId
            : null;

      const nova = opcoes.modeloId
        ? criarNotaPorModelo(opcoes.modeloId, pastaDestino)
        : criarNotaNova({
            titulo: opcoes.titulo || '',
            pastaId: pastaDestino,
            favorita: visao.tipo === 'favoritas',
            tags: tagFiltro ? [tagFiltro] : [],
          });

      await salvarNota(nova);
      setNotas((prev) => [nova, ...prev]);

      if (visao.tipo === 'lixeira') {
        setVisao(pastaDestino ? { tipo: 'pasta', pastaId: pastaDestino } : { tipo: 'inbox' });
      }
      setNotaAtivaId(nova.id);
      setAutoFocusTituloId(nova.id);
      setTelaMobile('editor');
      setMenuLateralAberto(false);
      return nova;
    },
    [flushSalvamentoPendente, visao, tagFiltro]
  );

  const abrirOuCriarNotaDiaria = useCallback(async () => {
    await flushSalvamentoPendente();
    const hoje = dataHojeLocal();
    const existente = notasRef.current.find(
      (n) => !n.excluida && n.tipoModelo === 'diaria' && n.dataDiaria === hoje
    );
    if (existente) {
      setVisao({ tipo: 'todas' });
      setTagFiltro(null);
      setNotaAtivaId(existente.id);
      setTelaMobile('editor');
      setMenuLateralAberto(false);
      return;
    }

    const nova = criarNotaPorModelo('diaria', null);
    await salvarNota(nova);
    setNotas((prev) => [nova, ...prev]);
    setVisao({ tipo: 'inbox' });
    setTagFiltro(null);
    setNotaAtivaId(nova.id);
    setTelaMobile('editor');
    setMenuLateralAberto(false);
  }, [flushSalvamentoPendente]);

  // Atalhos globais: Alt+N (nova nota) e Ctrl+K (busca rápida)
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscaRapidaAberta((aberta) => !aberta);
        return;
      }
      if (
        e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.key.toLowerCase() === 'n'
      ) {
        e.preventDefault();
        void criarNovaNota();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [criarNovaNota]);

  async function alternarFavorita(id) {
    const alvo = notasRef.current.find((n) => n.id === id);
    if (!alvo) return;
    atualizarNota(id, { favorita: !alvo.favorita }, { imediato: true });
  }

  async function moverNotaPasta(id, pastaId) {
    atualizarNota(id, { pastaId: pastaId || null }, { imediato: true });
  }

  function solicitarExcluirNota(nota) {
    setModalConfirmacao({
      titulo: 'Mover nota para a lixeira?',
      mensagem: `A nota "${nota.titulo?.trim() || 'Sem título'}" irá para a lixeira e poderá ser restaurada depois.`,
      textoConfirmar: 'Mover para lixeira',
      variante: 'perigo',
      aoConfirmar: async () => {
        await flushSalvamentoPendente();
        const atualizada = {
          ...nota,
          excluida: true,
          excluidaEm: dataHojeLocal(),
          ordemAtualizacao: Date.now(),
        };
        await salvarNota(atualizada);
        setNotas((prev) =>
          prev.map((n) => (n.id === nota.id ? atualizada : n))
        );
        if (notaAtivaId === nota.id) {
          setNotaAtivaId(null);
          setTelaMobile('lista');
        }
        setModalConfirmacao(null);
        mostrarAviso('Nota movida para a lixeira.');
      },
    });
  }

  async function restaurarNota(id) {
    await flushSalvamentoPendente();
    const alvo = notasRef.current.find((n) => n.id === id);
    if (!alvo) return;
    const restaurada = {
      ...alvo,
      excluida: false,
      excluidaEm: null,
      editadoEm: dataHojeLocal(),
      ordemAtualizacao: Date.now(),
    };
    await salvarNota(restaurada);
    setNotas((prev) => prev.map((n) => (n.id === id ? restaurada : n)));
    mostrarAviso('Nota restaurada.');
  }

  function solicitarExcluirDefinitivo(nota) {
    setModalConfirmacao({
      titulo: 'Excluir nota definitivamente?',
      mensagem: `A nota "${nota.titulo?.trim() || 'Sem título'}" será apagada para sempre e não poderá ser recuperada.`,
      textoConfirmar: 'Excluir de vez',
      variante: 'perigo',
      aoConfirmar: async () => {
        await excluirNotaDefinitivo(nota.id);
        setNotas((prev) => prev.filter((n) => n.id !== nota.id));
        if (notaAtivaId === nota.id) {
          setNotaAtivaId(null);
          setTelaMobile('lista');
        }
        setModalConfirmacao(null);
        mostrarAviso('Nota excluída definitivamente.');
      },
    });
  }

  function solicitarEsvaziarLixeira() {
    const idsLixeira = notas.filter((n) => n.excluida).map((n) => n.id);
    if (idsLixeira.length === 0) return;

    setModalConfirmacao({
      titulo: 'Esvaziar lixeira?',
      mensagem: `Isso apagará definitivamente ${idsLixeira.length} nota(s) da lixeira. Essa ação não pode ser desfeita.`,
      textoConfirmar: 'Esvaziar lixeira',
      variante: 'perigo',
      aoConfirmar: async () => {
        await esvaziarLixeiraStorage(idsLixeira);
        const removidos = new Set(idsLixeira);
        setNotas((prev) => prev.filter((n) => !removidos.has(n.id)));
        if (notaAtivaId && removidos.has(notaAtivaId)) {
          setNotaAtivaId(null);
          setTelaMobile('lista');
        }
        setModalConfirmacao(null);
        mostrarAviso('Lixeira esvaziada.');
      },
    });
  }

  async function salvarModalPasta(nome) {
    if (!modalPasta) return;
    if (modalPasta.modo === 'editar' && modalPasta.pasta) {
      const atualizada = { ...modalPasta.pasta, nome };
      await salvarPasta(atualizada);
      setPastas((prev) =>
        prev.map((p) => (p.id === atualizada.id ? atualizada : p))
      );
      setModalPasta(null);
      return;
    }

    const nova = {
      id: gerarId(),
      nome,
      parentId: modalPasta.parentId || null,
      criadoEm: dataHojeLocal(),
    };
    await salvarPasta(nova);
    setPastas((prev) => [...prev, nova]);
    setVisao({ tipo: 'pasta', pastaId: nova.id });
    setModalPasta(null);
  }

  function coletarSubpastasIds(pastaId) {
    const ids = [pastaId];
    const fila = [pastaId];
    while (fila.length > 0) {
      const atual = fila.shift();
      for (const p of pastas) {
        if (p.parentId === atual) {
          ids.push(p.id);
          fila.push(p.id);
        }
      }
    }
    return ids;
  }

  function solicitarExcluirPasta(pasta) {
    const idsRemover = coletarSubpastasIds(pasta.id);
    const conjuntoRemover = new Set(idsRemover);
    const notasAfetadas = notas.filter(
      (n) => n.pastaId && conjuntoRemover.has(n.pastaId)
    );
    const qtdSubpastas = idsRemover.length - 1;

    let detalhe = `Excluir a pasta "${pasta.nome}"?`;
    if (notasAfetadas.length > 0 || qtdSubpastas > 0) {
      detalhe = `A pasta "${pasta.nome}" possui ${notasAfetadas.length} nota(s)${qtdSubpastas > 0 ? ` e ${qtdSubpastas} subpasta(s)` : ''}. Ao excluir, todas as notas serão movidas para a Caixa de entrada.`;
    }

    setModalConfirmacao({
      titulo: 'Excluir pasta?',
      mensagem: detalhe,
      textoConfirmar: 'Excluir pasta',
      variante: 'perigo',
      aoConfirmar: async () => {
        await flushSalvamentoPendente();
        const notasAtualizadas = notasAfetadas.map((n) => ({
          ...n,
          pastaId: null,
        }));
        await excluirPastasEMoverNotas(idsRemover, notasAtualizadas);

        setPastas((prev) => prev.filter((p) => !conjuntoRemover.has(p.id)));
        setNotas((prev) =>
          prev.map((n) =>
            n.pastaId && conjuntoRemover.has(n.pastaId)
              ? { ...n, pastaId: null }
              : n
          )
        );
        if (visao.tipo === 'pasta' && conjuntoRemover.has(visao.pastaId)) {
          setVisao({ tipo: 'inbox' });
        }
        setModalConfirmacao(null);
        mostrarAviso(
          notasAfetadas.length > 0
            ? 'Pasta excluída e notas movidas para a Caixa de entrada.'
            : 'Pasta excluída.'
        );
      },
    });
  }

  async function criarNotaDiretaDeLink(titulo) {
    const nova = criarNotaNova({
      titulo,
      pastaId: null,
    });
    await salvarNota(nova);
    setNotas((prev) => [nova, ...prev]);
    mostrarAviso(`Nota "${titulo}" criada na Caixa de entrada.`);
    return nova.id;
  }

  function solicitarCriarNotaDeLink(titulo, callbackVincular) {
    setModalConfirmacao({
      titulo: 'Criar nota vinculada?',
      mensagem: `A nota "${titulo}" ainda não existe. Deseja criá-la agora na Caixa de entrada e abrir?`,
      textoConfirmar: 'Criar e abrir',
      variante: 'primario',
      aoConfirmar: async () => {
        const origemId = notaAtivaId;
        const nova = criarNotaNova({ titulo, pastaId: null });
        await salvarNota(nova);

        // Atualiza o nó wikiLink na nota de origem e garante persistência antes de navegar
        const notaOrigem = notasRef.current.find((n) => n.id === origemId);
        let origemAtualizada = null;
        if (notaOrigem) {
          const docAtualizado = vincularWikiLinkNoDoc(
            notaOrigem.conteudo,
            titulo,
            nova.id
          );
          const mapaTitulos = new Map(
            notasRef.current.map((n) => [n.id, n.titulo || 'Sem título'])
          );
          mapaTitulos.set(nova.id, nova.titulo);
          origemAtualizada = {
            ...notaOrigem,
            conteudo: docAtualizado,
            textoPlano: extrairTextoPlano(docAtualizado, mapaTitulos),
            linksIds: extrairWikiLinkIds(docAtualizado),
            editadoEm: dataHojeLocal(),
            ordemAtualizacao: Date.now(),
          };
          await salvarNota(origemAtualizada);
        }

        if (callbackVincular) {
          callbackVincular(nova.id);
        }
        await flushSalvamentoPendente();

        setNotas((prev) => [
          nova,
          ...prev.map((n) =>
            origemAtualizada && n.id === origemAtualizada.id
              ? origemAtualizada
              : n
          ),
        ]);
        setModalConfirmacao(null);
        setVisao({ tipo: 'inbox' });
        setNotaAtivaId(nova.id);
        setTelaMobile('editor');
      },
    });
  }

  async function handleExportarZip() {
    await flushSalvamentoPendente();
    await exportarNotasMarkdownZip(notasRef.current, pastas);
    mostrarAviso('Arquivo ZIP com notas em Markdown gerado.');
  }

  async function handleExportarJson() {
    await flushSalvamentoPendente();
    exportarBackupJSON(notasRef.current, pastas);
    mostrarAviso('Backup JSON exportado.');
  }

  async function handleSelecionarArquivoJson(arquivo) {
    try {
      const texto = await arquivo.text();
      const parsed = JSON.parse(texto);
      const validacao = validarBackupAnotacoes(parsed);

      if (!validacao.valido) {
        mostrarAviso(validacao.erro, 'erro');
        return;
      }

      const { totalNotas, totalLixeira, totalPastas } = validacao.resumo;
      setModalConfirmacao({
        titulo: 'Substituir dados pelo backup?',
        mensagem: `O backup é válido e contém ${totalNotas} nota(s) ativa(s), ${totalLixeira} na lixeira e ${totalPastas} pasta(s). Isso substituirá todas as anotações e pastas atuais.`,
        textoConfirmar: 'Substituir tudo',
        variante: 'perigo',
        aoConfirmar: async () => {
          await flushSalvamentoPendente();
          const resultado = await substituirTudoStorage(validacao.dados);
          setNotas(resultado.notas);
          setPastas(resultado.pastas);
          setVisao({ tipo: 'inbox' });
          setTagFiltro(null);
          setTermoBusca('');
          const primeira = resultado.notas.find((n) => !n.excluida);
          setNotaAtivaId(primeira ? primeira.id : null);
          setModalConfirmacao(null);
          mostrarAviso('Backup importado com sucesso.');
        },
      });
    } catch {
      mostrarAviso('Não foi possível ler o arquivo JSON selecionado.', 'erro');
    }
  }

  if (carregando) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        Carregando suas anotações...
      </div>
    );
  }

  if (erroCarga) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
        {erroCarga}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho compacto do subapp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMenuLateralAberto(true)}
            aria-label="Abrir menu de pastas e tags"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-white lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          {telaMobile === 'editor' && (
            <button
              type="button"
              onClick={() => setTelaMobile('lista')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 md:hidden cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Notas
            </button>
          )}

          <span className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
            <NotebookPen className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Anotações
            </h1>
            <p className="hidden text-xs text-slate-400 sm:block">
              Anote rápido e encontre tudo com pastas, tags e links{' '}
              <code className="text-amber-300">[[ ]]</code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBuscaRapidaAberta(true)}
            title="Busca rápida (Ctrl+K)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ir para nota</span>
            <kbd className="hidden md:inline rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-400">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => void criarNovaNota()}
            title="Nova nota (Alt+N)"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Nova nota</span>
          </button>
        </div>
      </div>

      {avisoMensagem && (
        <div
          className={[
            'rounded-xl border px-3.5 py-2 text-xs font-medium',
            avisoMensagem.tipo === 'erro'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
          ].join(' ')}
        >
          {avisoMensagem.texto}
        </div>
      )}

      {/* Área principal em 3 painéis (desktop) / 2 painéis (tablet) / tela única (mobile) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[220px_260px_minmax(0,1fr)] md:h-[calc(100vh-14rem)] md:min-h-[540px]">
        <BarraLateral
          abertaMobile={menuLateralAberto}
          onFecharMobile={() => setMenuLateralAberto(false)}
          notas={notas}
          pastas={pastas}
          visao={visao}
          tagFiltro={tagFiltro}
          onSelecionarVisao={(novaVisao) => {
            setVisao(novaVisao);
            setTelaMobile('lista');
            setMenuLateralAberto(false);
          }}
          onSelecionarTag={(tag) => {
            setTagFiltro(tag);
            setTelaMobile('lista');
            setMenuLateralAberto(false);
          }}
          onNovaNota={() => void criarNovaNota()}
          onAbrirNotaDiaria={() => void abrirOuCriarNotaDiaria()}
          onCriarPorModelo={(modeloId) => void criarNovaNota({ modeloId })}
          onAbrirBuscaRapida={() => {
            setMenuLateralAberto(false);
            setBuscaRapidaAberta(true);
          }}
          onCriarPastaRaiz={() =>
            setModalPasta({ modo: 'criar', parentId: null })
          }
          onCriarSubpasta={(pai) =>
            setModalPasta({
              modo: 'criar',
              parentId: pai.id,
              nomePastaPai: pai.nome,
            })
          }
          onRenomearPasta={(pasta) =>
            setModalPasta({
              modo: 'editar',
              pasta,
              nomeInicial: pasta.nome,
            })
          }
          onSolicitarExcluirPasta={solicitarExcluirPasta}
          onExportarZip={() => void handleExportarZip()}
          onExportarJson={() => void handleExportarJson()}
          onSelecionarArquivoJson={handleSelecionarArquivoJson}
        />

        {/* Lista de notas */}
        <div
          className={`${telaMobile === 'lista' ? 'block' : 'hidden'} md:block min-h-[420px] md:min-h-0 h-full`}
        >
          <ListaNotas
            tituloVisao={tituloVisao}
            notas={notasNaVisao}
            notaAtivaId={notaAtivaId}
            mapaPastas={mapaPastas}
            termoBusca={termoBusca}
            tagFiltro={tagFiltro}
            ehLixeira={visao.tipo === 'lixeira'}
            onAlterarTermoBusca={setTermoBusca}
            onLimparTag={() => setTagFiltro(null)}
            onSelecionarNota={(id) => void selecionarNota(id)}
            onNovaNota={() => void criarNovaNota()}
            onRestaurarNota={(id) => void restaurarNota(id)}
            onSolicitarEsvaziarLixeira={solicitarEsvaziarLixeira}
          />
        </div>

        {/* Editor da nota selecionada */}
        <section
          className={`${telaMobile === 'editor' ? 'block' : 'hidden'} md:block rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 overflow-y-auto min-h-[460px] md:min-h-0 h-full`}
        >
          {notaAtiva ? (
            <EditorNota
              nota={notaAtiva}
              notas={notas}
              pastas={pastas}
              tagsExistentes={tagsExistentes}
              backlinks={backlinksPorNota.get(notaAtiva.id) || []}
              statusSalvamento={statusSalvamento}
              onAtualizarNota={atualizarNota}
              onAlternarFavorita={(id) => void alternarFavorita(id)}
              onMoverPasta={(id, pid) => void moverNotaPasta(id, pid)}
              onSolicitarExcluir={solicitarExcluirNota}
              onRestaurarNota={(id) => void restaurarNota(id)}
              onSolicitarExcluirDefinitivo={solicitarExcluirDefinitivo}
              onAbrirNota={(id) => void selecionarNota(id)}
              onSolicitarCriarNotaLink={solicitarCriarNotaDeLink}
              onCriarNotaDiretaLink={criarNotaDiretaDeLink}
              autoFocusTitulo={autoFocusTituloId === notaAtiva.id}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <NotebookPen className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-base font-semibold text-white">
                Selecione ou crie uma nota
              </h2>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                Use <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">Alt+N</kbd>{' '}
                para capturar uma ideia rápida ou{' '}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">Ctrl+K</kbd>{' '}
                para pular para qualquer nota.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void criarNovaNota()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Nova nota
                </button>
                <button
                  type="button"
                  onClick={() => void abrirOuCriarNotaDiaria()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                >
                  Abrir nota diária de hoje
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modais */}
      <ModalBuscaRapida
        aberto={buscaRapidaAberta}
        notasAtivas={notasAtivas}
        indiceBusca={indiceBusca}
        mapaPastas={mapaPastas}
        onFechar={() => setBuscaRapidaAberta(false)}
        onSelecionarNota={(id) => void selecionarNota(id)}
        onCriarNotaComTitulo={(titulo) => void criarNovaNota({ titulo })}
      />

      <ModalPasta
        aberto={Boolean(modalPasta)}
        modo={modalPasta?.modo}
        nomeInicial={modalPasta?.nomeInicial}
        nomePastaPai={modalPasta?.nomePastaPai}
        onCancelar={() => setModalPasta(null)}
        onSalvar={(nome) => void salvarModalPasta(nome)}
      />

      <ModalConfirmacao
        aberto={Boolean(modalConfirmacao)}
        titulo={modalConfirmacao?.titulo}
        mensagem={modalConfirmacao?.mensagem}
        textoConfirmar={modalConfirmacao?.textoConfirmar}
        variante={modalConfirmacao?.variante}
        onCancelar={() => setModalConfirmacao(null)}
        onConfirmar={() => void modalConfirmacao?.aoConfirmar?.()}
      />
    </div>
  );
}
