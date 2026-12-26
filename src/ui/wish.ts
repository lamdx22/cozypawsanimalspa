// What the pet longs for, drawn into its thought bubble: the bowl with the colour in it, and as a hint the shapes of the bottles.
import { PAINT, type Paint } from '../data/puzzles';

/** The shapes on the bottles, 24 wide. */
const SHAPE: Record<Paint, string> = {
  red: 'M12 21C5 15.5 2 12 2 8a5.2 5.2 0 0 1 10-2 5.2 5.2 0 0 1 10 2c0 4-3 7.500-10 13Z',
  yellow: 'M12 2l3 6.600 7 .8-5.200 4.900 1.400 7.100L12 17.900l-6.200 3.500 1.400-7.100L2 9.400l7-.8Z',
  blue: 'M12 2c4 5.500 7 8.600 7 12.500a7 7 0 0 1-14 0C5 10.600 8 7.500 12 2Z',
};

/** `shapes`: the bottles it takes, none as long as the player is to find out. */
export function wishSvg(color: string, shapes: readonly Paint[]): string {
  const bowl = `<path d="M7 26c0 18 11 28 25 28s25-10 25-28Z" fill="#ffd9e6"/><ellipse cx="32" cy="26" rx="26" ry="9" fill="#ff8fb5"/><ellipse cx="32" cy="26.500" rx="22" ry="6.600" fill="${color}"/><ellipse cx="24" cy="24.500" rx="6" ry="1.700" fill="#fff" opacity=".55"/><g fill="#4a2333"><circle cx="25" cy="41" r="2.300"/><circle cx="39" cy="41" r="2.300"/></g><path d="M28.500 44.500q3.500 3.500 7 0" fill="none" stroke="#4a2333" stroke-width="1.800" stroke-linecap="round"/>`;
  if (!shapes.length) return `<svg viewBox="0 0 64 64">${bowl}</svg>`;
  const each = shapes.length > 2 ? 19 : 29, from = 32 - (shapes.length * each) / 2;
  const row = shapes.map((p, i) => `<path transform="translate(${from + i * each + (each - 27) / 2} 31) scale(1.12)" d="${SHAPE[p]}" fill="${PAINT[p]}" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>`).join('');
  return `<svg viewBox="0 0 64 64"><g transform="translate(14.700 -9) scale(.54)">${bowl}</g>${row}</svg>`;
}
