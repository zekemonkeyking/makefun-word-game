# makefun-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zekemonkeyking/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zekemonkeyking/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**HOT LETTER** — a fast word game with one rule that changes everything: every word you spell must carry the hot letter.

Trace words on a 5×5 letter grid. Score a word and the hot letter becomes that word's **last letter**, so every word you play chooses the letter your next word must carry. Plan your endings, chain fast words for a combo up to x3, and watch used letters burn away as fresh ones drop in. 90 seconds on the clock — how hot can you get?

## The twist

Most word games let you spell anything. HOT LETTER gives you one letter that rules the round, then makes *you* pick the next ruler with the last letter of every word you score. A great word with an awkward ending (Q, Z, J) can win the round or strand you — and the board always holds a way out, so you are never stuck.

## How to play

1. Trace **3+ letters** on the grid to spell a word (drag with the mouse, click tile by tile, or just type the letters).
2. Every word **must contain the hot letter** 🔥. A word without it is COLD and scores nothing.
3. Score a word and the hot letter becomes its **last letter**.
4. Score another word within 10 seconds to raise the **COMBO: x2, then x3**.
5. Longer words pay more (3 letters 10 · 4 letters 15 · 5 letters 25 · 6 letters 40 · 7 letters 60 · 8 letters 90) and rare J Q X Z pay +5 each.
6. **Hint** (3 per game) lights up a word that carries the hot letter.

## Controls

- Mouse: drag or click tiles, then **Score word** (or press Enter). **Clear** undoes the word, **Hint** lights one up, **Pause** stops the clock.
- Keyboard: type letters to trace, Enter to score, Backspace to undo a letter, Esc to clear, Tab for hint, Space to pause or start.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No install, no network — the whole game is static files under `game/`.

Screenshots in `screenshots/` are staged from the real game (`?shot=start|play|end&seed=7`, see `shots.json`). `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
