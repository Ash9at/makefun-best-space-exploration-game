// Galaxy generation: 12 star systems, their planets, stations and hazards.
// Deterministic from CONFIG.seed; the same seed always builds the same sky.
'use strict';

function buildGalaxy(seed) {
  const rng = makeRng(seed);
  const systems = [];
  const usedNames = PLANET_NAMES.slice();
  const typeKeys = Object.keys(PLANET_TYPES);

  for (let i = 0; i < SYSTEM_NAMES.length; i++) {
    const name = SYSTEM_NAMES[i];
    const pos = SYSTEM_POSITIONS[i];
    const planetCount = name === 'Solace' ? 2 : rangeInt(rng, 1, 3);
    const planets = [];
    for (let p = 0; p < planetCount; p++) {
      const type = pick(rng, typeKeys);
      const spec = PLANET_TYPES[type];
      const pname = usedNames.length > 0
        ? usedNames.splice(Math.floor(rng() * usedNames.length), 1)[0]
        : 'KX-' + rangeInt(rng, 100, 999);
      planets.push({
        name: pname,
        type,
        color: spec.color,
        ring: spec.ring,
        label: spec.label,
        orbitRadius: 150 + p * 85 + range(rng, -12, 12),
        orbitAngle: range(rng, 0, Math.PI * 2),
        orbitSpeed: range(rng, 0.02, 0.06) * (rng() < 0.5 ? 1 : -1),
        size: range(rng, 14, 26),
        ore: rangeInt(rng, spec.ore[0], spec.ore[1]),
        data: rangeInt(rng, spec.data[0], spec.data[1]),
        hasRelic: rng() < 0.22,
        surveyed: false,
        landed: false,
        discovery: pick(rng, DISCOVERY_TEXTS),
      });
    }
    systems.push({
      name,
      x: pos[0],
      y: pos[1],
      starColor: pick(rng, ['#ffd27d', '#ffb36b', '#fff3c4', '#ff9d5c']),
      starSize: range(rng, 10, 16),
      planets,
      station: name === 'Solace' || name === 'Kestrel',
      asteroidBelt: name === 'Tarsus' || name === 'Mire' || name === 'Ostra',
      flareStar: name === 'Emberline',
      visited: false,
    });
  }

  // Guarantee exactly 9 planets carry relics across the galaxy, so the
  // 3-relic charter goal is always reachable.
  const relicPlanets = systems.flatMap((s) => s.planets);
  let relicCount = relicPlanets.filter((p) => p.hasRelic).length;
  for (const p of relicPlanets) {
    if (relicCount >= 9) break;
    if (!p.hasRelic) { p.hasRelic = true; relicCount++; }
  }

  return { systems, seed };
}

// Planet screen position inside a system view (orbits slowly around the star).
function planetPosition(system, planet, timeSec, view) {
  const a = planet.orbitAngle + planet.orbitSpeed * timeSec;
  return {
    x: view.cx + Math.cos(a) * planet.orbitRadius,
    y: view.cy + Math.sin(a) * planet.orbitRadius * 0.62,
  };
}

// Distance between two systems on the galaxy map.
function systemDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
