// Seasonal touches (Christmas 2026, Sean 2026-12-20). Taipei time, end exclusive.
// After `end` the lights and the greeting stop rendering on their own; season.test.ts keeps
// the window short so a forgotten season can never linger into spring.
export const SEASON = {
  name: 'christmas-2026',
  start: Date.parse('2026-12-01T00:00:00+08:00'),
  end: Date.parse('2027-01-01T00:00:00+08:00'),
}

export const inSeason = (now: number) => now >= SEASON.start && now < SEASON.end

export const greeting = {
  zh: '聖誕快樂，願每一扇窗，都亮著溫暖的燈。',
  zhCN: '圣诞快乐，愿每一扇窗，都亮着温暖的灯。',
  en: 'Merry Christmas. May every window glow warm.',
  ja: 'メリークリスマス。すべての窓に、あたたかな灯りを。',
  fr: 'Joyeux Noël. Que chaque fenêtre brille de chaleur.',
  es: 'Feliz Navidad. Que cada ventana brille con calidez.',
}
