// js/tree-shapes.js
// Grows the shapes of the ride's trees (TREE_SHAPES in js/phenology.js), each as a young and as a grown one. Plain numbers,
// no three.js, so that tests can grow one too; js/trees.js plants them.
//
// - An outline says how wide the crown is at every height. Limbs grow from the trunk towards it, branches from the limbs to
//   the middles of lumps spread through the crown, and twigs from those to the crown's surface: always from the nearest
//   place that lies on the way. Each is as thick as the number of twigs it carries.
// - Close by, every twig carries a few sprays of leaves (LEAF_TILES), laid like shingles around the crown. Further away
//   each lump is two ragged heaps of leaves, and far away the whole crown is a handful of them.
// - The light on a leaf goes by its place: how deep in the crown, and on which side of its lump. That is what gives a crown
//   its lit heaps and dark hollows.

/** Where each spray lies in the picture of leaves: x, y and size, of 2048 x 1024 (tools/fetch-tree-photos.py) */
export const LEAF_TILES = {
  maple: [0, 0, 512], linden: [512, 0, 512], oak: [1024, 0, 512], oval: [1536, 0, 512], locust: [0, 512, 512], spruce: [512, 512, 512], pine: [1024, 512, 512],
  clump: [1536, 512, 256], clump2: [1792, 512, 256], bare: [1536, 768, 256], needles: [1792, 768, 256]
};
/** Cards whose number is below this one show bare twigs in winter (createTreeMaterial) */
export const BARE = 0.66;
const GUTTER = 0.012; // of a tile, left out at its edges

// spray: which leaves, and how wide a spray is (m). bark: which one (js/tree-leaves.js) and metres per picture of it
// outline: where the crown is widest (of its height), how wide it is at its foot, and how blunt at its top
// leader: how far up the crown the trunk goes; limbs: how steeply they start and end (0 flat, 1 upright)
// forms: young, grown: height, width of the crown, height of its foot, radius of the trunk (m); limbs, lumps, twigs; leaves per twig
const SHAPES = {
  maple: {
    spray: ['maple', 1.2], bark: [0, 1], outline: [0.42, 0.42, 2.3], leader: 0.62, limbs: [0.75, 0.35],
    forms: [{ h: 6.5, w: 4.8, foot: 1.7, r: 0.075, limbs: 7, lumps: 13, twigs: 46, sprays: 3 }, { h: 13, w: 10.5, foot: 2.8, r: 0.2, limbs: 9, lumps: 30, twigs: 118, sprays: 4 }]
  },
  linden: {
    spray: ['linden', 1.1], bark: [0, 0.9], outline: [0.3, 0.62, 1.75], leader: 0.85, limbs: [0.6, 0.3],
    forms: [{ h: 6.5, w: 3.9, foot: 1.6, r: 0.075, limbs: 9, lumps: 13, twigs: 46, sprays: 3 }, { h: 13, w: 8.6, foot: 2.4, r: 0.2, limbs: 13, lumps: 30, twigs: 122, sprays: 4 }]
  },
  locust: {
    spray: ['locust', 1.25], bark: [1, 0.9], outline: [0.6, 0.3, 3.2], leader: 0.5, limbs: [0.7, 0.2],
    forms: [{ h: 6.5, w: 5.2, foot: 2, r: 0.07, limbs: 6, lumps: 12, twigs: 40, sprays: 3 }, { h: 12, w: 11, foot: 3.2, r: 0.18, limbs: 8, lumps: 30, twigs: 104, sprays: 4 }]
  },
  elm: {
    spray: ['oval', 1.15], bark: [1, 1], outline: [0.66, 0.16, 2.7], leader: 0.3, limbs: [0.92, 0.3],
    forms: [{ h: 6.5, w: 4.4, foot: 1.7, r: 0.07, limbs: 7, lumps: 13, twigs: 44, sprays: 3 }, { h: 14, w: 11, foot: 3.4, r: 0.23, limbs: 8, lumps: 32, twigs: 122, sprays: 4 }]
  },
  oak: {
    spray: ['oak', 1.25], bark: [0, 1.1], outline: [0.42, 0.5, 2.8], leader: 0.55, limbs: [0.45, 0.35],
    forms: [{ h: 6.5, w: 4.8, foot: 1.7, r: 0.08, limbs: 7, lumps: 13, twigs: 44, sprays: 3 }, { h: 13, w: 11.5, foot: 2.7, r: 0.23, limbs: 9, lumps: 32, twigs: 120, sprays: 4 }]
  },
  small: {
    spray: ['oval', 0.9], bark: [2, 0.7], outline: [0.55, 0.3, 2.4], leader: 0.25, limbs: [0.85, 0.35], low: 0.35,
    forms: [{ h: 4, w: 3.2, foot: 0.9, r: 0.045, limbs: 6, lumps: 10, twigs: 36, sprays: 3 }, { h: 7, w: 6, foot: 1.3, r: 0.11, limbs: 7, lumps: 18, twigs: 70, sprays: 4 }]
  },
  spruce: {
    spray: ['spruce', 1.15], bark: [3, 0.8], outline: [0.04, 0.9, 1.05], leader: 1, tiers: true,
    forms: [{ h: 5, w: 2.8, foot: 0.4, r: 0.07, limbs: 26 }, { h: 13, w: 5.6, foot: 0.7, r: 0.2, limbs: 54 }]
  },
  pine: {
    spray: ['pine', 1.15], bark: [3, 1], outline: [0.4, 0.5, 1.9], leader: 0.92, limbs: [0.25, 0.3], flat: 0.55,
    forms: [{ h: 6, w: 3.8, foot: 1.1, r: 0.075, limbs: 11, lumps: 13, twigs: 44, sprays: 3 }, { h: 13, w: 8, foot: 3, r: 0.22, limbs: 14, lumps: 24, twigs: 92, sprays: 4 }]
  }
};
/** The two shapes that stand for all of them far away, 10 m high: a round crown and a cone */
export const FAR_SHAPES = [{ h: 10, w: 8 }, { h: 10, w: 4.4 }];
export const isCone = (shape) => shape === 'spruce';

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const size = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a + (b - a) * t;
const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const GOLDEN = 2.39996;

/** The same numbers on every visit */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How wide a crown is at `t` of its height (0 its foot, 1 its top), 1 at its widest */
export function outlineAt([widest, foot, blunt], t) {
  if (t < 0 || t > 1) return 0;
  if (t < widest) return Math.sqrt(1 - (1 - foot * foot) * ((widest - t) / widest) ** 2);
  return (1 - ((t - widest) / (1 - widest)) ** blunt) ** (blunt > 1.5 ? 0.62 : 0.95);
}

// The crown of one tree: how far it reaches, a little lumpy, and the light at a place in it
function crownOf(shape, form, random) {
  const { h, w, foot } = form, a = random() * 6.3, b = random() * 6.3, up = h - foot, middle = [0, foot + up * 0.5, 0];
  const edge = (y, turn) => { const t = (y - foot) / up; return w / 2 * outlineAt(shape.outline, t) * (0.92 + 0.09 * Math.sin(turn * 3 + a + t * 5) + 0.06 * Math.sin(turn * 5 + b - t * 7)); };
  return {
    foot, up, edge, middle,
    /** 0 in the middle, 1 on the surface */
    depth(p) { const e = edge(Math.min(h - 0.05, Math.max(foot + 0.05, p[1])), Math.atan2(p[2], p[0])), t = (p[1] - foot) / up; return Math.max(Math.hypot(p[0], p[2]) / Math.max(e, 0.2), Math.abs(t * 2 - 1) ** 3); },
    /** Outwards from the crown */
    out(p) { const q = [p[0] / (w / 2), (p[1] - middle[1]) / (up / 2) + 0.18, p[2] / (w / 2)]; return unit([q[0] / (w / 2), q[1] / (up / 2), q[2] / (w / 2)]); }
  };
}

// A bent branch from `a`, leaving along `da`, to `b`, arriving along `db`
function bend(a, da, b, db, steps, random, wander = 0.04) {
  const l = size(sub(b, a)), p = add(a, da, l * 0.38), q = add(b, db, -l * 0.3), points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, s = 1 - t, at = [0, 1, 2].map((k) => s * s * s * a[k] + 3 * s * s * t * p[k] + 3 * s * t * t * q[k] + t * t * t * b[k]);
    points.push(i && i < steps ? add(at, [random() - 0.5, random() - 0.5, random() - 0.5], l * wander) : at);
  }
  return points;
}

// `count` of `places`, as far from each other as they go
function spread(places, count) {
  const chosen = [places[0]], gap = places.map((p) => size(sub(p, places[0])));
  while (chosen.length < Math.min(count, places.length)) {
    let k = 0;
    for (let i = 1; i < places.length; i++) if (gap[i] > gap[k]) k = i;
    chosen.push(places[k]);
    for (let i = 0; i < places.length; i++) gap[i] = Math.min(gap[i], size(sub(places[i], places[k])));
  }
  return chosen;
}

/** The skeleton: { crown, branches: [{ points, level (0 the trunk … 3 twigs), radii }], lumps: [middle], twigs } */
export function growTree(name, grown, seed = 1) {
  const shape = SHAPES[name], form = shape.forms[grown ? 1 : 0], random = dice(seed * 7919 + (grown ? 104729 : 0)), any = (a, b) => mix(a, b, random());
  const crown = crownOf(shape, form, random), { foot, up, edge } = crown, branches = [], nodes = [];
  const grow = (points, level, from = null) => {
    const branch = { points, level, from, carries: new Float32Array(points.length) };
    branches.push(branch);
    points.forEach((p, i) => { if (i) nodes.push({ p, d: unit(sub(p, points[i - 1])), branch, i }); });
    return branch;
  };
  // The trunk, a little crooked
  const top = shape.tiers ? form.h * 0.985 : foot + up * shape.leader, lean = random() * 6.3, bow = any(0.01, 0.03) * form.h, steps = grown ? 8 : 5;
  const trunk = grow([0, 0.03, 0.09, ...Array.from({ length: steps }, (_, i) => 0.09 + 0.91 * (i + 1) / steps)].map((t) => [Math.cos(lean) * bow * Math.sin(t * 2.6), top * t, Math.sin(lean) * bow * Math.sin(t * 2.6)]), 0);
  const onTrunk = (y) => { const k = Math.max(1, trunk.points.findIndex((p) => p[1] >= y)), a = trunk.points[k - 1], b = trunk.points[k]; return { p: between(a, b, Math.min(1, (y - a[1]) / (b[1] - a[1]))), from: { branch: trunk, i: k } }; };

  let turn = random() * 6.3;
  for (let k = 0; k < form.limbs; k++) {
    const f = (k + 0.5) / form.limbs;
    turn += GOLDEN + any(-0.3, 0.3);
    const flat = [Math.cos(turn), 0, Math.sin(turn)];
    if (shape.tiers) {
      // a conifer: level limbs all the way up, hanging a little
      const y = foot + up * (f ** 1.12) * 0.97, start = onTrunk(y), reach = edge(y, turn) * any(0.86, 1.04), drop = mix(0.3, -0.35, f);
      grow(bend(start.p, unit([flat[0], 0.1 - drop * 0.6, flat[2]]), [start.p[0] + flat[0] * reach, Math.max(0.4, start.p[1] - reach * drop), start.p[2] + flat[2] * reach], unit([flat[0], -drop * 0.3 + 0.2, flat[2]]), reach > 1.5 ? 3 : 2, random, 0.02), 1, start.from);
      continue;
    }
    const start = onTrunk(mix(foot * (shape.low ?? 0.82), top * 0.96, f ** 0.9)), t = Math.min(0.93, mix(0.2, 0.9, f) + any(-0.07, 0.07));
    const y = foot + up * t, reach = edge(y, turn) * any(0.6, 0.74), [steep, end] = shape.limbs;
    grow(bend(start.p, unit([flat[0] * (1 - steep), steep, flat[2] * (1 - steep)]), [flat[0] * reach, y, flat[2] * reach], unit([flat[0], end, flat[2]]), grown ? 6 : 4, random), 1, start.from);
  }
  if (shape.tiers) return finish({ name, form, shape, crown, branches, lumps: branches.slice(1).map((b) => b.points[b.points.length - 2]), twigs: [] });

  // Places in the crown between two depths, evenly spread
  const places = (n, a, b) => Array.from({ length: n * 12 }, () => { const y = foot + up * any(0.03, 0.985), at = random() * 6.3; return { y, at, r: edge(y, at) }; })
    .filter((p) => random() * form.w / 2 < p.r + 0.15).map((p) => { const r = p.r * Math.sqrt(any(a * a, b * b)); return [Math.cos(p.at) * r, p.y, Math.sin(p.at) * r]; });
  // From the nearest place on what has grown, better in the direction it grows and never back towards the trunk
  const reachFor = (p, level, share) => {
    let best = null, least = Infinity;
    for (const n of nodes) {
      if (n.branch.level >= level || n.branch.level < level - 2 || n.i < n.branch.points.length * share) continue;
      const way = sub(p, n.p), l = size(way), cost = l * (1.45 - 0.55 * dot(n.d, way) / (l || 1)) + Math.max(0, Math.hypot(n.p[0], n.p[2]) - Math.hypot(p[0], p[2])) * 1.2;
      if (cost < least) { least = cost; best = n; }
    }
    return best;
  };
  const lumps = spread(places(form.lumps, 0.35, 0.8), form.lumps);
  if (shape.flat) for (const p of lumps) p[1] = foot + Math.round((p[1] - foot) / (up * 0.17)) * up * 0.17; // (a pine's branches lie in layers)
  for (const p of lumps) {
    const n = reachFor(p, 2, 0.3), out = crown.out(p);
    grow(bend(n.p, unit(add(n.d, unit(sub(p, n.p)), 1)), p, unit([out[0], out[1] * 0.5 + 0.2, out[2]]), 3, random), 2, n);
  }
  const twigs = spread(places(form.twigs, 0.7, 0.97), form.twigs).map((p) => {
    if (shape.flat) { const near = lumps.reduce((a, b) => (size(sub(a, p)) < size(sub(b, p)) ? a : b)); p[1] = mix(p[1], near[1] + 0.25, shape.flat); }
    const n = reachFor(p, 3, 0.4), out = crown.out(p);
    grow(bend(n.p, unit(add(n.d, unit(sub(p, n.p)), 1.2)), p, unit(add(out, [0, 0.25, 0])), 2, random), 3, n);
    return p;
  });
  return finish({ name, form, shape, crown, branches, lumps, twigs });
}

// Every branch as thick as what it carries: twigs add up the way water pipes do
function finish(tree) {
  const { branches, form } = tree;
  for (let k = branches.length - 1; k >= 0; k--) {
    const b = branches[k], own = b.level === 3 || tree.shape.tiers && b.level === 1 ? 1 : 0.3;
    for (let i = 0; i < b.points.length; i++) b.carries[i] += own;
    if (b.from) for (let i = 0; i <= b.from.i; i++) b.from.branch.carries[i] += b.carries[0];
  }
  const all = branches[0].carries[0], tip = tree.shape.tiers ? 0.012 : 0.009, grows = Math.log(form.r / tip) / Math.log(all);
  for (const b of branches) {
    const n = b.points.length;
    b.radii = b.points.map((p, i) => {
      const r = tip * Math.max(1, b.carries[i]) ** grows * (b.level === 3 ? 1 - 0.5 * i / (n - 1) : 1);
      return b.level ? Math.min(r, form.r * 0.62) * (tree.shape.tiers ? mix(1.4, 0.7, i / (n - 1)) : 1) : r * (1 + 0.4 * Math.exp(-p[1] / 0.25)) * (tree.shape.tiers ? Math.max(0.12, 1 - p[1] / form.h) : 1);
    });
  }
  return tree;
}

// =====================================================================================================================
// Triangles
// =====================================================================================================================
class Pieces {
  constructor() { Object.assign(this, { position: [], normal: [], uv: [], aTree: [], index: [], cards: 0 }); }

  corner(p, n, u, v, extra) {
    this.position.push(...p);
    this.normal.push(...n);
    this.uv.push(u, v);
    this.aTree.push(...extra);
    return this.position.length / 3 - 1;
  }

  /** A branch as a tube of `sides` sides through every `stride`-th of its points, its tip closed. Its bark in pictures: around, and up */
  tube(branch, sides, stride, [kind, metres], dark, sway) {
    const { points, radii } = branch, last = points.length - 1, keep = [];
    for (let i = 0; i < last; i += stride) keep.push(i);
    keep.push(last);
    const around = Math.max(1, Math.round(6.28 * Math.max(...radii) / metres)), pointed = branch.level > 0;
    let side = null, before = null, up = 0;
    keep.forEach((i, k) => {
      const way = unit(sub(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]));
      side = unit(cross(cross(way, side ?? (Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), way));
      const other = cross(way, side), start = this.position.length / 3;
      if (k) up += size(sub(points[i], points[keep[k - 1]])) / metres;
      const extra = [0, dark(points[i]), sway * i / last + (branch.level > 1 ? (branch.level - 1) * 0.3 : 0), kind];
      if (pointed && i === last) {
        const tip = this.corner(points[i], way, around / 2, up, extra);
        for (let j = 0; j < sides; j++) this.index.push(before + j, before + j + 1, tip);
        return;
      }
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * Math.PI * 2, n = add(times(side, Math.cos(a)), other, Math.sin(a));
        this.corner(add(points[i], n, radii[i]), n, j / sides * around, up, extra);
      }
      if (k) for (let j = 0; j < sides; j++) this.index.push(before + j, before + j + 1, start + j, before + j + 1, start + j + 1, start + j);
      before = start;
    });
  }

  /** A square picture of leaves standing on `at`, up along `up`, turned towards `face`; `light(p, face)` gives { n, ao }. `id` is
   *  its place in the order in which the leaves come and fall: below BARE its twigs stay in winter */
  card(at, up, face, width, tile, random, light, far, id = random()) {
    const side = unit(cross(up, face)), n = unit(cross(side, up)), [x, y, s] = LEAF_TILES[tile], g = s * GUTTER;
    const u = [(x + g) / 2048, (x + s - g) / 2048], v = [(y + g) / 1024, (y + s - g) / 1024];
    if (random() < 0.5) u.reverse();
    const first = this.position.length / 3;
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      const p = add(add(at, side, a * width), up, b * width), l = light(p, n);
      this.corner(p, l.n, u[a < 0 ? 0 : 1], v[b ? 0 : 1], [1, l.ao, 0.8 + 0.2 * b, (far ? 1 : 0) + id * 0.999]);
    }
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    this.cards++;
  }

  done() {
    return { position: new Float32Array(this.position), normal: new Float32Array(this.normal), uv: new Float32Array(this.uv), aTree: new Float32Array(this.aTree), index: new Uint16Array(this.index), cards: this.cards };
  }
}

// The light at a leaf: outwards from the crown and from its lump, darker inside, between the lumps and underneath
function lightOf({ crown, lumps }) {
  return (p, face) => {
    let near = lumps[0], least = Infinity;
    for (const l of lumps) { const d = size(sub(p, l)); if (d < least) { least = d; near = l; } }
    const out = crown.out(p), own = unit(add(sub(p, near), [0, 0.35, 0])), f = dot(face, out) < 0 ? times(face, -1) : face;
    const t = (p[1] - crown.foot) / crown.up;
    return {
      n: unit(add(add(times(out, 0.6), own, 0.4), f, 0.28)),
      ao: Math.min(1, (0.16 + 0.84 * smooth(0.35, 1.02, crown.depth(p))) * (0.82 + 0.18 * own[1]) * (0.8 + 0.2 * smooth(0, 0.3, t)))
    };
  };
}

/** The triangles of a tree at `level` 0 (close by) or 1: { position, normal, uv, aTree, index, cards } */
export function treeTriangles(tree, level, seed = 1) {
  const { shape, form, crown, branches, lumps, twigs } = tree, g = new Pieces(), random = dice(seed * 31337 + level), any = (a, b) => mix(a, b, random());
  const light = lightOf(tree), dark = (p) => (p[1] < crown.foot ? 0.95 : mix(0.4, 0.85, smooth(0.2, 1, crown.depth(p))));
  const [tile, wide] = shape.spray, grown = form.h > 9;
  for (const b of branches) {
    const sway = [0, 0.18, 0.4, 0.4][b.level];
    if (!level) g.tube(b, b.level ? [0, grown ? 5 : 4, 3, 3][b.level] : grown ? 10 : 7, 1, shape.bark, dark, sway);
    else if (b.level < 2) g.tube(b, b.level ? 3 : 5, b.level ? 2 : 3, shape.bark, dark, sway);
    else if (b.level === 2) g.tube(b, 3, 3, shape.bark, dark, sway);
  }
  // (Close by it only fills the crown behind the sprays, and is on no twig: nothing of it stays in winter.)
  // A clump looks full from every side: `count` heaps cross in it, or those at the edge of the crown would be seen edge-on
  const needles = shape.tiers || tile === 'pine' ? 'needles' : null;
  const clump = (p, width, count) => {
    const turn = random() * 3.14, out = crown.out(p);
    p = [p[0], Math.max(p[1], width * 0.58), p[2]]; // (not into the ground)
    for (let k = 0; k < count; k++) {
      const a = turn + k * Math.PI / count + any(-0.2, 0.2), face = unit([Math.cos(a), any(-0.35, 0.35), Math.sin(a)]), tilt = add([out[0] * 0.5, 1, out[2] * 0.5], [any(-0.5, 0.5), 0, any(-0.5, 0.5)]), up = unit(sub(tilt, times(face, dot(tilt, face))));
      const w = width * any(0.88, 1.12);
      g.card(add(add(p, up, -w / 2), face, any(-0.12, 0.12) * w), up, face, w, needles ?? (random() < 0.5 ? 'clump' : 'clump2'), random, light, true, level ? random() : mix(BARE, 1, random()));
    }
  };
  if (shape.tiers) {
    for (const b of branches) {
      if (!b.level) continue;
      const end = b.points[b.points.length - 1], start = b.points[0], reach = size(sub(end, start)), out = unit(sub(end, start)), side = unit(cross(out, [0, 1, 0]));
      if (level) { clump(between(start, end, 0.55), Math.max(0.8, reach * 0.95), 2); continue; }
      // sprays along the limb, left and right, lying nearly level
      const n = Math.max(2, Math.round(reach / 0.36));
      for (let k = 0; k < n; k++) for (const way of k === n - 1 ? [0, 0.5, -0.5] : [1, -1]) {
        const at = between(start, end, (k + 0.6) / n * 0.92), up = unit(add(add(out, side, way * any(0.55, 1)), [0, any(-0.25, 0.12), 0])), width = Math.min(wide, 0.45 + reach * 0.4) * any(0.8, 1.1);
        g.card(at, up, unit(add([0, any(0.3, 1), 0], [any(-0.9, 0.9), 0, any(-0.9, 0.9)])), width, tile, random, light, false);
      }
    }
    const tip = [0, form.h - 0.75, 0];
    if (!level) for (let k = 0; k < 3; k++) g.card(tip, [0, 1, 0], [Math.cos(k * 1.05), 0, Math.sin(k * 1.05)], 0.8, tile, random, light, false);
    else clump([0, form.h - 0.55, 0], 1.1, 2);
    // the dark inside, so that one doesn't look through it
    for (let k = 0; k < 7; k++) { const y = crown.foot + crown.up * (k + 0.5) / 7.6; clump([0, y, 0], Math.max(0.7, crown.edge(y, 0) * 1.5), level ? 1 : 2); }
    return g.done();
  }
  if (!level) {
    for (const p of twigs) {
      const out = crown.out(p), turn = random() * 6.3;
      for (let k = 0; k < form.sprays; k++) {
        // Upright rather than flat, or a crown looks like a stack of plates from the street: turned all around the twig, the
        // first outwards, and fanning out from it
        const a = k ? turn + k * 6.283 / form.sprays + any(-0.4, 0.4) : Math.atan2(out[2], out[0]), away = [Math.cos(a), 0, Math.sin(a)];
        const face = unit(add(add(away, out, 0.5), [any(-0.2, 0.2), any(0, 0.5), any(-0.2, 0.2)])), lean = any(-1, 1), aside = unit(cross([0, 1, 0], face));
        const rise = unit(add(add(times(out, 0.55), [0, any(0.25, 0.9), 0]), aside, lean)), up = unit(sub(rise, times(face, dot(rise, face)))), width = wide * any(0.85, 1.15);
        g.card(add(add(p, up, -width * any(0.25, 0.5)), away, 0.12), up, face, width, tile, random, light, false);
      }
    }
    // clumps behind them, so that one doesn't look through the crown
    for (const p of lumps) for (let k = 0; k < (grown ? 3 : 2); k++) clump(add(p, [any(-1, 1), any(-0.8, 0.8), any(-1, 1)], form.w * 0.07), form.w * (grown ? 0.19 : 0.28), 2);
  } else {
    // (a little inwards, or the tree would shrink when one comes closer)
    for (const p of lumps) clump(between(crown.middle, p, grown ? 1 : 0.86), form.w * (grown ? 0.33 : 0.46), 3);
    for (const p of spread(twigs, lumps.length)) clump(between(crown.middle, p, grown ? 0.92 : 0.84), form.w * (grown ? 0.2 : 0.29), 2);
  }
  return g.done();
}

/** One of FAR_SHAPES */
export function farTriangles(k) {
  const { h, w } = FAR_SHAPES[k], g = new Pieces(), random = dice(77 + k), foot = k ? 0.6 : 2.2;
  const shape = { outline: k ? SHAPES.spruce.outline : [0.42, 0.45, 2.3] }, crown = crownOf(shape, { h, w, foot }, () => 0.3);
  const light = lightOf({ crown, lumps: [crown.middle] }), n = k ? 9 : 15;
  g.tube({ points: [[0, 0, 0], [0, k ? h * 0.8 : h * 0.6, 0]], radii: [k ? 0.13 : 0.2, 0.05], level: 0 }, 4, 1, [k ? 3 : 0, 1], () => 0.7, 0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, turn = i * GOLDEN, y = foot + (h - foot) * mix(0.1, k ? 0.88 : 0.86, t), r = crown.edge(y, turn) * (k ? 0.35 : 0.55), p = [Math.cos(turn) * r, y, Math.sin(turn) * r];
    const width = k ? Math.max(1.3, crown.edge(y, turn) * 1.9) : w * 0.5, out = crown.out(p), face = unit([out[0] + (random() - 0.5) * 0.5, out[1] * 0.6, out[2] + (random() - 0.5) * 0.5]), up = unit(sub([0, 1, 0], times(face, face[1])));
    g.card(add(p, up, -width / 2), up, face, width, k ? 'needles' : i % 2 ? 'clump' : 'clump2', random, light, true);
  }
  return g.done();
}

export const formOf = (name, grown) => SHAPES[name].forms[grown ? 1 : 0];
/** Whether a tree of shape `name` and `h` metres is drawn as a grown one */
export const isGrown = (name, h) => h > Math.sqrt(SHAPES[name].forms[0].h * SHAPES[name].forms[1].h);
