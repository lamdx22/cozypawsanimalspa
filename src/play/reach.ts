// Which ailments a tool reaches from where the finger is (GDD section 4, "Tam voi").
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { RubberTool } from '../data/care';
import type { Ailment } from '../pet/ailments';
import { fingerPx, pxTo } from '../tools/common';
import type { Care, Touch } from '../tools/types';

const V = new Vector3();
const W = new Vector3();

/** Ailments under the finger, nearest first; fleas come before everything else for the tweezers. */
export function reach(c: Care, t: Touch, tool: RubberTool): Ailment[] {
  const found: { a: Ailment; d: number }[] = [];
  for (const a of c.all) {
    if (!a.open || a.type === 'bath') continue;
    const d = distance(c, t, a, tool);
    if (d !== null) found.push({ a, d: tool === 'tweezers' && a.type === 'flea' ? d - 1e4 : d });
  }
  return found.sort((p, q) => p.d - q.d).map((f) => f.a);
}

/** Pixels from the finger, or null when it is out of reach. */
function distance(c: Care, t: Touch, a: Ailment, tool: RubberTool): number | null {
  if (a.job) return a.job.reach(c, t);
  const k = c.k;
  let px = pxTo(c, t, a.world(c.pet, V));
  // Eyes and itchy dots are also simply tapped: that counts as well, although the tool floats above the finger.
  if (tool === 'eyedrops' || tool === 'ointment') px = Math.min(px, fingerPx(c, t, V));
  const within = (most: number) => (px < most * k ? px : null);
  switch (a.type) {
    case 'flea': if (tool === 'tweezers') return within(B.FLEA_PX); break;
    case 'goo': if (tool === 'tweezers' || tool === 'shower') return within(B.GOO_PX); break;
    case 'fracture': {
      const d = legPx(c, t, a);
      return d < B.LIMB_PX * k ? d : null;
    }
    case 'fever': return tool === 'syrup' ? null : within(B.THERMO_PX);
    case 'tummy': {
      if (tool === 'syrup' || !t.hit) return null;
      return c.pet.toWorld('body', c.pet.belly, V).distanceTo(t.hit.point) < B.TUMMY_REACH ? px : null;
    }
    case 'red_eye': return within(B.EYE_PX);
    case 'splinter':
      if (a.stage === 'hidden') {
        if (tool !== 'magnifier' || !t.hit) return null;
        return a.world(c.pet, V).distanceTo(t.hit.point) < B.LENS_RADIUS + 0.04 || px < B.REACH_MIN_PX * k ? px : null;
      }
      break;
  }
  if (tool === 'tweezers') return within(B.PICK_PX);
  const near = t.hit ? a.world(c.pet, V).distanceTo(t.hit.point) : Infinity;
  return near < B.REACH || px < B.REACH_MIN_PX * k ? px : null;
}

/** From the finger to the broken leg, taken as a line on the screen. */
function legPx(c: Care, t: Touch, a: Ailment): number {
  const p = W.copy(c.px(a.limbAt(c.pet, 0, V))), q = c.px(a.limbAt(c.pet, 1, V));
  const dx = q.x - p.x, dy = q.y - p.y;
  const s = Math.max(0, Math.min(1, ((t.x - p.x) * dx + (t.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x + dx * s - t.x, p.y + dy * s - t.y);
}
