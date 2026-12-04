// HOT LETTER, the rules in one place. No DOM here: this file only knows
// the board, the clock and the score, so it can be tested on its own.
//
// The twist: every word you spell must carry the HOT letter. Score a
// word and the hot letter becomes that word's last letter, so every word
// you play chooses the letter your next word must carry.
import { WORD_SET } from "./words.js";
import {
  buildTrie,
  canTrace,
  dealGrid,
  ensurePlayable,
  findWords,
  isAdjacent,
  refill,
} from "./grid.js";
import { WORDS } from "./words.js";

export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const RARE_LETTERS = new Set(["J", "Q", "X", "Z"]);
export const HOT_STARTERS = "AEINORSTLC".split("");

const BASE_POINTS = { 3: 10, 4: 15, 5: 25, 6: 40, 7: 60, 8: 90 };

export function pointsFor(word) {
  const upper = word.toUpperCase();
  let points = BASE_POINTS[Math.min(upper.length, 8)] ?? 90;
  for (const ch of upper) {
    if (RARE_LETTERS.has(ch)) points += 5;
  }
  return points;
}

export function rankTitle(score) {
  if (score >= 500) return "LEXICON LEGEND";
  if (score >= 350) return "HOT LETTER HERO";
  if (score >= 220) return "WORD SMITH";
  if (score >= 120) return "LETTER KINDLER";
  return "WARM-UP WIZARD";
}

export class HotLetterGame {
  constructor(rng) {
    this.rng = rng;
    this.trie = buildTrie(WORDS);
    this.screen = "title";
    this.grid = dealGrid(rng);
    this.hot = "E";
    this.score = 0;
    this.streak = 0;
    this.combo = 1;
    this.timeLeft = ROUND_SECONDS;
    this.hintsLeft = 3;
    this.hintPath = null;
    this.selection = [];
    this.message = { text: "Trace a word on the grid.", kind: "info" };
    this.foundWords = [];
    this.bestWord = null;
    this.lastScoredAt = -100;
    this.elapsed = 0;
    this.best = 0;
  }

  wordOfSelection() {
    return this.selection.map((i) => this.grid[i]).join("");
  }

  start(best = 0) {
    this.best = best;
    this.grid = dealGrid(this.rng);
    this.hot = this.rng.pick(HOT_STARTERS);
    ensurePlayable(this.grid, this.trie, WORDS, this.hot, this.rng);
    this.score = 0;
    this.streak = 0;
    this.combo = 1;
    this.timeLeft = ROUND_SECONDS;
    this.hintsLeft = 3;
    this.hintPath = null;
    this.selection = [];
    this.foundWords = [];
    this.bestWord = null;
    this.lastScoredAt = -100;
    this.elapsed = 0;
    this.screen = "play";
    this.message = {
      text: `Every word must carry the hot letter ${this.hot}.`,
      kind: "info",
    };
  }

  select(index) {
    if (this.screen !== "play") return false;
    const at = this.selection.indexOf(index);
    if (at >= 0) {
      // Tapping a tile already in the word trims the word back to it.
      this.selection = this.selection.slice(0, at + 1);
      return true;
    }
    if (this.selection.length === 0) {
      this.selection = [index];
      return true;
    }
    const last = this.selection[this.selection.length - 1];
    if (!isAdjacent(last, index)) return false;
    this.selection.push(index);
    return true;
  }

  // Keyboard play: typing a letter grabs the nearest unused tile next
  // to the word so far that carries it.
  typeLetter(ch) {
    if (this.screen !== "play") return false;
    const upper = ch.toUpperCase();
    const last = this.selection.length
      ? this.selection[this.selection.length - 1]
      : null;
    const candidates = [];
    for (let i = 0; i < this.grid.length; i += 1) {
      if (this.grid[i] !== upper) continue;
      if (this.selection.includes(i)) continue;
      if (last === null || isAdjacent(last, i)) candidates.push(i);
    }
    if (candidates.length === 0) return false;
    candidates.sort((a, b) => {
      if (last === null) return a - b;
      const da = Math.abs(a - last);
      const db = Math.abs(b - last);
      return da - db;
    });
    this.selection.push(candidates[0]);
    return true;
  }

  backspace() {
    this.selection.pop();
  }

  clearSelection() {
    this.selection = [];
  }

  submit() {
    if (this.screen !== "play") return null;
    const word = this.wordOfSelection();
    const path = [...this.selection];
    this.clearSelection();
    this.hintPath = null;
    if (word.length < MIN_WORD) {
      this.message = { text: "Too short — words need 3 letters.", kind: "bad" };
      return { ok: false, word, reason: "short" };
    }
    if (!WORD_SET.has(word.toLowerCase()) || !canTrace(this.grid, word)) {
      this.streak = 0;
      this.combo = 1;
      this.message = { text: `"${word}" is not in the word list.`, kind: "bad" };
      return { ok: false, word, reason: "unknown" };
    }
    if (!word.includes(this.hot)) {
      this.streak = 0;
      this.combo = 1;
      this.message = {
        text: `COLD! "${word}" has no ${this.hot} — every word needs the hot letter.`,
        kind: "bad",
      };
      return { ok: false, word, reason: "cold" };
    }
    const base = pointsFor(word);
    const fast = this.elapsed - this.lastScoredAt <= 10;
    this.streak = fast ? this.streak + 1 : 1;
    this.combo = Math.min(this.streak, 3);
    const points = base * this.combo;
    this.score += points;
    this.lastScoredAt = this.elapsed;
    this.foundWords.unshift({ word, points });
    if (!this.bestWord || points > this.bestWord.points) {
      this.bestWord = { word, points };
    }
    this.hot = word[word.length - 1];
    refill(this.grid, path, this.rng);
    ensurePlayable(this.grid, this.trie, WORDS, this.hot, this.rng);
    const comboText = this.combo > 1 ? ` COMBO x${this.combo}!` : "";
    this.message = {
      text: `${word} +${points}!${comboText} Hot letter is now ${this.hot}.`,
      kind: "good",
    };
    return { ok: true, word, points, combo: this.combo, hot: this.hot, used: path };
  }

  hint() {
    if (this.screen !== "play" || this.hintsLeft <= 0) return null;
    const options = findWords(this.grid, this.trie, 240).filter((entry) =>
      entry.word.includes(this.hot.toLowerCase()),
    );
    if (options.length === 0) return null;
    options.sort((a, b) => b.word.length - a.word.length);
    const pick = options[this.rng.int(Math.min(5, options.length))];
    this.hintsLeft -= 1;
    this.hintPath = pick.path;
    this.message = {
      text: `Hint: a ${pick.word.length}-letter word is glowing. (${this.hintsLeft} left)`,
      kind: "info",
    };
    return pick;
  }

  tick(dt) {
    if (this.screen !== "play") return;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.screen = "over";
      this.clearSelection();
      this.message = { text: "Time! How hot did you get?", kind: "info" };
    }
  }

  pause() {
    if (this.screen === "play") this.screen = "paused";
  }

  resume() {
    if (this.screen === "paused") this.screen = "play";
  }
}
