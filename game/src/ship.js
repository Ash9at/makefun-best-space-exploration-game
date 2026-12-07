// The ship: Newtonian thrust and drift, autopilot, fuel and hull.
// Position lives in system-view coordinates (0..1280 x 0..720 space is drawn
// around a 640x360 system centre in the system view).
'use strict';

function makeShip() {
  return {
    x: 640, y: 480,           // system-view position
    vx: 0, vy: 0,             // velocity px/s
    angle: -Math.PI / 2,      // facing
    fuel: CONFIG.startFuel,
    maxFuel: CONFIG.startFuel,
    hull: CONFIG.startHull,
    maxHull: CONFIG.startHull,
    credits: CONFIG.startCredits,
    ore: 0, data: 0, relics: 0,
    totalOre: 0, totalCreditsEarned: 0,
    autopilot: null,          // {x, y, label} or null
    thrusting: false,
    upgrades: { engine: false, tank: false, scanner: false, shield: false },
  };
}

function thrustPower(ship) {
  return CONFIG.thrustAccel * (ship.upgrades.engine ? 1.5 : 1);
}

function scanRange(ship) {
  return CONFIG.scanRange * (ship.upgrades.scanner ? 2 : 1);
}

// One physics step. keys: {up,down,left,right}. dt in seconds.
function stepShip(ship, keys, dt) {
  let ax = 0, ay = 0;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;

  // Autopilot steers toward its target and cuts thrust on arrival.
  if (ship.autopilot && ax === 0 && ay === 0) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) {
      ship.autopilot = null;
    } else {
      ax = dx / d; ay = dy / d;
    }
  }

  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0 && ship.fuel > 0) {
    const power = thrustPower(ship);
    ship.vx += (ax / mag) * power * dt;
    ship.vy += (ay / mag) * power * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSec * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }

  // Drag and speed cap.
  const damp = Math.exp(-CONFIG.drag * dt);
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls of the system view.
  ship.x = Math.max(30, Math.min(1250, ship.x));
  ship.y = Math.max(90, Math.min(690, ship.y));

  // Shield weave slowly repairs the hull.
  if (ship.upgrades.shield && ship.hull < ship.maxHull) {
    ship.hull = Math.min(ship.maxHull, ship.hull + 0.6 * dt);
  }
}

function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
