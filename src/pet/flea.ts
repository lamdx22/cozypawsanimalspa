// The flea's route: it sits, hops on to the next place that is free, and sits a little longer each time.
// No random numbers, so a test can repeat it.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { FLEA_HOPS } from '../data/levels';
import type { Ailment } from './ailments';
import type { Pet, SkinSpot } from './pet';

export class FleaRoute {
  /** World point while it is in the air. */
  readonly at = new Vector3();
  /** 0..1 along the hop, -1 while it sits. */
  hop = -1;
  /** Seconds on this seat. */
  sat = 0;
  private stop: number;
  private wait: number = B.FLEA_SIT_SEC;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly seats: SkinSpot[];

  constructor(pet: Pet, no: number) {
    this.stop = no * 3 - 1;
    this.seats = FLEA_HOPS.map((h) => {
      const { point, normal } = pet.place(h.part, h.dir);
      return { bone: pet.part(h.part), point, normal };
    });
  }

  /** Moves the flea `a`; true on the frame it takes off (its new seat is already in `a`). */
  update(dt: number, a: Ailment, pet: Pet, all: readonly Ailment[]): boolean {
    if (this.hop >= 0) {
      this.hop = Math.min(1, this.hop + dt / B.FLEA_HOP_SEC);
      a.seat(pet, this.to);
      this.at.copy(this.from).lerp(this.to, this.hop);
      this.at.y += Math.sin(this.hop * Math.PI) * 0.2;
      this.at.z += Math.sin(this.hop * Math.PI) * 0.16;
      if (this.hop >= 1) {
        this.hop = -1;
        a.nudge(0.6);
      }
      return false;
    }
    this.sat += dt;
    if (this.sat < this.wait) return false;
    this.sat = 0;
    this.wait = Math.min(B.FLEA_SIT_MAX_SEC, this.wait + B.FLEA_SIT_ADD_SEC);
    a.seat(pet, this.from);
    const n = this.seats.length;
    let next = this.stop + 1;
    for (let i = 0; i < n; i++) {
      const seat = this.seats[(this.stop + 1 + i) % n];
      if (all.every((o) => o === a || o.type === 'bath' || o.done || o.hidden || o.point.distanceTo(seat.point) >= B.FLEA_CLEAR)) {
        next = this.stop + 1 + i;
        break;
      }
    }
    this.stop = next % n;
    const seat = this.seats[this.stop];
    a.bone = seat.bone;
    a.point.copy(seat.point);
    a.normal.copy(seat.normal);
    this.hop = 0;
    this.at.copy(this.from);
    return true;
  }
}
