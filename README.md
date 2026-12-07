# ASTRAL CHARTER — 12 systems, 9 planets, 6 resources, 8 discoveries, 10-goal charter

[![Space exploration game bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ash9at/makefun-best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ash9at/makefun-best-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D canvas space exploration game built for the make.fun space exploration bounty: a 12-system galaxy map, a Newtonian-physics ship (thrust + drift, autopilot), scan (2-second beam with progress) → land → harvest, a discovery log with SOL stamps, a 10-goal charter, upgrade shops at 2 stations (engine / tank / scanner / shield), and hazards (asteroid belts damage the hull, flare stars drain fuel). Six resources: Fuel, Hull, Ore, Credits, Data, Relics. Win by completing the 10-goal charter; lose by drifting out of fuel or hull destruction.

## Run

```sh
python3 main.py
```

Writes the game dossier to `MAKEFUN_OUTPUT_DIR` (or `/output`). The playable game lives in `game/` and opens in desktop Chrome.
