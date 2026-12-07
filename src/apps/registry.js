import { CheckCircle2, NotebookPen, Wallet } from 'lucide-react';
import HabitosApp from './habitos/index.jsx';
import FinancasApp from './financas/index.jsx';
import AnotacoesApp from './anotacoes/index.jsx';

/**
 * Lista central de subapps do App Central.
 *
 * Para adicionar um novo subapp no futuro:
 * 1. Crie uma pasta em `src/apps/nome-do-subapp/` com um arquivo `index.jsx`.
 * 2. Importe o componente e o ícone desejado aqui em cima.
 * 3. Adicione um novo objeto no array `subapps` abaixo.
 *
 * Ele aparecerá automaticamente como card na tela inicial e ganhará sua rota.
 */
export const subapps = [
  {
    id: 'habitos',
    nome: 'Hábitos',
    descricao: 'Acompanhe sua rotina diária, metas e sequências.',
    rota: '/habitos',
    icone: CheckCircle2,
    corIcone: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    corCard: 'hover:border-emerald-500/50',
    componente: HabitosApp,
  },
  {
    id: 'financas',
    nome: 'Finanças',
    descricao: 'Controle entradas, gastos e orçamento mensal.',
    rota: '/financas',
    icone: Wallet,
    corIcone: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    corCard: 'hover:border-sky-500/50',
    componente: FinancasApp,
  },
  {
    id: 'anotacoes',
    nome: 'Anotações',
    descricao: 'Anote rápido e encontre tudo com pastas, tags e links.',
    rota: '/anotacoes',
    icone: NotebookPen,
    corIcone: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    corCard: 'hover:border-amber-500/50',
    componente: AnotacoesApp,
  },
];
