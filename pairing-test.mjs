// Verifica della logica di abbinamento replicata da src/lib/colors.ts (parte a 3 colori inclusa)
const NAMED_COLORS = [
  ['bianco','#f7f4ee'],['crema','#f3ebdb'],['beige','#c8b89a'],['sabbia','#d4c4a3'],['terracotta','#b25139'],
  ['mattone','#97412e'],['rosso','#a83232'],['corallo','#db8e78'],['rosa','#d9a9a0'],['bordeaux','#5f2b22'],
  ['rubino','#800020'],
  ['oliva','#85934a'],['verde','#4f7a4f'],['salvia','#bcc989'],['menta','#a3c9b0'],['blu','#3b5b7a'],
  ['azzurro','#7fa8c9'],['tortora','#6b6b6b'],['grigio','#9a9a9a'],['antracite','#3a3a3a'],['nero','#2b2b2b'],
  ['marrone','#6b4f3f'],['cammello','#b08d57'],['senape','#c9a227'],['giallo','#e3c34a'],['viola','#6d5b8a'],
  ['lavanda','#b3a6c9'],['petrolio','#2f5d62'],['rust','#9c5a3c'],
].map(([name,hex])=>({name,hex}));
function hexToRgb(hex){const m=hex.replace('#','');const full=m.length===3?m.split('').map(x=>x+x).join(''):m;const n=parseInt(full,16);return{r:(n>>16)&255,g:(n>>8)&255,b:n&255};}
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0;const l=(max+min)/2;const d=max-min;const s=d===0?0:d/(1-Math.abs(2*l-1));if(d!==0){switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}return{h,s,l};}
function hslOf(hex){const{r,g,b}=hexToRgb(hex);return rgbToHsl(r,g,b);}
function hueDistance(a,b){const d=Math.abs(a-b)%360;return Math.min(d,360-d);}
function colorNameFromHex(hex){const t=hexToRgb(hex);let best=NAMED_COLORS[0];let bd=Infinity;for(const c of NAMED_COLORS){const r=hexToRgb(c.hex);const d=(r.r-t.r)**2+(r.g-t.g)**2+(r.b-t.b)**2;if(d<bd){best=c;bd=d;}}return best.name;}
const NEUTRAL_SATURATION=0.15;
function classify(hex){const{h,s,l}=hslOf(hex);const color=NAMED_COLORS.find(c=>c.hex.toLowerCase()===hex.toLowerCase())??{name:colorNameFromHex(hex),hex};const neutral=s<NEUTRAL_SATURATION||l>0.92||l<0.08;let kind;if(neutral)kind=l>=0.5?'chiaro':'scuro';else if(l>=0.62)kind='chiaro';else if(l<=0.35)kind='scuro';else if(s>=0.45)kind='vivace';else kind=l>=0.48?'chiaro':'scuro';return{color,h,s,l,kind,neutral};}
function candidateScore(base,c){const dh=hueDistance(base.h,c.h);const dl=Math.abs(c.l-base.l);if(dh<20&&(dl<0.18||(base.neutral&&c.neutral)))return null;let score;if(c.neutral||base.neutral){score=62+c.s*25+Math.min(dl,0.5)*40;}else if(dh>=160&&dh<=200){score=95+Math.min(dl,0.4)*15;}else if((dh>=110&&dh<=130)||(dh>=230&&dh<=250)){score=78;}else if(dh>=25&&dh<70){score=dl>0.15?72:40;}else if(dh>=200&&dh<230){score=70;}else if(dh>=70&&dh<110){score=base.s>0.5&&c.s>0.5?25:55;}else{score=50+Math.min(dl,0.4)*20;}if(c.kind==='vivace')score+=6;return score;}
function specialAdjustment(baseName,c){const name=c.color.name;if(baseName==='nero'){const preferred=['bianco','crema','grigio','antracite','cammello','bordeaux','verde','sabbia','rubino','mattone','rosso'];if(preferred.includes(name))return 45;if(name==='blu')return-55;if(name==='marrone'||name==='rust')return c.l<=0.25||c.l>=0.55?10:-55;}if(baseName==='marrone'){const preferred=['blu','beige','crema','bianco','oliva','rosa','sabbia'];if(preferred.includes(name))return 45;if(name==='nero')return-60;if(name==='antracite')return-20;}if(baseName==='grigio'){const preferred=['bianco','nero','blu','bordeaux','rosa','senape','antracite'];if(preferred.includes(name))return 45;}return 0;}
const PAIR_LABELS={'chiaro|chiaro':'Chiaro + chiaro','chiaro|scuro':'Chiaro + scuro','scuro|scuro':'Scuro + scuro','chiaro|vivace':'Chiaro + vivace','scuro|vivace':'Scuro + vivace'};
function kindCount(list,kind){return list.filter(k=>k===kind).length;}
function suggestPairings(baseHex){const base=classify(baseHex);const baseName=base.color.name;const candidates=NAMED_COLORS.filter(c=>c.hex.toLowerCase()!==baseHex.toLowerCase()).map(c=>classify(c.hex)).map(c=>({c,score:candidateScore(base,c)})).filter(x=>x.score!==null).map(x=>({...x,score:x.score+specialAdjustment(baseName,x.c)})).sort((a,b)=>b.score-a.score);const twoColor=[];const usedTwo=new Set();for(const[key,label]of Object.entries(PAIR_LABELS)){const[k1,k2]=key.split('|');if(base.kind!==k1&&base.kind!==k2)continue;const other=base.kind===k1&&k1!==k2?k2:base.kind===k2?k1:k2;const best=candidates.find(({c})=>c.kind===other&&!usedTwo.has(c.color.hex));if(!best)continue;usedTwo.add(best.c.color.hex);twoColor.push({category:label,colors:[best.c.color],reason:'',score:best.score});}for(const{c,score}of candidates){if(twoColor.length>=8)break;if(usedTwo.has(c.color.hex))continue;usedTwo.add(c.color.hex);twoColor.push({category:PAIR_LABELS[[base.kind,c.kind].sort().join('|')]??'Abbinamento',colors:[c.color],reason:'',score});}
twoColor.sort((a,b)=>b.score-a.score);const threeColor=[];const schemes=[{label:'Chiaro + scuro + vivace',needed:['chiaro','scuro','vivace']},{label:'Chiaro + chiaro + vivace',needed:['chiaro','chiaro','vivace']},{label:'Scuro + scuro + vivace',needed:['scuro','scuro','vivace']}];const usedThree=new Set(usedTwo);for(const scheme of schemes){const supports=[...scheme.needed];let baseIdx=supports.indexOf(base.kind);if(baseIdx===-1&&base.kind==='vivace')baseIdx=supports.indexOf('vivace');if(baseIdx===-1)continue;supports.splice(baseIdx,1);const needVivace=kindCount(supports,'vivace')>0;const vivace=needVivace?candidates.find(({c})=>c.kind==='vivace'&&!usedThree.has(c.color.hex)):null;if(needVivace&&!vivace)continue;const supportPicks=vivace?[vivace.c]:[];const localUsed=new Set(supportPicks.map(p=>p.color.hex));const rests=supports.filter((k,i)=>!(k==='vivace'&&vivace&&i===supports.indexOf('vivace')));for(const kind of rests){const pick=candidates.find(({c})=>c.kind===kind&&!localUsed.has(c.color.hex)&&!usedThree.has(c.color.hex));if(!pick)break;supportPicks.push(pick.c);localUsed.add(pick.c.color.hex);}if(supportPicks.length<supports.length)continue;for(const p of supportPicks)usedThree.add(p.color.hex);threeColor.push({category:scheme.label,colors:supportPicks.map(p=>p.color),reason:'',score:(vivace?vivace.score:80)+5});}threeColor.sort((a,b)=>b.score-a.score);return{baseName,twoColor,threeColor};}

const testCases = {
  'bianco': '#f7f4ee', 'nero': '#2b2b2b', 'beige': '#c8b89a', 'marrone': '#6b4f3f',
  'grigio': '#9a9a9a', 'blu': '#3b5b7a', 'rosso': '#a83232', 'verde': '#4f7a4f',
  'giallo': '#e3c34a', 'viola': '#6d5b8a',
};
let allOk = true;
for (const [nome, hex] of Object.entries(testCases)) {
  const r = suggestPairings(hex);
  const hexes2 = r.twoColor.flatMap(m => m.colors.map(c => c.hex));
  const hexes3 = r.threeColor.flatMap(m => m.colors.map(c => c.hex));
  const dup = (arr) => new Set(arr.map(x=>x.toLowerCase())).size !== arr.length;
  const noDup = !dup(hexes2) && !dup(hexes3);
  const noSelf = ![...hexes2, ...hexes3].some(h => h.toLowerCase() === hex.toLowerCase());
  const max3 = r.threeColor.every(m => m.colors.length === 3) && r.twoColor.every(m => m.colors.length === 1) && r.twoColor.length > 0;
  const ok = noDup && noSelf && max3;
  if (!ok) allOk = false;
  console.log(`\n${nome.toUpperCase()} (${hex}) — base: ${r.baseName}`);
  console.log('  2 colori:', r.twoColor.map(m => `[${m.category}] ${m.colors.map(c=>c.name).join(',')}`).join('  |  ') || '(nessuno)');
  console.log('  3 colori:', r.threeColor.map(m => `[${m.category}] ${m.colors.map(c=>c.name).join(',')}`).join('  |  ') || '(nessuno)');
  if (!ok) console.log('  PROBLEMI:', { noDup, noSelf, max3 });
}
console.log('\nTUTTI OK:', allOk);
