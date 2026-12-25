// Checks the levels: data and texts always, placement on the real pet models when their GLB files exist.
//
//   node tests/check_levels.mjs [--levels docs/LEVELS.md] [--pets src/assets/pets] [--level 7] [--suggest] [--write] [--data-only]
//
// --levels   a Markdown file with ```ts blocks, or src/data/levels.ts
// --pets     folder with <petId>.glb; a pet without a file is reported as waiting, not as an error
// --suggest  prints a nearby `dir` for every spot that fails; --write also puts it into the --levels file
//
// Placement follows Pet.place() (src/pet/pet.ts); the camera follows Stage.update() and relayout() (src/core/stage.ts, src/game.ts).
// Exit code 1 when anything is wrong.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { questOrder, trayOrder } from './tray_order.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const flag = (name) => argv.includes(name);
const at = (p) => path.resolve(ROOT, p);
const levelsFile = at(opt('--levels', 'docs/LEVELS.md'));
const petsDir = at(opt('--pets', 'src/assets/pets'));
const only = Number(opt('--level', 0));

// ---- rules -------------------------------------------------------------------------------------------------------

export const NEEDS = {
  bath: ['sponge', 'shower', 'dryer'], mud: ['scrubber'], grime: ['scrubber'], goo: ['shower', 'tweezers'], tangle: ['brush'], leaf: ['tweezers'], thorn: ['tweezers'], burr: ['tweezers'], flea: ['tweezers'], scratch: ['bandage'],
  cut: ['cotton', 'ointment', 'bandage'], sting: ['tweezers', 'icepack'], bump: ['icepack'], rash: ['ointment'], fracture: ['xray', 'wrap'],
  fever: ['thermometer', 'syrup'], tummy: ['stethoscope', 'syrup'], red_eye: ['eyedrops'], splinter: ['magnifier', 'tweezers'], vines: ['tweezers'], fleece: ['clipper'], shell: ['glove'], locket: ['glove'],
};
/** The tools of one ailment, with those of its puzzle; a splinter that is `found` needs no looking for. */
/** Puzzles that are one more step ask for one more tool. */
const EXTRA = { germ: ['magnifier'], bones: ['glove'] };
const needsOf = (a) => (a.found ? ['tweezers'] : [...NEEDS[a.type], ...(EXTRA[a.puzzle?.kind] ?? [])]);
const SPA_ONLY = ['bath', 'mud', 'grime', 'goo', 'tangle', 'fleece'];
/** Heavier dirt: only in a visit with a bath, one or two of them. */
const HEAVY = ['mud', 'grime', 'goo'];
const CLINIC_ONLY = ['cut', 'sting', 'bump', 'rash', 'fracture', 'fever', 'tummy', 'red_eye', 'splinter', 'shell', 'locket'];
/** The main colour of the things that lie on the coat, as in PLAIN of src/pet/dye.ts; `tint` replaces it. */
const MAIN = { leaf: '#5FC23A', mud: '#6B4930', grime: '#635546', goo: '#FF5FA6' };
const FOAM = '#F2EFF6';
/** Least difference (CIE76) from the fur around the spot, and from the foam in a visit with a bath. 2 is the same colour to the eye, black and white are 100 apart. */
const STANDS_OUT = 30;
/** Seconds of work for one ailment, all its steps (LEVELS.md section 5). The bath was timed in the game at 400 px/s. */
const WORK = {
  bath: 19.3, mud: 0.9, grime: 1.6, goo: 2.4, tangle: 2.4, leaf: 0.5, thorn: 0.7, burr: 1, flea: 4, scratch: 0.5, cut: 3, sting: 3.2, bump: 2.6, rash: 2, fracture: 4.4, fever: 3.4, tummy: 3.7,
  red_eye: 3, splinter: 3.1, vines: 0, fleece: 8, shell: 0, locket: 0,
};
/** Seconds for a splinter that already sticks out of the skin. */
const FOUND_WORK = 0.6;
/** Seconds to look and think, by grade of the puzzle (M10_DESIGN.md section 2). */
const THINK = { vines: [12, 17, 22], germ: [10, 15, 20], shell: [12, 17, 22], bones: [12, 17, 22], locket: [12, 17, 22], mix: [12, 16, 22] };
/** What each puzzle may be part of: `vines`, `shell` and `locket` are the whole job; `germ` is one more step before the medicine, `bones` one before the cast, `mix` one before the cream. */
const PUZZLES = { vines: ['vines'], shell: ['shell'], locket: ['locket'], germ: ['fever', 'tummy'], bones: ['fracture'], mix: ['rash'] };
/** The grades that are made. */
const GRADES = { vines: [1, 2, 3], germ: [1, 2], shell: [1], bones: [2], locket: [3], mix: [1] };
const LIMIT = { call: 90, hello: 45, say: 45, ending: 70, quest: 24 };
/** Things that lie on the coat as a prop or a patch; the others only colour or animate the pet. */
const ON_SKIN = (t) => !['bath', 'fever', 'tummy', 'red_eye', 'vines', 'fleece', 'shell', 'locket'].includes(t);
/** A tool name in a quest gives the answer away. */
const TOOL_WORDS = /\b(tweezers?|sponge|shower|dryer|bandage|plaster|brush|comb|cotton|cream|ointment|ice|x-?ray|cast|thermometer|syrup|medicine|stethoscope|clippers?|gloves?|drops?|scrub\w*|magnif\w*)\b/i;

// ---- colour ------------------------------------------------------------------------------------------------------

const lin = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
/** Linear RGB to CIELAB. */
function lab([r, g, b]) {
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const differ = (a, b) => { const q = lab(b); return Math.hypot(...lab(a).map((v, i) => v - q[i])); };
/** Fur with mask red and green, as the fur shader mixes it. */
const furColour = (coat, [r, g]) => {
  const b = lin(coat.base), s = lin(coat.second), a = lin(coat.accent);
  return b.map((v, i) => { const m = v + (s[i] - v) * r; return m + (a[i] - m) * g; });
};

// ---- load --------------------------------------------------------------------------------------------------------

async function loadLevels(file) {
  let src = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.md')) src = [...src.matchAll(/```ts\r?\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
  const coatsFile = path.join(path.dirname(file), 'coats.ts');
  if (!/const COATS/.test(src) && fs.existsSync(coatsFile)) src += '\n' + fs.readFileSync(coatsFile, 'utf8');
  src = src.replace(/^import type .*$/gm, '');
  const js = ts.transpileModule(src, { compilerOptions: { target: 'es2022', module: 'esnext' } }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
}

const { LEVELS, COATS, FLEA_HOPS, CHAPTERS } = await loadLevels(levelsFile);
const problems = [];
const bad = (i, text) => problems.push({ i, text });

// ---- data and texts ----------------------------------------------------------------------------------------------

export const flat = (L) => L.visits.flatMap((v, visit) => v.ailments.map((a) => ({ ...a, visit })));
const seenTools = new Set();
const names = new Set(), looks = new Set();
const table = [];
let run = [];
LEVELS.forEach((L, i) => {
  const all = flat(L), prev = LEVELS[i - 1];
  if (names.has(L.name)) bad(i, `name ${L.name} used twice`);
  names.add(L.name);
  if (looks.has(L.pet + L.coat)) bad(i, `${L.pet}/${L.coat} used twice`);
  looks.add(L.pet + L.coat);
  if (!COATS?.[L.pet]?.[L.coat]) bad(i, `no coat ${L.pet}.${L.coat}`);
  if (prev?.pet === L.pet) bad(i, 'same pet as the level before');
  if (L.visits.length < 1 || L.visits.length > 2 || (L.visits.length === 2 && i < 6)) bad(i, 'visits');

  const s = L.story;
  if (s.chapter !== Math.floor(i / 6)) bad(i, `chapter ${s.chapter}`);
  for (const [k, v, max] of [['call', s.call, LIMIT.call], ['hello', s.hello, LIMIT.hello], ['ending', s.ending, LIMIT.ending], ['twist', s.twist?.say ?? '', LIMIT.say]]) {
    if (v.length > max) bad(i, `${k} has ${v.length} characters, limit ${max}`);
  }

  // Trays and quests read in the order the work is done.
  if (questOrder(L).some((q, n) => q !== L.quests[n])) bad(i, `quest order, should be ${questOrder(L).map((q) => q.icon).join(', ')}`);
  const sets = [];
  L.visits.forEach((v, n) => {
    const need = new Set(v.ailments.flatMap(needsOf));
    for (const t of need) if (!v.tray.includes(t)) bad(i, `visit ${n}: ${t} missing from the tray`);
    if (v.tray.length > 6) bad(i, `visit ${n}: ${v.tray.length} tools`);
    if (v.tray.join() !== trayOrder(L, n).join()) bad(i, `visit ${n}: tray order, should be ${trayOrder(L, n).join(', ')}`);
    const extra = v.tray.filter((t) => !need.has(t));
    if (extra.length > 1 || (extra.length && i < 14)) bad(i, `visit ${n}: extra tools ${extra}`);
    for (const a of v.ailments) if (!a.found && (v.station === 'spa' ? CLINIC_ONLY : SPA_ONLY).includes(a.type)) bad(i, `${a.type} in the ${v.station}`);
    const washed = v.ailments.filter((a) => a.type === 'bath').length, heavy = v.ailments.filter((a) => HEAVY.includes(a.type));
    if (washed > 1 || (washed && v.ailments[0].type !== 'bath')) bad(i, `visit ${n}: one bath at most, as the first ailment`);
    if (washed ? heavy.length < 1 || heavy.length > 2 : heavy.length) bad(i, `visit ${n}: ${heavy.length} spots of heavier dirt ${washed ? 'with' : 'without'} a bath`);
    if (v.tray.includes('scrubber') && !washed) bad(i, `visit ${n}: scrubber without a bath`);
    if ([...v.ailments].some((a) => a.appears !== undefined && (a.type === 'bath' || HEAVY.includes(a.type)))) bad(i, `visit ${n}: the bath and its dirt are never hidden`);
    sets.push({ need, extra });
    run = run.length && run[0] === v.station ? [...run, v.station] : [v.station];
    if (run.length > 2) bad(i, `${run.length} visits in a row in the ${v.station}`);
  });
  const tools = (x) => [...new Set(x.visits.flatMap((v) => v.tray))].sort().join();
  if (prev && tools(prev) === tools(L)) bad(i, 'same tools as the level before');

  // Appears, twist.
  const wool = all.findIndex((a) => a.type === 'fleece');
  if (all.filter((a) => a.type === 'fleece').length > 1) bad(i, 'one fleece at most');
  const hidden = all.map((a, id) => ({ a, id })).filter((o) => o.a.appears !== undefined);
  all.forEach((a, id) => {
    if (a.under !== undefined) bad(i, `id ${id}: \`under\` is gone, a bath covers scratches and tangles by itself`);
    if (a.appears !== undefined && (a.appears >= id || all[a.appears]?.appears !== undefined)) bad(i, `id ${id}: appears ${a.appears}`);
    if (a.tint !== undefined) {
      if (!/^#[0-9a-f]{6}$/i.test(a.tint)) { bad(i, `id ${id}: tint ${a.tint}, wanted '#rrggbb'`); return; }
      if (!MAIN[a.type]) bad(i, `id ${id}: tint on ${a.type}, only ${Object.keys(MAIN).join(', ')} have one`);
    }
    if (MAIN[a.type]) {
      const own = lin(a.tint ?? MAIN[a.type]), fur = differ(own, lin(COATS[L.pet][L.coat].base)), foam = differ(own, lin(FOAM));
      if (fur < STANDS_OUT) bad(i, `id ${id}: ${a.type} ${a.tint ?? MAIN[a.type]} is lost on the ${L.coat} coat (${fur.toFixed(0)}, wanted ${STANDS_OUT})`);
      if (L.visits[a.visit].ailments[0].type === 'bath' && foam < STANDS_OUT) bad(i, `id ${id}: ${a.type} ${a.tint ?? MAIN[a.type]} is lost in the foam (${foam.toFixed(0)}, wanted ${STANDS_OUT})`);
    }
    if (a.type === 'fracture' && !/^arm_/.test(a.part)) bad(i, `id ${id}: fracture on ${a.part}`);
    if (a.puzzle ? !PUZZLES[a.puzzle.kind]?.includes(a.type) || !GRADES[a.puzzle.kind].includes(a.puzzle.hard) : a.type in PUZZLES) bad(i, `id ${id}: puzzle ${JSON.stringify(a.puzzle)} on ${a.type}`);
    if (a.type === 'shell' && L.pet !== 'turtle') bad(i, `id ${id}: ${L.pet} has no shell`);
    if (a.type === 'fleece' && L.pet !== 'lamb') bad(i, `id ${id}: ${L.pet} has no wool to shear`);
    if (a.found && (a.type !== 'splinter' || all[a.appears]?.type !== 'fleece')) bad(i, `id ${id}: only a splinter that comes to light under the wool can be found already`);
    if (wool >= 0 && id !== wool && a.appears !== wool && a.visit <= all[wool].visit && !(a.type === 'leaf' && /^ear_/.test(a.part))) bad(i, `id ${id}: ${a.type} on ${a.part} is in the way of the shearing, only leaves on the ears may be there`);
    if (a.type === 'fever' && a.part !== 'head') bad(i, `id ${id}: fever on ${a.part}`);
    if (a.type === 'tummy' && a.part !== 'body') bad(i, `id ${id}: tummy on ${a.part}`);
    if ((a.type === 'red_eye') !== /^eye_/.test(a.part)) bad(i, `id ${id}: ${a.type} on ${a.part}`);
    if (!(a.dir[2] / Math.hypot(...a.dir) > 0.2)) bad(i, `id ${id}: dir does not face the camera`);
  });
  if (new Set(hidden.map((o) => o.a.appears)).size > 1) bad(i, 'all hidden ailments of a level must wait for the same one');
  if (!!s.twist !== hidden.length > 0) bad(i, 'twist and appears must come together');
  if (s.twist && s.twist.at !== hidden[0]?.id) bad(i, `twist.at must be the first hidden ailment (${hidden[0]?.id})`);

  // Quests: every ailment in exactly one line, no line mixes hidden and visible ones.
  const lines = new Map();
  L.quests.forEach((q, n) => {
    if (q.text.length > LIMIT.quest) bad(i, `quest "${q.text}" has ${q.text.length} characters, limit ${LIMIT.quest}`);
    if (TOOL_WORDS.test(q.text)) bad(i, `quest "${q.text}" names a tool`);
    if (!NEEDS[q.icon]) bad(i, `quest icon ${q.icon}`);
    if (!q.ids.some((id) => all[id]?.type === q.icon)) bad(i, `quest "${q.text}": icon ${q.icon} is not one of its ailments`);
    if (new Set(q.ids.map((id) => all[id]?.appears !== undefined)).size > 1) bad(i, `quest "${q.text}" mixes hidden and visible ailments`);
    if (new Set(q.ids.map((id) => all[id]?.visit)).size > 1) bad(i, `quest "${q.text}" spans two visits`);
    for (const id of q.ids) lines.set(id, (lines.get(id) ?? 0) + 1);
  });
  if (L.quests.length < 2 || L.quests.length > 4) bad(i, `${L.quests.length} quests`);
  all.forEach((a, id) => { if (lines.get(id) !== 1) bad(i, `id ${id} is in ${lines.get(id) ?? 0} quests`); });

  // Time and drain (LEVELS.md section 5).
  const jobs = all.reduce((n, a) => n + needsOf(a).length, 0);
  let work = 0, learn = 0, think = 0;
  for (const a of all) { work += (a.found ? FOUND_WORK : WORK[a.type]) + 1.2 * needsOf(a).length; if (a.puzzle) think += THINK[a.puzzle.kind][a.puzzle.hard - 1]; }
  for (const v of sets) {
    work += 2.2 * v.need.size;
    for (const t of v.need) if (!seenTools.has(t)) { seenTools.add(t); learn += 3; }
  }
  const care = 1.25 * work + learn + think, total = care + 4 + (L.visits.length - 1) * 2.2;
  if (total < 40 || total > 100) bad(i, `takes ${total.toFixed(0)} s, wanted 40 to 100`);
  table.push({ L, i, all, jobs, care, total, extra: sets.flatMap((v) => v.extra), needs: sets.map((v) => [...v.need]) });
});
if (LEVELS.length !== 30) bad(-1, `${LEVELS.length} levels`);
if (CHAPTERS?.length !== 5) bad(-1, 'CHAPTERS');
export { table };

// ---- placement ---------------------------------------------------------------------------------------------------

const waiting = new Map();
const spots = [];
if (!flag('--data-only')) await checkPlacement();

async function checkPlacement() {
  globalThis.self ??= globalThis; // GLTFLoader asks for it
  const T = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { Vector3, Raycaster, PerspectiveCamera, Box3, Matrix4, DoubleSide } = T;
  const DEG = Math.PI / 180;
  const FUR = ['body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'head', 'ear_L', 'ear_R'];
  const FACE = ['nose', 'eye_L', 'eye_R', 'mouth_smile', 'mouth_sad'];
  const VIEWS = [{ w: 360, h: 640, gap: 44 }, { w: 390, h: 844, gap: 44 }, { w: 960, h: 540, gap: 26 }, { w: 844, h: 390, gap: 26 }];
  /** How far a prop's middle stands off the skin (src/pet/ailments.ts). */
  const LIFT = 0.04;

  /** `shorn`: the body under the wool, as Pet has it in a level with a `fleece` (src/pet/shorn.ts); spots are still shot at the wool. */
  async function loadPet(id, shorn = false) {
    const buf = fs.readFileSync(path.join(petsDir, `${id}.glb`));
    const { scene } = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
    scene.updateMatrixWorld(true);
    const node = (n) => scene.getObjectByName(n);
    const partOf = (o) => { for (let p = o; p; p = p.parent) if (FUR.includes(p.name) || FACE.includes(p.name)) return p.name; return ''; };
    const skin = {}, verts = {}, wool = shorn ? {} : null, hull = {};
    let top = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !/^fur/i.test(o.material.name)) return;
      o.material.side = DoubleSide;
      const part = partOf(o), pos = o.geometry.attributes.position, col = o.geometry.attributes.color, v = new Vector3();
      (skin[part] ??= []).push(o);
      const off = shorn && o.geometry.attributes._shorn;
      if (shorn) {
        const long = new T.Mesh(o.geometry.clone(), o.material);
        long.matrixAutoUpdate = false;
        long.matrix.copy(o.matrixWorld);
        long.matrixWorld.copy(o.matrixWorld);
        long.userData.short = o;
        (wool[part] ??= []).push(long);
      }
      for (let i = 0; i < pos.count; i++) {
        (hull[part] ??= []).push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
        if (off) pos.setXYZ(i, pos.getX(i) + off.getX(i), pos.getY(i) + off.getY(i), pos.getZ(i) + off.getZ(i));
      }
      if (off) { o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox(); }
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        top = Math.max(top, v.y);
        (verts[part] ??= []).push({ p: v.clone(), mask: col ? [col.getX(i), col.getY(i), col.getZ(i), col.itemSize > 3 ? col.getW(i) : 1] : [0, 0, 1, 1] });
      }
    });
    const inv = {}, boxes = {}, faces = {};
    for (const f of FUR) {
      if (!verts[f] && /^ear_/.test(f)) continue; // a turtle has none
      if (!node(f) || !verts[f]) throw new Error(`${id}.glb has no fur part ${f}`);
      inv[f] = node(f).matrixWorld.clone().invert();
      boxes[f] = new Box3().setFromPoints(hull[f]);
    }
    for (const f of FACE) if (node(f)) faces[f] = new Box3().setFromObject(node(f));
    return { id, scene, node, skin, wool, verts, inv, boxes, faces, top, meshes: Object.values(skin).flat() };
  }

  /** The game's Pet.place(), in the rest pose. */
  function place(p, part, dir) {
    if (/^eye_/.test(part)) return { point: p.faces[part].getCenter(new Vector3()).setZ(p.faces[part].max.z), normal: new Vector3(0, 0, 1), mask: [0, 0, 1, 1], on: 'head' };
    if (/^ear_/.test(part) && !p.boxes[part]) { // TEMPLE in src/pet/pet.ts
      dir = [part === 'ear_L' ? 0.62 : -0.62, 0.62, 0.48];
      part = 'head';
    }
    const c = p.boxes[part].getCenter(new Vector3()), d = new Vector3(...dir).normalize();
    const hit = new Raycaster(c.clone().addScaledVector(d, 2), d.clone().negate()).intersectObjects((p.wool ?? p.skin)[part], false)[0];
    if (!hit) return null;
    if (p.wool) {
      const { a, b, c: e } = hit.face, long = hit.object, short = long.userData.short.geometry.attributes, at3 = (n, k) => new Vector3().fromBufferAttribute(n, k);
      const w = T.Triangle.getBarycoord(long.worldToLocal(hit.point.clone()), at3(long.geometry.attributes.position, a), at3(long.geometry.attributes.position, b), at3(long.geometry.attributes.position, e), new Vector3());
      const mix = (n) => at3(n, a).multiplyScalar(w.x).addScaledVector(at3(n, b), w.y).addScaledVector(at3(n, e), w.z);
      hit.point.copy(mix(short.position)).applyMatrix4(long.matrixWorld);
      hit.face.normal.copy(mix(short.normal)).normalize();
    }
    let mask = null, best = Infinity;
    for (const v of p.verts[part]) {
      const q = v.p.distanceToSquared(hit.point);
      if (q < best) { best = q; mask = v.mask; }
    }
    return { point: hit.point.clone(), normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld), mask, on: part };
  }

  /** The sad pose a level opens with: head down, ears low. */
  function pose(p, on) {
    p.node('head').rotation.x += (on ? 1 : -1) * 10 * DEG;
    p.scene.updateMatrixWorld(true);
  }
  const toWorld = (p, r) => {
    const m = p.node(r.on).matrixWorld.clone().multiply(p.inv[r.on]);
    return { point: r.point.clone().applyMatrix4(m), normal: r.normal.clone().transformDirection(m) };
  };

  function camera(p, { w, h }, n) {
    const u = Math.min(1.5, Math.min(w, h) / 360), land = w > h;
    let ins, cell;
    if (!land) {
      cell = Math.max(44, Math.min(64 * u, (w - 32 * u - 6 * u * (n - 1)) / n));
      ins = { top: 90 * u, right: 0, bottom: cell + 42 * u, left: 0 };
    } else {
      const room = h - 20 * u, one = Math.min(64 * u, (room - 18 * u - 6 * u * (n - 1)) / n), cols = one >= 52 ? 1 : 2;
      cell = Math.max(44, cols === 1 ? one : Math.min(64 * u, (room - 18 * u) / Math.ceil(n / 2) - 6 * u));
      const side = (cell + 6 * u) * cols + 26 * u;
      ins = { top: 56 * u, right: side, bottom: 6 * u, left: side };
    }
    const lo = -0.12, hi = p.top + 0.06, look = new Vector3(0, (lo + hi) / 2, 0), from = new Vector3(0, 1.22, 4.6);
    const ppu = Math.min(Math.max(80, w - ins.left - ins.right) / 1.34, Math.max(80, h - ins.top - ins.bottom) / (hi - lo));
    const cam = new PerspectiveCamera(Math.max(8, Math.min(75, (2 * Math.atan(h / ppu / 2 / from.distanceTo(look))) / DEG)), w / h, 0.4, 60);
    cam.position.copy(from);
    cam.lookAt(look);
    cam.setViewOffset(w, h, (ins.right - ins.left) / 2, (ins.bottom - ins.top) / 2, w, h);
    cam.updateMatrixWorld();
    const px = (v) => { const q = v.clone().project(cam); return [(q.x * 0.5 + 0.5) * w, (0.5 - q.y * 0.5) * h]; };
    return { cam, px, ppu, k: Math.min(w, h) / 360 };
  }

  const ray = new Raycaster();
  function hider(p, cam, v) {
    const eye = cam.position, len = v.distanceTo(eye);
    ray.set(eye, v.clone().sub(eye).normalize());
    const hit = ray.intersectObjects(p.meshes, false)[0];
    if (!hit || hit.distance > len - 0.06) return '';
    let o = hit.object;
    while (o && !FUR.includes(o.name)) o = o.parent;
    return o?.name ?? '?';
  }

  /** How far a colour is from the fur around a spot: half of that fur is further away than this. */
  function against(p, coat, r, hex) {
    const own = lin(hex), all = [];
    for (const part of FUR) for (const v of p.verts[part]) if (v.p.distanceToSquared(r.point) < 0.04) all.push(differ(own, furColour(coat, v.mask)));
    return all.sort((a, b) => a - b)[all.length >> 1] ?? Infinity;
  }

  const pets = {}, bare = {};
  /** Everything wrong with one spot on its own. */
  function solo(p, L, a, r, cams) {
    const out = [], w = toWorld(p, r), v = w.point.clone().addScaledVector(w.normal, LIFT);
    const [sx, sy] = cams[0].px(v);
    if (a.type !== 'red_eye') {
      const by = hider(p, cams[0].cam, v) || hider(p, cams[2].cam, v);
      if (by) out.push(`hidden by ${by}`);
      const facing = cams[0].cam.position.clone().sub(w.point).normalize().dot(w.normal);
      if (facing < 0.25) out.push(`seen edge-on (${facing.toFixed(2)})`);
      const m = p.node('head').matrixWorld.clone().multiply(p.inv.head);
      const grow = HEAVY.includes(a.type) ? 16 : ['fever', 'tummy'].includes(a.type) ? -4 : 8;
      for (const [f, b] of Object.entries(p.faces)) {
        const q = [b.min, b.max].flatMap((c) => [b.min, b.max].map((e) => cams[0].px(new Vector3(c.x, e.y, b.max.z).applyMatrix4(m))));
        const xs = q.map((c) => c[0]), ys = q.map((c) => c[1]);
        if (sx > Math.min(...xs) - grow && sx < Math.max(...xs) + grow && sy > Math.min(...ys) - grow && sy < Math.max(...ys) + grow) { out.push(`on the face (${f})`); break; }
      }
    }
    if ((HEAVY.includes(a.type) || a.type === 'tangle') && r.mask[3] < 0.2) out.push('bald skin');
    if (MAIN[a.type]) {
      const d = against(p, COATS[L.pet][L.coat], r, a.tint ?? MAIN[a.type]);
      if (d < STANDS_OUT) out.push(`${a.type} ${a.tint ?? MAIN[a.type]} is lost on the fur around it (${d.toFixed(0)}, wanted ${STANDS_OUT})`);
    }
    if (a.type === 'fracture') {
      const o = new Vector3().setFromMatrixPosition(p.node(r.on).matrixWorld), lowest = p.verts[r.on].reduce((q, x) => (x.p.distanceToSquared(o) > q.distanceToSquared(o) ? x.p : q), o.clone());
      let seen = 0, from = null, to = null;
      for (let s = 0.15; s <= 0.901; s += 0.05) {
        const q = o.clone().lerp(lowest, s);
        ray.set(cams[0].cam.position, q.clone().sub(cams[0].cam.position).normalize());
        let h = ray.intersectObjects(p.meshes, false)[0]?.object;
        while (h && !FUR.includes(h.name)) h = h.parent;
        if (h?.name === r.on) { seen++; to = cams[0].px(q); from ??= to; }
      }
      const length = from && to ? Math.hypot(from[0] - to[0], from[1] - to[1]) : 0;
      if (seen / 16 < 0.65 || length < 50) out.push(`only ${Math.round((seen / 16) * 100)}% of the limb shows, ${Math.round(length)} px`);
    }
    return { out, v, px: cams.map((c) => c.px(v)) };
  }

  /** Two spots the player has to tell apart at the same time. Hidden ones may lie where their trigger was. */
  const apart = (a, ia, b, ib) => a.type !== 'flea' && b.type !== 'flea' && a.appears !== ib && b.appears !== ia
    && !(a.visit !== b.visit && !(ON_SKIN(a.type) && ON_SKIN(b.type)))
    // Heavier dirt is gone before the bath is done, so what the bath uncovers may lie right there.
    && !(HEAVY.includes(a.type) && b.appears !== undefined && a.visit <= b.visit) && !(HEAVY.includes(b.type) && a.appears !== undefined && b.visit <= a.visit);
  const tooClose = (A, B, cams) => {
    for (let n = 0; n < VIEWS.length; n++) {
      const d = Math.hypot(A[n][0] - B[n][0], A[n][1] - B[n][1]) / cams[n].k;
      if (d < VIEWS[n].gap) return `${Math.round(d)} px at ${VIEWS[n].w}x${VIEWS[n].h}`;
    }
    return '';
  };

  /** These have no spot of their own. */
  const NOWHERE = ['bath', 'vines', 'fleece', 'shell', 'locket'];
  const fixes = new Map();
  for (const { L, i, all } of table) {
    if (only && only !== i + 1) continue;
    if (!fs.existsSync(path.join(petsDir, `${L.pet}.glb`))) { waiting.set(L.pet, [...(waiting.get(L.pet) ?? []), i + 1]); continue; }
    const shorn = all.some((a) => a.type === 'fleece'), p = shorn ? (bare[L.pet] ??= await loadPet(L.pet, true)) : (pets[L.pet] ??= await loadPet(L.pet));
    const cams = VIEWS.map((v) => camera(p, v, Math.max(...L.visits.map((x) => x.tray.length))));
    const rest = all.map((a) => (NOWHERE.includes(a.type) ? null : place(p, a.part, a.dir)));
    pose(p, true);
    const got = all.map((a, id) => (rest[id] ? solo(p, L, a, rest[id], cams) : null));
    const wrong = (id) => {
      if (NOWHERE.includes(all[id].type)) return [];
      if (!got[id]) return ['the ray misses the skin'];
      const out = [...got[id].out];
      for (let j = 0; j < id; j++) if (got[j] && apart(all[id], id, all[j], j)) { const t = tooClose(got[id].px, got[j].px, cams); if (t) out.push(`too close to id ${j}: ${t}`); }
      return out;
    };
    let clean = true;
    all.forEach((a, id) => {
      const w = wrong(id);
      if (!w.length) return;
      clean = false;
      let tip = '';
      if (flag('--suggest') || flag('--write')) {
        // Nearest direction on the same part that passes everything, against all spots placed so far.
        const want = new Vector3(...a.dir).normalize(), tries = [];
        for (let e = -80; e <= 80; e += 8) for (let y = -72; y <= 72; y += 8) {
          const d = new Vector3(Math.cos(e * DEG) * Math.sin(y * DEG), Math.sin(e * DEG), Math.cos(e * DEG) * Math.cos(y * DEG));
          if (d.z > 0.21) tries.push(d);
        }
        tries.sort((q, r) => r.dot(want) - q.dot(want));
        for (const d of tries) {
          const dir = d.toArray().map((x) => +x.toFixed(2));
          pose(p, false);
          const r = place(p, a.part, dir);
          pose(p, true);
          if (!r) continue;
          const before = got[id];
          got[id] = solo(p, L, a, r, cams);
          if (!wrong(id).length) { tip = `  ->  dir: [${dir.join(', ')}]`; fixes.set(`${i}/${id}`, dir); break; }
          got[id] = before;
        }
        tip ||= '  ->  no place on this part, move it to another one';
      }
      bad(i, `id ${id} ${a.type} on ${a.part}: ${w.join('; ')}${tip}`);
    });
    pose(p, false);
    spots.push({ i, clean, px: got.map((g) => g?.px[0].map(Math.round) ?? null) });
  }

  // Fleas land where the player can see and touch them, on every pet.
  for (const [id, p] of Object.entries(pets)) {
    const cams = VIEWS.map((v) => camera(p, v, 6));
    FLEA_HOPS.forEach((h, n) => {
      const r = place(p, h.part, h.dir);
      if (!r) return bad(-1, `FLEA_HOPS[${n}] misses ${id}`);
      pose(p, true);
      const w = solo(p, { pet: id, coat: Object.keys(COATS[id])[0] }, { type: 'flea' }, r, cams);
      pose(p, false);
      if (w.out.length) bad(-1, `FLEA_HOPS[${n}] on ${id}: ${w.out.join('; ')}`);
    });
  }

  if (flag('--write') && fixes.size) {
    let src = fs.readFileSync(levelsFile, 'utf8'), n = -1;
    const order = table.flatMap(({ i, all }) => all.map((_, id) => `${i}/${id}`));
    src = src.replace(/(\{ type: '\w+', part: '\w+', dir: )\[[^\]]+\]/g, (m, head) => { const f = fixes.get(order[++n]); return f ? `${head}[${f.join(', ')}]` : m; });
    if (n + 1 !== order.length) throw new Error(`found ${n + 1} ailments in the text, expected ${order.length}; nothing written`);
    fs.writeFileSync(levelsFile, src);
    console.log(`${fixes.size} directions written to ${path.relative(ROOT, levelsFile)}. Run again to check.`);
  }
}

// ---- report ------------------------------------------------------------------------------------------------------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const { L, i, all, jobs, care, total, extra } of table) {
    if (only && only !== i + 1) continue;
    const s = spots.find((x) => x.i === i);
    console.log(`${String(i + 1).padStart(2)} ${L.pet.padEnd(6)} ${L.name.padEnd(9)} ${L.visits.map((v) => v.station).join('>').padEnd(10)} ${String(all.length).padStart(2)} ailments ${String(jobs).padStart(2)} jobs ${total.toFixed(0).padStart(3)} s  drain ${String(L.drain).padEnd(6)} ${s ? (s.clean ? 'placed' : 'PLACEMENT') : 'no model'}${extra.length ? `  extra ${extra}` : ''}`);
    void care;
  }
  for (const p of problems) console.log(`${p.i < 0 ? 'all' : `level ${p.i + 1}`}: ${p.text}`);
  for (const [pet, ls] of waiting) console.log(`waiting for ${pet}.glb: levels ${ls.join(', ')}`);
  console.log(problems.length ? `${problems.length} problems` : 'all good');
  process.exitCode = problems.length ? 1 : 0;
}
