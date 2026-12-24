# The new ride, in the making

The proof described in `ENGINE_PLAN.md`: does the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes) (MIT, see `LICENSE-boris-bikes`) carry Ottawa's hills, at Ottawa's size, on the user's computer?

`src/` holds only the files of their engine that had to change, taken from commit `bcf2465`. The rest comes from an untouched copy in `tools/data/cache/` (not in Git), so nothing of London is stored here.

```sh
git clone https://github.com/terminum-labs/boris-bikes tools/data/cache/boris-bikes && git -C tools/data/cache/boris-bikes checkout bcf2465
(mkdir -p tools/data/cache/three-0.188 && cd tools/data/cache/three-0.188 && npm pack three@0.188.0 && tar xzf three-0.188.0.tgz)
node next/serve.mjs   # http://127.0.0.1:8777/
```
