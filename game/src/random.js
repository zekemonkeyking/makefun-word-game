// Seeded random numbers for HOT LETTER: the same seed always deals the
// same grid, so a screenshot staged with ?seed=7 looks the same every run.
export function createRandom(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return {
    // Float in [0, 1).
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Integer in [0, n).
    int(n) {
      return Math.floor(this.next() * n);
    },
    // One item from an array.
    pick(items) {
      return items[this.int(items.length)];
    },
    // Fisher-Yates shuffle, in place.
    shuffle(items) {
      for (let i = items.length - 1; i > 0; i -= 1) {
        const j = this.int(i + 1);
        const tmp = items[i];
        items[i] = items[j];
        items[j] = tmp;
      }
      return items;
    },
  };
}

// Letter bag, roughly English frequency, so the grid usually spells
// something. Rare letters still show up: they are worth bonus points.
export const LETTER_BAG =
  "EEEEEEEEAAAAAAIIIIIOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ";
