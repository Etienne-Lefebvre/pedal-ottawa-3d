import * as THREE from 'three/webgpu';
import { Fn, float, fract, hash, instanceIndex, length, mix, smoothstep, time, uniform, vec2, vec3 } from 'three/tsl';
import { cityUniforms, transparentEffectMRT } from './tsl-materials.js';
import { tr } from './i18n.js';
import { seasonDay, updateWinter } from './seasons.js';
import { temperatureOn } from './winter.js';

// The weather: a chosen sky (no live station yet). It sets the clouds, the haze and the fog over the light of the hour
// (lighting.js setWeather), wet roads, rain or snow around the camera and the wind in the trees.

// (the temperature is the season's: js/winter.js temperatureOn)
// wind: m/s, dir: where it blows from (degrees, 0 north, 90 east), rain: mm per 10 min, sun: sunshine minutes per 10
export const WEATHER_PRESETS = {
  beau: { label: 'Beau temps', sub: 'soleil, petit vent du sud-ouest', wind: 2, gust: 4, dir: 225, rain: 0, sun: 10, fog: 0 },
  bise: { label: 'Vent froid', sub: 'ciel clair, vent froid du nord-est', wind: 9, gust: 17, dir: 45, rain: 0, sun: 10, fog: 0 },
  pluie: { label: 'Pluie', sub: 'ciel couvert, averses', wind: 4, gust: 9, dir: 225, rain: 1.2, sun: 0, fog: 0 },
  brouillard: { label: 'Brouillard', sub: 'ciel bas, air calme', wind: 0.5, gust: 1, dir: 45, rain: 0, sun: 0, fog: 1 },
  neige: { label: 'Neige', sub: 'flocons, gel', wind: 2, gust: 5, dir: 0, rain: 0.6, sun: 0, fog: 0.2 }
};

// --- Rain & snow: streaks / flakes in a box that follows the camera, wrapping around it ------------------------------------
const DROPS = 9000, BOX = vec3(70, 36, 70);
function createPrecipitation() {
  const uCamera = uniform(new THREE.Vector3());
  const uAmount = uniform(0); // 0..1
  const uSnow = uniform(0); // 0 rain .. 1 snow
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false });
  m.mrtNode = transparentEffectMRT; // SSR keeps seeing what lies behind the drops
  const id = float(instanceIndex);
  const r1 = hash(id), r2 = hash(id.add(17.3)), r3 = hash(id.add(41.7)), r4 = hash(id.add(73.1));
  const fallSpeed = mix(float(9), float(1.1), uSnow).mul(r4.mul(0.4).add(0.8));
  m.positionNode = Fn(() => {
    // each drop at its place in a box tiling the world, the box seen from the camera
    const drift = vec2(cityUniforms.uWindX, cityUniforms.uWindZ).mul(cityUniforms.uWindStrength.abs()).mul(mix(float(1.5), float(2.5), uSnow));
    const fall = time.mul(fallSpeed);
    const p = vec3(r1, r2, r3).mul(BOX).add(vec3(drift.x.mul(time), fall.negate(), drift.y.mul(time)));
    const box = fract(p.sub(uCamera).div(BOX)).sub(0.5).mul(BOX);
    // none within 2.5 m of the camera (a drop at the lens is a white bar across the view)
    const r = length(box.xz).max(0.001);
    const local = vec3(box.x.mul(r.max(2.5).div(r)), box.y, box.z.mul(r.max(2.5).div(r)));
    // snow flutters
    const wobble = vec3(time.mul(1.3).add(r1.mul(40)).sin(), 0, time.mul(1.1).add(r2.mul(40)).cos()).mul(uSnow.mul(0.4));
    return uCamera.add(local).add(wobble);
  })();
  m.scaleNode = mix(vec2(0.012, 0.55), vec2(0.06, 0.06), uSnow);
  m.colorNode = mix(vec3(0.62, 0.68, 0.75), vec3(0.95, 0.96, 1.0), uSnow);
  // the drops beyond the amount stay out; the near ones fade in so the box's faces never show
  m.opacityNode = mix(float(0.32), float(0.85), uSnow).mul(r4.lessThan(uAmount).select(1, 0));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.count = DROPS;
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  mesh.name = 'Precipitation';
  return { mesh, uCamera, uAmount, uSnow };
}

export function createWeather({ scene, lighting }) {
  const precipitation = createPrecipitation();
  scene.add(precipitation.mesh);
  const state = { id: 'beau', current: null };

  function apply(w) {
    state.current = w;
    const overcast = w.fog ? 1 : Math.max(0, Math.min(1, w.rain > 0.05 ? 1 : 1 - (w.sun ?? 10) / 10 * (w.radiation == null || w.radiation > 60 ? 1 : 0.4)));
    const fog = w.fog ?? (w.humidity > 96 && w.wind < 1.5 && !(w.sun > 0) ? 0.8 : 0);
    const snowing = w.rain > 0.02 && w.temp <= 0.8;
    const wet = snowing ? 0.3 : w.rain > 0.05 ? Math.min(1, 0.55 + w.rain * 0.5) : overcast > 0.9 && w.humidity > 92 ? 0.45 : 0;
    // wind: blowing towards (x east, z south)
    const a = (w.dir * Math.PI) / 180;
    const tx = -Math.sin(a), tz = Math.cos(a);
    lighting.setWeather({ overcast, fog, wet, snow: snowing ? 1 : 0, crisp: state.id === 'bise' ? 1 : 0, wind: [tx * w.wind, tz * w.wind] });
    cityUniforms.uWindX.value = tx;
    cityUniforms.uWindZ.value = tz;
    const along = tx * 0.86 + tz * 0.51; // the trees' sway axis (tsl-materials.js TREE_WIND)
    cityUniforms.uWindStrength.value = Math.min(2.6, 0.25 + w.wind / 5 + Math.max(0, w.gust - w.wind) / 15) * (along < -0.2 ? -1 : 1);
    precipitation.uSnow.value = snowing ? 1 : 0;
    precipitation.uAmount.value = Math.min(1, w.rain > 0.02 ? 0.25 + w.rain * 0.6 : 0);
    precipitation.mesh.visible = precipitation.uAmount.value > 0;
    updateWinter(snowing);
  }

  function set(id) {
    state.id = WEATHER_PRESETS[id] ? id : 'beau';
    state.day = seasonDay.value;
    apply({ ...WEATHER_PRESETS[state.id], temp: temperatureOn(state.id, state.day) });
    return Promise.resolve(state.current);
  }

  function update(dt, camera) {
    if (state.current && state.day !== seasonDay.value) set(state.id); // (another season: another temperature)
    if (precipitation.mesh.visible) precipitation.uCamera.value.copy(camera.position);
  }

  /** A short line for the toolbar: "9° · NE 24 km/h" */
  function summary() {
    const w = state.current;
    if (!w) return tr('Weather', 'Météo');
    const dirs = ['N', 'NE', 'E', 'SE', 'S', tr('SW', 'SO'), tr('W', 'O'), tr('NW', 'NO')];
    const from = dirs[Math.round(((w.dir % 360) + 360) % 360 / 45) % 8];
    const kmh = Math.round(w.wind * 3.6);
    const wind = kmh < 6 ? tr('calm', 'calme') : `${from} ${kmh} km/h`;
    const sky = w.fog > 0.5 ? tr('fog', 'brouillard') : w.rain > 0.02 ? (w.temp <= 0.8 ? tr('snow', 'neige') : tr('rain', 'pluie')) : '';
    return `${Math.round(w.temp)}° · ${sky ? `${sky} · ` : ''}${wind}`;
  }

  return { set, update, summary, state, precipitation };
}
