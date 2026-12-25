// How a level ends: the biscuit is eaten, or without one the pet beams at the player, and then it shows off; or it yawns and falls asleep under a warm towel.
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { BALANCE as B } from '../data/balance';
import type { AccessoryId } from '../data/levels';
import { makeProp } from '../core/props';
import type { Stage } from '../core/stage';
import { ease, rand, type Tweens } from '../core/tween';
import type { GameAudio } from '../core/audio';
import type { Sprites } from '../fx/sprites';
import { COLLAR_SIZE, dress, press } from '../pet/dress';
import type { Pet } from '../pet/pet';
import type { Toolbox } from '../tools/toolbox';

export interface Scene {
  stage: Stage;
  sprites: Sprites;
  audio: GameAudio;
  tweens: Tweens;
  box: Toolbox;
  pet: Pet;
  accessory: AccessoryId;
  /** Bubbles rise around the star of the show, but only in the spa. */
  bubbly: boolean;
  /** Everything has been shown: the card may come. */
  finished(): void;
}

const V = new Vector3();
const W = new Vector3();
/** How high the presents stand on the head. */
const TALL: Record<AccessoryId, number> = { acc_bow: 0.17, acc_flower: 0.2, acc_crown: 0.18, acc_partyhat: 0.35, acc_leafhat: 0.19, acc_collar: 0 };

export class Ending {
  private readonly s: Scene;
  private chew = -1;
  private bites = 0;
  private hat: Mesh | null = null;
  private asleep = false;

  constructor(s: Scene) {
    this.s = s;
  }

  win(): void {
    const { pet, box, stage, tweens } = this.s;
    this.chew = 0;
    if (B.TREAT_STEP) this.eat();
    else {
      box.hide();
      pet.setStage('glad');
      pet.glance(stage.camera.position, B.WIN_PRESENT_SEC);
    }
    const len = pet.furU.uMaxLen;
    tweens.add({ dur: 0.9, delay: 0.3, ease: ease.elastic, update: (k) => { len.value = 0.05 + 0.006 * k; } });
    // The camera leans in while the pet shows off; the card takes the lower part of the screen (the right in landscape).
    // One that rocks needs more room beside it, one that hops with something on its head more room above.
    const { sway, hop } = pet.nature.cheer, top = pet.model.top, wide = pet.model.half * 2 + 0.16 + 2 * sway;
    const tip = Math.max(top, pet.model.crown.y + TALL[this.s.accessory]);
    const above = Math.max(0, tip + hop - top - 0.15);
    // A head far out on one side, the turtle's, takes its present there as well: the picture moves over a little.
    const aside = pet.model.crown.x * 0.22;
    stage.frame({ look: new Vector3(aside, top * 0.56 + above / 2, 0), from: new Vector3(0.1 + aside, 1.12, 4.3), boxW: wide, boxH: top + 0.3 + above }, 2.2);
  }

  private eat(): void {
    const { pet, box, stage, tweens } = this.s;
    // The biscuit slips into the mouth and gets smaller with every bite.
    const treat = makeProp('tool_treat');
    const from = box.visible ? box.position.clone() : new Vector3(0, 0.3, 1.1);
    box.hide();
    stage.scene.add(treat);
    pet.setStage('win');
    pet.chewing = true;
    pet.hunger = 0;
    tweens.add({
      dur: 0.16, ease: ease.out,
      update: (k) => {
        treat.position.copy(from).lerp(pet.skel.mouth.getWorldPosition(V), k);
        treat.scale.setScalar(0.8);
      },
    });
    tweens.add({
      dur: 1.2, ease: ease.linear,
      update: (k) => {
        if (k * 1.2 > 0.16) treat.position.copy(pet.skel.mouth.getWorldPosition(V));
        treat.scale.setScalar(Math.max(0.001, 0.8 * (1 - Math.ceil(k * 3) / 3.4)));
      },
      done: () => treat.removeFromParent(),
    });
  }

  update(dt: number): void {
    if (this.chew >= 0) this.show(dt);
  }

  private show(dt: number): void {
    const { audio, sprites, pet, bubbly } = this.s;
    const before = this.chew;
    this.chew += dt;
    for (let i = this.bites; i < 3; i++) {
      if (this.chew < i * 0.4) break;
      this.bites++;
      const at = pet.skel.mouth.getWorldPosition(new Vector3());
      if (B.TREAT_STEP) audio.munch();
      for (let n = 0; n < (B.TREAT_STEP ? 6 : 0); n++) sprites.emit('crumb', at, { size: rand(0.02, 0.045), vel: [rand(-0.6, 0.6), rand(0.1, 0.8), rand(0.2, 0.6)], gravity: 3.2, life: rand(0.5, 0.8), spin: rand(-8, 8), rot: rand(0, 6) });
      sprites.hearts(V.copy(at).add(W.set(i % 2 ? -0.42 : 0.42, 0.25, 0)), 2);
      if (i === 0 && B.TREAT_STEP) this.fanfare();
      if (i === 1 && !B.TREAT_STEP) audio.voice(pet.id, 'happy');
    }
    if (before < B.WIN_PRESENT_SEC && this.chew >= B.WIN_PRESENT_SEC) {
      if (!B.TREAT_STEP) {
        pet.setStage('win');
        this.fanfare();
      }
      this.dressUp();
    }
    if (before < 1.2 && this.chew >= 1.2 && B.TREAT_STEP) {
      pet.chewing = false;
      audio.voice(pet.id, 'happy');
    }
    if (Math.floor(before * 5) !== Math.floor(this.chew * 5)) {
      if (bubbly) sprites.bubble(V.set(rand(-0.75, 0.75), rand(0, 0.3), rand(-0.3, 0.5)), rand(0.05, 0.13), rand(2, 4));
      if (Math.random() < 0.4) sprites.sparkle(V.set(rand(-0.4, 0.4), rand(0.3, 1.3), 0.4), 2, 0.1);
    }
    if (this.chew >= B.WIN_CARD_DELAY_SEC) this.s.finished();
    if (this.chew > 9) this.chew = 3;
  }

  private fanfare(): void {
    this.s.audio.win();
    for (let n = 0; n < 3; n++) this.s.tweens.after(n * 0.35, () => this.party());
  }

  private party(): void {
    const { sprites } = this.s;
    // Around the pet, never over its face.
    for (let i = 0; i < 8; i++) sprites.hearts(V.set(rand(0.42, 0.75) * (i % 2 ? 1 : -1), rand(0.1, 1.0), 0.35), 1, 0.05);
    for (let i = 0; i < 8; i++) sprites.sparkle(V.set(rand(0.4, 0.8) * (i % 2 ? 1 : -1), rand(0.2, 1.4), 0.3), 1, 0.08);
  }

  /** Also when the player cannot wait: the present is in its place before the card comes. */
  dressUp(): void {
    if (this.hat || this.asleep) return;
    const { audio, sprites, tweens, pet, accessory: id } = this.s;
    pet.chewing = false;
    const m = (this.hat = dress(pet, id)), at = m.position.y;
    if (id === 'acc_collar') {
      m.scale.setScalar(0.001);
      tweens.add({
        dur: 0.7, ease: ease.back,
        update: (k) => {
          m.scale.setScalar(Math.max(0.001, k) * COLLAR_SIZE);
          m.rotation.y = (1 - k) * 7;
        },
      });
    } else {
      m.position.y = at + 0.9;
      press(pet, id, 0);
      tweens.add({
        dur: 0.6, ease: ease.in,
        update: (k) => {
          m.position.y = at + (1 - k) * 0.9;
          press(pet, id, k ** 4);
        },
        done: () => {
          pet.do('hop');
          tweens.add({ dur: 0.45, ease: ease.linear, update: (k) => { m.scale.set(1 + Math.sin(k * 9) * (1 - k) * 0.22, 1 - Math.sin(k * 9) * (1 - k) * 0.3, 1 + Math.sin(k * 9) * (1 - k) * 0.22); } });
        },
      });
    }
    tweens.after(id === 'acc_collar' ? 0.3 : 0.6, () => {
      audio.accessory();
      sprites.sparkle((id === 'acc_collar' ? pet.skel.collar : pet.skel.hat).getWorldPosition(new Vector3()).add(V.set(0, 0.08, 0.2)), 14, 0.22);
    });
  }

  lose(): void {
    const { audio, sprites, stage, tweens, pet, box } = this.s;
    this.asleep = true;
    box.hide();
    audio.voice(pet.id, 'yawn');
    pet.setStage('lose');
    stage.frame({ look: new Vector3(0, pet.model.top * 0.5, 0), from: new Vector3(0, 1.1, 4.4), boxW: 1.45, boxH: pet.model.top + 0.45 }, 1.4);
    // A warm towel is pulled up to the chin.
    const towel = pet.blanket();
    towel.visible = false;
    tweens.add({
      dur: 0.8, delay: 0.7, ease: ease.back,
      update: (k) => {
        towel.visible = true;
        towel.scale.set(1.12 - k * 0.12, Math.max(0.01, k), 1.12 - k * 0.12);
      },
    });
    for (let i = 0; i < 9; i++) {
      tweens.after(1.5 + i * 0.95, () => {
        const at = pet.skel.hat.getWorldPosition(V);
        at.x += 0.18;
        sprites.emit('zed', at, { size: 0.1, grow: 1.9, vel: [0.14, 0.28, 0], life: 1.9, wobble: 0.5, rot: 0.15 });
      });
    }
    tweens.after(0.9, () => audio.rest());
    tweens.after(B.LOSE_CARD_DELAY_SEC, () => this.s.finished());
  }

  dispose(): void {
    this.hat?.removeFromParent();
  }
}
