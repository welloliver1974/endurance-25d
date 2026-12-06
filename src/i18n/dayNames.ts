import type { Lang } from './strings';

export const DAY_NAMES: Record<number, { pt: string; en: string }> = {
  1: { pt: 'Costa Azul', en: 'Blue Coast' },
  2: { pt: 'Serra Vermelha', en: 'Red Ridge' },
  3: { pt: 'Pico Gelado', en: 'Frost Peak' },
  4: { pt: 'Cidade Neon', en: 'Neon City' },
  5: { pt: 'Cume Final', en: 'Final Summit' },
};

export function dayName(day: number, lang: Lang): string {
  const entry = DAY_NAMES[day];
  if (entry) return lang === 'pt' ? entry.pt : entry.en;
  return lang === 'pt' ? `Estrada ${day - 4}` : `Road ${day - 4}`;
}
