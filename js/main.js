import * as THREE from 'three/webgpu';
import { pass, mrt, output, normalView, positionView, metalness, roughness, vec2, vec4, smoothstep, packNormalToRGB, unpackRGBToNormal, sample } from 'three/tsl';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { createPostProcessing } from './post-processing.js';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { getLocationLabel, locationAt, placeName, isTypingInField, TELEPORT_LOCATIONS, ISLAND_BOUNDS } from './city-config.js';
import { CITY_DATA } from './ottawa-geodata.js';
import { signParts } from './street-names.js';
import { buildCityGrid } from './city-grid.js';
import { buildBoroughs } from './boroughs.js';
import { buildLandmarks } from './landmarks.js';
import { buildCityBlocks } from './buildings.js';
import { createWeather, WEATHER_PRESETS } from './weather.js';
import { buildQuays } from './quays.js';
import { buildCycling } from './cycling.js';
import { applyI18n, setLang, lang, tr } from './i18n.js';
import { placeOnTerrain, liftColliders, groundHeight } from './terrain.js';
import { FRAME } from './ottawa-frame.js';
import { simClock } from './sim-clock.js';
import { hourOf } from './sun.js';
import { SEASON_PRESETS, setSeason, initSeasonFromURL, seasonDay, updateWinter, winter } from './seasons.js';
import { buildSkateway } from './skateway.js';
import { CANAL_TRACK, along, onCanal } from './ice.js';
import { laySnow } from './snow.js';
import { createGrass } from './grass.js';
import { buildStreetDetails } from './street-details.js';
import { loadTreeLeaves } from './tree-leaves.js';
import { createTrafficSystem, createHighwayTraffic } from './traffic.js';
import { buildRoadPaint } from './road-paint.js';
import { ThirdPersonControllerManager } from './controllers.js';
import { TouchControls } from './touch-controls.js';
import { GamepadControls } from './gamepad-controls.js';
import { CameraSystem, CAMERA_PRESETS } from './cameras.js';
import { LightingSystem } from './lighting.js';
import { CityMapSystem } from './city-map.js';
import { setupSceneCulling, setupNearShadows, updateSceneCulling, cullingReport } from './scene-culling.js';
import { CityAudioSystem } from './audio-system.js';
import { perf } from './perf.js';
import { createDynamicResolution } from './dynamic-resolution.js';
import { quality as qualityLevel, tuning, pixelRatios, createGovernor } from './quality.js';
import { shareVertices, releaseUploaded } from './geometry-memory.js';
import { loadPhotoSurfaces } from './photo-surfaces.js';

// Saved player state (localStorage 'slopottawa-player-state'); older versions are ignored
const SAVE_VERSION = 3;

// js/main.js
// Main entry point for Ottawa in Three.js WebGPURenderer & TSL (three.js dev, see index.html)

async function initApp() {
  window.startup?.run(); // (index.html: what the loading screen says when something goes wrong)
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingTrack = loadingOverlay ? loadingOverlay.querySelector('.loader-track') : null;
  const loadingFill = document.getElementById('loading-progress');
  // The loading bar sweeps while the city is being built (the main thread is busy) and fills as the shaders compile
  const setLoadingProgress = (p) => {
    if (!loadingFill) return;
    if (loadingTrack) loadingTrack.classList.remove('is-indeterminate');
    loadingFill.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
  };

  // (nothing over the message once the graphics card is gone)
  let lost = false;
  const sayLoading = (text) => { if (loadingStatus && !lost && loadingStatus.textContent !== text) loadingStatus.textContent = text; };
  sayLoading(tr('Getting the city ready…', 'Préparation de la ville…'));

  // 1. Initialize Three.js WebGPURenderer with 32-bit float reversedDepthBuffer
  // Quality switches & profiling: ?shadows=0 ?ssr=0 ?bloom=0 ?msaa=0 ?res=0.75 ?perf=1 (js/perf.js)
  const quality = perf.quality;
  const renderer = new THREE.WebGPURenderer({
    ...perf.rendererOptions(),
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
    forceWebGL: qualityLevel.engine === 'webgl'
  });
  // The browser can take the graphics card away (too little memory on a phone, a driver update, a crash): nothing is drawn
  // from then on. The page opens once more on Low, then with the other way to draw (js/quality.js), and if that doesn't
  // help it says which one stopped, and when
  const onDeviceLost = renderer.onDeviceLost;
  let keepPlace = () => {};
  renderer.onDeviceLost = function (info) {
    onDeviceLost.call(this, info);
    if (lost) return;
    lost = true;
    const next = window.startup && qualityLevel.recover(info.api === 'WebGL' ? 'webgl' : 'webgpu');
    if (next) { keepPlace(); window.startup.reopen(next); return; }
    const seconds = Math.round((performance.now() - (initTimings ? 0 : readyAt)) / 1000);
    const when = initTimings ? tr(`${info.api}, loading for ${seconds} s, after "${initTimings.at(-1) || 'start'}"`, `${info.api}, chargement depuis ${seconds} s, après « ${initTimings.at(-1) || 'start'} »`)
      : tr(`${info.api}, after riding for ${seconds} s`, `${info.api}, après ${seconds} s de balade`);
    window.startup?.fail('lost', [when, info.reason, info.message].filter((s) => s && s !== 'unknown').join('. '));
  };
  // The pixel ratio follows the frame time where the GPU is the limit (the helicopter): js/dynamic-resolution.js
  // (from 1 pixel per CSS pixel, up to 1.5 on a Retina display where there is room, fewer on the lighter settings)
  const ratios = () => quality.res ? { start: quality.res, max: quality.res }
    : pixelRatios({ width: window.innerWidth, height: window.innerHeight, density: window.devicePixelRatio, pixels: tuning.pixels, minScale: tuning.minScale });
  const dynamicResolution = createDynamicResolution(renderer, { ...ratios(), min: tuning.minScale, enabled: quality.dynres });
  renderer.setPixelRatio(ratios().start);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.lighting = new ClusteredLighting(256, 32, 28, 48);
  container.appendChild(renderer.domElement);

  // Start-up phase timings (logged once as "[init] ...") to keep load-time regressions traceable
  let initTimings = [];
  let initMark = performance.now();
  const markInit = (label) => {
    const now = performance.now();
    initTimings.push(`${label} ${Math.round(now - initMark)}ms`);
    initMark = now;
  };

  // (the street name signs are drawn with the web font: wait for it, though not long. And for the photos of the ground and the walls)
  await Promise.all([renderer.init(), loadPhotoSurfaces(), loadTreeLeaves(), Promise.race([document.fonts?.load('700 44px Overpass'), new Promise((done) => setTimeout(done, 2000))]).catch(() => {})]);
  // On Apple's devices WebGL makes a new list of triangles for every shape with a value of its own per triangle (the
  // buildings, the people), and can lose the graphics card over it (WebKit bug 286297), unless each triangle's first corner
  // carries that value. Ours have the same one in all three
  if (qualityLevel.apple && renderer.backend.gl) {
    const provoking = renderer.backend.gl.getExtension('WEBGL_provoking_vertex');
    provoking?.provokingVertexWEBGL(provoking.FIRST_VERTEX_CONVENTION_WEBGL);
  }
  markInit('renderer');
  console.info(`[renderer] Three.js r${THREE.REVISION}; ${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL fallback'}`);
  container.dataset.renderer = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL fallback';
  const engine = document.getElementById('hud-engine');
  if (engine) engine.textContent = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL';
  container.dataset.threeRevision = THREE.REVISION;

  // 2. Build Scene & Physical Atmospheric Sky / PMREM IBL / 4096x4096 Shadow Lighting
  const scene = new THREE.Scene();
  initSeasonFromURL(); // (the sun and the trees follow it)
  const lightingSystem = new LightingSystem(scene, renderer);
  if (!quality.shadows) lightingSystem.sunLight.castShadow = false;
  markInit('lighting');

  sayLoading(tr('Opening the streets…', 'Ouverture des rues…'));

  // 3. Build Ottawa's ground, landmarks, blocks, street details & traffic. The engine builds them for a flat world: the
  // static scenery is laid onto the terrain once built (terrain.js); the ground is already in place.
  const flatWorld = new Set(scene.children);
  const cityGrid = buildCityGrid(scene);
  markInit('cityGrid');
  const weather = createWeather({ scene, lighting: lightingSystem });
  const quays = buildQuays(scene);
  markInit('quays');
  updateWinter();
  const skateway = buildSkateway(scene);
  markInit('skateway');
  const boroughs = buildBoroughs(scene, { sidewalks: cityGrid.sidewalks });
  markInit('boroughs');
  const { colliders: landmarkColliders } = buildLandmarks(scene);
  markInit('landmarks');
  // The buildings, extruded from their OpenStreetMap footprints to their surveyed heights
  const cityBlocks = buildCityBlocks(scene, { bag: false, groundAt: groundHeight });
  markInit('blocks');
  const allColliders = liftColliders([...landmarkColliders, ...cityBlocks.colliders, ...boroughs.colliders, ...(cityGrid.colliders || []), ...(quays.userData.colliders || []), ...skateway.colliders]);

  const streetDetails = buildStreetDetails(scene);
  markInit('streetDetails');
  const terrainStats = { rigid: 0, instances: 0, draped: 0, displaced: 0 };
  let snowy = 0;
  for (const root of scene.children.filter((o) => !flatWorld.has(o))) {
    placeOnTerrain(root, terrainStats);
    snowy += laySnow(root);
  }
  markInit('terrain');
  // Buildings turned along non-grid streets have oriented colliders whose world bounds reach past their lots: they stay
  // inside the property line anyway, so the road network (lanes & sidewalks) doesn't need them.
  // Elevated building sections that clear even a bus don't obstruct ground traffic.
  const trafficSystem = createTrafficSystem(scene, cityGrid.sidewalks, [
    ...cityGrid.footprints,
    ...streetDetails.footprints,
    ...allColliders.filter((c) => !c.obb && (c.minY ?? 0) - (c.baseY ?? 0) < 3.5)
  ], streetDetails.signalIntersections);
  markInit('traffic');
  const signalBinding = streetDetails.bindSignals(trafficSystem.network);
  if (signalBinding.heads) console.log(`[signals] ${signalBinding.matched}/${signalBinding.heads} vehicle heads on a signalised approach`);
  // The cycle tracks and lanes, and their cyclists (the traffic's bicycles)
  const cycling = buildCycling(scene, trafficSystem.bikeParts);
  // English by default; the EN / FR button switches live (js/i18n.js)
  applyI18n();
  document.getElementById('btn-lang')?.addEventListener('click', () => setLang(lang() === 'fr' ? 'en' : 'fr'));
  window.addEventListener('langchange', () => {
    const mode = controllerManager.activeMode;
    renderControlHints(mode);
    if (elMode && MODE_LABELS[mode]) elMode.textContent = tr(...MODE_LABELS[mode]);
    const preset = cameraSystem.getActivePreset();
    if (elCamera) elCamera.textContent = tr(preset.name, CAMERA_LABELS[preset.id]);
    const active = document.querySelector('[data-season].active')?.dataset.season;
    const seasonLabel = document.getElementById('season-label');
    if (seasonLabel) seasonLabel.textContent = active && SEASON_PRESETS[active] ? tr(SEASON_PRESETS[active].en, SEASON_PRESETS[active].label) : tr('Season', 'Saison');
    const wl = document.getElementById('weather-label');
    if (wl) wl.textContent = weather.summary();
    showQuality();
    updateSoundButton();
    touchControls.setMode(mode);
    placeModeIndicator();
  });
  const highwayTraffic = createHighwayTraffic(scene, cityGrid.highwayLanes);
  const beforePaint = new Set(scene.children);
  buildRoadPaint(scene, trafficSystem.network);
  for (const root of scene.children.filter((o) => !beforePaint.has(o))) {
    placeOnTerrain(root, terrainStats);
    snowy += laySnow(root);
  }
  console.info(`[snow] on ${snowy} materials`);
  console.info('[terrain] laid on the relief:', JSON.stringify(terrainStats));
  markInit('roadPaint');

  // 4. Initialize Third-Person Controllers (Person, Car, Cyclist, Cargo Bike, Helicopter) & Multi-Camera System
  const controllerManager = new ThirdPersonControllerManager(scene, allColliders);
  // Reuse teleport placement so saved players return at rest, close to their last positions. A first visit (or a save
  // from an older version) starts by bike at Laurier and Elgin (city-config.js defaultSpawn).
  let restored = false;
  try {
    const saved = JSON.parse(localStorage.getItem('slopottawa-player-state'));
    if (saved?.version === SAVE_VERSION) {
      restored = true;
      for (const mode of Object.keys(controllerManager.entities)) {
        const p = saved.entities?.[mode];
        if (!p || ![p.x, p.y, p.z, p.heading].every(Number.isFinite)) continue;
        controllerManager.setMode(mode);
        controllerManager.teleportActiveTo(p.x, p.z, p.heading, p.y);
      }
      controllerManager.setMode(Object.hasOwn(controllerManager.entities, saved.activeMode) ? saved.activeMode : 'cyclist');
    }
  } catch { /* Missing or unavailable storage does not prevent playing. */ }
  if (!restored) controllerManager.setMode('cyclist');

  function savePlayerState() {
    try {
      const entities = Object.fromEntries(Object.entries(controllerManager.entities).map(([mode, entity]) => [mode, {
        x: entity.position.x, y: entity.position.y, z: entity.position.z, heading: entity.heading
      }]));
      localStorage.setItem('slopottawa-player-state', JSON.stringify({ version: SAVE_VERSION, activeMode: controllerManager.activeMode, entities }));
    } catch { /* Storage may be disabled or full. */ }
  }

  const cameraSystem = new CameraSystem(renderer.domElement, controllerManager);
  const touchControls = new TouchControls(controllerManager);
  const soundButton = document.getElementById('btn-sound');
  const audioSystem = new CityAudioSystem({ controllerManager, trafficSystem, highwayTraffic, streetDetails }, {
    onStateChange: updateSoundButton
  });
  function updateSoundButton() {
    if (!soundButton) return;
    soundButton.disabled = !audioSystem.supported;
    soundButton.setAttribute('aria-pressed', String(audioSystem.enabled));
    soundButton.setAttribute('aria-label', audioSystem.enabled ? tr('Mute sound', 'Couper le son') : tr('Enable sound', 'Activer le son'));
    soundButton.title = audioSystem.supported ? `${audioSystem.enabled ? tr('Mute sound', 'Couper le son') : tr('Enable sound', 'Activer le son')} [N]` : tr('Web Audio is unavailable', 'Web Audio n’est pas disponible');
    soundButton.querySelector('use').setAttribute('href', audioSystem.enabled ? '#i-sound' : '#i-sound-off');
  }
  soundButton?.addEventListener('click', () => audioSystem.setEnabled(!audioSystem.enabled));
  updateSoundButton();
  // pagehide also covers navigation away on mobile; preserve the context across back-forward cache restores.
  window.addEventListener('pagehide', (event) => {
    savePlayerState();
    if (!event.persisted) audioSystem.dispose();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) savePlayerState(); });
  markInit('controllers');

  // Island-wide static geometry: chunk & distance-cull the small props, shadow stand-ins for the big casters
  // (scene-culling.js)
  const cullingRoots = ['GenevaCityGrid', 'GenevaCityBlocks', 'GenevaStreetDetails', 'GenevaLandmarks', 'GenevaBoundaryContext']
    .map((name) => scene.getObjectByName(name))
    .filter(Boolean);
  const sunShadow = quality.shadows ? lightingSystem.sunLight.shadow : null;
  setupSceneCulling(scene, cullingRoots, sunShadow);
  // Small casters (props, vehicles, people, the players) shade the near sun cascade only
  const nearCasters = setupNearShadows(scene, cameraSystem.camera, sunShadow);
  console.info(`[shadows] ${nearCasters} small casters in the near cascade only`);
  // The big shapes: every vertex once, and their arrays let go of once the graphics card has them (js/geometry-memory.js)
  const bigShapes = scene.children.filter((o) => ['GenevaCityGrid', 'GenevaCityBlocks', 'GenevaLandmarks', 'RoadMarkings', 'ShadowProxy'].includes(o.name));
  let spared = 0;
  const shared = new Set();
  for (const root of bigShapes) root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || shared.has(o.geometry)) return;
    shared.add(o.geometry);
    spared += shareVertices(o.geometry, THREE);
  });
  console.info(`[shapes] ${Math.round(spared / 1048576)} MB of repeated vertices left out`);
  const release = releaseUploaded(bigShapes, (a) => { if (!renderer.backend.has(a)) return false; const d = renderer.backend.get(a); return d.buffer !== undefined || d.bufferGPU !== undefined; });

  // Initialize static world matrices once, including the chunks and shadow proxies created above.
  // Crowd, tree and building-detail animation changes instance/pose buffers, not Object3D transforms.
  const dynamicRoots = [
    trafficSystem.group,
    highwayTraffic.group,
    scene.getObjectByName('StoreClusteredLights'),
    ...Object.values(controllerManager.entities).map((entity) => entity.mesh),
    controllerManager.entities.cyclist.helmet
  ];
  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;
  const grass = createGrass(renderer, cityGrid.group, (CITY_DATA.parks || []).filter((p) => p.ring?.length >= 6 && !['square', 'pedestrian', 'plaza'].includes(p.kind)));
  scene.add(grass.group);
  markInit('culling');

  // On WebGPU, small InstancedMeshes (<= 1000 instances) keep their matrices in uniform buffers that three.js
  // re-uploads on every draw of every pass (~2.5 MB/frame with the shadow cascades, stalling the GPU queue).
  // Storage attributes only upload when needed; WebGL2 needs ordinary instanced attributes for correct transforms.
  if (renderer.backend.isWebGPUBackend) {
    scene.traverse((object) => {
      if (object.isInstancedMesh) {
        object.instanceMatrix = new THREE.StorageInstancedBufferAttribute(object.instanceMatrix.array, 16);
      }
    });
  }

  // 5. TSL RenderPipeline with Half-Res Screen Space Reflections (SSRNode), Bloom & Filmic Toning
  //    Fade out distant and matte surfaces so SSR spends its rays on visible glossy reflections.
  const scenePass = pass(scene, cameraSystem.camera);
  // The multisampled colour attachments (output, normal, metalRough) only need resolving, never storing: discarding
  // them spares the GPU writing 3 x 4 samples per pixel to memory every frame (transient, memoryless attachments where
  // the browser supports them). The multisampled depth stays stored: SSR reads it.
  scenePass.renderTarget.storeMultisampledColorBuffer = false;
  const ssrFade = smoothstep(360.0, 180.0, positionView.z.negate());
  const maxSSRRoughness = 0.75;
  // Without SSR (?ssr=0) the scene pass writes its colour only
  // (SSR's normals & metalness/roughness in 8 bits, as in three.js' SSR example: two fewer half-float 4x MSAA targets'
  // worth of bandwidth in the scene pass; ?mrt8=0 keeps them half float, for A/B)
  const mrt8 = new URLSearchParams(location.search).get('mrt8') !== '0';
  const sceneMRT = quality.ssr ? mrt({
    output: output,
    normal: mrt8 ? packNormalToRGB(normalView) : normalView,
    metalRough: vec2(roughness.lessThan(maxSSRRoughness).select(metalness.mul(ssrFade), 0), roughness)
  }) : mrt({ output: output });
  if (quality.ssr) {
    sceneMRT.setBlendMode('normal', new THREE.BlendMode(THREE.MaterialBlending));
    sceneMRT.setBlendMode('metalRough', new THREE.BlendMode(THREE.MaterialBlending));
  }
  scenePass.setMRT(sceneMRT);

  const scenePassColor = scenePass.getTextureNode('output');
  let reflections = vec4(0);
  if (quality.ssr) {
    const scenePassDepth = scenePass.getTextureNode('depth');
    let scenePassNormal = scenePass.getTextureNode('normal');
    const scenePassMetalRough = scenePass.getTextureNode('metalRough');
    if (mrt8) {
      scenePass.getTexture('normal').type = THREE.UnsignedByteType;
      scenePass.getTexture('metalRough').type = THREE.UnsignedByteType;
      const packedNormal = scenePassNormal;
      scenePassNormal = sample((uv) => unpackRGBToNormal(packedNormal.sample(uv)));
    }

    const ssrPass = ssr(scenePassColor, scenePassDepth, scenePassNormal, {
      metalnessNode: scenePassMetalRough.r,
      roughnessNode: scenePassMetalRough.g,
      camera: cameraSystem.camera
    });
    ssrPass.resolutionScale = 0.5;
    ssrPass.blurQuality = 1;
    ssrPass.maxDistance.value = 42;
    ssrPass.thickness.value = 0.85;
    // Fewer coarse steps, then refine detected hits to keep reflection edges precise.
    ssrPass.quality.value = 0.25;
    ssrPass.binaryRefine = true;
    ssrPass.intensity.value = 0.50;
    ssrPass.screenEdgeFadeBlack = true;

    // Roughness mip blur must not spread reflections back onto matte or nonreflective surfaces.
    const reflectionMask = scenePassMetalRough.r.greaterThan(0).select(smoothstep(maxSSRRoughness, 0.55, scenePassMetalRough.g), 0);
    reflections = ssrPass.mul(reflectionMask);
  }
  let colorGrade = createPostProcessing(renderer, scenePassColor, reflections, { bloom: quality.bloom });
  const renderPipeline = new THREE.RenderPipeline(renderer, colorGrade.outputNode);
  const fullGrade = colorGrade;

  // 6. Wire UI Controls (Strictly using safe DOM APIs: textContent, classList, addEventListener)
  const modeButtons = document.querySelectorAll('[data-mode]');
  const cameraButtons = document.querySelectorAll('[data-camera]');
  const timeButtons = document.querySelectorAll('[data-time]');
  const teleportButtons = document.querySelectorAll('[data-teleport]');
  const hudToggleBtn = document.getElementById('btn-toggle-hud');
  const modeSwitch = document.getElementById('mode-switch');
  touchControls.onAvailabilityChange = placeModeIndicator;

  const elFps = document.getElementById('hud-fps');
  const elClock = document.getElementById('hud-clock');
  const elMode = document.getElementById('hud-active-mode');
  const elCamera = document.getElementById('hud-active-camera');
  const elSpeed = document.getElementById('hud-speed');
  const elSpeedMeter = document.getElementById('hud-speed-meter');
  const elAltitude = document.getElementById('hud-altitude');
  const elLocation = document.getElementById('hud-location');
  const elControlsHint = document.getElementById('hud-controls-hint');
  const gamepadControls = new GamepadControls(controllerManager, cameraSystem, {
    onCycleMode: (step) => {
      const modes = ['person', 'car', 'cyclist', 'cargobike', 'helicopter'];
      selectMode(modes[(modes.indexOf(controllerManager.activeMode) + step + modes.length) % modes.length]);
    },
    onCycleCamera: cycleCamera,
    onToggleMap: () => mapSystem.toggleFullMap(!mapSystem.isFullMapOpen),
    onCloseMap: () => mapSystem.toggleFullMap(false)
  });

  // Keyboard guide for each mode: [keys, action]
  const controlHints = {
    person: [[['W', 'S'], ['Walk', 'Marcher']], [['A', 'D'], ['Turn', 'Tourner']], [['Shift'], ['Sprint', 'Courir']], [['Space'], ['Jump', 'Sauter']], [['Drag'], ['Orbit', 'Orbite']]],
    car: [[['W', 'S'], ['Drive / Reverse', 'Avancer / Reculer']], [['A', 'D'], ['Steer', 'Braquer']], [['Shift'], ['Boost', 'Turbo']], [['B'], ['Horn', 'Klaxon']], [['Drag'], ['Orbit', 'Orbite']]],
    cyclist: [[['W', 'S'], ['Pedal / Brake', 'Pédaler / Freiner']], [['A', 'D'], ['Lean & Turn', 'Pencher et tourner']], [['Shift'], ['Sprint', 'Sprinter']], [['Drag'], ['Orbit', 'Orbite']]],
    cargobike: [[['W', 'S'], ['Pedal / Brake', 'Pédaler / Freiner']], [['A', 'D'], ['Lean & Turn', 'Pencher et tourner']], [['Shift'], ['Sprint', 'Sprinter']], [['Drag'], ['Orbit', 'Orbite']]],
    helicopter: [[['W', 'S'], ['Pitch', 'Tangage']], [['A', 'D'], ['Yaw', 'Lacet']], [['Space', 'E'], ['Ascend', 'Monter']], [['Q', 'C'], ['Descend', 'Descendre']], [['Shift'], ['Boost', 'Turbo']]]
  };
  // The player's vehicles and the follow cameras, in both languages
  const SKATING_START = 330; // m along the canal's ice: past the Mackenzie King Bridge, towards the Château Laurier
  const MODE_LABELS = { person: ['Pedestrian', 'Piéton'], car: ['Ottawa Taxi', 'Taxi d’Ottawa'], cyclist: ['Ottawa Cyclist', 'Cycliste d’Ottawa'], cargobike: ['Cargo bike', 'Vélo-cargo'], helicopter: ['Sightseeing Helicopter', 'Hélicoptère de tourisme'] };
  const CAMERA_LABELS = { chase: 'Poursuite', action: 'Action, plan bas', pov: 'Vue subjective', drone: 'Réalisation aérienne', fixed: 'Caméra de test' };

  // Boosted top speeds in km/h (controllers.js caps them at 8.2, 36, 19 & 52 m/s): full scale of the speed meter
  const topSpeedKmh = { person: 30, car: 130, cyclist: 69, cargobike: 69, helicopter: 188 };

  function renderControlHints(mode) {
    if (!elControlsHint) return;
    const items = (controlHints[mode] || []).map(([keys, action]) => {
      const item = document.createElement('span');
      item.className = 'hint';
      for (const key of keys) {
        const kbd = document.createElement('kbd');
        kbd.textContent = key;
        item.appendChild(kbd);
      }
      const label = document.createElement('span');
      label.className = 'hint-label';
      label.textContent = tr(...action);
      item.appendChild(label);
      return item;
    });
    elControlsHint.replaceChildren(...items);
  }

  // The taxi-yellow pill under the selected mode glides from button to button
  function placeModeIndicator() {
    const active = modeSwitch ? modeSwitch.querySelector('.mode-btn.active') : null;
    if (!active) return;
    modeSwitch.style.setProperty('--ind-x', `${active.offsetLeft}px`);
    modeSwitch.style.setProperty('--ind-w', `${active.offsetWidth}px`);
  }

  function selectMode(mode) {
    controllerManager.setMode(mode);
    touchControls.setMode(controllerManager.activeMode);
    gamepadControls.reset();
    modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
    document.body.dataset.mode = mode;
    placeModeIndicator();
    const ent = controllerManager.getActiveEntity();
    if (elMode) elMode.textContent = MODE_LABELS[mode] ? tr(...MODE_LABELS[mode]) : ent.label;
    renderControlHints(mode);

    // If currently on a static scenic camera, switch to 3rd-Person Chase so user sees their selected character/vehicle
    const currentCam = cameraSystem.getActivePreset();
    if (currentCam.category !== 'follow') {
      selectCamera('chase', false);
    }
  }

  function selectCamera(camId, snap = false) {
    cameraSystem.setCameraPreset(camId, snap);
    cameraButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-camera') === camId);
    });
    const preset = cameraSystem.getActivePreset();
    if (elCamera) elCamera.textContent = tr(preset.name, CAMERA_LABELS[preset.id]);
  }

  // Steps through CAMERA_PRESETS (V / Shift+V, and the arrows either side of the camera name)
  function cycleCamera(step) {
    const n = CAMERA_PRESETS.length;
    const idx = CAMERA_PRESETS.findIndex((p) => p.id === cameraSystem.activePresetId);
    selectCamera(CAMERA_PRESETS[(idx + step + n) % n].id, true);
  }

  function selectTime(timeId) {
    lightingSystem.applyPreset(timeId);
    colorGrade.applyPreset(lightingSystem.activePresetId);
    simClock.setHour(hourOf(lightingSystem.activePresetId, seasonDay.value));
    timeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-time') === timeId);
    });
  }

  // Quality (js/quality.js): the menu, the automatic step down, and what changes with it while riding
  const qualityButtons = document.querySelectorAll('[data-quality]');
  function showQuality() {
    const chosen = qualityLevel.automatic ? 'auto' : qualityLevel.level;
    qualityButtons.forEach((b) => b.classList.toggle('active', b.dataset.quality === chosen));
    const label = document.getElementById('quality-label');
    if (label) label.textContent = tr(...{ high: ['High', 'Haute'], medium: ['Medium', 'Moyenne'], low: ['Low', 'Basse'] }[qualityLevel.level]);
  }
  // To a level no higher than the one the shaders were built for
  function useQuality(id) {
    qualityLevel.use(id);
    if (quality.shadows) {
      // (the shaders still look the shadows up: without them, in an empty map that is no longer drawn)
      const shadow = lightingSystem.sunLight.shadow, tile = tuning.shadows ? lightingSystem.shadowTile(tuning.shadowTile) : 16;
      lightingSystem.shadows();
      shadow.mapSize.set(tile, tile);
      shadow.needsUpdate = true;
    }
    colorGrade = tuning.ssr >= quality.ssr && tuning.bloom >= quality.bloom ? fullGrade
      : createPostProcessing(renderer, scenePassColor, quality.ssr && tuning.ssr ? reflections : vec4(0), { bloom: quality.bloom && tuning.bloom });
    colorGrade.applyPreset(lightingSystem.activePresetId);
    renderPipeline.outputNode = colorGrade.outputNode;
    renderPipeline.needsUpdate = true;
    dynamicResolution.bounds({ ...ratios(), min: tuning.minScale });
    showQuality();
    console.info(`[quality] ${id}`);
  }
  // Opens the page again where the player is, with the same hour, season and weather
  keepPlace = () => {
    savePlayerState();
    try {
      sessionStorage.setItem('slopottawa.resume', JSON.stringify({ time: lightingSystem.activePresetId, season: document.querySelector('[data-season].active')?.dataset.season, weather: weather.state.id }));
    } catch { /* private window: it opens as on a first visit */ }
  };
  function pickQuality(id) {
    const level = qualityLevel.choose(id), url = new URL(location.href), before = url.href;
    for (const name of ['quality', 'shadows', 'ssr', 'bloom', 'msaa', 'res', 'dynres']) url.searchParams.delete(name);
    governor = null;
    if (qualityLevel.canUse(level) && url.href === before) {
      useQuality(level);
      if (qualityLevel.automatic) governor = createGovernor({ from: level, settled: qualityLevel.settle });
      return;
    }
    keepPlace();
    history.replaceState(null, '', url);
    location.reload();
  }
  qualityButtons.forEach((btn) => btn.addEventListener('click', () => { closePopovers(); pickQuality(btn.dataset.quality); }));
  let governor = qualityLevel.automatic && !perf.enabled ? createGovernor({ from: qualityLevel.level, settled: qualityLevel.settle }) : null;
  document.addEventListener('visibilitychange', () => governor?.reset(performance.now()));
  showQuality();

  // Data & credits: a native modal <dialog> (Esc and the × close it; so does a click on the backdrop)
  const creditsDialog = document.getElementById('credits-dialog');
  document.getElementById('btn-credits')?.addEventListener('click', () => creditsDialog.showModal());
  creditsDialog?.addEventListener('click', (e) => {
    if (e.target !== creditsDialog) return;
    const r = creditsDialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) creditsDialog.close();
  });

  // Popovers (native [popover]: light dismiss & Esc for free) open against the control that toggles them: data-anchor
  // names the element they sit above / below, data-align the one whose right edge they line up with
  const popovers = document.querySelectorAll('.popover[popover]');
  const supportsPopover = typeof HTMLElement.prototype.togglePopover === 'function';
  function closePopovers() {
    if (!supportsPopover) return;
    popovers.forEach((pop) => {
      if (pop.matches(':popover-open')) pop.hidePopover();
    });
  }
  // On a phone the toolbar folds into three buttons, and the third opens the others (css/style.css, "A phone")
  const toolbar = document.getElementById('hud-toolbar');
  const moreButton = document.getElementById('btn-more');
  const phoneScreen = window.matchMedia('(max-width: 600px), (max-height: 500px)');
  function setTools(open) {
    document.body.classList.toggle('tools-open', open);
    if (moreButton) moreButton.setAttribute('aria-expanded', String(open));
  }
  if (moreButton) moreButton.addEventListener('click', () => setTools(!document.body.classList.contains('tools-open')));
  for (const id of ['btn-teleport', 'btn-open-map', 'btn-toggle-hud']) document.getElementById(id)?.addEventListener('click', () => setTools(false));
  document.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('tools-open') && !toolbar.contains(e.target) && !e.target.closest('.popover')) setTools(false);
  }, { capture: true, passive: true });
  phoneScreen.addEventListener('change', () => { setTools(false); placeModeIndicator(); });

  popovers.forEach((pop) => {
    const invoker = document.querySelector(`[popovertarget="${pop.id}"]`);
    pop.addEventListener('beforetoggle', (e) => {
      const open = e.newState === 'open';
      if (invoker) invoker.classList.toggle('is-open', open);
      if (!open) return;
      const anchor = document.getElementById(pop.dataset.anchor) || invoker;
      const align = document.getElementById(pop.dataset.align) || invoker;
      if (!anchor || !align) return;
      const r = anchor.getBoundingClientRect();
      const spaceAbove = Math.max(0, r.top - 20);
      const spaceBelow = Math.max(0, window.innerHeight - r.bottom - 20);
      let above = pop.dataset.side === 'above';
      // The camera control moves to the top on touch screens; open toward the available space.
      if ((above ? spaceAbove : spaceBelow) < 160) above = spaceAbove > spaceBelow;
      // (in line with its button, unless that would push it off the left edge; it has no size until it is displayed)
      pop.style.display = 'block';
      const room = window.innerWidth - pop.offsetWidth - 8;
      pop.style.display = '';
      const phone = phoneScreen.matches && touchControls.available && moreButton;
      const edge = (phone ? toolbar : align).getBoundingClientRect().right;
      pop.style.right = `${Math.max(8, Math.min(window.innerWidth - edge, room))}px`;
      if (phone) {
        // Under the three buttons, over the rest of the open toolbar
        const top = moreButton.getBoundingClientRect().bottom + 10;
        pop.style.bottom = 'auto';
        pop.style.top = `${top}px`;
        pop.style.maxHeight = `${window.innerHeight - top - 10}px`;
      } else if (above) {
        pop.style.top = 'auto';
        pop.style.bottom = `${window.innerHeight - r.top + 8}px`;
        pop.style.maxHeight = `${spaceAbove}px`;
      } else {
        pop.style.bottom = 'auto';
        pop.style.top = `${r.bottom + 8}px`;
        pop.style.maxHeight = `${spaceBelow}px`;
      }
    });
  });

  // Season (js/seasons.js): today's date unless the URL or the Season menu says otherwise
  const seasonButtons = document.querySelectorAll('[data-season]');
  function selectSeason(id) {
    setSeason(id);
    simClock.setHour(hourOf(lightingSystem.activePresetId, seasonDay.value)); // (the sun sets at another hour)
    if (weather.state.current) selectWeather(weather.state.id); // (its temperature)
    else updateWinter();
    const ashore = controllerManager.leaveIce();
    if (ashore && controllerManager.activeMode === 'person') teleportTo(ashore.x, ashore.z, Math.atan2(ashore.ux, ashore.uz));
    seasonButtons.forEach((b) => b.classList.toggle('active', b.dataset.season === id));
    const label = document.getElementById('season-label');
    if (label) label.textContent = SEASON_PRESETS[id] ? tr(SEASON_PRESETS[id].en, SEASON_PRESETS[id].label) : tr('Season', 'Saison');
  }

  // Weather (js/weather.js): a fair sky unless the menu or ?meteo= picks another
  const weatherButtons = document.querySelectorAll('[data-weather]');
  const weatherLabel = document.getElementById('weather-label');
  function selectWeather(id) {
    weatherButtons.forEach((b) => b.classList.toggle('active', b.dataset.weather === id));
    return weather.set(id).then(() => { if (weatherLabel) weatherLabel.textContent = weather.summary(); });
  }
  weatherButtons.forEach((btn) => btn.addEventListener('click', () => { selectWeather(btn.dataset.weather); closePopovers(); }));
  // (applied once the first frame is out, see below: re-baking the sky's environment map during the start-up compile
  // left a pipeline with an empty fragment output)
  let resume = null; // the hour, season and weather of before the page opened itself again (keepPlace)
  try { resume = JSON.parse(sessionStorage.getItem('slopottawa.resume')); sessionStorage.removeItem('slopottawa.resume'); } catch { /* private window */ }
  const meteo = resume?.weather || new URLSearchParams(location.search).get('meteo');
  seasonButtons.forEach((btn) => btn.addEventListener('click', () => {
    selectSeason(btn.dataset.season);
    closePopovers();
  }));

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectMode(btn.getAttribute('data-mode'));
    });
  });

  cameraButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectCamera(btn.getAttribute('data-camera'), true);
      closePopovers();
    });
  });

  const camPrevBtn = document.getElementById('cam-prev');
  const camNextBtn = document.getElementById('cam-next');
  if (camPrevBtn) camPrevBtn.addEventListener('click', () => cycleCamera(-1));
  if (camNextBtn) camNextBtn.addEventListener('click', () => cycleCamera(1));

  timeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectTime(btn.getAttribute('data-time'));
    });
  });

  // A mouse click mustn't leave the focus on a HUD button, or Space (jump / ascend) and Enter would press it again
  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('button') : null;
    if (btn && e.detail > 0) btn.blur();
  });

  // Where you are: the landmark's name, or the corner's street name signs, bilingual as in Ottawa (js/street-names.js)
  let locationText = '';
  function renderLocation({ place, streets = [] }) {
    const text = `${lang()}|${place || streets.join(' & ')}`;
    if (!elLocation || text === locationText) return;
    locationText = text;
    const row = document.createElement('div');
    row.className = place ? 'location-place' : 'location-signs';
    if (place) row.textContent = placeName(place);
    for (const street of streets) {
      const { before, name, after } = signParts(street, CITY_DATA.meta.french[street]);
      const sign = document.createElement('span');
      sign.className = 'street-sign';
      // (a name the sign can't join, such as ByWard Market Square: in the chosen language)
      for (const [part, small] of before || after ? [[before, 1], [name], [after, 1]] : [[placeName(street)]]) {
        if (!part) continue;
        const el = document.createElement(small ? 'small' : 'span');
        el.textContent = part;
        sign.append(el, ' ');
      }
      row.appendChild(sign);
    }
    elLocation.replaceChildren(row);
  }

  function teleportTo(x, z, heading = Math.PI) {
    // Beyond the mapped city there are no streets to walk, ride or drive: by helicopter there
    const b = ISLAND_BOUNDS;
    if ((x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) && controllerManager.activeMode !== 'helicopter') selectMode('helicopter');
    const destination = controllerManager.teleportActiveTo(x, z, heading);
    touchControls.reset();
    gamepadControls.reset();
    cameraSystem.resetForTeleport();
    selectCamera('chase', true);
    mapSystem.waypoint = {
      x: destination.x,
      z: destination.z,
      name: getLocationLabel(destination.x, destination.z)
    };
    return destination;
  }

  const mapSystem = new CityMapSystem({
    controllerManager,
    cameraSystem,
    trafficSystem,
    allBlocks: cityBlocks.allBlocks,
    onToggle: (open) => {
      controllerManager.resetInput();
      touchControls.setEnabled(!open);
      gamepadControls.setEnabled(!open);
      const mapHint = document.getElementById('fullmap-hover-info');
      if (open && touchControls.available && mapHint) {
        mapHint.textContent = tr('Tap to teleport · Drag to pan · Use + / − to zoom', 'Toucher pour s’y rendre · Glisser pour déplacer · + / − pour zoomer');
      }
    },
    onTeleport: teleportTo
  });

  teleportButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-teleport');
      const loc = TELEPORT_LOCATIONS[key];
      if (loc) {
        teleportTo(loc.x, loc.z, loc.heading);
      }
      closePopovers();
    });
  });

  const openMapBtn = document.getElementById('btn-open-map');
  if (openMapBtn) openMapBtn.addEventListener('click', () => mapSystem.toggleFullMap(true));

  // Skating on the canal: on foot, on the ice, in winter if it isn't the season yet
  function goSkating() {
    if (!winter.skating) selectSeason('hiver');
    selectMode('person');
    const p = along(CANAL_TRACK, SKATING_START, {});
    teleportTo(p.x + p.dz * 3, p.z - p.dx * 3, Math.atan2(-p.dx, -p.dz));
  }
  document.getElementById('btn-skate')?.addEventListener('click', () => { goSkating(); closePopovers(); });

  if (hudToggleBtn) {
    hudToggleBtn.addEventListener('click', () => {
      document.body.classList.toggle('hud-minimized');
      const isMin = document.body.classList.contains('hud-minimized');
      hudToggleBtn.setAttribute('aria-pressed', String(isMin));
      hudToggleBtn.setAttribute('aria-label', isMin ? tr('Show HUD', 'Afficher l’interface') : tr('Hide HUD', 'Masquer l’interface'));
      hudToggleBtn.title = isMin ? tr('Show the HUD [H]', 'Afficher l’interface [H]') : tr('Clean view: hide the HUD [H]', 'Vue dégagée : masquer l’interface [H]');
      if (isMin) closePopovers();
    });
  }

  // Global keyboard shortcuts for modes (1-5), cameras (V / 6-8), and HUD (H)
  window.addEventListener('keydown', (e) => {
    if (isTypingInField(e)) return;
    switch (e.code) {
      case 'Digit1':
        selectMode('person');
        break;
      case 'Digit2':
        selectMode('car');
        break;
      case 'Digit3':
        selectMode('cyclist');
        break;
      case 'Digit4':
        selectMode('cargobike');
        break;
      case 'Digit5':
        selectMode('helicopter');
        break;
      case 'Digit6':
        selectCamera('action', true);
        break;
      case 'Digit7':
        selectCamera('pov', true);
        break;
      case 'Digit8':
        selectCamera('drone', true);
        break;
      case 'KeyV':
        cycleCamera(e.shiftKey ? -1 : 1);
        break;
      case 'KeyH':
        if (hudToggleBtn) hudToggleBtn.click();
        break;
      case 'KeyN':
        if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) audioSystem.setEnabled(!audioSystem.enabled);
        break;
      case 'KeyB':
        if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !mapSystem.isFullMapOpen) audioSystem.honk(controllerManager.getActiveEntity());
        break;
    }
  });

  window.addEventListener('resize', () => {
    cameraSystem.onResize(window.innerWidth, window.innerHeight);
    renderer.setSize(window.innerWidth, window.innerHeight);
    placeModeIndicator();
    if (mapSystem.isFullMapOpen) {
      mapSystem.resizeFullCanvas();
      mapSystem.renderFullMap();
    }
  });

  // Initialize the UI and chase camera around the restored player, or the default taxi on a first visit.
  selectMode(controllerManager.activeMode);
  selectCamera('chase', true);
  selectTime(resume?.time || 'golden');
  if (resume?.season) selectSeason(resume.season);
  // the web fonts change the buttons' widths once they arrive
  if (document.fonts) document.fonts.ready.then(placeModeIndicator);
  markInit('ui');

  // The loading screen stays up while the shaders compile (precompileShaders() & the warm-up frame, see the loop) and
  // until the first frame is on screen
  sayLoading(tr('Bringing Ottawa to life…', 'Ottawa prend vie…'));

  // 6b. Shader pre-compilation behind the loading screen. compileAsync() builds the node graphs in slices and has the GPU
  //     process compile the pipelines in parallel, but after every 8 ms slice it waits for a rendered frame, which
  //     leaves the main thread idle about half the time while nothing else animates; several calls side by side keep
  //     it busy (warm cache: 2.1 s instead of 4.0 s). (Rendering straight away compiled ~500 pipelines one after
  //     another: ~25 s with a cold shader cache.)
  const COMPILE_POOL = 16;
  const nextTask = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0)));
  async function precompileShaders() {
    // An empty frame first: it sets up the post-processing chain, which configures the scene pass's render target
    // (MSAA samples, depth format), so the pipelines compiled below are the very ones the scene pass asks for
    scene.visible = false;
    renderPipeline.render();
    scene.visible = true;
    markInit('postFX');

    // Every visible object with frustum culling off (like the warm-up frame, see the loop). Plain meshes that share
    // a material share its shader, so one job compiles them in turn (the first build serves the rest); every
    // instanced mesh gets a build of its own unless its chunks share a pipeline
    const culled = [];
    const jobs = [];
    const jobByMaterial = new Map();
    const pipelines = new Set();
    scene.traverseVisible((o) => {
      if (o.frustumCulled) {
        culled.push(o);
        o.frustumCulled = false;
      }
      if (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite) return;
      // Use the first visible chunk: the original representative may be in an inactive tree cell. Shadow stand-ins
      // only draw in the shadow maps (the warm-up frame compiles those).
      if (o.userData.shadowProxy) return;
      const pipeline = o.userData.sharesPipelineWith || o;
      if (pipelines.has(pipeline)) return;
      pipelines.add(pipeline);
      if (o.isInstancedMesh || Array.isArray(o.material)) {
        jobs.push([o]);
        return;
      }
      let job = jobByMaterial.get(o.material);
      if (!job) {
        job = [];
        jobByMaterial.set(o.material, job);
        jobs.push(job);
      }
      job.push(o);
    });

    renderer.setRenderTarget(scenePass.renderTarget);
    renderer.setMRT(sceneMRT);
    const compile = async (object) => {
      // Each compile starts in a task of its own: compileAsync() keeps one precompilation state on the renderer,
      // which must not be mid-step for two of them in the same microtask checkpoint
      await nextTask();
      try {
        await renderer.compileAsync(object, cameraSystem.camera, scene);
      } catch (e) {
        console.warn('[compile]', e); // the warm-up frame compiles it instead
      }
    };
    let next = 0;
    let done = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        for (const object of job) await compile(object);
        done++;
        sayLoading(done < jobs.length * 0.75 ? tr('Bringing Ottawa to life…', 'Ottawa prend vie…') : tr('Your ride is almost ready…', 'Votre balade est presque prête…'));
        setLoadingProgress(done / jobs.length);
      }
    };
    await Promise.all(Array.from({ length: COMPILE_POOL }, worker));
    renderer.setMRT(null);
    renderer.setRenderTarget(null);
    for (const o of culled) o.frustumCulled = true;
  }

  await precompileShaders();
  markInit('compile');

  // 6. Animation Loop
  let lastTime = performance.now();
  let elapsed = 0;
  let frameCount = 0;
  let fpsTimer = 0;
  let nextPlayerSave = 0;
  let warmedUp = false; // see the first frame below
  let readyAt = Infinity;

  if (elFps) elFps.textContent = '60';

  renderer.setAnimationLoop((now) => {
    const rawDt = (now - lastTime) * 0.001;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    simClock.tick(dt);
    elapsed += dt;

    // Before anything is drawn: a new resolution wipes the canvas, and after the picture that would be a black frame
    if (warmedUp) dynamicResolution.update(rawDt * 1000, now);
    if (governor && !document.hidden && now - readyAt > 4000) {
      const next = governor.update(rawDt * 1000, now);
      if (next) useQuality(next);
      if (governor.done) governor = null;
    }

    // Update 3rd-person controllers, camera, signals, traffic & vehicle collisions, building LODs, and dynamic shadow focus.
    // perf.run() times each section (?perf=1) and skips the systems switched off (?off=..., js/perf.js).
    perf.run('controls');
    gamepadControls.update(dt);
    controllerManager.update(dt, elapsed);
    cameraSystem.update(dt, elapsed);
    if (warmedUp) controllerManager.cullParked(cameraSystem.camera.position); // (the warm-up frame compiles them all)
    streetDetails.signalClock.value = elapsed;
    if (perf.run('traffic')) {
      trafficSystem.update(
        dt,
        elapsed,
        cameraSystem.currentPos,
        controllerManager.getActiveEntity(),
        controllerManager.activeMode,
        cameraSystem.camera
      );
    }
    if (perf.run('highway')) highwayTraffic.update(dt, cameraSystem.camera, controllerManager.getActiveEntity(), controllerManager.activeMode);
    if (perf.run('weather')) weather.update(dt, cameraSystem.camera);
    if (perf.run('cycling')) cycling.update(dt, cameraSystem.camera);
    if (perf.run('skateway')) {
      skateway.update(dt, cameraSystem.camera, controllerManager.entities.person.skating ? controllerManager.entities.person.position : null, warmedUp);
      quays.userData.update(warmedUp);
    }
    perf.run('misc');
    if (!document.hidden && now >= nextPlayerSave) {
      savePlayerState();
      nextPlayerSave = now + 5000;
    }
    if (boroughs.update) boroughs.update(elapsed); // Roosevelt Island Tramway cabins
    if (perf.run('blocks')) {
      cityBlocks.update(cameraSystem.currentPos.x, cameraSystem.currentPos.z);
      if (cityBlocks.updateLights) cityBlocks.updateLights(cameraSystem.camera);
    }
    if (perf.run('streetDetails') && streetDetails.update) streetDetails.update(cameraSystem.camera);
    if (perf.run('lighting')) lightingSystem.update(cameraSystem.currentPos, dt);
    if (perf.run('map')) mapSystem.update();
    if (perf.run('audio')) audioSystem.update(dt, elapsed, cameraSystem.camera, lightingSystem.activePresetId === 'midnight');
    perf.run('culling');
    if (warmedUp) updateSceneCulling(cameraSystem.camera.position); // the warm-up frame draws every chunk
    // Traffic collisions can move the player after controller updates; finalize moving hierarchies here.
    for (const root of dynamicRoots) root.updateMatrixWorld();

    if (perf.run('grass')) grass.update(cameraSystem.camera, groundHeight(cameraSystem.camera.position.x, cameraSystem.camera.position.z), !warmedUp);

    // Render frame via TSL RenderPipeline (SSR + Bloom)
    if (!warmedUp) {
      // First frame = pipeline warm-up behind the loading screen, for what precompileShaders() can't reach (the shadow
      // map passes): with frustum culling off, every visible material's pipelines compile now instead of stalling the
      // first time the camera turns towards it (one chunk / shadow stand-in per shared pipeline is enough).
      // One triangle of each shape will do: whole, they are the entire city at once, too much for a phone
      const culled = [];
      const pipelines = new Set();
      const whole = new Map();
      scene.traverseVisible((o) => {
        if (o.geometry && !whole.has(o.geometry)) {
          whole.set(o.geometry, o.geometry.drawRange.count);
          o.geometry.drawRange.count = Math.min(o.geometry.drawRange.count, 3);
        }
        const pipeline = o.userData.sharesPipelineWith || o;
        if (pipelines.has(pipeline)) return;
        pipelines.add(pipeline);
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      });
      renderPipeline.render();
      for (const o of culled) o.frustumCulled = true;
      for (const [geometry, count] of whole) geometry.drawRange.count = count;
      markInit('warmup');
    }
    perf.run('render');
    renderPipeline.render();
    perf.run('hud');
    if (!warmedUp) {
      warmedUp = true;
      markInit('firstFrame');
      // The loading screen stays up until the GPU has got through the first frame (and the pipelines its warm-up
      // compiled), i.e. until the city is actually on screen
      const device = renderer.backend.device;
      Promise.resolve(device && device.queue.onSubmittedWorkDone()).catch(() => {}).then(() => {
        if (lost) return; // (while loading: the message stays, instead of an empty page)
        markInit('gpu');
        selectWeather(WEATHER_PRESETS[meteo] ? meteo : 'beau');
        console.log(`[init] ${initTimings.join(', ')}`);
        // Spike test hooks (tools/probe.mjs, evidence screenshots)
        window.__slopottawa = {
          ready: true, firstFrameAt: performance.now(), init: initTimings.join(', '),
          backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL fallback',
          scene, renderer, cameraSystem, controllerManager, TELEPORT_LOCATIONS, trafficSystem, weatherSystem: weather, cycling,
          teleport(key) { const l = TELEPORT_LOCATIONS[key]; return teleportTo(l.x, l.z, l.heading); },
          teleportXZ(x, z, heading = 0) { return teleportTo(x, z, heading); },
          mode(m) { selectMode(m); },
          camera(id) { selectCamera(id, true); },
          time(id) { selectTime(id); },
          season(id) { selectSeason(id); },
          quality(id) { pickQuality(id); }, qualityLevel, useQuality, release,
          skate() { goSkating(); }, skateway,
          weather(id) { return selectWeather(id); },
          day(d) { seasonDay.value = d; },
          clock: simClock,
          setCamera(px, py, pz, tx, ty, tz) {
            cameraSystem.fixedPos = new THREE.Vector3(px, py, pz); cameraSystem.fixedLook = new THREE.Vector3(tx, ty, tz);
            selectCamera('fixed', true);
          },
          info() { return renderer.info ? { calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles } : null; },
        };
        perf.attach({ renderer, scene, camera: cameraSystem.camera, sceneTarget: scenePass.renderTarget, extra: { cullingReport, dynamicResolution } });
        initTimings = null;
        if (loadingOverlay) loadingOverlay.classList.add('hidden');
        window.startup?.done();
        readyAt = performance.now();
        setTimeout(() => { if (!lost) qualityLevel.settleEngine(renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl'); }, 20000);
        // (shapes out of sight reach the graphics card later, when they are first drawn)
        const releasing = setInterval(() => { if (!release().waiting) clearInterval(releasing); }, 4000);
        release();
        audioSystem.ready = true;
        setLoadingProgress(1);
        setTimeout(() => document.body.classList.add('hints-seen'), 12000); // (the captions of the touch controls)
      });
    }

    // Telemetry uses wall time, not the clamped simulation step, so slow frames and high-refresh displays report
    // their actual frame rate (updates DOM every 250ms).
    frameCount++;
    fpsTimer += Math.max(0, rawDt);
    if (fpsTimer >= 0.25) {
      const currentFps = Math.round(frameCount / fpsTimer);
      frameCount = 0;
      fpsTimer = 0;

      const activeEnt = controllerManager.getActiveEntity();
      const mode = controllerManager.activeMode;
      const kmh = Math.round(Math.abs(activeEnt.speed) * 3.6);
      const altitudeM = Math.round(activeEnt.position.y + FRAME.H0); // metres above sea level (CGVD2013)

      if (elFps) {
        elFps.textContent = String(currentFps);
        elFps.className = currentFps >= 50 ? 'fps-ok' : currentFps >= 30 ? 'fps-warn' : 'fps-bad';
      }
      if (elClock) elClock.textContent = simClock.label();
      if (elMode && mode === 'person') elMode.textContent = activeEnt.skating ? tr('Skater', 'En patins') : tr(...MODE_LABELS.person);
      if (elSpeed) elSpeed.textContent = String(kmh);
      if (elSpeedMeter) elSpeedMeter.style.transform = `scaleX(${Math.min(1, kmh / (topSpeedKmh[mode] || 80))})`;
      document.body.classList.toggle('is-boosting', controllerManager.keys.boost && kmh > 0);
      if (elAltitude) elAltitude.textContent = altitudeM.toLocaleString(tr('en-CA', 'fr-CA'));
      // The street corner of the player on the follow cameras, of the camera itself on the scenic ones
      const where = cameraSystem.getActivePreset().category === 'follow' ? activeEnt.position : cameraSystem.currentPos;
      renderLocation(where === activeEnt.position && activeEnt.skating
        ? { place: onCanal(where.x, where.z) ? tr('Rideau Canal Skateway', 'Patinoire du canal Rideau') : tr('Outdoor rink', 'Patinoire extérieure') }
        : locationAt(where.x, where.z));
    }
    perf.endFrame();
  });
}

initApp().catch((error) => {
  console.error(error);
  window.startup?.fail();
});
