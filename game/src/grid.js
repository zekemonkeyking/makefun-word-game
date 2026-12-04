// The letter grid: deal it, search it, refill it, and always keep at
// least one word on it that carries the hot letter, so the player is
// never stuck staring at a dead board.
import { LETTER_BAG } from "./random.js";

export const GRID_SIZE = 5;
export const CELLS = GRID_SIZE * GRID_SIZE;

export function rowOf(index) {
  return Math.floor(index / GRID_SIZE);
}
export function colOf(index) {
  return index % GRID_SIZE;
}
export function isAdjacent(a, b) {
  const dr = Math.abs(rowOf(a) - rowOf(b));
  const dc = Math.abs(colOf(a) - colOf(b));
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

// A trie of the playable words (3 to 8 letters). The solver walks the
// grid against it, so it never explores a prefix no word can extend.
export function buildTrie(words) {
  const root = { word: null, children: new Map() };
  for (const word of words) {
    if (word.length < 3 || word.length > 8) continue;
    let node = root;
    for (const ch of word) {
      let next = node.children.get(ch);
      if (!next) {
        next = { word: null, children: new Map() };
        node.children.set(ch, next);
      }
      node = next;
    }
    node.word = word;
  }
  return root;
}

// Every word on the grid (each with one path), newest first by length.
// Stops at `limit` so a crowded board does not stall the game.
export function findWords(grid, trie, limit = 240) {
  const found = [];
  const seen = new Set();
  const path = [];
  const used = new Array(CELLS).fill(false);
  function walk(index, node) {
    if (found.length >= limit) return;
    // The grid holds capitals, the trie holds lower case.
    const ch = grid[index].toLowerCase();
    const next = node.children.get(ch);
    if (!next) return;
    used[index] = true;
    path.push(index);
    if (next.word && !seen.has(next.word)) {
      seen.add(next.word);
      found.push({ word: next.word, path: [...path] });
    }
    if (path.length < 8) {
      for (let d = -1; d <= 1; d += 1) {
        for (let e = -1; e <= 1; e += 1) {
          if (d === 0 && e === 0) continue;
          const r = rowOf(index) + d;
          const c = colOf(index) + e;
          if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
          const n = r * GRID_SIZE + c;
          if (!used[n]) walk(n, next);
        }
      }
    }
    path.pop();
    used[index] = false;
  }
  for (let i = 0; i < CELLS; i += 1) walk(i, trie);
  found.sort((a, b) => b.word.length - a.word.length);
  return found;
}

// Can this exact word be traced on the grid? Used to check a player's
// pick before the dictionary even gets a say.
export function canTrace(grid, word) {
  const letters = word.split("");
  const used = new Array(CELLS).fill(false);
  function walk(index, depth) {
    if (grid[index] !== letters[depth]) return false;
    if (depth === letters.length - 1) return true;
    used[index] = true;
    for (let d = -1; d <= 1; d += 1) {
      for (let e = -1; e <= 1; e += 1) {
        if (d === 0 && e === 0) continue;
        const r = rowOf(index) + d;
        const c = colOf(index) + e;
        if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
        const n = r * GRID_SIZE + c;
        if (!used[n] && walk(n, depth + 1)) return true;
      }
    }
    used[index] = false;
    return false;
  }
  for (let i = 0; i < CELLS; i += 1) {
    if (grid[i] === letters[0] && walk(i, 0)) return true;
  }
  return false;
}

export function dealGrid(rng) {
  const grid = [];
  for (let i = 0; i < CELLS; i += 1) {
    grid.push(LETTER_BAG[rng.int(LETTER_BAG.length)]);
  }
  return grid;
}

// Write a word onto the grid along a wandering adjacent path, so the
// board always holds at least one way forward.
export function stampWord(grid, word, rng) {
  const letters = word.toUpperCase().split("");
  const starts = [];
  for (let i = 0; i < CELLS; i += 1) starts.push(i);
  rng.shuffle(starts);
  for (const start of starts) {
    const path = [start];
    const used = new Set([start]);
    let ok = true;
    for (let step = 1; step < letters.length; step += 1) {
      const last = path[path.length - 1];
      const neighbours = [];
      for (let d = -1; d <= 1; d += 1) {
        for (let e = -1; e <= 1; e += 1) {
          if (d === 0 && e === 0) continue;
          const r = rowOf(last) + d;
          const c = colOf(last) + e;
          if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
          const n = r * GRID_SIZE + c;
          if (!used.has(n)) neighbours.push(n);
        }
      }
      if (neighbours.length === 0) {
        ok = false;
        break;
      }
      const next = neighbours[rng.int(neighbours.length)];
      path.push(next);
      used.add(next);
    }
    if (!ok) continue;
    for (let step = 0; step < letters.length; step += 1) {
      grid[path[step]] = letters[step];
    }
    return path;
  }
  return null;
}

// Make sure the board holds a word with the hot letter in it. If it
// does not, stamp one in from the dictionary.
export function ensurePlayable(grid, trie, words, hot, rng) {
  const onBoard = findWords(grid, trie, 240);
  if (onBoard.some((entry) => entry.word.includes(hot.toLowerCase()))) return true;
  const candidates = words.filter(
    (w) => w.length >= 3 && w.length <= 6 && w.includes(hot.toLowerCase()),
  );
  for (let tries = 0; tries < 12 && candidates.length > 0; tries += 1) {
    const word = candidates[rng.int(candidates.length)];
    if (stampWord(grid, word, rng)) return true;
  }
  return false;
}

// Burn the used tiles: the letters above fall down and fresh letters
// drop in at the top of each column.
export function refill(grid, usedCells, rng) {
  const used = new Set(usedCells);
  for (let c = 0; c < GRID_SIZE; c += 1) {
    const kept = [];
    for (let r = GRID_SIZE - 1; r >= 0; r -= 1) {
      const index = r * GRID_SIZE + c;
      if (!used.has(index)) kept.push(grid[index]);
    }
    let r = GRID_SIZE - 1;
    for (const letter of kept) {
      grid[r * GRID_SIZE + c] = letter;
      r -= 1;
    }
    while (r >= 0) {
      grid[r * GRID_SIZE + c] = LETTER_BAG[rng.int(LETTER_BAG.length)];
      r -= 1;
    }
  }
}
