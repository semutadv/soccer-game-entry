[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/semutadv/soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/semutadv/soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# GOLDEN BOOT CLUB — 5-a-side turbo soccer

A complete 2D top-down soccer game in plain HTML5 canvas, built for the
[make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).
No libraries, no network requests, no build step: open `game/index.html` in
desktop Chrome and play.

## The match

Golden Boot (red) vs Azure Rovers (blue), five a side, on a striped pitch
with advertising boards, netted goals and a crowd that never sits down.
A turbo match lasts 90 real seconds, shown as a 90-minute clock; when the
whistle blows the full-time screen shows the score, shots and passes, and a
Play Again button starts the next derby.

## How to play

- **Move:** WASD or arrow keys (you control the Golden Boot player nearest
  the ball; the gold arrow marks them)
- **Shoot:** Space, K, or left-click toward a spot on the pitch
- **Pass:** X, J, or right-click
- **Mute:** M — the whistle, goal cheer and kick thumps are synthesized
  with WebAudio, so there are no sound files to load
- **Restart at full time:** click PLAY AGAIN or press Enter

The away side is driven by a simple AI: attackers dribble and shoot,
defenders press the carrier, and the keeper shuffles along the line and
rushes loose balls. Goals trigger a celebration banner and a fresh kick-off
for the team that conceded.

## Play it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Or open `game/index.html` directly from disk.

## Screenshots

The four screenshots in `screenshots/` are real renders of this code,
staged with `?shot=` URLs (see `shots.json`): kick-off, an attack building
on the away box, a midfield duel, and the full-time screen.

- `1-kickoff.jpg` — `?shot=start&seed=1`
- `2-attack.jpg` — `?shot=play&seed=1`
- `3-duel.jpg` — `?shot=duel&seed=1`
- `4-fulltime.jpg` — `?shot=end&seed=1`

A `?shot=` URL freezes the match after a short fixed pre-simulation so the
scene is identical on every load; the first key press or click unfreezes it.

## Layout

```
main.ts            entrypoint: copies game/ + screenshots/ to /output and
                   writes /output/dossier.json with vendor/makefun-game.ts
serve.ts           tiny static server for local playtesting
game/index.html    the page (canvas + module script, nothing else)
game/src/config.js tuning constants, teams, ad boards, formation
game/src/random.js seeded rng for deterministic screenshot scenes
game/src/audio.js  synthesized WebAudio effects (whistle, cheer, thump)
game/src/world.js  match simulation: players, ball, AI, goals, clock
game/src/render.js all canvas drawing: pitch, goals, players, HUD
game/src/input.js  keyboard + mouse input
game/src/shots.js  deterministic screenshot scenes (?shot=)
game/src/main.js   canvas setup, game loop, shot freeze harness
vendor/makefun-game.ts  the kit's dossier library, unchanged
shots.json         screenshot names and their ?shot= URLs
```

## License

MIT — see [LICENSE](LICENSE).
