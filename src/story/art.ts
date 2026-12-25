// Pictures of the story: the place of each chapter and the icon of each kind of trouble.
const icons = import.meta.glob<string>('../assets/icons/q_*.webp', { eager: true, query: '?url', import: 'default' });
const scenes = import.meta.glob<string>('../assets/story/ch*.webp', { eager: true, query: '?url', import: 'default' });

/** Sky, ground and one warm accent per chapter (LEVELS.md section 6): a stand-in while a picture is missing. */
const TONES = [
  ['#FFE9B8', '#9CCB6B', '#D9634F'],
  ['#DCEFB4', '#5E8F56', '#9A6B45'],
  ['#8FDDE3', '#F6DFAE', '#FF9A7B'],
  ['#6C5AA8', '#8E6BB4', '#FFC35A'],
  ['#F9C2C8', '#E6F2FB', '#FFD27A'],
];

const data = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const paw = data('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="#f48c86"><ellipse cx="24" cy="31" rx="11" ry="9"/><circle cx="10" cy="21" r="5"/><circle cx="19" cy="12" r="5.500"/><circle cx="30" cy="12" r="5.500"/><circle cx="38" cy="21" r="5"/></svg>');

/** Where the pets of a chapter were found. `chapter` counts from 0. */
export function sceneSrc(chapter: number): string {
  const made = scenes[`../assets/story/ch${chapter + 1}.webp`];
  if (made) return made;
  const [sky, ground, warm] = TONES[chapter] ?? TONES[0];
  return data(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fff6ec"/></linearGradient></defs>` +
    `<rect width="640" height="480" fill="url(#s)"/><circle cx="500" cy="110" r="46" fill="${warm}"/><ellipse cx="130" cy="420" rx="330" ry="170" fill="${ground}" opacity=".7"/>` +
    `<ellipse cx="540" cy="440" rx="340" ry="180" fill="${ground}" opacity=".85"/><ellipse cx="320" cy="520" rx="520" ry="190" fill="${ground}"/></svg>`,
  );
}

/** The icons that take on the colour of what is really in the fur: their middle tone, and the least light they keep (candy
 * is clear and never looks as dark as its tint). */
const TONE: Partial<Record<string, { tone: string; least: number }>> = { leaf: { tone: '#67B748', least: 0 }, goo: { tone: '#FE4FA3', least: 0.74 }, film: { tone: '#25b8d9', least: 0 } };

/** Turns the leaf or the candy of a quest icon into the colour the level gives it; none for all other icons. */
export function iconFilter(icon: string, color: string | undefined): string {
  const plain = TONE[icon];
  if (!plain || !color) return '';
  const of = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), max = Math.max(r, g, b), d = max - Math.min(r, g, b) || 1;
    const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { hue: hue * 60, light: 0.213 * r + 0.715 * g + 0.072 * b };
  };
  const from = of(plain.tone), to = of(color);
  return `hue-rotate(${Math.round(to.hue - from.hue)}deg) saturate(1.3) brightness(${Math.max(plain.least, to.light / from.light).toFixed(2)})`;
}

/** The trouble a quest is about: `mud`, `cut`, `fever`... */
export function questIcon(type: string): string {
  return icons[`../assets/icons/q_${type}.webp`] ?? paw;
}
