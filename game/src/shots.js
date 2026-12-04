// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh board with a fixed seed, steered by the
// solver (it picks real words off the grid), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { WORDS } from "./words.js";
import {
  dealGrid,
  ensurePlayable,
} from "./grid.js";
import { findWords } from "./grid.js";
import { HOT_STARTERS } from "./game.js";

// One real word off the board, preferring a mid-length one so the shot
// looks like a person playing, not a dictionary dump.
function pickWord(game, index) {
  const options = findWords(game.grid, game.trie, 240).filter((entry) =>
    entry.word.includes(game.hot.toLowerCase()),
  );
  if (options.length === 0) return null;
  return options[Math.min(index, options.length - 1)];
}

function playWords(game, count) {
  for (let i = 0; i < count; i += 1) {
    const pick = pickWord(game, 1 + (i % 3));
    if (!pick) return false;
    game.selection = [...pick.path];
    const result = game.submit();
    if (!result || !result.ok) return false;
    game.tick(1.5);
    if (game.screen !== "play") return false;
  }
  return true;
}

// Set `game` to the named scene and return the screen to show.
export function stageShot(name, game, ui) {
  if (name === "play") {
    game.start(120);
    playWords(game, 5);
    game.timeLeft = 47;
    // Leave a word half-traced, the way a player looks mid-move.
    const next = pickWord(game, 2);
    if (next) game.selection = [...next.path];
    return { screen: "play" };
  }
  if (name === "end") {
    game.start(120);
    let played = 0;
    while (game.score < 210 && played < 25 && game.screen === "play") {
      if (!playWords(game, 1)) break;
      played += 1;
    }
    game.tick(90);
    game.best = Math.max(120, game.score);
    return { screen: "over" };
  }
  // Start: a fresh board behind the title card, with a hot letter the
  // board can actually play.
  game.grid = dealGrid(game.rng);
  game.hot = game.rng.pick(HOT_STARTERS);
  ensurePlayable(game.grid, game.trie, WORDS, game.hot, game.rng);
  game.best = 120;
  game.screen = "title";
  game.message = {
    text: `Every word must carry the hot letter ${game.hot}.`,
    kind: "info",
  };
  return { screen: "title" };
}
