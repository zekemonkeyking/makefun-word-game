// HOT LETTER on screen: the DOM, the tiles, the drag, the toasts and the
// overlays. It reads the game and paints it; it never owns the rules.
import { GRID_SIZE, rowOf, colOf } from "./grid.js";
import { rankTitle } from "./game.js";

const $ = (id) => document.getElementById(id);

export function createUI(game) {
  const gridEl = $("grid");
  const tiles = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.dataset.index = String(i);
    tile.setAttribute("aria-label", `Tile ${i + 1}`);
    gridEl.appendChild(tile);
    tiles.push(tile);
  }

  let lastGrid = "";
  let dragging = false;
  let dragged = false;
  let hintTimer = null;
  let audio = null;

  function beep(ok) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") void audio.resume();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = ok ? 660 : 180;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.09);
    } catch {
      // Sound is garnish: a browser without audio still plays.
    }
  }

  function paintTiles() {
    const gridKey = game.grid.join("");
    const selected = new Set(game.selection);
    const hinted = new Set(game.hintPath ?? []);
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      if (gridKey !== lastGrid) tile.textContent = game.grid[i];
      tile.classList.toggle("selected", selected.has(i));
      tile.classList.toggle("hot", game.grid[i] === game.hot);
      tile.classList.toggle("hint", hinted.has(i));
      tile.classList.toggle(
        "picked",
        selected.has(i) && i === game.selection[game.selection.length - 1],
      );
      tile.setAttribute(
        "aria-label",
        `Tile ${rowOf(i) + 1},${colOf(i) + 1}: ${game.grid[i]}`,
      );
    }
    lastGrid = gridKey;
  }

  function render() {
    $("hot-letter").textContent = game.hot;
    $("score").textContent = String(game.score);
    $("best-score").textContent = String(Math.max(game.best, game.score));
    const seconds = Math.ceil(game.timeLeft);
    $("time-left").textContent = `${seconds}s`;
    const bar = $("time-bar-fill");
    bar.style.width = `${Math.max(0, (game.timeLeft / 90) * 100)}%`;
    bar.classList.toggle("low", game.timeLeft <= 10);
    $("streak").textContent = `x${game.combo}`;
    $("streak-note").textContent =
      game.streak >= 2 ? `${game.streak} in a row — keep it burning!` : "Score fast words to build a combo.";
    $("hints-left").textContent = String(game.hintsLeft);
    $("btn-hint").disabled = game.hintsLeft <= 0 || game.screen !== "play";

    const word = game.wordOfSelection();
    $("current-word").textContent = word || "Trace a word…";
    $("current-word").classList.toggle("has-hot", word.includes(game.hot));
    $("current-word").classList.toggle("empty", word.length === 0);

    const message = $("message");
    message.textContent = game.message.text;
    message.className = `message ${game.message.kind}`;

    const list = $("found-list");
    list.innerHTML = "";
    for (const entry of game.foundWords.slice(0, 8)) {
      const li = document.createElement("li");
      li.innerHTML = `<b>${entry.word}</b><span>+${entry.points}</span>`;
      list.appendChild(li);
    }
    if (game.foundWords.length === 0) {
      const li = document.createElement("li");
      li.className = "dim";
      li.textContent = "No words yet — the grid is waiting.";
      list.appendChild(li);
    }

    paintTiles();

    $("overlay-title").classList.toggle("show", game.screen === "title");
    $("overlay-paused").classList.toggle("show", game.screen === "paused");
    $("overlay-over").classList.toggle("show", game.screen === "over");
    if (game.screen === "over") {
      $("final-rank").textContent = rankTitle(game.score);
      $("final-score").textContent = String(game.score);
      $("final-best").textContent = String(Math.max(game.best, game.score));
      $("final-best-word").textContent = game.bestWord
        ? `${game.bestWord.word} (+${game.bestWord.points})`
        : "—";
      $("final-count").textContent = String(game.foundWords.length);
      const words = game.foundWords.map((w) => w.word).join(" · ");
      $("final-words").textContent = words || "No words scored.";
    }
    if (game.screen === "title") {
      $("title-best").textContent = String(game.best);
    }
  }

  function flashHint() {
    if (hintTimer) window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => {
      game.hintPath = null;
      render();
    }, 3000);
  }

  // Drag to trace a word; a plain click just adds one tile.
  gridEl.addEventListener("pointerdown", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) return;
    event.preventDefault();
    dragging = true;
    dragged = false;
    game.select(Number(tile.dataset.index));
    render();
  });
  gridEl.addEventListener("pointerover", (event) => {
    if (!dragging) return;
    const tile = event.target.closest(".tile");
    if (!tile) return;
    const before = game.selection.length;
    if (game.select(Number(tile.dataset.index)) && game.selection.length !== before) {
      dragged = true;
      render();
    }
  });
  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    if (dragged && game.selection.length >= 3) {
      const result = game.submit();
      if (result) beep(result.ok);
      render();
    }
  });

  return {
    render,
    beep,
    flashHint,
    readBest() {
      try {
        return Number.parseInt(window.localStorage.getItem("hotletter.best") ?? "0", 10) || 0;
      } catch {
        return 0;
      }
    },
    saveBest(value) {
      try {
        window.localStorage.setItem("hotletter.best", String(value));
      } catch {
        // Private windows: the best score lasts this visit only.
      }
    },
  };
}
