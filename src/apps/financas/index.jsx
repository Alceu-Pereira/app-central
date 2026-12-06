import { Wallet } from 'lucide-react';
import SubappEmConstrucao from '../../components/SubappEmConstrucao.jsx';

export default function FinancasApp() {
  return (
    <SubappEmConstrucao
      titulo="Finanças"
      descricao="Controle entradas, gastos e metas do mês."
      icone={Wallet}
      corIcone="bg-sky-500/15 text-sky-400 border-sky-500/30"
      proximosPassos={[
        'Registro rápido de receitas e despesas',
        'Categorização simples por tipo de gasto',
        'Visão do saldo e resumo mensal',
      ]}
    />
  );
}
