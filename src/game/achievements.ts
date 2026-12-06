export interface AchievementDef {
  id: string;
  icon: string;
  title: { pt: string; en: string };
  description: { pt: string; en: string };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_pass',
    icon: '↗',
    title: { pt: 'Primeira ultrapassagem', en: 'First Pass' },
    description: { pt: 'Ultrapasse 1 carro.', en: 'Pass 1 car.' },
  },
  {
    id: 'half_century',
    icon: '50',
    title: { pt: 'Meio século', en: 'Half Century' },
    description: { pt: 'Ultrapasse 100 carros em um dia.', en: 'Pass 100 cars in a single day.' },
  },
  {
    id: 'day_one',
    icon: '1',
    title: { pt: 'Primeiro dia', en: 'Day One' },
    description: { pt: 'Limpe o Dia 1.', en: 'Clear Day 1.' },
  },
  {
    id: 'roadbuster',
    icon: '★',
    title: { pt: 'Roadbuster', en: 'Roadbuster' },
    description: { pt: 'Limpe o Dia 5 e ganhe o troféu.', en: 'Clear Day 5 and claim the trophy.' },
  },
  {
    id: 'speed_demon',
    icon: '⚡',
    title: { pt: 'Demônio da velocidade', en: 'Speed Demon' },
    description: { pt: 'Atinga 250 km/h.', en: 'Reach 250 km/h.' },
  },
  {
    id: 'clean_run',
    icon: '✓',
    title: { pt: 'Corrida limpa', en: 'Clean Run' },
    description: { pt: 'Limpe um dia sem colisões.', en: 'Clear a day without collisions.' },
  },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);
