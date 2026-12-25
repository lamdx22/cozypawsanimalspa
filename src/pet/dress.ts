// The present every rescued pet goes home with, in its place: around the neck or on the head.
import type { Mesh } from 'three';
import type { AccessoryId } from '../data/levels';
import { makeProp } from '../core/props';
import type { Pet } from './pet';

export const COLLAR_SIZE = 1.12;

export function dress(pet: Pet, id: AccessoryId): Mesh {
  const m = makeProp(id);
  if (id === 'acc_collar') {
    m.scale.setScalar(COLLAR_SIZE);
    pet.skel.collar.add(m);
  } else {
    if (id === 'acc_crown') m.position.y = pet.model.rim;
    pet.skel.hat.add(m);
  }
  return m;
}
