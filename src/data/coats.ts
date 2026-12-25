// Copied from docs/LEVELS.md (block 3).
import type { PetId } from './levels';

export interface Coat {
  base: string;
  second: string;
  accent: string;
  iris: string;
}

export const COATS = {
  // Chó golden con: kem, mật, vàng, đỏ, và một bé nâu sô-cô-la. second = tai và lưng sẫm hơn, accent = ngực và mõm sáng.
  puppy: {
    cream:     { base: '#F2E4CC', second: '#DEC49C', accent: '#FBF4E8', iris: '#5B3A24' },
    honey:     { base: '#E9C996', second: '#CFA061', accent: '#F7E8CD', iris: '#6A4326' },
    gold:      { base: '#DDB072', second: '#BC8443', accent: '#F2DAB0', iris: '#5A3620' },
    red:       { base: '#C98A50', second: '#9C5C30', accent: '#E6BA8A', iris: '#4A2C1A' },
    chocolate: { base: '#80563C', second: '#5C3A28', accent: '#A57A5A', iris: '#8A6A35' },
  },
  // Pug: vàng nâu nhiều tông, bạc, đen. accent = mặt nạ và tai đen.
  pug: {
    fawn:      { base: '#DDBC8E', second: '#C49C6C', accent: '#2B2523', iris: '#3A2418' },
    apricot:   { base: '#DCA76C', second: '#BD844C', accent: '#2E2522', iris: '#3A2418' },
    cream:     { base: '#EBDABF', second: '#D3BA95', accent: '#3A302B', iris: '#4A2E1C' },
    silver:    { base: '#CDC7BC', second: '#ABA296', accent: '#2F2B2A', iris: '#3F2A1C' },
    black:     { base: '#2F2B2D', second: '#3E393B', accent: '#1D1A1C', iris: '#4A2E1C' },
  },
  // Mèo mướp: second = ngực, mõm, tất sáng; accent = sọc sẫm.
  kitten: {
    orange:      { base: '#E8A35A', second: '#F8E8D0', accent: '#B8682A', iris: '#C98A2C' },
    tuxedo:      { base: '#2E2C31', second: '#F7F4EF', accent: '#1D1B20', iris: '#9DB53C' },
    gray_tabby:  { base: '#B3ADA3', second: '#E3DDD2', accent: '#55504A', iris: '#8FAF4A' },
    calico:      { base: '#F7F0E6', second: '#E0954A', accent: '#3A3330', iris: '#6FA046' },
    brown_tabby: { base: '#B4956C', second: '#E6D5B8', accent: '#4B3826', iris: '#7FA548' },
  },
  // Thỏ: second = bụng, viền mắt sáng (Hà Lan: mảng sẫm); accent = lòng tai.
  bunny: {
    gray:      { base: '#94949C', second: '#CDCDD2', accent: '#D9A9A6', iris: '#3F3A3C' },
    sand:      { base: '#D9BA90', second: '#F0E2CB', accent: '#EDBFAE', iris: '#5A3B26' },
    agouti:    { base: '#A58F74', second: '#DACDB8', accent: '#E3B4A6', iris: '#4A3222' },
    dutch:     { base: '#F7F3EC', second: '#4A4145', accent: '#E8B7AE', iris: '#4A3222' },
    white:     { base: '#F8F5F0', second: '#ECE5DC', accent: '#F2B9B4', iris: '#6E8FB5' },
  },
  // Gấu trúc thường (đen trắng, ba sắc trắng) và gấu trúc Tần Lĩnh (nâu, hai sắc). second = vùng sẫm.
  panda: {
    classic:   { base: '#F6F1E8', second: '#2A272C', accent: '#4A4248', iris: '#3F2A1E' },
    snow:      { base: '#FBF9F5', second: '#3B3A44', accent: '#5A5662', iris: '#3F2A1E' },
    cream:     { base: '#F3E8D2', second: '#3A3230', accent: '#5C4E48', iris: '#3B2417' },
    qinling:   { base: '#EDDFC8', second: '#7A5238', accent: '#5C3C28', iris: '#3B2417' },
    cocoa:     { base: '#F4E9D8', second: '#9A7350', accent: '#74543A', iris: '#4A2E1C' },
  },
  // Cáo đỏ (ba tông), cáo bạc, cáo tuyết. second = yếm, chót đuôi; accent = tất, viền tai.
  fox: {
    red:       { base: '#D8743A', second: '#F8F1E6', accent: '#2B2322', iris: '#B9812F' },
    amber:     { base: '#E2954F', second: '#FBF3E4', accent: '#3A2A24', iris: '#C08A34' },
    cross:     { base: '#A8663E', second: '#E9D9C2', accent: '#2A2224', iris: '#B27E2E' },
    silver:    { base: '#5A5C63', second: '#C9CBD0', accent: '#1F1E22', iris: '#C79A3A' },
    arctic:    { base: '#F5F4F1', second: '#E4E8EE', accent: '#8C8F99', iris: '#6C8FB0' },
  },
} as const satisfies Record<PetId, Record<string, Coat>>;
