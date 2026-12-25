// Where a tool works while a finger holds it. A finger on the working end would hide the very thing to look at, so these
// tools are held by the handle, or float just above the finger when they have none. All others work under the finger.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { ToolId } from '../data/levels';
import type { Stage } from '../core/stage';
import { clamp, lerp } from '../core/tween';

/** World units on the screen: `end` is how far the working end (or what has to be seen there) reaches around its middle,
 * `hold` where the handle is gripped, `lean` how far the handle is turned from straight down to the right. `wide`: the
 * finger is so far to the side that near the right edge of the screen, too, the handle has to turn. */
interface Held { end: number; hold?: number; lean?: number; wide?: boolean }

const HELD: Partial<Record<ToolId, Held>> = {
  magnifier: { end: 0.16, hold: 0.28, lean: 0.45 },
  xray: { end: 0.2, hold: 0.28 },
  cotton: { end: 0.06, hold: 0.2, lean: 0.6 },
  syrup: { end: 0.06, hold: 0.28, lean: 1.05 },
  stethoscope: { end: 0.085 },
  thermometer: { end: 0.075 },
  ointment: { end: 0.03 },
  eyedrops: { end: 0.1 },
  treat: { end: 0.09 },
  mist: { end: 0.1 },
  // Water and air come down away from the tool: what has to be seen reaches from there to the head of the tool.
  shower: { end: 0.3, hold: 0.42, lean: 0.8, wide: true },
  dryer: { end: 0.3, hold: 0.42, lean: 0.8, wide: true },
  ribbon: { end: 0.05, hold: 0.25, lean: 1.15 }, // well to the side: the next hole is mostly right below the end of the ribbon
  clipper: { end: 0.08, hold: 0.25, lean: 0.3 },
};
/** About where the pet sits: the distance must not change with what is under the tool. */
const PET = new Vector3(0, 0.5, 0.5);
/** The handle turns over this many times the length from finger to working end; those with a long one keep it straight longer,
 * or half the pet would be too close to an edge for them. */
const TURN = 1.7;
const TURN_WIDE = 1.2;

export const isHeld = (tool: ToolId | null): boolean => tool !== null && HELD[tool] !== undefined;

/** Pixels of one world unit where the pet sits. */
export const unitPx = (stage: Stage): number => stage.pxPerUnit(PET);

/** From the working end to the finger, px. */
function reachPx(h: Held, stage: Stage): number {
  const unit = unitPx(stage);
  return Math.max((h.hold ?? 0) * unit, h.end * unit + B.HOLD_FINGER_PX);
}

/**
 * The point the tool works on for a finger at x, y; `swing` is the turn of the handle, to the right from straight down.
 * Near the bottom of the screen the finger swings up to the side, near the right edge it swings in under the working end
 * and a little past it, so the tool gets everywhere although there is no room left for a finger there. In the corner,
 * where neither place is left, finger and working end come together.
 */
export function aimOf(tool: ToolId | null, x: number, y: number, stage: Stage): { x: number; y: number; swing: number } {
  const h = tool && HELD[tool];
  if (!h) return { x, y, swing: 0 };
  const reach = reachPx(h, stage), turn = reach * (h.wide ? TURN_WIDE : TURN), room = (left: number) => clamp((left - B.HOLD_EDGE_PX) / turn);
  const below = room(stage.height - y), beside = h.wide ? room(stage.width - x) : 1, side = Math.PI / 2;
  const a = lerp(side, h.lean ?? 0, below);
  const dx = lerp(-B.HOLD_EDGE_PX / reach, Math.sin(a), beside), dy = lerp(1 - (1 - below) ** 3, Math.cos(a), beside);
  return { x: x - dx * reach, y: y - dy * reach, swing: Math.atan2(dx, dy) };
}

/** The way back: where the finger has to be for the tool to work on x, y. */
export function fingerFor(tool: ToolId | null, x: number, y: number, stage: Stage): [number, number] {
  if (!isHeld(tool)) return [x, y];
  // The tool goes the way of the finger, one to three times as far, so half of what is missing always gets it closer.
  let fx = x, fy = y;
  for (let i = 0; i < 24; i++) {
    const at = aimOf(tool, fx, fy, stage);
    fx += (x - at.x) / 2;
    fy += (y - at.y) / 2;
  }
  return [fx, fy];
}
