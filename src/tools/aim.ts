// Where a tool works while a finger holds it. A finger on the working end would hide the very thing to look at, so these
// tools are held by the handle, or float just above the finger when they have none. All others work under the finger.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { ToolId } from '../data/levels';
import type { Stage } from '../core/stage';
import { clamp, lerp } from '../core/tween';

/** World units on the screen: `end` is how far the working end (or what has to be seen there) reaches around its middle,
 * `hold` where the handle is gripped, `lean` how far the handle is turned from straight down to the right. */
const HELD: Partial<Record<ToolId, { end: number; hold?: number; lean?: number }>> = {
  magnifier: { end: 0.16, hold: 0.28, lean: 0.45 },
  xray: { end: 0.2, hold: 0.28 },
  cotton: { end: 0.06, hold: 0.2, lean: 0.6 },
  syrup: { end: 0.06, hold: 0.28, lean: 1.05 },
  stethoscope: { end: 0.085 },
  thermometer: { end: 0.075 },
  ointment: { end: 0.03 },
  eyedrops: { end: 0.1 },
  treat: { end: 0.09 },
  ribbon: { end: 0.05, hold: 0.25, lean: 1.15 }, // well to the side: the next hole is mostly right below the end of the ribbon
};
/** About where the pet sits: the distance must not change with what is under the tool. */
const PET = new Vector3(0, 0.5, 0.5);

export const isHeld = (tool: ToolId | null): boolean => tool !== null && HELD[tool] !== undefined;

/** Pixels of one world unit where the pet sits. */
export const unitPx = (stage: Stage): number => stage.pxPerUnit(PET);

/** From the working end to the finger, px. */
function reachPx(tool: ToolId, stage: Stage): number {
  const h = HELD[tool]!, unit = unitPx(stage);
  return Math.max((h.hold ?? 0) * unit, h.end * unit + B.HOLD_FINGER_PX);
}

/**
 * How far the finger is turned to the right around the working end when it is at height `y`: near the bottom of the
 * screen it swings up to the side, so the tool gets everywhere although there is no room left for a finger under it.
 */
function swing(tool: ToolId, y: number, stage: Stage, reach: number): number {
  const room = clamp((stage.height - B.HOLD_EDGE_PX - y) / (reach * 1.7));
  return lerp(Math.PI / 2, HELD[tool]!.lean ?? 0, room);
}

/** The point the tool works on for a finger at x, y; `swing` is the turn of the handle. */
export function aimOf(tool: ToolId | null, x: number, y: number, stage: Stage): { x: number; y: number; swing: number } {
  if (!tool || !isHeld(tool)) return { x, y, swing: 0 };
  const reach = reachPx(tool, stage), a = swing(tool, y, stage, reach);
  return { x: x - Math.sin(a) * reach, y: y - Math.cos(a) * reach, swing: a };
}

/** The way back: where the finger has to be for the tool to work on x, y. */
export function fingerFor(tool: ToolId | null, x: number, y: number, stage: Stage): [number, number] {
  if (!tool || !isHeld(tool)) return [x, y];
  const reach = reachPx(tool, stage);
  let lo = y, hi = y + reach; // the tool goes down whenever the finger does, so halving finds it
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (aimOf(tool, 0, mid, stage).y < y) lo = mid;
    else hi = mid;
  }
  return [x + Math.sin(swing(tool, hi, stage, reach)) * reach, hi];
}
