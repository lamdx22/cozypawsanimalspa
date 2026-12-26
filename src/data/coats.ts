// Copied from docs/LEVELS.md (block 3).
import type { PetId } from './levels';

export interface Coat {
  base: string;
  second: string;
  accent: string;
  iris: string;
  /** Màu bụi khi bé bẩn, chỉ cho bộ lông mà bụi nâu thường bị chìm vào. */
  dust?: string;
}

export const COATS = {
  // Chó golden con: kem, mật, vàng, đỏ, và một bé nâu sô-cô-la. second = tai và lưng sẫm hơn, accent = ngực và mõm sáng.
  puppy: {
    cream:     { base: '#F2E4CC', second: '#DEC49C', accent: '#FBF4E8', iris: '#5B3A24' },
    honey:     { base: '#E9C996', second: '#CFA061', accent: '#F7E8CD', iris: '#6A4326' },
    gold:      { base: '#DDB072', second: '#BC8443', accent: '#F2DAB0', iris: '#5A3620' },
    red:       { base: '#C98A50', second: '#9C5C30', accent: '#E6BA8A', iris: '#4A2C1A', dust: '#A89B8B' },
    chocolate: { base: '#80563C', second: '#5C3A28', accent: '#A57A5A', iris: '#8A6A35' },
  },
  // Pug: vàng nâu nhiều tông, bạc, đen. second = mặt nạ và tai đen; accent = ngực sáng.
  pug: {
    fawn:      { base: '#E6C79A', second: '#3A2E2D', accent: '#FBEBD3', iris: '#3A2418' },
    apricot:   { base: '#DCA76C', second: '#3A2B27', accent: '#F3D6AE', iris: '#3A2418' },
    cream:     { base: '#EBDABF', second: '#43362F', accent: '#FBF3E6', iris: '#4A2E1C' },
    silver:    { base: '#CDC7BC', second: '#363130', accent: '#EFEBE4', iris: '#3F2A1C' },
    black:     { base: '#2F2B2D', second: '#1D1A1C', accent: '#4A4446', iris: '#4A2E1C' },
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
    red:       { base: '#D8743A', second: '#FBF3E6', accent: '#2B2322', iris: '#C98E2E' },
    amber:     { base: '#E2954F', second: '#FBF3E4', accent: '#3A2A24', iris: '#C08A34' },
    cross:     { base: '#A8663E', second: '#E9D9C2', accent: '#2A2224', iris: '#B27E2E' },
    silver:    { base: '#5A5C63', second: '#C9CBD0', accent: '#1F1E22', iris: '#C79A3A' },
    arctic:    { base: '#F5F4F1', second: '#E4E8EE', accent: '#8C8F99', iris: '#6C8FB0' },
  },
  // Golden (bộ 2): second = tai, lưng, đuôi sẫm hơn; accent = ngực, mõm, tất sáng.
  golden: {
    honey:     { base: '#F0C98D', second: '#C98B4C', accent: '#FCEBD3', iris: '#9C602F' },
    cream:     { base: '#F6E6CB', second: '#DDBE92', accent: '#FFF8EC', iris: '#8A5730' },
    red:       { base: '#CF8A4A', second: '#9A5426', accent: '#EFC796', iris: '#7E4A22' },
  },
  // Mèo mướp (bộ 2): second = ngực, mõm, tất sáng; accent = sọc.
  tabby: {
    brown:     { base: '#B9A084', second: '#F6ECDD', accent: '#4A392E', iris: '#A8A64E' },
    silver:    { base: '#BFC0C2', second: '#F7F6F3', accent: '#4B4C52', iris: '#7FA860' },
    ginger:    { base: '#E9AE6C', second: '#FBEFDC', accent: '#B4642C', iris: '#B98A34' },
  },
  // Cừu con: second = mặt, tai, chân; accent = lòng tai, mõm.
  lamb: {
    cream:     { base: '#FBF5EA', second: '#E3BF9C', accent: '#F6DECB', iris: '#9A6630' },
    blackface: { base: '#F3EADB', second: '#4A3F3D', accent: '#8C6A66', iris: '#8A5A30' },
    cocoa:     { base: '#A98566', second: '#6E5140', accent: '#C99A8C', iris: '#7A5230', dust: '#C4B9A8' },
  },
  // Nhím con: base = lông nền dưới gai; second = mặt, bụng, chót gai (thân gai là second sẫm đi); accent = lòng tai, bàn tay, bàn chân.
  hedgehog: {
    brown:     { base: '#8C6A53', second: '#F8EAD4', accent: '#E7AE98', iris: '#4A2C1C' },
    snow:      { base: '#CDB7A2', second: '#FFF8EE', accent: '#F2BDB0', iris: '#7A3A32' },
    chestnut:  { base: '#7A4428', second: '#EBCB9E', accent: '#D8957A', iris: '#4A2C1C' },
  },
  // Rùa con: base = da; second = mai; accent = viền mai, yếm, mõm, vảy chân.
  turtle: {
    moss:      { base: '#8CC873', second: '#B56E38', accent: '#F8E2A4', iris: '#8A5426' },
    sea:       { base: '#8FC7B4', second: '#4F7F7A', accent: '#CFE0B4', iris: '#3F3A5A' },
    sand:      { base: '#D8C48E', second: '#A8743F', accent: '#F0DDA6', iris: '#5A3A22' },
  },
  // Cánh cụt con: base = lưng, cánh; second = mũ sẫm trên đầu; accent = bụng, mặt trắng.
  penguin: {
    gray:      { base: '#A3AABB', second: '#25232E', accent: '#FFFCF5', iris: '#7A5230' },
    slate:     { base: '#5E6A7C', second: '#2A2E38', accent: '#F4F4F2', iris: '#5A3A26' },
    cocoa:     { base: '#A88A70', second: '#5C4434', accent: '#F6EADA', iris: '#4A3020' },
  },
  // Chó lông dài: second = mảng vá và tai sẫm; accent = chót tai, viền mắt.
  shihtzu: {
    gold:      { base: '#FCF5EA', second: '#9E6539', accent: '#54362A', iris: '#7A4622' },
    gray:      { base: '#EDEAE6', second: '#77757C', accent: '#3C3A42', iris: '#3F2C22' },
    caramel:   { base: '#E3BC8C', second: '#8A5A36', accent: '#4A2E20', iris: '#4A3020' },
  },
} as const satisfies Record<PetId, Record<string, Coat>>;
