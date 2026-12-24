# The new ride, in the making

The proof described in `ENGINE_PLAN.md`: does the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes) (MIT, see `LICENSE-boris-bikes`) carry Ottawa's hills, at Ottawa's size, on the user's computer?

`src/` holds only the files of their engine that had to change, taken from commit `bcf2465`. The rest comes from an untouched copy in `tools/data/cache/` (not in Git), so nothing of London is stored here.

```sh
git clone https://github.com/terminum-labs/boris-bikes tools/data/cache/boris-bikes && git -C tools/data/cache/boris-bikes checkout bcf2465
(mkdir -p tools/data/cache/three-0.188 && cd tools/data/cache/three-0.188 && npm pack three@0.188.0 && tar xzf three-0.188.0.tgz)
node next/serve.mjs   # http://127.0.0.1:8777/
```

The address picks the scene: `?small` London cut to Ottawa's size, `&hills` Ottawa's ground under it, `&bridge` a street lowered under another, `&at=x,z,compass` where to start. The bridge: `?small&hills&bridge&at=-1014,-1047,74`. A steep street: `?small&hills&at=-1341,-1346,164`.

Checks, one at a time:

```sh
node next/check-hills.mjs     # does everything lie on the ground?
node next/check-bridge.mjs    # rider and cars on two levels; a folder after the query takes pictures
node next/check-steep.mjs     # the steepest streets
node next/check-light.mjs     # do level streets look as before? about four minutes
node next/measure.mjs "small&hills" high,medium all
node next/memory.mjs "small&hills"
```

- **Heights.** Every height in the game means "above the street at this spot". The ground is added only where something is drawn (`src/land.js`): once for what stands still, every frame for what moves. Shaders take it off again with `landY` where they mean "above the street".
- **Ground.** `src/lay.js` cuts streets and paving into squares as large as the ground allows. `onTop` in `src/land.js` keeps paint above the street.
- **Two levels.** `src/dip.js`. Whoever is on the lower one carries `low`: rider, cars, walls and light all ask for it.
