// Boot and the one loop: the clock ticks, the renderer paints, and the
// buttons and keys drive the game. ?seed=N fixes the deal, and
// ?shot=start|play|end (with &seed=N) stages one scene for a screenshot
// instead of running the loop, then sets window.__shotReady.
import { createRandom } from "./random.js";
import { HotLetterGame } from "./game.js";
import { createUI } from "./ui.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const seed = Number.isInteger(seedParam)
  ? seedParam
  : Math.floor(Math.random() * 4294967296);

const game = new HotLetterGame(createRandom(seed));
const ui = createUI(game);
const status = document.getElementById("status");

function announce(message) {
  status.textContent = message;
}

function startGame() {
  game.start(ui.readBest());
  blurActive();
  ui.render();
  announce(`Playing. Hot letter ${game.hot}. 90 seconds.`);
}

function blurActive() {
  const el = document.activeElement;
  if (el && typeof el.blur === "function") el.blur();
}

function endGame() {
  const best = Math.max(game.best, game.score);
  ui.saveBest(best);
  game.best = best;
  ui.render();
  announce(`Time! Score ${game.score}. Best ${best}.`);
}

function submitWord() {
  const result = game.submit();
  if (!result) return;
  ui.beep(result.ok);
  if (result.ok) announce(`${result.word}, plus ${result.points} points.`);
  else announce(game.message.text);
  blurActive();
  ui.render();
}

function runShot(name) {
  const scene = stageShot(name, game, ui);
  let painted = 0;
  function paint() {
    ui.render();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return scene;
}

function runGame() {
  let last = performance.now();

  document.getElementById("btn-start").addEventListener("click", startGame);
  document.getElementById("btn-again").addEventListener("click", startGame);
  document.getElementById("btn-resume").addEventListener("click", () => {
    game.resume();
    ui.render();
  });
  document.getElementById("btn-pause").addEventListener("click", () => {
    if (game.screen === "play") game.pause();
    else if (game.screen === "paused") game.resume();
    ui.render();
  });
  document.getElementById("btn-submit").addEventListener("click", submitWord);
  document.getElementById("btn-clear").addEventListener("click", () => {
    game.clearSelection();
    ui.render();
  });
  document.getElementById("btn-hint").addEventListener("click", () => {
    if (game.hint()) {
      ui.flashHint();
      ui.render();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === "Enter") {
      event.preventDefault();
      if (game.screen === "title" || game.screen === "over") startGame();
      else if (game.screen === "paused") game.resume();
      else submitWord();
      ui.render();
      return;
    }
    // Space pauses mid-game (and starts, or resumes, elsewhere). It is
    // not a letter, so it can never be typed into a word by mistake.
    if (key === " ") {
      event.preventDefault();
      if (game.screen === "title" || game.screen === "over") startGame();
      else if (game.screen === "paused") game.resume();
      else if (game.screen === "play") game.pause();
      ui.render();
      return;
    }
    // Tab hints. H and P are letters a player types, so they cannot
    // double as shortcuts.
    if (key === "Tab") {
      event.preventDefault();
      if (game.screen === "play" && game.hint()) {
        ui.flashHint();
        ui.render();
      }
      return;
    }
    if (game.screen !== "play") return;
    if (/^[a-zA-Z]$/.test(key)) {
      if (game.typeLetter(key)) ui.render();
    } else if (key === "Backspace") {
      game.backspace();
      ui.render();
    } else if (key === "Escape") {
      game.clearSelection();
      ui.render();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.screen === "play") {
      game.pause();
      ui.render();
    }
  });

  game.best = ui.readBest();
  ui.render();
  announce("Hot Letter. Press Enter or click Start to play.");

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (game.screen === "play") {
      const was = game.screen;
      game.tick(dt);
      if (game.screen === "over" && was === "play") endGame();
      else ui.render();
    }
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
