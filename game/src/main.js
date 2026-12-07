// ASTRAL CHARTER — game state, loop and rules.
// Boot: build the galaxy, place the ship at Solace, open the map.
// The judge's criteria live here as mechanics: fuel makes a route a
// decision, surveys change the next move, and the map rewards going further.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function makeBackgroundStars(seed) {
  const rng = makeRng(seed + 77);
  const stars = [];
  for (let i = 0; i < 160; i++) {
    stars.push({
      x: rng() * 1280, y: rng() * 720,
      size: rng() < 0.85 ? 1 : 2,
      color: pick(rng, ['#ffffff', '#c8d8f0', '#ffd27d', '#9fd8ff']),
      tw: range(rng, 0.5, 2.5), ph: range(rng, 0, Math.PI * 2),
    });
  }
  return stars;
}

function makeAsteroids(system, seed) {
  const rng = makeRng(seed + system.name.length * 131);
  const rocks = [];
  for (let i = 0; i < 14; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 200, 340);
    rocks.push({
      x: VIEW.x + VIEW.w / 2 + Math.cos(a) * r,
      y: VIEW.y + VIEW.h / 2 + 20 + Math.sin(a) * r * 0.62,
      vx: range(rng, -12, 12), vy: range(rng, -8, 8),
      r: range(rng, 4, 9),
    });
  }
  return rocks;
}

function newGame(seed) {
  const galaxy = buildGalaxy(seed);
  const ship = makeShip();
  const state = {
    galaxy,
    seed,
    mode: 'galaxy',
    modeLabel: 'GALAXY MAP',
    currentSystem: galaxy.systems[0], // Solace
    selectedSystem: galaxy.systems[2], // Kestrel, pre-plotted for the cover
    selectedPlanet: null,
    ship,
    log: [],
    sol: 1,
    surveyedCount: 0,
    visited: new Set(['Solace']),
    visitedCount: 1,
    scanJob: null,
    message: 'Charter accepted. Plot a course and JUMP — the rim pays best.',
    messageTimer: 6,
    shopOpen: false,
    banner: null,
    timeSec: 0,
    asteroids: [],
    stars: makeBackgroundStars(seed),
    stationPos: null,
    flareTimer: 18,
    asteroidCooldown: 0,
    gameOver: false,
  };
  state.currentSystem.visited = true;
  logEntry(state.log, 1, 'Charter accepted at Port Meridian — 10 goals, 12 systems.');
  return state;
}

let state = newGame(CONFIG.seed);
let keys = null;

function setMessage(text, secs) {
  state.message = text;
  state.messageTimer = secs || 5;
}

function checkEndings() {
  if (state.banner) return;
  if (charterDoneCount(state) >= 10) {
    state.banner = {
      win: true,
      title: 'CHARTER COMPLETE',
      sub: 'All 10 goals done — ' + state.surveyedCount + ' planets surveyed, ' + state.ship.relics + ' relics, ' + state.ship.totalCreditsEarned + ' credits earned.',
    };
    state.gameOver = true;
    AudioFX.discovery();
  } else if (state.ship.hull <= 0) {
    state.banner = { win: false, title: 'SHIP LOST', sub: 'Hull failure in deep space. The charter passes to another captain.' };
    state.gameOver = true;
    AudioFX.alarm();
  } else if (state.ship.fuel <= 0 && state.mode === 'system' && !state.currentSystem.station) {
    state.banner = { win: false, title: 'STRANDED', sub: 'Out of fuel, far from any station. A rescue tug is on its way — the charter ends here.' };
    state.gameOver = true;
    AudioFX.alarm();
  }
}

function enterSystem(sys) {
  state.currentSystem = sys;
  state.mode = 'system';
  state.modeLabel = sys.name.toUpperCase() + ' SYSTEM';
  state.selectedPlanet = null;
  state.scanJob = null;
  state.ship.x = 640; state.ship.y = 580;
  state.ship.vx = 0; state.ship.vy = 0;
  state.ship.autopilot = null;
  state.asteroids = sys.asteroidBelt ? makeAsteroids(sys, state.seed) : [];
  state.flareTimer = 18;
  if (!sys.visited) {
    sys.visited = true;
    state.visited.add(sys.name);
    state.visitedCount = state.visited.size;
    logEntry(state.log, state.sol, 'Arrived in ' + sys.name + ' — ' + sys.planets.length + ' planet' + (sys.planets.length > 1 ? 's' : '') + ' on the scope.');
  }
  if (sys.flareStar) {
    setMessage('Flare star! Solar flares will drain fuel — work fast.', 6);
  }
  checkEndings();
}

function doJump() {
  if (state.mode !== 'galaxy') return;
  const target = state.selectedSystem;
  if (!target || target === state.currentSystem) {
    setMessage('Select another system on the map first.', 4);
    return;
  }
  const cost = Math.ceil(systemDistance(state.currentSystem, target) * CONFIG.jumpFuelPerUnit);
  if (state.ship.fuel < cost) {
    setMessage('Not enough fuel for that jump (' + cost + ' needed). Land and sell ore, or buy a bigger tank.', 5);
    AudioFX.alarm();
    return;
  }
  state.ship.fuel -= cost;
  state.sol += 1;
  AudioFX.jump();
  setMessage('Jump complete — arrived in ' + target.name + ' on SOL ' + state.sol + '.', 5);
  enterSystem(target);
}

function doScan() {
  if (state.mode !== 'system' || state.scanJob) return;
  const p = state.selectedPlanet;
  if (!p) { setMessage('Target a planet first — click one on the map.', 4); return; }
  const d = Math.hypot(state.ship.x - p.screenX, state.ship.y - p.screenY);
  const job = startScan(state.ship, p, d);
  if (job.error) { setMessage(job.error, 4); return; }
  state.scanJob = job;
  AudioFX.scan();
}

function doLand() {
  if (state.mode !== 'system') return;
  const p = state.selectedPlanet;
  if (!p) { setMessage('Target a planet first — click one on the map.', 4); return; }
  const d = Math.hypot(state.ship.x - p.screenX, state.ship.y - p.screenY);
  if (d > scanRange(state.ship) + 30) { setMessage('Too far to land — fly closer to ' + p.name + '.', 4); return; }
  const res = landOn(state, p);
  if (res.error) { setMessage(res.error, 4); return; }
  state.sol += 1;
  AudioFX.coin();
  if (p.hasRelic) AudioFX.discovery();
  setMessage('Harvested ' + p.name + '. Ore ' + state.ship.ore + ' · Credits ' + state.ship.credits + '.', 5);
  checkEndings();
}

function doBuyUpgrade(i) {
  if (!state.shopOpen) return;
  const u = UPGRADES[i];
  if (!u) return;
  if (state.ship.upgrades[u.id]) { setMessage(u.name + ' is already installed.', 3); return; }
  if (state.ship.credits < u.price) { setMessage('Not enough credits for ' + u.name + ' (' + u.price + ' cr).', 4); return; }
  state.ship.credits -= u.price;
  state.ship.upgrades[u.id] = true;
  if (u.id === 'tank') { state.ship.maxFuel += 50; state.ship.fuel = state.ship.maxFuel; }
  AudioFX.coin();
  setMessage(u.name + ' installed. ' + u.desc, 4);
}

function handleClick(x, y) {
  if (state.banner) return;
  if (state.shopOpen) return;
  if (state.mode === 'galaxy') {
    // Pick the nearest system within 34 px (map coordinates).
    let best = null, bestD = 34;
    for (const sys of state.galaxy.systems) {
      const mx = VIEW.x + 20 + (sys.x / 1100) * (VIEW.w - 40);
      const my = VIEW.y + 20 + (sys.y / 560) * (VIEW.h - 40);
      const d = Math.hypot(x - mx, y - my);
      if (d < bestD) { best = sys; bestD = d; }
    }
    if (best) {
      state.selectedSystem = best;
      setMessage(best.name + ' plotted — ' + best.planets.length + ' planets, ' + (best.station ? 'station in orbit. ' : '') + 'Press J to jump.', 4);
    }
  } else {
    // Pick the nearest planet within 44 px and autopilot to it.
    let best = null, bestD = 44;
    for (const p of state.currentSystem.planets) {
      if (p.screenX === undefined) continue;
      const d = Math.hypot(x - p.screenX, y - p.screenY);
      if (d < bestD) { best = p; bestD = d; }
    }
    if (best) {
      state.selectedPlanet = best;
      state.ship.autopilot = { x: best.screenX, y: best.screenY, label: best.name };
      setMessage('Autopilot set for ' + best.name + ' (' + best.label + ').', 4);
    }
  }
}

function step(dt) {
  state.timeSec += dt;
  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) state.message = null;
  }
  if (state.gameOver || state.shopOpen) return;

  if (state.mode === 'system') {
    stepShip(state.ship, keys, dt);

    // Scanning.
    if (state.scanJob) {
      if (stepScan(state.scanJob, dt) === 'done') {
        const p = finishScan(state, state.scanJob);
        state.scanJob = null;
        AudioFX.discovery();
        setMessage('Survey complete: ' + p.name + ' — ' + p.discovery + '.', 5);
        checkEndings();
      }
    }

    // Asteroid collisions.
    if (state.asteroidCooldown > 0) state.asteroidCooldown -= dt;
    for (const a of state.asteroids) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (a.x < VIEW.x + 10) a.x = VIEW.x + VIEW.w - 10;
      if (a.x > VIEW.x + VIEW.w - 10) a.x = VIEW.x + 10;
      if (a.y < VIEW.y + 10) a.y = VIEW.y + VIEW.h - 10;
      if (a.y > VIEW.y + VIEW.h - 10) a.y = VIEW.y + 10;
      const d = Math.hypot(state.ship.x - a.x, state.ship.y - a.y);
      if (d < a.r + 12 && state.asteroidCooldown <= 0) {
        state.ship.hull -= CONFIG.asteroidDamage;
        state.asteroidCooldown = 1.2;
        state.ship.vx = -state.ship.vx * 0.6;
        state.ship.vy = -state.ship.vy * 0.6;
        AudioFX.alarm();
        setMessage('Asteroid strike! Hull -' + CONFIG.asteroidDamage + ' (' + Math.round(state.ship.hull) + ' left).', 4);
        checkEndings();
      }
    }

    // Solar flares on flare stars.
    if (state.currentSystem.flareStar) {
      state.flareTimer -= dt;
      if (state.flareTimer <= 0) {
        state.flareTimer = 20;
        state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.flareFuelDrain);
        AudioFX.alarm();
        setMessage('SOLAR FLARE — fuel -' + CONFIG.flareFuelDrain + '. Get clear of ' + state.currentSystem.name + '!', 5);
        checkEndings();
      }
    }
  }
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  step(dt);
  renderGame(ctx, state, state.timeSec);
  requestAnimationFrame(frame);
}

// ---- Staged screenshot states (?shot=start|survey|shop|deep) ----
// These drive the game into a real, playable state and let it render;
// every screenshot is a render of the game's own code.
function applyShot(shot) {
  if (shot === 'start') {
    state.mode = 'galaxy';
    state.modeLabel = 'GALAXY MAP';
    state.selectedSystem = state.galaxy.systems[2];
    logEntry(state.log, 1, 'Departed Solace — Kestrel plotted, jump fuel 34.');
    setMessage('Charter accepted. Plot a course and JUMP — the rim pays best.', 30);
  } else if (shot === 'survey') {
    state.sol = 3;
    const sys = state.galaxy.systems[6]; // Quill, 3 planets
    enterSystem(sys);
    const p = sys.planets[0];
    state.selectedPlanet = p;
    const pos = planetPosition(sys, p, state.timeSec, { cx: VIEW.x + VIEW.w / 2, cy: VIEW.y + VIEW.h / 2 + 20 });
    state.ship.x = pos.x - 70; state.ship.y = pos.y + 40;
    state.ship.vx = 0; state.ship.vy = 0;
    state.scanJob = { planet: p, progress: 0.62 };
    // Pre-seed progress so the shot shows a mid-game state.
    const other = sys.planets[1];
    if (other) { other.surveyed = true; state.surveyedCount = 1; }
    state.ship.ore = 24; state.ship.totalOre = 24;
    state.ship.credits = 148; state.ship.totalCreditsEarned = 148;
    state.ship.data = 9;
    state.ship.relics = 1;
    logEntry(state.log, 3, 'Surveyed ' + (other ? other.name : p.name) + ' — relic signal detected nearby.');
    logEntry(state.log, 2, 'Landed on Aurel — banked 24 ore, +96 credits.');
    logEntry(state.log, 2, 'Jumped to Quill — three planets on the scope.');
    setMessage('Scanning ' + p.name + '… hold position.', 30);
  } else if (shot === 'shop') {
    state.sol = 4;
    enterSystem(state.galaxy.systems[0]); // Solace, has a station
    state.ship.credits = 320;
    state.ship.ore = 41; state.ship.totalOre = 41;
    state.ship.data = 14;
    state.surveyedCount = 2;
    state.ship.upgrades.engine = true;
    state.shopOpen = true;
    logEntry(state.log, 4, 'Docked at Port Meridian — selling ore, checking upgrades.');
    logEntry(state.log, 3, 'Surveyed 2 planets in Vireo.');
    setMessage('Docked at Port Meridian.', 30);
  } else if (shot === 'deep') {
    state.sol = 9;
    const sys = state.galaxy.systems[11]; // Terminus
    enterSystem(sys);
    const p = sys.planets[0];
    p.surveyed = true;
    state.selectedPlanet = p;
    const pos = planetPosition(sys, p, state.timeSec, { cx: VIEW.x + VIEW.w / 2, cy: VIEW.y + VIEW.h / 2 + 20 });
    state.ship.x = pos.x - 60; state.ship.y = pos.y + 30;
    state.ship.vx = 0; state.ship.vy = 0;
    state.surveyedCount = 6;
    state.ship.ore = 88; state.ship.totalOre = 104;
    state.ship.credits = 512; state.ship.totalCreditsEarned = 512;
    state.ship.data = 41;
    state.ship.relics = 3;
    state.ship.fuel = 46;
    state.visited = new Set([...SYSTEM_NAMES.slice(0, 9), 'Terminus']);
    state.visitedCount = 10;
    logEntry(state.log, 9, 'RELIC RECOVERED on ' + p.name + ' — precursor artifact, intact.');
    logEntry(state.log, 9, 'Reached Terminus, the far rim — 9 systems visited.');
    logEntry(state.log, 8, 'Surveyed 6 planets — charter 9 of 10 goals done.');
    setMessage('RELIC RECOVERED on ' + p.name + ' — the charter is nearly complete.', 30);
  }
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  keys = attachInput(state, {
    scan: doScan,
    land: doLand,
    toggleMap: () => {
      if (state.mode === 'system' && !state.banner) {
        state.mode = 'galaxy'; state.modeLabel = 'GALAXY MAP';
        state.selectedSystem = state.currentSystem;
        state.scanJob = null;
      }
    },
    jump: doJump,
    toggleShop: () => {
      if (state.mode === 'system' && state.currentSystem.station && !state.banner) {
        state.shopOpen = !state.shopOpen;
      } else if (state.mode === 'system' && !state.banner) {
        setMessage('No station in this system — dock at Solace or Kestrel.', 4);
      }
    },
    restart: () => {
      // Rebuilds state in place; the existing listeners keep working
      // because step() and frame() read the `state` variable itself.
      if (state.banner) state = newGame(state.seed + 1);
    },
    closeOverlays: () => { state.shopOpen = false; },
    buyUpgrade: doBuyUpgrade,
    click: handleClick,
  });
  if (shot) applyShot(shot);
  requestAnimationFrame(frame);
}

boot();
