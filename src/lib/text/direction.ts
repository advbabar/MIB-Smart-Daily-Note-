export type Direction = 'rtl' | 'ltr';

const STRONG = /\p{L}/u;
const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/** Direction of one block, taken from its first letter. */
export function direction(text: string): Direction {
  const first = text.match(STRONG)?.[0];
  return first && RTL.test(first) ? 'rtl' : 'ltr';
}
