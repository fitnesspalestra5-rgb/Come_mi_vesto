// Utility per i colori: nomi <-> hex, armonie cromatiche, leggibilità.
// Tutto statico, senza dipendenze esterne.

interface NamedColor {
  name: string;
  hex: string;
}

export const NAMED_COLORS: NamedColor[] = [
  { name: 'bianco', hex: '#f7f4ee' },
  { name: 'crema', hex: '#f3ebdb' },
  { name: 'beige', hex: '#c8b89a' },
  { name: 'sabbia', hex: '#d4c4a3' },
  { name: 'terracotta', hex: '#b25139' },
  { name: 'mattone', hex: '#97412e' },
  { name: 'rosso', hex: '#a83232' },
  { name: 'corallo', hex: '#db8e78' },
  { name: 'rosa', hex: '#d9a9a0' },
  { name: 'bordeaux', hex: '#5f2b22' },
  { name: 'rubino', hex: '#800020' },
  { name: 'oliva', hex: '#85934a' },
  { name: 'verde', hex: '#4f7a4f' },
  { name: 'salvia', hex: '#bcc989' },
  { name: 'menta', hex: '#a3c9b0' },
  { name: 'blu', hex: '#3b5b7a' },
  { name: 'azzurro', hex: '#7fa8c9' },
  { name: 'tortora', hex: '#6b6b6b' },
  { name: 'grigio', hex: '#9a9a9a' },
  { name: 'antracite', hex: '#3a3a3a' },
  { name: 'nero', hex: '#2b2b2b' },
  { name: 'marrone', hex: '#6b4f3f' },
  { name: 'cammello', hex: '#b08d57' },
  { name: 'senape', hex: '#c9a227' },
  { name: 'giallo', hex: '#e3c34a' },
  { name: 'viola', hex: '#6d5b8a' },
  { name: 'lavanda', hex: '#b3a6c9' },
  { name: 'petrolio', hex: '#2f5d62' },
  { name: 'rust', hex: '#9c5a3c' },
];

export function colorNameFromHex(hex: string): string {
  const target = hexToRgb(hex);
  let best = NAMED_COLORS[0];
  let bestDistance = Infinity;
  for (const c of NAMED_COLORS) {
    const rgb = hexToRgb(c.hex);
    const distance = (rgb.r - target.r) ** 2 + (rgb.g - target.g) ** 2 + (rgb.b - target.b) ** 2;
    if (distance < bestDistance) {
      best = c;
      bestDistance = distance;
    }
  }
  return best.name;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((x) => x + x).join('') : m;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    switch (max) {
      case r: h = ((g - b) / d) % 6; break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function hslOf(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

// ---- Motore di abbinamento cromatico (cerchio di Itten, deterministico) ----

type ColorKind = 'chiaro' | 'scuro' | 'vivace';

interface ClassedColor {
  color: NamedColor;
  h: number;
  s: number;
  l: number;
  kind: ColorKind;
  neutral: boolean;
}

export interface ColorMatch {
  category: string;
  colors: NamedColor[];
  reason: string;
  score: number;
}

export interface ColorAdvice {
  baseName: string;
  twoColor: ColorMatch[];
  threeColor: ColorMatch[];
}

const NEUTRAL_SATURATION = 0.15;
const MAX_HARMONY_COLORS = 8;

function classify(hex: string): ClassedColor {
  const { h, s, l } = hslOf(hex);
  const color = NAMED_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase()) ?? {
    name: colorNameFromHex(hex),
    hex,
  };
  // Bianco e nero (luminosità estrema) sono neutri a tutti gli effetti, come i grigi.
  const neutral = s < NEUTRAL_SATURATION || l > 0.92 || l < 0.08;
  let kind: ColorKind;
  if (neutral) kind = l >= 0.5 ? 'chiaro' : 'scuro';
  else if (l >= 0.62) kind = 'chiaro';
  else if (l <= 0.35) kind = 'scuro';
  else if (s >= 0.45) kind = 'vivace';
  else kind = l >= 0.48 ? 'chiaro' : 'scuro';
  return { color, h, s, l, kind, neutral };
}

// Punteggio di un candidato contro la base: premia le armonie di Itten
// (complementari, triadiche, affini) e i contrasti di luminosità netti.
function candidateScore(base: ClassedColor, c: ClassedColor): number | null {
  const dh = hueDistance(base.h, c.h);
  const dl = Math.abs(c.l - base.l);

  // Tonalità troppo simili e stessa luminosità: accostamento piatto, da evitare
  // salvo differenze nettamente riconoscibili.
  if (dh < 20 && (dl < 0.18 || (base.neutral && c.neutral))) return null;

  let score: number;
  if (c.neutral || base.neutral) {
    // Neutro + cromatico: buona accoppiata, meglio se c'è contrasto di luminosità.
    score = 62 + c.s * 25 + Math.min(dl, 0.5) * 40;
  } else if (dh >= 160 && dh <= 200) {
    // Complementari: opposti nel cerchio di Itten, la coppia più energica.
    score = 95 + Math.min(dl, 0.4) * 15;
  } else if ((dh >= 110 && dh <= 130) || (dh >= 230 && dh <= 250)) {
    // Triadica: armonia viva ma equilibrata.
    score = 78;
  } else if (dh >= 25 && dh < 70) {
    // Colori affine (analoghi) ma distinti: eleganti se la luminosità cambia.
    score = dl > 0.15 ? 72 : 40;
  } else if (dh >= 200 && dh < 230) {
    score = 70;
  } else if (dh >= 70 && dh < 110) {
    // Zona di transizione poco consigliabile tra colori saturi.
    score = base.s > 0.5 && c.s > 0.5 ? 25 : 55;
  } else {
    score = 50 + Math.min(dl, 0.4) * 20;
  }

  if (c.kind === 'vivace') score += 6;
  return score;
}

// Regole specifiche richieste per nero, marrone e grigio.
function specialAdjustment(baseName: string, c: ClassedColor): number {
  const name = c.color.name;
  if (baseName === 'nero') {
    const preferred = ['bianco', 'crema', 'grigio', 'antracite', 'cammello', 'bordeaux', 'verde', 'sabbia', 'rubino', 'mattone', 'rosso'];
    if (preferred.includes(name)) return 45;
    // Blu navy e marrone medio col nero: meglio evitare.
    if (name === 'blu') return -55;
    if (name === 'marrone' || name === 'rust') return c.l <= 0.25 || c.l >= 0.55 ? 10 : -55;
  }
  if (baseName === 'marrone') {
    const preferred = ['blu', 'beige', 'crema', 'bianco', 'oliva', 'rosa', 'sabbia'];
    if (preferred.includes(name)) return 45;
    // Col nero solo marroni molto chiari o molto scuri.
    if (name === 'nero') return -60;
    if (name === 'antracite') return -20;
  }
  if (baseName === 'grigio') {
    const preferred = ['bianco', 'nero', 'blu', 'bordeaux', 'rosa', 'senape', 'antracite'];
    if (preferred.includes(name)) return 45;
  }
  return 0;
}

const PAIR_LABELS: Record<string, string> = {
  'chiaro|chiaro': 'Chiaro + chiaro',
  'chiaro|scuro': 'Chiaro + scuro',
  'scuro|scuro': 'Scuro + scuro',
  'chiaro|vivace': 'Chiaro + vivace',
  'scuro|vivace': 'Scuro + vivace',
};

function pairCategory(a: ColorKind, b: ColorKind): string | null {
  const key = [a, b].sort().join('|');
  return PAIR_LABELS[key] ?? null;
}

function kindCount(list: ColorKind[], kind: ColorKind): number {
  return list.filter((k) => k === kind).length;
}

function pairReason(base: ClassedColor, c: ClassedColor): string {
  const dh = base.neutral || c.neutral ? null : hueDistance(base.h, c.h);
  if (base.color.name === 'nero' && (c.color.name === 'rosso' || c.color.name === 'rubino')) {
    return 'Contrasto deciso, moderno e vivace: il rosso risalta pienamente sul nero.';
  }
  if (base.color.name === 'nero' && c.color.name === 'bordeaux') {
    return 'Combinazione elegante e raffinata: il bordeaux scuro arricchisce il nero senza accenderlo.';
  }
  if (base.color.name === 'nero' && c.color.name === 'mattone') {
    return 'Alternativa creativa al rosso: tono caldo e terroso su fondo nero.';
  }
  if (dh !== null && dh >= 160 && dh <= 200) {
    return 'Complementari nel cerchio di Itten: opposite in tonalità, si valorizzano a vicenda.';
  }
  if (base.neutral && c.kind === 'vivace') return 'Il neutro lascia spazio al colore vivo, risultato moderno ed equilibrato.';
  if (base.neutral && c.neutral) return 'Neutri con luminosità diversa: unione discreta e sempre elegante.';
  if (base.kind === 'scuro' && c.kind === 'scuro') return 'Due fondi scuri che si reggono, se le tonalità restano distinte.';
  if (base.kind === 'chiaro' && c.kind === 'chiaro') return 'Toni chiari vicini in luminosità: effetto morbido e tono su tono.';
  if (c.kind === 'vivace') return base.kind === 'scuro'
    ? 'Il colore acceso risalta su fondo scuro senza sovrastare.'
    : 'Il colore acceso porta energia a una base chiara.';
  if (base.kind === 'chiaro' && c.kind === 'scuro') return 'Contrasto classico tra chiaro e scuro, sicuro e definito.';
  return 'Contrasto di luminosità netto: i due colori si distinguono con chiarezza.';
}

function comboReason(base: ClassedColor, vivace: ClassedColor): string {
  const dh = base.neutral ? null : hueDistance(base.h, vivace.h);
  if (dh !== null && dh >= 160 && dh <= 200) {
    return 'Il vivace è il complementare della base: schema a tre bilanciato secondo Itten.';
  }
  return 'La base e il tono d\'appoggio reggono l\'insieme, il colore vivo completa il look.';
}

// Suggerimenti per un colore base: abbinamenti a 2 e a 3 colori, ordinati per
// armonia (prima le armonie di Itten, poi i contrasti).
export function suggestPairings(baseHex: string): ColorAdvice {
  const base = classify(baseHex);
  const baseName = base.color.name;

  const candidates = NAMED_COLORS
    .filter((c) => c.hex.toLowerCase() !== baseHex.toLowerCase())
    .map((hex_color) => classify(hex_color.hex))
    .map((c) => ({ c, score: candidateScore(base, c) }))
    .filter((x): x is { c: ClassedColor; score: number } => x.score !== null)
    .map((x) => ({ ...x, score: x.score + specialAdjustment(baseName, x.c) }))
    .sort((a, b) => b.score - a.score);

  // --- Abbinamenti a 2 colori: il miglior candidato per ciascuna categoria,
  // poi ulteriori candidati finché non si raggiunge il massimo di 8 ---
  const twoColor: ColorMatch[] = [];
  const usedTwo = new Set<string>();
  for (const [key, label] of Object.entries(PAIR_LABELS)) {
    const [k1, k2] = key.split('|');
    if (base.kind !== k1 && base.kind !== k2) continue;
    const other = base.kind === k1 && k1 !== k2 ? k2 : base.kind === k2 ? k1 : k2;
    const best = candidates.find(({ c }) => c.kind === other && !usedTwo.has(c.color.hex));
    if (!best) continue;
    usedTwo.add(best.c.color.hex);
    twoColor.push({
      category: label,
      colors: [best.c.color],
      reason: pairReason(base, best.c),
      score: best.score,
    });
  }
  for (const { c, score } of candidates) {
    if (twoColor.length >= MAX_HARMONY_COLORS) break;
    if (usedTwo.has(c.color.hex)) continue;
    usedTwo.add(c.color.hex);
    twoColor.push({
      category: PAIR_LABELS[[base.kind, c.kind].sort().join('|')] ?? 'Abbinamento',
      colors: [c.color],
      reason: pairReason(base, c),
      score,
    });
  }
  twoColor.sort((a, b) => b.score - a.score);

  // --- Abbinamenti a 3 colori: base + toni d'appoggio, con un colore vivace ---
  const threeColor: ColorMatch[] = [];
  const schemes: { label: string; needed: [ColorKind, ColorKind, ColorKind] }[] = [
    { label: 'Chiaro + scuro + vivace', needed: ['chiaro', 'scuro', 'vivace'] },
    { label: 'Chiaro + chiaro + vivace', needed: ['chiaro', 'chiaro', 'vivace'] },
    { label: 'Scuro + scuro + vivace', needed: ['scuro', 'scuro', 'vivace'] },
  ];
  const usedThree = new Set<string>(usedTwo);

  for (const scheme of schemes) {
    // Tipi che la base deve ancora completare: la base copre il proprio tipo,
    // e una base vivace copre anche lo slot del vivace.
    const supports: ColorKind[] = [...scheme.needed];
    let baseIdx = supports.indexOf(base.kind);
    if (baseIdx === -1 && base.kind === 'vivace') baseIdx = supports.indexOf('vivace');
    if (baseIdx === -1) continue;
    supports.splice(baseIdx, 1);

    // Il vivace: preferibilmente complementare alla base, tranne se la base
    // stessa è il vivace dello schema.
    const needVivace = kindCount(supports, 'vivace') > 0;
    const vivace = needVivace
      ? candidates.find(({ c }) => c.kind === 'vivace' && !usedThree.has(c.color.hex))
      : null;
    if (needVivace && !vivace) continue;

    const supportPicks: ClassedColor[] = vivace ? [vivace.c] : [];
    const localUsed = new Set(supportPicks.map((p) => p.color.hex));
    const rests = supports.filter((k, i) => !(k === 'vivace' && vivace && i === supports.indexOf('vivace')));
    for (const kind of rests) {
      const pick = candidates.find(({ c }) => c.kind === kind && !localUsed.has(c.color.hex) && !usedThree.has(c.color.hex));
      if (!pick) break;
      supportPicks.push(pick.c);
      localUsed.add(pick.c.color.hex);
    }
    if (supportPicks.length < supports.length) continue;

    for (const p of supportPicks) usedThree.add(p.color.hex);

    const vivid = vivace ? vivace.c : base;
    threeColor.push({
      category: scheme.label,
      colors: supportPicks.map((p) => p.color),
      reason: comboReason(base, vivid),
      score: (vivace ? vivace.score : 80) + 5,
    });
  }
  threeColor.sort((a, b) => b.score - a.score);

  return { baseName, twoColor, threeColor };
}

// Contrasto leggibilità per testo su sfondo
export function readableTextColor(bgHex: string): string {
  const { r, g, b } = hexToRgb(bgHex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#3a3530' : '#fdfbf7';
}
