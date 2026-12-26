// What keeps 30 levels from feeling the same. Windows of neighbouring levels, every one of them.
const ALIAS = { shell: '?pieces', locket: '?pieces', bones: '?pieces', vines: '?vines', germ: '?germ', mix: '?mix' };
export function repeat(table, bad, step, quiet) {
  const known = new Set(), rows = table.map(({ L, i, all, total, main }) => {
    const kinds = new Set(all.flatMap((a) => [ALIAS[a.type] ?? a.type, ...(a.puzzle ? [ALIAS[a.puzzle.kind]] : [])])), fresh = [...kinds].filter((k) => !known.has(k));
    fresh.forEach((k) => known.add(k));
    return { i, pet: L.pet, main: ALIAS[main] ?? (main[0] === '?' ? ALIAS[main.slice(1)] : main), kinds, fresh, total, bath: kinds.has('bath'), puzzle: [...kinds].some((k) => k[0] === '?'), quick: L.visits.every((v) => v.tray.length < 2) };
  });
  const window = (n, from, ok, text) => { for (let k = from - 1; k + n <= rows.length; k++) if (!ok(rows.slice(k, k + n))) bad(k + n - 1, `${text}: levels ${k + 1} to ${k + n}`); };
  window(4, 1, (w) => new Set(w.map((r) => r.pet)).size === 4, 'the same pet twice in four levels');
  window(3, 1, (w) => new Set(w.map((r) => r.main)).size === 3, 'the same main job twice in three levels');
  if (step === 6) window(2, 7, (w) => w.some((r) => r.fresh.length), 'nothing new in two levels');
  if (step === 6) window(3, 7, (w) => w.some((r) => r.puzzle), 'no puzzle in three levels');
  if (step === 6) {
    // The last lines of the quest list are what one remembers of a level.
    const end = (r, n) => table[r.i].L.quests.slice(-n).map((q) => q.icon).join(', ');
    window(2, 1, (w) => end(w[0], 1) !== end(w[1], 1), 'two levels in a row end with the same job');
    rows.forEach((r) => rows.slice(0, r.i).filter((q) => end(q, 2) === end(r, 2)).forEach((q) => bad(r.i, `ends like level ${q.i + 1}: ${end(r, 2)}`)));
  }
  window(2, 1, (w) => !w.every((r) => r.total >= 62), 'two long levels in a row');
  window(2, 1, (w) => !w.every((r) => r.kinds.has('shed') || r.kinds.has('dull_shell')), 'the two slowest jobs in a row');
  window(3, 1, (w) => w.some((r) => r.total <= 51), 'no short level in three');
  if (rows.filter((r) => r.bath).length > 8) bad(-1, 'more than eight baths');
  for (let c = 0; c < 5; c++) if (new Set(rows.slice(c * 6, c * 6 + 6).map((r) => r.pet)).size < 6) bad(-1, `chapter ${c + 1}: a pet twice`);
  rows.filter((r) => r.quick).forEach((r) => bad(r.i, 'one tool only'));
  const news = rows.slice(6).filter((r) => r.fresh.length), pairs = []; for (let k = 6; k < 29; k++) if (!rows[k].fresh.length && !rows[k + 1].fresh.length) pairs.push(`${k + 1}-${k + 2}`);
  let near = 99; const last = {}; rows.forEach((r) => { if (r.pet in last) near = Math.min(near, r.i - last[r.pet]); last[r.pet] = r.i; });
  if (!quiet) console.log(`step ${step}: baths ${rows.filter((r) => r.bath).map((r) => r.i + 1)} | puzzles ${rows.filter((r) => r.puzzle).map((r) => r.i + 1) || '-'} | something new in ${news.length} of 24 | pairs without ${pairs.join(' ') || '-'} | same pet again after ${near} | pets ${new Set(rows.map((r) => r.pet)).size} | seconds ${Math.min(...rows.map((r) => r.total)).toFixed(0)}-${Math.max(...rows.map((r) => r.total)).toFixed(0)}, sum ${rows.reduce((n, r) => n + r.total, 0).toFixed(0)}`);
  return rows;
}
