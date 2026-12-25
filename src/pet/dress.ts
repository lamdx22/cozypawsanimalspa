// The present every rescued pet goes home with, in its place: around the neck or on the head.
import type { Mesh } from 'three';
import type { AccessoryId } from '../data/levels';
import { makeProp } from '../core/props';
import type { Pet } from './pet';

export const COLLAR_SIZE = 1.12;

/** Closed hats: radius, and how high they are inside in the middle and at the rim. */
const HOLLOW: Partial<Record<AccessoryId, readonly [number, number, number]>> = { acc_leafhat: [0.24, 0.03, -0.06], acc_partyhat: [0.15, 0.28, -0.01] };

/** Spines make way for a hat; `down` 0..1 while it is still coming. */
export function press(pet: Pet, id: AccessoryId, down = 1): void {
  const shape = HOLLOW[id];
  if (shape) pet.spines?.cover(pet.model.crown, shape, down);
}

export function dress(pet: Pet, id: AccessoryId): Mesh {
  const m = makeProp(id);
  if (id === 'acc_collar') {
    m.scale.setScalar(COLLAR_SIZE);
    pet.skel.collar.add(m);
  } else {
    if (id === 'acc_crown') m.position.y = pet.model.rim;
    pet.skel.hat.add(m);
    press(pet, id);
  }
  return m;
}
