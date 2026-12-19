# Three Rules Make a Flock

**Play it:** https://gabriel-codes-droid.github.io/explorable-1/

![Three Rules Make a Flock](public/thumbnail.png)

An explorable explanation of Boids (Reynolds, 1986). It takes about 5–10 minutes: play first, then a few
paragraphs of explanation, then challenges and a sandbox.

React + Tailwind for the page. The simulation is plain TypeScript in `src/sim/`, drawing to `<canvas>`.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run typecheck
```

Dev trick: `?only=sandbox` (or `hook`, `neighbourhood`, `separation`, `alignment`, `cohesion`, `challenges`)
renders a single section.

## Flow (~5–10 min)
| Stage | Section | What the reader does |
|---|---|---|
| 1 · Hook | `S1_Hook` | The flock is already moving on load (pre-simulated). Scare it with the pointer, click to add boids, switch the rules off to break it |
| 2 · Layers | `S2a_Neighbourhood` | Drag the focus boid, change perception radius and field of view, watch its neighbour links |
| | `S2b_Separation` | Separation weight and personal space, red force arrows, near-collision counter |
| | `S2c_Alignment` | Alignment weight, live order (polarization) graph |
| | `S2d_Cohesion` | Cohesion, speed and turning force, live group count |
| 3 · Challenges | `S3_Challenges` | One flock · Thread the needle (drag a lure) · Survive the hawk. Hint appears after a failed try |
| 4 · Sandbox | `S4_Sandbox` | Every slider, 5 presets, brushes (boids, obstacles, hawks, erase), walls/wrap, colour modes, trails, forces, grid, sound, live graphs, share link |

Every Stage 2 section has a "Try this" list that ticks itself off, which nudges readers to experiment
instead of scrolling past.

## How it fits together
- `src/sim/`: no React. `world.step(world, params, dt)` advances everything; `render.drawWorld` draws it.
  Neighbour lookup uses a spatial hash (`spatialHash.ts`), so 1000 boids stay smooth.
- `src/hooks/useSimulation.ts`: one sim per widget. Params live in a ref that the rAF loop reads, mirrored
  to React state for the controls. Loops pause when offscreen or paused, and `subscribe()` gives
  per-frame callbacks for graphs and challenges.
- `src/challenges/`: each challenge is data: starting params (deliberately bad), allowed sliders,
  `setup()` and `check()`. `useChallenge` runs them.

## Challenge balance
Tested headlessly at 680×510 (the real canvas size), several runs each:
| Challenge | Starting settings | A good solution |
|---|---|---|
| One flock | 0/3 | alignment + cohesion + perception ≈ 70 → 3/3 |
| Thread the needle | 0/6 | alignment 1.5, cohesion 1.2, avoidance 0.5 → 6/6 |
| Survive the hawk | 0/8 | fear radius 150, separation 2, cohesion 0.3 → 8/8 |
