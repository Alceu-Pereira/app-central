import { useEffect, useMemo, useRef, useState } from 'react';
import { FilePlus2, FileText, Search, Star, X } from 'lucide-react';
import { buscarNotas } from '../search.js';
import { formatarDataRelativa } from '../utils.js';

/**
 * Modal de busca rápida e navegação (atalho Ctrl+K).
 */
export default function ModalBuscaRapida({
  aberto,
  notasAtivas,
  indiceBusca,
  mapaPastas,
  onFechar,
  onSelecionarNota,
  onCriarNotaComTitulo,
}) {
  const [termo, setTermo] = useState('');
  const [indiceSelecionado, setIndiceSelecionado] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (aberto) {
      setTermo('');
      setIndiceSelecionado(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [aberto]);

  const resultados = useMemo(() => {
    return buscarNotas(indiceBusca, notasAtivas, { termo }).slice(0, 12);
  }, [indiceBusca, notasAtivas, termo]);

  const termoLimpo = termo.trim();
  const mostrarCriar =
    Boolean(termoLimpo) &&
    !resultados.some(
      (n) => (n.titulo || '').trim().toLowerCase() === termoLimpo.toLowerCase()
    );

  const totalItens = resultados.length + (mostrarCriar ? 1 : 0);

  useEffect(() => {
    if (indiceSelecionado >= totalItens) {
      setIndiceSelecionado(Math.max(0, totalItens - 1));
    }
  }, [totalItens, indiceSelecionado]);

  if (!aberto) return null;

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onFechar();
      return;
    }
    if (totalItens === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndiceSelecionado((i) => (i + 1) % totalItens);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceSelecionado((i) => (i - 1 + totalItens) % totalItens);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (indiceSelecionado < resultados.length) {
        onSelecionarNota(resultados[indiceSelecionado].id);
        onFechar();
      } else if (mostrarCriar) {
        onCriarNotaComTitulo(termoLimpo);
        onFechar();
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
      onClick={onFechar}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-amber-400" />
          <input
            ref={inputRef}
            type="text"
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setIndiceSelecionado(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ir para nota ou buscar por título/conteúdo..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar busca"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {resultados.map((nota, idx) => {
            const ativo = idx === indiceSelecionado;
            const pasta = nota.pastaId ? mapaPastas.get(nota.pastaId) : null;
            return (
              <button
                key={nota.id}
                type="button"
                onClick={() => {
                  onSelecionarNota(nota.id);
                  onFechar();
                }}
                onMouseEnter={() => setIndiceSelecionado(idx)}
                className={[
                  'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer',
                  ativo
                    ? 'bg-amber-500/15 text-amber-200'
                    : 'text-slate-200 hover:bg-slate-800/70',
                ].join(' ')}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate text-sm font-medium">
                      <span className="truncate">
                        {nota.titulo?.trim() || 'Sem título'}
                      </span>
                      {nota.favorita && (
                        <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {pasta ? pasta.nome : 'Caixa de entrada'} •{' '}
                      {formatarDataRelativa(nota.editadoEm)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}

          {mostrarCriar && (
            <button
              type="button"
              onClick={() => {
                onCriarNotaComTitulo(termoLimpo);
                onFechar();
              }}
              onMouseEnter={() => setIndiceSelecionado(resultados.length)}
              className={[
                'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer',
                indiceSelecionado === resultados.length
                  ? 'bg-emerald-500/15 text-emerald-200'
                  : 'text-emerald-300 hover:bg-slate-800/70',
              ].join(' ')}
            >
              <FilePlus2 className="h-4 w-4 shrink-0" />
              <span>Criar nova nota "{termoLimpo}"</span>
            </button>
          )}

          {resultados.length === 0 && !mostrarCriar && (
            <div className="py-8 text-center text-sm text-slate-500">
              Nenhuma nota encontrada.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ navegar • Enter abrir • Esc fechar</span>
          <span>Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
