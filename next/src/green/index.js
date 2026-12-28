// The town's trees, planted where the City's survey and OpenStreetMap have one, each with its own height, crown and shape. Hedges, beds and pots come later, if at all: no data says where they are.
import { hash, clamp } from '../data.js';
import { KERB } from '../ground.js';
import { CAT } from '../models/index.js';
import { sizeOf, variantOf } from '../models/ottawa_tree.js';
import { Forest, Copies } from './forest.js';
import { Lawn } from './lawn.js';
import { load } from './mat.js';
import { SIZE } from '../map.js';

export class Greenery {
  constructor(props) { this.p = props; this.scene = props.scene; this.s = props.s; this.forest = new Forest(this.scene); }
  async build(say) {
    await load(); const F = this.forest, S = this.s, kinds = F.add('ottawa_tree', CAT.ottawa_tree), pot = this.pot = F.add('tree_pit', CAT.tree_pit), all = []; this.by = new Map(); say?.(); await new Promise(r => setTimeout(r));
    for (const o of this.p.K.tree) {
      const h = o.v / 10, v = variantOf(o.shape, h, o.id), [H, R] = sizeOf(v), sy = h / H, sx = clamp(o.crown / 2 / R, sy * .45, sy * 1.7), K = kinds[v], girth = Math.max(.05, (K.geo.userData.girth || .1) * sx * 1.15);
      Object.assign(o, { kind: K, sx, sy, scale: sy, tint: hash(o.id, 9), phase: hash(o.id, 12), yaw: hash(o.id, 7) * 6.283, y: KERB, tall: h, crown: o.crown }); all.push(o); o.girth = girth; S.post(o.x, o.z, girth, o.up); const k = Math.floor(o.x / SIZE) + '_' + Math.floor(o.z / SIZE); if (!this.by.has(k)) this.by.set(k, []); this.by.get(k).push(o);
    }
    F.plant(all); this.lawn = new Lawn(S, (geo, max, name) => { const c = new Copies(this.scene, geo, geo.userData.a, max, name); c.m.castShadow = false; return c; }); return this;
  }
  /** What the trees of one block stand in: a square of soil in a sidewalk, worn ground in a lawn. */
  *stand(b) { const S = this.s, out = []; let n = 0; for (const o of this.by.get(b.k) || []) { if (!(++n & 15)) yield; const on = S.surface(o.x, o.z), { girth } = o; if (on !== 1 && on !== 2) continue; const q = S.nearest(o.x, o.z, 20, 7), k = on === 1 ? clamp(girth / .3, .7, 1.4) : clamp(girth / .3, .5, 1.6); out.push({ x: o.x, y: on === 1 ? KERB : KERB + .012, z: o.z, yaw: on === 1 ? Math.atan2(q?.dz ?? 0, q?.dx ?? 1) : o.yaw, sx: k, sy: 1, tint: o.tint, phase: 0, kind: this.pot[on] }); } this.forest.more(out); }
  bake(renderer) { this.forest.bake(renderer); }
  /** The trees have lost their leaves, or have them again: new pictures for the far ones. */
  season(bare) { if (this.forest.r) this.forest.bake(undefined, bare > .6 ? 1 : 0); }
  update(x, z, t, high) { this.forest.update(x, z, high); this.lawn.update(x, z, high); }
}
