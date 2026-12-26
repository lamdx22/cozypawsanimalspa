// The garden: up to twelve rescued pets sit, bob and wag. One fur mesh and one face mesh each, no fur shells.
import { Raycaster, Vector2, Vector3 } from 'three';
import type { Scene, Texture } from 'three';
import { LEVELS, type PetId } from '../data/levels';
import { BALANCE as B } from '../data/balance';
import { SPECIES } from '../data/species';
import { blobShadow, buildGarden, skyTexture, type GardenPlace } from '../core/scenery';
import type { Save } from '../core/save';
import type { Shot, Stage } from '../core/stage';
import { ease, rand, type Tweens } from '../core/tween';
import type { GameAudio } from '../core/audio';
import type { Sprites } from '../fx/sprites';
import { coatOf } from '../level';
import { dress } from '../pet/dress';
import { loadPet } from '../pet/model';
import { Pet } from '../pet/pet';

/** The turtle carries its head to the left of its shell. On the right side of the garden someone sits there: a step aside and a turn, and it looks through the gap. */
const ASIDE: Partial<Record<PetId, { x: number; yaw: number }>> = { turtle: { x: 0.2, yaw: 0.3 } };

interface Guest { index: number; pet: Pet; next: number; base: number }

export class Garden {
  private place: GardenPlace | null = null;
  private guests: Guest[] = [];
  private readonly stage: Stage;
  private readonly tweens: Tweens;
  private readonly sprites: Sprites;
  private readonly audio: GameAudio;
  private readonly ray = new Raycaster();
  private token = 0;
  private sky: Texture | null = null;
  private indoors: Scene['background'] = null;

  constructor(stage: Stage, tweens: Tweens, sprites: Sprites, audio: GameAudio) {
    this.stage = stage;
    this.tweens = tweens;
    this.sprites = sprites;
    this.audio = audio;
  }

  get count(): number {
    return this.guests.length;
  }

  /** `newest` is the pet that was just rescued: it drops onto its seat. Resolves when everything is on screen. */
  async show(save: Save, newest: number | null): Promise<void> {
    const mine = ++this.token;
    const place = this.place ?? (this.place = await buildGarden(B.GARDEN_SLOTS));
    const seats = save.guests(), ids = [...new Set(seats.filter((s) => s !== null).map((s) => LEVELS[s].pet))];
    const models = new Map(await Promise.all(ids.map(async (id) => [id, await loadPet(id)] as const)));
    if (mine !== this.token) return;
    this.clear();
    this.stage.scene.add(place.group);
    this.sky ??= skyTexture();
    if (this.stage.scene.background !== this.sky) this.indoors = this.stage.scene.background;
    this.stage.scene.background = this.sky;
    seats.forEach((index, slot) => {
      if (index === null) return;
      const def = LEVELS[index];
      const pet = new Pet(def.pet, models.get(def.pet)!, coatOf(def), SPECIES[def.pet], 0);
      place.slots[slot].matrixWorld.decompose(pet.group.position, pet.group.quaternion, pet.group.scale);
      const aside = pet.group.position.x > -0.1 ? ASIDE[def.pet] : undefined;
      if (aside) {
        pet.group.position.x += aside.x;
        pet.group.rotation.y += aside.yaw;
      }
      dress(pet, def.accessory);
      const shade = blobShadow(1.35, 1.15, '#3d5a1e', 0.42);
      shade.position.set(0, 0.012, 0.08);
      pet.group.add(shade);
      pet.setComfort(1);
      this.stage.scene.add(pet.group);
      const guest: Guest = { index, pet, next: rand(1.5, 7), base: pet.group.position.y };
      this.guests.push(guest);
      if (index === newest) this.drop(guest);
    });
  }

  private drop(g: Guest): void {
    const { pet, base } = g;
    pet.group.position.y = base + 3.2;
    this.tweens.add({
      dur: 0.75, delay: 0.5, ease: ease.in,
      update: (k) => { pet.group.position.y = base + (1 - k) * 3.2; },
      done: () => {
        pet.do('hop');
        this.audio.voice(LEVELS[g.index].pet, 'happy');
        this.audio.accessory();
        const at = pet.group.position.clone().add(new Vector3(0, 0.7, 0.5));
        this.sprites.sparkle(at, 16, 0.9);
        this.sprites.hearts(at, 5, 0.6);
      },
    });
  }

  hide(): void {
    this.token++;
    this.clear();
    this.place?.group.removeFromParent();
    if (this.indoors) this.stage.scene.background = this.indoors;
  }

  private clear(): void {
    for (const g of this.guests) g.pet.dispose();
    this.guests = [];
  }

  /** The seats that are taken stay in view: few friends are seen close, twelve from further away. */
  shot(): Shot {
    let half = 1.9;
    for (const g of this.guests) half = Math.max(half, Math.abs(g.pet.group.position.x) + 0.72);
    return { look: new Vector3(0, 0.75, 0), from: new Vector3(0, 4.5, 9), boxW: half * 2, boxH: 4.4 };
  }

  /** The level of the pet under a tap, or null. */
  tap(x: number, y: number): number | null {
    const st = this.stage;
    this.ray.setFromCamera(new Vector2((x / st.width) * 2 - 1, 1 - (y / st.height) * 2), st.camera);
    let best: Guest | null = null, near = Infinity;
    const c = new Vector3(), hit = new Vector3();
    for (const g of this.guests) {
      // A generous ball around the pet: fingers are bigger than paws.
      c.copy(g.pet.group.position);
      const { top, half } = g.pet.model;
      c.y += top * 0.5 * g.pet.group.scale.y;
      this.ray.ray.closestPointToPoint(c, hit);
      const d = hit.distanceTo(c);
      if (d < Math.max(half, top * 0.5) * 1.15 * g.pet.group.scale.x && d < near) {
        near = d;
        best = g;
      }
    }
    if (!best) return null;
    best.pet.do('hello');
    best.next = rand(4, 8);
    this.audio.voice(LEVELS[best.index].pet, 'happy');
    this.sprites.hearts(best.pet.group.position.clone().add(new Vector3(0, 1.2, 0.3)), 5, 0.35);
    return best.index;
  }

  update(dt: number): void {
    for (const g of this.guests) {
      g.next -= dt;
      if (g.next <= 0) {
        g.next = rand(4, 9);
        g.pet.do('hop');
      }
      g.pet.update(dt);
    }
  }
}
