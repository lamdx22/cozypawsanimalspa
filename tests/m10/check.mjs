// Checks the 30 levels of M10, wave 1: data and texts, trays, seconds and stars, what keeps them from feeling the same, and every wound on the real models.
//
//   node tests/m10/check.mjs [--step 1|now] [--level 7] [--suggest] [--data-only] [--levels docs/M10_LEVELS.md] [--pets <folder>]
//
// Without --step all six steps run, one after the other, and then the levels as the game plays them now.
// --levels   docs/M10_LEVELS.md, or src/data/levels.ts
// --suggest  prints a nearby `dir` for every spot that fails; put it into the document by hand
// --scan 3   with --level: every direction from which wound 3 can be seen, with its pixel at 390x844 and how squarely it faces the camera
//
// Placement follows Pet.place() (src/pet/pet.ts); the camera follows Stage.update() and relayout() (src/core/stage.ts, src/game.ts).
// Exit code 1 when anything is wrong.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COATS, CHAPTERS, FLEA_HOPS, argv, flag, levelsAt, model, opt } from './load.mjs';
import { repeat } from './repeat.mjs';
import { SKIN, extraPuzzle, needsOf, questOrder, times, trayOrder } from './rules.mjs';

if (!flag('--step')) {
  let wrong = 0;
  for (const s of [1, 2, 3, 4, 5, 6, 'now']) wrong |= spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--step', String(s), ...argv], { stdio: 'inherit' }).status;
  process.exit(wrong);
}
const STEP = opt('--step') === 'now' ? 'now' : Number(opt('--step')), only = Number(opt('--level', 0));

// ---- rules -------------------------------------------------------------------------------------------------------

const SPA_ONLY = ['bath', 'mud', 'grime', 'goo', 'tangle', 'rinse', 'fleece', 'stuck'];
/** Heavier dirt: one or two of them in a visit with a bath; candy also without one, mud also in a visit that rinses. */
const HEAVY = ['mud', 'grime', 'goo'];
const CLINIC_ONLY = ['cut', 'sting', 'bump', 'rash', 'fracture', 'fever', 'tummy', 'red_eye', 'sand_ear', 'quill', 'shed', 'ice', 'cough', 'shell', 'locket', 'gash'];
/** The main colour of the things that lie on the coat, as in PLAIN of src/pet/dye.ts; `tint` replaces it. */
const MAIN = { leaf: '#5FC23A', mud: '#6B4930', grime: '#635546', goo: '#FF5FA6', film: '#E9DDC0', rinse: '#6B4930' };
const FOAM = '#F2EFF6';
/** Least difference (CIE76) from the fur around the spot, and from the foam in a visit with a bath. 2 is the same colour to the eye, black and white are 100 apart. */
const STANDS_OUT = 30;
/** `bare` of src/pet/hide.ts: shorter hair belongs to eyes, noses and pads, and the game moves flat wounds away from it. */
const BARE = (pet) => (['puppy', 'kitten', 'bunny', 'panda'].includes(pet) ? 0.25 : 0.1);
const NOWHERE = ['bath', 'vines', 'fleece', 'shell', 'locket', 'shed', 'ice', 'cough', 'dull_shell', 'stuck', 'sand_ear', 'rinse'];
const LIMIT = { call: 90, hello: 45, say: 45, ending: 70, quest: 24 };
/** Things that lie on the coat as a prop or a patch; the others only colour or animate the pet. */
const ON_SKIN = (t) => !['fever', 'tummy', 'red_eye', ...NOWHERE].includes(t);
/** A tool name in a quest gives the answer away. */
const TOOL_WORDS = /\b(tweezers?|sponge|shower|dryer|bandage|plaster|brush|comb|cotton|cream|ointment|ice|x-?ray|cast|thermometer|syrup|medicine|stethoscope|drops?|scrub\w*|magnif\w*|gloves?|clippers?|polish|mist|ribbon)\b/i;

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

const LEVELS = levelsAt(STEP);
for (const [i, L] of LEVELS.entries()) if (!COATS[L.pet]?.[L.coat]) { console.log(`level ${i + 1}: there is no coat ${L.pet}.${L.coat}`); process.exit(1); }
const problems = [];
const bad = (i, text) => problems.push({ i, text });

// ---- data and texts ----------------------------------------------------------------------------------------------

const flat = (L) => L.visits.flatMap((v, visit) => v.ailments.map((a) => ({ ...a, visit })));
const names = new Set(), looks = new Set();
const table = [], TIMES = times(LEVELS);
let run = [];
LEVELS.forEach((L, i) => {
  const all = flat(L), prev = LEVELS[i - 1];
  if (names.has(L.name)) bad(i, `name ${L.name} used twice`);
  names.add(L.name);
  if (looks.has(L.pet + L.coat)) bad(i, `${L.pet}/${L.coat} used twice`);
  looks.add(L.pet + L.coat);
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
    const need = new Set(v.ailments.flatMap((a) => needsOf(a, L.pet)));
    for (const t of need) if (!v.tray.includes(t)) bad(i, `visit ${n}: ${t} missing from the tray`);
    if (v.tray.length > 6) bad(i, `visit ${n}: ${v.tray.length} tools`);
    if (v.tray.join() !== trayOrder(L, n).join()) bad(i, `visit ${n}: tray order, should be ${trayOrder(L, n).join(', ')}`);
    const extra = v.tray.filter((t) => !need.has(t));
    if (extra.length > 1 || (extra.length && i < 14)) bad(i, `visit ${n}: extra tools ${extra}`);
    for (const a of v.ailments) if ((v.station === 'spa' ? CLINIC_ONLY : SPA_ONLY).includes(a.type)) bad(i, `${a.type} in the ${v.station}`);
    if (v.station === 'spa' && v.ailments.some((x) => x.type === 'splinter' && !x.found)) bad(i, 'splinter in the spa');
    const washed = v.ailments.filter((a) => a.type === 'bath').length, heavy = v.ailments.filter((a) => HEAVY.includes(a.type));
    if (washed > 1 || (washed && v.ailments[0].type !== 'bath')) bad(i, `visit ${n}: one bath at most, as the first ailment`);
    if (washed && (heavy.length < 1 || heavy.length > 2)) bad(i, `visit ${n}: ${heavy.length} spots of heavier dirt ${washed ? 'with' : 'without'} a bath`);
    if (!washed && heavy.some((a) => a.type === 'grime')) bad(i, `visit ${n}: grime without a bath`);
    if (!washed && heavy.some((a) => a.type === 'mud') && !v.ailments.some((a) => a.type === 'rinse')) bad(i, `visit ${n}: mud without bath or rinse`);
    if ([...v.ailments].some((a) => a.appears !== undefined && (a.type === 'bath' || HEAVY.includes(a.type)))) bad(i, `visit ${n}: the bath and its dirt are never hidden`);
    sets.push({ need, extra });
    run = run.length && run[0] === v.station ? [...run, v.station] : [v.station];
    if (run.length > 2) bad(i, `${run.length} visits in a row in the ${v.station}`);
  });
  const tools = (x) => [...new Set(x.visits.flatMap((v) => v.tray))].sort().join();
  if (prev && tools(prev) === tools(L)) bad(i, 'same tools as the level before');

  // Appears, twist.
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
    if (['vines', 'shell', 'locket'].includes(a.type) !== (!!a.puzzle && a.puzzle.kind === a.type)) bad(i, `id ${id}: ${a.type} and puzzle do not match`);
    if (a.puzzle && !(a.puzzle.kind === a.type || { bones: ['fracture'], germ: ['tummy', 'fever'], mix: ['rash'] }[a.puzzle.kind]?.includes(a.type))) bad(i, `id ${id}: puzzle ${a.puzzle.kind} on ${a.type}`);
    if (a.type === 'fracture' && !/^arm_/.test(a.part)) bad(i, `id ${id}: fracture on ${a.part}`);
    if (a.type === 'fever' && a.part !== 'head') bad(i, `id ${id}: fever on ${a.part}`);
    if (a.type === 'tummy' && a.part !== 'body') bad(i, `id ${id}: tummy on ${a.part}`);
    if ((a.type === 'red_eye') !== /^eye_/.test(a.part)) bad(i, `id ${id}: ${a.type} on ${a.part}`);
    if (!(a.dir[2] / Math.hypot(...a.dir) > 0.2)) bad(i, `id ${id}: dir does not face the camera`);
  });
  // One coat of dust and water per pet: src/pet/stain.ts, src/pet/bath.ts and src/pet/shine.ts write to the same corners.
  const washes = all.filter((a) => a.type === 'rinse' || a.type === 'bath').length;
  if (washes > 1) bad(i, `${washes} washes, a level has one bath or one \`rinse\``);
  if (all.some((a) => a.type === 'dull_shell') && (L.pet !== 'turtle' || all.some((a) => a.type === 'bath'))) bad(i, '`dull_shell` is for a turtle without a bath');
  if (all.filter((a) => a.type === 'stuck').length > 1) bad(i, 'two buckets');
  if (new Set(hidden.map((o) => o.a.appears)).size > 1) bad(i, 'all hidden ailments of a level must wait for the same one');
  if (!!s.twist !== hidden.length > 0) bad(i, 'twist and appears must come together');
  if (s.twist && s.twist.at !== hidden[0]?.id) bad(i, `twist.at must be the first hidden ailment (${hidden[0]?.id})`);

  // Quests: every ailment in exactly one line, no line mixes hidden and visible ones.
  const lines = new Map();
  L.quests.forEach((q, n) => {
    if (q.text.length > LIMIT.quest) bad(i, `quest "${q.text}" has ${q.text.length} characters, limit ${LIMIT.quest}`);
    if (TOOL_WORDS.test(q.text)) bad(i, `quest "${q.text}" names a tool`);
    
    if (!q.ids.some((id) => all[id]?.type === q.icon)) bad(i, `quest "${q.text}": icon ${q.icon} is not one of its ailments`);
    if (new Set(q.ids.map((id) => all[id]?.appears !== undefined)).size > 1) bad(i, `quest "${q.text}" mixes hidden and visible ailments`);
    if (new Set(q.ids.map((id) => all[id]?.visit)).size > 1) bad(i, `quest "${q.text}" spans two visits`);
    for (const id of q.ids) lines.set(id, (lines.get(id) ?? 0) + 1);
  });
  if (L.quests.length < 2 || L.quests.length > 4) bad(i, `${L.quests.length} quests`);
  all.forEach((a, id) => { if (lines.get(id) !== 1) bad(i, `id ${id} is in ${lines.get(id) ?? 0} quests`); });

  const jobs = all.reduce((n, a) => n + needsOf(a, L.pet).length + (extraPuzzle(a) ? 1 : 0), 0), { care, total, drain, think, main } = TIMES[i];
  if (total < 28 || total > 105) bad(i, `takes ${total.toFixed(0)} s`);
  if (Math.abs(L.drain - drain) > 0.0004) bad(i, `drain ${L.drain}, by the formula ${drain}`);
  const ends = (slow, wrong) => 1.1 - L.drain * care * slow - 0.05 * wrong;
  if (ends(1, 0) < 0.7 || ends(1.3, 0) < 0.7 || ends(1, 2) < 0.7) bad(i, 'three stars too hard');
  if (L.drain && ends(1, 3) >= 0.7) bad(i, `three mistakes still give three stars (${ends(1, 3).toFixed(3)})`);
  table.push({ L, i, all, jobs, care, total, think, main, extra: sets.flatMap((v) => v.extra), needs: sets.map((v) => [...v.need]) });
});
if (LEVELS.length !== 30) bad(-1, `${LEVELS.length} levels`);
if (CHAPTERS?.length !== 5) bad(-1, 'CHAPTERS');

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
  /** The front edge of the tub, which hides the feet in the spa: RIM of src/pet/sight.ts. */
  const RIM = { y: 0.165, z: 0.58 };
  const belowRim = (eye, at) => at.z < RIM.z && eye.y + ((at.y - eye.y) * (eye.z - RIM.z)) / (eye.z - at.z) < RIM.y;

  async function loadPet(id, shorn = false) {
    const buf = fs.readFileSync(model(id));
    const { scene } = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
    // The lamb after the clippers: every corner of the wool sinks by _SHORN (src/pet/fur.ts).
    if (shorn) scene.traverse((o) => {
      const cut = o.isMesh && o.geometry.attributes._shorn;
      if (!cut) return;
      const pos = o.geometry.attributes.position, nor = o.geometry.attributes.normal, v = new Vector3(), c = new Vector3();
      for (let i = 0; i < pos.count; i++) {
        c.fromBufferAttribute(cut, i); v.fromBufferAttribute(pos, i).add(c); pos.setXYZ(i, v.x, v.y, v.z);
        if (c.length() > 0.01) { c.normalize().negate(); nor.setXYZ(i, c.x, c.y, c.z); }
      }
    });
    scene.updateMatrixWorld(true);
    const node = (n) => scene.getObjectByName(n);
    const partOf = (o) => { for (let p = o; p; p = p.parent) if (FUR.includes(p.name) || FACE.includes(p.name)) return p.name; return ''; };
    const skin = {}, verts = {};
    let top = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !/^fur/i.test(o.material.name)) return;
      o.material.side = DoubleSide;
      const part = partOf(o), pos = o.geometry.attributes.position, col = o.geometry.attributes.color, cut = o.geometry.attributes._shorn, v = new Vector3();
      (skin[part] ??= []).push(o);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        top = Math.max(top, v.y);
        (verts[part] ??= []).push({ p: v.clone(), mask: col ? [col.getX(i), col.getY(i), col.getZ(i), col.itemSize > 3 ? col.getW(i) : 1] : [0, 0, 1, 1], wool: cut && !shorn ? Math.hypot(cut.getX(i), cut.getY(i), cut.getZ(i)) : 0 });
      }
    });
    const inv = {}, boxes = {}, faces = {};
    for (const f of FUR) {
      if (!node(f)) throw new Error(`${id}.glb has no node ${f}`);
      if (!verts[f]) continue;
      inv[f] = node(f).matrixWorld.clone().invert();
      boxes[f] = new Box3().setFromPoints(verts[f].map((v) => v.p));
    }
    for (const f of FACE) if (node(f)) faces[f] = new Box3().setFromObject(node(f));
    return { id, scene, node, skin, verts, inv, boxes, faces, top, meshes: Object.values(skin).flat() };
  }

  /** The game's Pet.place(), in the rest pose. */
  function place(p, part, dir) {
    if (/^eye_/.test(part)) return { point: p.faces[part].getCenter(new Vector3()).setZ(p.faces[part].max.z), normal: new Vector3(0, 0, 1), mask: [0, 0, 1, 1], on: 'head' };
    if (!p.boxes[part]) return null;
    const c = p.boxes[part].getCenter(new Vector3()), d = new Vector3(...dir).normalize();
    const hit = new Raycaster(c.clone().addScaledVector(d, 2), d.clone().negate()).intersectObjects(p.skin[part], false)[0];
    if (!hit) return null;
    let mask = null, wool = 0, best = Infinity;
    for (const v of p.verts[part]) {
      const q = v.p.distanceToSquared(hit.point);
      if (q < best) { best = q; mask = v.mask; wool = v.wool; }
    }
    return { point: hit.point.clone(), normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld), mask, wool, on: part, hit, mesh: p.skin[part].indexOf(hit.object) };
  }
  /** The same corner of the coat once the wool is off. */
  function sunk(p, r) {
    if (!r?.hit) return r;
    const m = p.skin[r.on][r.mesh], pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal, { a, b, c } = r.hit.face, w = r.hit.barycoord;
    const mix = (at) => new Vector3().addScaledVector(new Vector3().fromBufferAttribute(at, a), w.x).addScaledVector(new Vector3().fromBufferAttribute(at, b), w.y).addScaledVector(new Vector3().fromBufferAttribute(at, c), w.z);
    return { ...r, wool: 0, point: mix(pos).applyMatrix4(m.matrixWorld), normal: mix(nor).normalize().transformDirection(m.matrixWorld) };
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
    for (const part of FUR) for (const v of p.verts[part] ?? []) if (v.p.distanceToSquared(r.point) < 0.04) all.push(differ(own, furColour(coat, v.mask)));
    return all.sort((a, b) => a - b)[all.length >> 1] ?? Infinity;
  }

  const pets = {};
  /** Everything wrong with one spot on its own. */
  function solo(p, L, a, r, cams) {
    const out = [], w = toWorld(p, r), v = w.point.clone().addScaledVector(w.normal, LIFT);
    const [sx, sy] = cams[0].px(v);
    if (a.type !== 'red_eye') {
      const by = a.type === 'quill' ? '' : hider(p, cams[0].cam, v) || hider(p, cams[2].cam, v);
      if (by) out.push(`hidden by ${by}`);
      if (L.visits?.[a.visit]?.station === 'spa' && cams.some((c) => belowRim(c.cam.position, w.point))) out.push('hidden by the tub');
      const facing = cams[0].cam.position.clone().sub(w.point).normalize().dot(w.normal);
      if (facing < (a.type === 'quill' ? -0.3 : 0.25)) out.push(`seen edge-on (${facing.toFixed(2)})`);
      const m = p.node('head').matrixWorld.clone().multiply(p.inv.head);
      const grow = HEAVY.includes(a.type) ? 16 : ['fever', 'tummy'].includes(a.type) ? -4 : 8;
      for (const [f, b] of Object.entries(p.faces)) {
        const q = [b.min, b.max].flatMap((c) => [b.min, b.max].map((e) => cams[0].px(new Vector3(c.x, e.y, b.max.z).applyMatrix4(m))));
        const xs = q.map((c) => c[0]), ys = q.map((c) => c[1]);
        if (sx > Math.min(...xs) - grow && sx < Math.max(...xs) + grow && sy > Math.min(...ys) - grow && sy < Math.max(...ys) + grow) { out.push(`on the face (${f})`); break; }
      }
    }
    if (!SKIN.includes(L.pet) && r.mask[3] < (a.type === 'tangle' ? 0.2 : [...HEAVY, 'cut', 'scratch', 'rash', 'film', 'gash'].includes(a.type) ? BARE(L.pet) : 0)) out.push(`bald skin (${r.mask[3].toFixed(2)})`);
    // Between the curls of a lamb nobody finds a small wound.
    if (L.pet === 'lamb' && r.wool > 0.02 && ON_SKIN(a.type) && !['mud', 'tangle'].includes(a.type)) out.push('on the wool');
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
      if (seen / 16 < 0.55 || length < 40) out.push(`only ${Math.round((seen / 16) * 100)}% of the limb shows, ${Math.round(length)} px`);
    }
    return { out, v, px: cams.map((c) => c.px(v)) };
  }

  /** Two spots the player has to tell apart at the same time. Hidden ones may lie where their trigger was. */
  const apart = (a, ia, b, ib) => a.type !== 'flea' && b.type !== 'flea' && a.appears !== ib && b.appears !== ia
    && !(a.visit !== b.visit && !(ON_SKIN(a.type) && ON_SKIN(b.type)))
    // Heavier dirt is gone before the bath is done, so what the bath uncovers may lie right there.
    && !(HEAVY.includes(a.type) && b.appears !== undefined && a.visit <= b.visit) && !(HEAVY.includes(b.type) && a.appears !== undefined && b.visit <= a.visit);
  const tooClose = (A, B, cams, wide = 1) => {
    for (let n = 0; n < VIEWS.length; n++) {
      const d = Math.hypot(A[n][0] - B[n][0], A[n][1] - B[n][1]) / cams[n].k;
      if (d < VIEWS[n].gap * wide) return `${Math.round(d)} px at ${VIEWS[n].w}x${VIEWS[n].h}`;
    }
    return '';
  };

  for (const { L, i, all } of table) {
    if (only && only !== i + 1) continue;
    if (!model(L.pet)) { waiting.set(L.pet, [...(waiting.get(L.pet) ?? []), i + 1]); continue; }
    const p = (pets[L.pet] ??= await loadPet(L.pet));
    const cams = VIEWS.map((v) => camera(p, v, Math.max(...L.visits.map((x) => x.tray.length))));
    const bald = all.some((a) => a.type === 'fleece') ? (pets[`${L.pet}/shorn`] ??= await loadPet(L.pet, true)) : null;
    const after = (a) => bald && all[a.appears]?.type === 'fleece', on = (a) => (after(a) ? bald : p), find = (a, dir) => { const r = place(p, a.part, dir); return after(a) ? sunk(bald, r) : r; };
    const rest = all.map((a) => (NOWHERE.includes(a.type) ? null : find(a, a.dir)));
    pose(p, true); if (bald) pose(bald, true);
    const got = all.map((a, id) => (rest[id] ? solo(on(a), L, a, rest[id], cams) : null));
    const wrong = (id) => {
      if (NOWHERE.includes(all[id].type)) return [];
      if (!got[id]) return ['the ray misses the skin'];
      const out = [...got[id].out];
      for (let j = 0; j < id; j++) if (got[j] && apart(all[id], id, all[j], j)) { const t = tooClose(got[id].px, got[j].px, cams, all[id].type === 'film' || all[j].type === 'film' ? 1.35 : 1); if (t) out.push(`too close to id ${j}: ${t}`); }
      return out;
    };
    if (flag('--scan')) { // where on the sheared body can the camera see a wound: dir, pixels at 390x844, facing
      const id = Number(opt('--scan', 0)), a = all[id];
      for (let e = -60; e <= 72; e += 12) for (let y = -72; y <= 84; y += 12) {
        const d = new Vector3(Math.cos(e * DEG) * Math.sin(y * DEG), Math.sin(e * DEG), Math.cos(e * DEG) * Math.cos(y * DEG)).toArray().map((x) => +x.toFixed(2));
        if (d[2] < 0.1) continue;
        pose(p, false); if (bald) pose(bald, false); const r = find(a, d); pose(p, true); if (bald) pose(bald, true);
        if (!r) continue; const s = solo(on(a), L, a, r, cams); if (!s.out.length) console.log('scan', d.join(','), s.px[1].map(Math.round).join(' '), toWorld(on(a), r).normal.z.toFixed(2));
      }
    }
    let clean = true;
    // The bucket comes down over half of the pet, in front of everything (src/play/jobs/bucket.ts). What the player can see and
    // reach only after that has to wait for it with `appears`.
    const hat = all.findIndex((a) => a.type === 'stuck');
    if (hat >= 0) {
      const box = p.boxes.head, crown = new Vector3().setFromMatrixPosition(p.node('a_hat').matrixWorld), rest_ = crown.clone().applyMatrix4(p.node('head').matrixWorld.clone().multiply(p.inv.head).invert());
      const size = 0.99 * Math.max((box.max.x - box.min.x) / 2 / 0.37, (box.max.z - rest_.z) / 0.42, (rest_.y - box.min.y) / 0.57);
      const turn = new Matrix4().extractRotation(p.node('a_hat').matrixWorld), rim = [-0.5, 0.5].map((x) => crown.clone().add(new Vector3(x * size, -0.606 * size, 0).applyMatrix4(turn))), low = crown.clone().add(new Vector3(0, -0.606 * size, 0.5 * size).applyMatrix4(turn));
      all.forEach((a, id) => {
        if (!got[id] || a.visit !== all[hat].visit || a.appears !== undefined || a.type === 'flea') return;
        const n = cams.findIndex((c, m) => { const [x, y] = got[id].px[m], pad = 12 * c.k; return x > c.px(rim[0])[0] - pad && x < c.px(rim[1])[0] + pad && y < c.px(low)[1] + pad; });
        if (n >= 0) { clean = false; bad(i, `id ${id} ${a.type} on ${a.part}: under the bucket at ${VIEWS[n].w}x${VIEWS[n].h}`); }
      });
    }
    all.forEach((a, id) => {
      const w = wrong(id);
      if (!w.length) return;
      clean = false;
      let tip = '';
      if (flag('--suggest')) {
        // Nearest direction on the same part that passes everything, against all spots placed so far.
        const want = new Vector3(...a.dir).normalize(), tries = [];
        for (let e = -80; e <= 80; e += 8) for (let y = -72; y <= 72; y += 8) {
          const d = new Vector3(Math.cos(e * DEG) * Math.sin(y * DEG), Math.sin(e * DEG), Math.cos(e * DEG) * Math.cos(y * DEG));
          if (d.z > 0.21) tries.push(d);
        }
        tries.sort((q, r) => r.dot(want) - q.dot(want));
        for (const d of tries) {
          const dir = d.toArray().map((x) => +x.toFixed(2));
          pose(p, false); if (bald) pose(bald, false);
          const r = find(a, dir);
          pose(p, true); if (bald) pose(bald, true);
          if (!r) continue;
          const before = got[id];
          got[id] = solo(on(a), L, a, r, cams);
          if (!wrong(id).length) { tip = `  ->  dir: [${dir.join(', ')}]`; break; }
          got[id] = before;
        }
        tip ||= '  ->  no place on this part, move it to another one';
      }
      bad(i, `id ${id} ${a.type} on ${a.part}: ${w.join('; ')}${tip}`);
    });
    pose(p, false); if (bald) pose(bald, false);
    spots.push({ i, clean, cams, all, L, px: got.map((g) => g?.px[0].map(Math.round) ?? null) });
  }

  // Fleas land where the player can see and touch them, on every pet.
  const flead = new Set(table.filter(({ all }) => all.some((a) => a.type === 'flea')).map(({ L }) => L.pet));
  for (const [id, p] of Object.entries(pets)) {
    if (!flead.has(id) && !flag('--all-fleas')) continue;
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
}

// ---- report ------------------------------------------------------------------------------------------------------

repeat(table, bad, STEP);
for (const { L, i, all, jobs, total, extra } of table) {
  if (only && only !== i + 1) continue;
  const s = spots.find((x) => x.i === i);
  console.log(`${String(i + 1).padStart(2)} ${L.pet.padEnd(8)} ${L.name.padEnd(9)} ${L.visits.map((v) => v.station).join('>').padEnd(10)} ${String(all.length).padStart(2)} ailments ${String(jobs).padStart(2)} jobs ${total.toFixed(0).padStart(3)} s  drain ${String(L.drain).padEnd(6)} ${s ? (s.clean ? 'placed' : 'PLACEMENT') : 'no model'}${extra.length ? `  extra ${extra}` : ''}`);
}
for (const p of problems) console.log(`${p.i < 0 ? 'all' : `level ${p.i + 1}`}: ${p.text}`);
for (const [pet, ls] of waiting) console.log(`waiting for ${pet}.glb: levels ${ls.join(', ')}`);
console.log(problems.length ? `step ${STEP}: ${problems.length} problems` : `step ${STEP}: all good`);
process.exitCode = problems.length ? 1 : 0;
