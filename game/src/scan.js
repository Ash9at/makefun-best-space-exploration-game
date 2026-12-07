// Scanning, landing, discoveries and the captain's log.
// A survey reveals a planet's yield and writes a dated log entry; landing
// banks the ore and data and may recover a relic.
'use strict';

function makeLog() {
  return [];
}

function logEntry(log, sol, text) {
  log.unshift({ sol, text });
  if (log.length > 9) log.pop();
}

// Start a scan. Returns a scan job {planet, progress} or null with a reason.
function startScan(ship, planet, dist) {
  if (planet.surveyed) return { error: 'Already surveyed — land to collect.' };
  if (dist > scanRange(ship)) return { error: 'Out of scan range. Fly closer.' };
  if (ship.fuel < CONFIG.scanFuel) return { error: 'Not enough fuel to scan.' };
  return { planet, progress: 0 };
}

// Advance a scan job by dt seconds. Returns 'done' when finished.
function stepScan(job, dt) {
  job.progress += dt / CONFIG.scanTimeSec;
  return job.progress >= 1 ? 'done' : 'scanning';
}

function finishScan(state, job) {
  const planet = job.planet;
  planet.surveyed = true;
  state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.scanFuel);
  state.surveyedCount++;
  state.ship.data += planet.data;
  logEntry(state.log, state.sol, `Surveyed ${planet.name} (${planet.label}) — ${planet.discovery}. Ore ${planet.ore}, Data +${planet.data}.`);
  return planet;
}

// Land on a surveyed planet and collect its yield.
function landOn(state, planet) {
  if (!planet.surveyed) return { error: 'Survey it first (SCAN).' };
  if (planet.landed) return { error: 'Already harvested — nothing left.' };
  if (state.ship.fuel < CONFIG.landFuel) return { error: 'Not enough fuel to land.' };
  planet.landed = true;
  state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.landFuel);
  state.ship.ore += planet.ore;
  state.ship.totalOre += planet.ore;
  const credits = planet.ore * CONFIG.oreCreditValue + planet.data * CONFIG.dataCreditValue;
  state.ship.credits += credits;
  state.ship.totalCreditsEarned += credits;
  let text = `Landed on ${planet.name} — banked ${planet.ore} ore, +${credits} credits.`;
  if (planet.hasRelic) {
    state.ship.relics++;
    text += ` RELIC RECOVERED: a precursor artifact, intact.`;
  }
  logEntry(state.log, state.sol, text);
  return { ok: true };
}

// Charter progress snapshot for the HUD and the goal list.
// The goals read ship resources, so the check runs against a flat view
// that merges state counters with the ship's cargo.
function charterView(state) {
  return {
    surveyedCount: state.surveyedCount,
    totalOre: state.ship.totalOre,
    relics: state.ship.relics,
    visitedCount: state.visitedCount,
    credits: state.ship.credits,
    visited: state.visited,
  };
}

function charterState(state) {
  const view = charterView(state);
  return CHARTER_GOALS.map((g) => ({
    id: g.id,
    label: g.label,
    done: g.check(view),
  }));
}

function charterDoneCount(state) {
  const view = charterView(state);
  return CHARTER_GOALS.filter((g) => g.check(view)).length;
}
