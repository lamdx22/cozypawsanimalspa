// Small helpers the tools share.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { Care, Touch } from './types';

/** Fires `n` times a second on average without drifting with the frame rate. */
export class Pulse {
  private left = 0;
  tick(dt: number, perSecond: number): number {
    this.left += dt * perSecond;
    const n = Math.floor(this.left);
    this.left -= n;
    return Math.min(n, 14);
  }
}

/** Fires every `every` seconds while it is asked. */
export class Beat {
  private left = 0;
  tick(dt: number, every: number): boolean {
    this.left -= dt;
    if (this.left > 0) return false;
    this.left = every;
    return true;
  }
}

/** The finger rests: sponge and brush work at half speed then. */
export const resting = (c: Care, t: Touch): boolean => t.speed < B.MOVE_PX_PER_SEC * c.k;

/** Distance on the screen from where the tool works to a world point, px. */
export function pxTo(c: Care, t: Touch, at: Vector3): number {
  const p = c.px(at);
  return Math.hypot(p.x - t.x, p.y - t.y);
}

/** The same from the finger itself. */
export function fingerPx(c: Care, t: Touch, at: Vector3): number {
  const p = c.px(at);
  return Math.hypot(p.x - t.fx, p.y - t.fy);
}

/** A 3D radius as pixels at a point, never smaller than `least` (already times k). */
export const pxOf = (c: Care, at: Vector3, radius: number, least = 0): number => Math.max(least, radius * c.stage.pxPerUnit(at));
