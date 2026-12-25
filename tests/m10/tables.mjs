// Works the `drain` of every level and the tables of docs/M10_LEVELS.md out of the data in that file and of the seconds in rules.mjs.
// Usage: node tests/m10/tables.mjs          says what is out of date
//        node tests/m10/tables.mjs --write  writes it into the document
import fs from 'node:fs';
import { EARLIER, FILE, FINAL, flag, states, timed } from './load.mjs';
import { repeat } from './repeat.mjs';

const VN = {
  bath: 'tắm cả người', mud: 'bùn', grime: 'bẩn khô', goo: 'kẹo nhầy', tangle: 'lông rối', leaf: 'lá', thorn: 'gai', burr: 'quả ké', flea: 'bọ', scratch: 'vết xước', cut: 'vết trầy', sting: 'ong đốt', bump: 'cục u', rash: 'nốt ngứa',
  fracture: 'gãy xương', fever: 'sốt', tummy: 'đau bụng', red_eye: 'mắt đỏ', splinter: 'dằm',
  rinse: 'rửa một chỗ', stuck: 'gỡ cái xô', sand_ear: 'tai đầy cát', quill: 'đồ cắm trên gai', shed: 'rụng lông', ice: 'chân kẹt băng', cough: 'ho', dull_shell: 'đánh bóng mai', vines: 'Gỡ dây', fleece: 'cắt len', shell: 'Ghép mai',
  locket: 'Ghép mặt dây', film: 'lớp khô', gash: 'khép vết rách',
};
const PUZZLE = { germ: 'Tìm bệnh', bones: 'Ghép xương', mix: 'Pha thuốc' };
const FIRST = { '?vines': '**Gỡ dây**', '?pieces': '**Ghép mảnh**', '?germ': '**Tìm bệnh**', '?mix': '**Pha thuốc**' };
/** What build 11 already had. */
const OLD = new Set(Object.keys(VN).slice(0, 19));

const at = Object.fromEntries([1, 2, 3, 4, 5, 6].map((s) => [s, timed(s)]));
/** One number for all the steps a level stays the same in: a tool can be new to the player at one of them and known at the next. */
function drainOf(i, from, to) {
  const all = []; for (let s = from; s <= to; s++) all.push(at[s][i].due);
  const lo = Math.min(...all), hi = Math.max(...all);
  return lo === hi ? lo : Math.round(((2 * lo + hi) / 3) * 1e4) / 1e4;
}
const life = FINAL.map((_, i) => states(i).map(([from, to, L]) => ({ from, to, L, drain: drainOf(i, from, to), t: at[to][i] })));

const jobs = (v) => {
  const n = new Map();
  for (const a of v.ailments) {
    const k = VN[a.type] + (a.puzzle?.kind === a.type ? ` ${a.puzzle.hard}` : a.puzzle ? ` + ${PUZZLE[a.puzzle.kind]} ${a.puzzle.hard}` : '');
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n].map(([k, c]) => (c > 1 ? `${c} ${k}` : k)).join(', ');
};
const what = (L) => L.visits.map((v) => `**${v.station === 'spa' ? 'spa' : 'khám'}:** ${jobs(v)}`).join(' → ');
const who = (L) => `${L.name}, \`${L.pet}\` ${L.coat}`;
const rows = repeat(at[6], () => {}, 6, true);
const table = (head, lines) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...lines.map((l) => `| ${l.join(' | ')} |`)].join('\n');
const end = (s, slow, wrong) => (1.1 - s.drain * s.t.care * slow - 0.05 * wrong).toFixed(2);

export const TABLES = {
  overview: table(['#', 'Bé, loài, màu', 'Việc', 'Lần đầu gặp', 'Giây', 'Có từ bước'], life.map((l, i) => {
    const s = l.at(-1);
    return [i + 1, who(s.L), what(s.L), rows[i].fresh.map((k) => FIRST[k] ?? (OLD.has(k) ? VN[k] : `**${VN[k]}**`)).join(', ') || '-', s.t.total.toFixed(0), s.from];
  })),
  interim: table(['#', 'Ở bước', 'Bé, loài, màu', 'Việc', 'Giây', '`drain`'], life.flatMap((l, i) => l.slice(0, -1).map((s) => [i + 1, s.from === s.to ? s.from : `${s.from} tới ${s.to}`, who(s.L), what(s.L), s.t.total.toFixed(0), s.drain]))),
  stars: table(['#', 'Giây chăm sóc', 'Giây câu đố', '`drain`', 'Không sai', 'Không sai, chậm hơn 1.3 lần', 'Sai 2', 'Sai 3'], life.map((l, i) => {
    const s = l.at(-1);
    return [i + 1, s.t.care.toFixed(0), s.t.think || '-', s.drain, end(s, 1, 0), end(s, 1.3, 0), ...(s.drain ? [end(s, 1, 2), end(s, 1, 3)] : ['1.00', '0.95'])].map((x, k) => (k > 3 && x > 1 ? '1.00' : x));
  })),
  repeat: table(['Bước', 'Số loài', 'Level 7-30 có thứ gặp lần đầu', 'Level có câu đố', 'Ngắn nhất - dài nhất'], [1, 2, 3, 4, 5, 6].map((s) => {
    const r = repeat(at[s], () => {}, s, true), sec = r.map((x) => x.total);
    return [s, new Set(r.map((x) => x.pet)).size, `${r.slice(6).filter((x) => x.fresh.length).length}/24`, r.filter((x) => x.puzzle).map((x) => x.i + 1).join(', ') || '-', `${Math.min(...sec).toFixed(0)}-${Math.max(...sec).toFixed(0)} giây`];
  })),
};

if (process.argv[1].endsWith('tables.mjs')) {
  const was = fs.readFileSync(FILE, 'utf8').replace(/\r/g, '');
  let md = was;
  for (const [name, t] of Object.entries(TABLES)) {
    const a = `<!-- tables.mjs: ${name} -->\n`, i = md.indexOf(a), j = md.indexOf('\n<!-- / -->', i);
    if (i < 0 || j < 0) throw new Error(`no place for the table ${name} in ${FILE}`);
    const old = md.slice(i + a.length, j);
    if (old !== t) console.log(`table ${name} is out of date`);
    md = md.slice(0, i + a.length) + t + md.slice(j);
  }
  // The drains, in the order the levels stand in FINAL and in EARLIER.
  const put = (name, list) => {
    const i = md.indexOf(`export const ${name}:`), j = md.indexOf('\n];', i);
    let n = -1;
    const block = md.slice(i, j).replace(/(\bdrain: )([\d.]+)/g, (m, head, x) => { const d = list[++n]; if (d !== Number(x)) console.log(`${name}, entry ${n + 1}: drain ${x}, now ${d}`); return head + d; });
    if (n + 1 !== list.length) throw new Error(`${n + 1} drains in ${name}, expected ${list.length}`);
    md = md.slice(0, i) + block + md.slice(j);
  };
  put('FINAL', life.map((l) => l.at(-1).drain));
  put('EARLIER', EARLIER.map((e) => life[e.level - 1].find((s) => s.L === e.def).drain));
  if (md === was) console.log('up to date');
  else if (flag('--write')) { fs.writeFileSync(FILE, md); console.log('written'); }
  else process.exitCode = 1;
}
