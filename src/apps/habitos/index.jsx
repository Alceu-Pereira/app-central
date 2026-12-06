import { CheckCircle2 } from 'lucide-react';
import SubappEmConstrucao from '../../components/SubappEmConstrucao.jsx';

export default function HabitosApp() {
  return (
    <SubappEmConstrucao
      titulo="Hábitos"
      descricao="Organize sua rotina diária e acompanhe seu progresso."
      icone={CheckCircle2}
      corIcone="bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      proximosPassos={[
        'Lista de hábitos diários com check rápido',
        'Contagem de dias seguidos (sequência)',
        'Resumo semanal de cumprimento',
      ]}
    />
  );
}
