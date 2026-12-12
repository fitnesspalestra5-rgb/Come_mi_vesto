import { suggestPairings } from './src/lib/colors.ts';

const testCases: Record<string, string> = {
  bianco: '#f7f4ee', nero: '#2b2b2b', beige: '#c8b89a', marrone: '#6b4f3f',
  grigio: '#9a9a9a', blu: '#3b5b7a', rosso: '#a83232', verde: '#4f7a4f',
  giallo: '#e3c34a', viola: '#6d5b8a',
};
let allOk = true;
for (const [nome, hex] of Object.entries(testCases)) {
  const r = suggestPairings(hex);
  const hexes2 = r.twoColor.flatMap((m) => m.colors.map((c) => c.hex));
  const hexes3 = r.threeColor.flatMap((m) => m.colors.map((c) => c.hex));
  const noDup = (arr: string[]) => new Set(arr.map((x) => x.toLowerCase())).size === arr.length;
  // a 2 colori: base + 1 suggerito; a 3 colori: base + 2 suggeriti
  const okShapes = r.twoColor.every((m) => m.colors.length === 1) && r.threeColor.every((m) => m.colors.length === 2);
  const noSelf = ![...hexes2, ...hexes3].some((h) => h.toLowerCase() === hex.toLowerCase());
  const ok = noDup(hexes2) && noDup(hexes3) && okShapes && noSelf;
  if (!ok) allOk = false;
  console.log(`\n${nome.toUpperCase()} (${hex}) — base: ${r.baseName}`);
  console.log('  2 colori:', r.twoColor.map((m) => `[${m.category}] ${m.colors.map((c) => `${c.name} ${c.hex}`).join(',')}`).join('  |  ') || '(nessuno)');
  console.log('  3 colori:', r.threeColor.map((m) => `[${m.category}] ${m.colors.map((c) => `${c.name} ${c.hex}`).join(',')}`).join('  |  ') || '(nessuno)');
  if (!ok) console.log('  PROBLEMI:', { noDup2: noDup(hexes2), noDup3: noDup(hexes3), okShapes, noSelf });
}
// Verifica specifica richiesta: il nero deve proporre rosso, bordeaux, rubino, mattone
const nero = suggestPairings('#2b2b2b');
const neroNames = nero.twoColor.map((m) => m.colors[0].name);
const richiesti = ['rosso', 'bordeaux', 'rubino', 'mattone'];
const mancanti = richiesti.filter((n) => !neroNames.includes(n));
console.log('\nNERO suggerimenti:', neroNames.join(', '));
console.log('NERO richiesti mancanti:', mancanti.length ? mancanti.join(', ') : 'nessuno — OK');
if (mancanti.length) allOk = false;
console.log('\nTUTTI OK:', allOk);
