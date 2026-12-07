// Rendering: everything the judge sees. One canvas, 1280x720.
// Layout: top resource bar, main view on the left (galaxy map or system
// view), and a right column with target info, the charter and the log.
'use strict';

const VIEW = { x: 20, y: 70, w: 880, h: 600 };
const PANEL = { x: 920, y: 70, w: 340, h: 600 };

function drawBackground(ctx, stars, t) {
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, 1280, 720);
  for (const s of stars) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.tw + s.ph);
    ctx.globalAlpha = 0.25 + 0.6 * tw;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state) {
  const ship = state.ship;
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = '#2a3f66';
  ctx.fillRect(0, 56, 1280, 2);

  ctx.fillStyle = '#6ee7ff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ASTRAL CHARTER', 20, 36);

  ctx.font = '13px monospace';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('SOL ' + state.sol + '  ·  ' + state.modeLabel, 250, 35);

  // Resource figures, left to right.
  let x = 470;
  const res = [
    ['FUEL', Math.round(ship.fuel) + '/' + ship.maxFuel, '#ffb36b'],
    ['HULL', Math.round(ship.hull) + '/' + ship.maxHull, '#7dff9e'],
    ['ORE', String(ship.ore), '#d9a441'],
    ['CREDITS', String(ship.credits), '#ffd27d'],
    ['DATA', String(ship.data), '#6ee7ff'],
    ['RELICS', String(ship.relics) + '/9', '#c98aff'],
  ];
  ctx.font = 'bold 13px monospace';
  for (const [label, value, color] of res) {
    ctx.fillStyle = '#7d93b8';
    ctx.fillText(label, x, 24);
    ctx.fillStyle = color;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(value, x, 44);
    ctx.font = 'bold 13px monospace';
    x += label === 'FUEL' || label === 'HULL' ? 130 : 110;
  }

  // Fuel and hull bars.
  bar(ctx, 470, 48, 110, 5, ship.fuel / ship.maxFuel, '#ffb36b');
  bar(ctx, 600, 48, 110, 5, ship.hull / ship.maxHull, '#7dff9e');
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = '#1a2740';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(13, 21, 38, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2a3f66';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#6ee7ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 10, y + 18);
  ctx.fillStyle = '#2a3f66';
  ctx.fillRect(x + 10, y + 24, w - 20, 1);
}

function drawGalaxy(ctx, state, t) {
  const g = state.galaxy;
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();

  // Faint grid.
  ctx.strokeStyle = 'rgba(42, 63, 102, 0.35)';
  for (let gx = VIEW.x; gx <= VIEW.x + VIEW.w; gx += 80) {
    ctx.beginPath(); ctx.moveTo(gx, VIEW.y); ctx.lineTo(gx, VIEW.y + VIEW.h); ctx.stroke();
  }
  for (let gy = VIEW.y; gy <= VIEW.y + VIEW.h; gy += 80) {
    ctx.beginPath(); ctx.moveTo(VIEW.x, gy); ctx.lineTo(VIEW.x + VIEW.w, gy); ctx.stroke();
  }

  const mx = (x) => VIEW.x + 20 + (x / 1100) * (VIEW.w - 40);
  const my = (y) => VIEW.y + 20 + (y / 560) * (VIEW.h - 40);

  // Jump route from the current system to the selected one.
  if (state.selectedSystem && state.selectedSystem !== state.currentSystem) {
    ctx.strokeStyle = '#6ee7ff';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(mx(state.currentSystem.x), my(state.currentSystem.y));
    ctx.lineTo(mx(state.selectedSystem.x), my(state.selectedSystem.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const sys of g.systems) {
    const x = mx(sys.x), y = my(sys.y);
    const isCurrent = sys === state.currentSystem;
    const isSelected = sys === state.selectedSystem;
    const glow = 0.6 + 0.4 * Math.sin(t * 2 + sys.x);
    ctx.globalAlpha = 0.5 + 0.5 * glow;
    ctx.fillStyle = sys.starColor;
    ctx.beginPath(); ctx.arc(x, y, sys.starSize, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (isCurrent) {
      ctx.strokeStyle = '#7dff9e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, sys.starSize + 8, 0, Math.PI * 2); ctx.stroke();
    }
    if (isSelected) {
      ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, sys.starSize + 14, 0, Math.PI * 2); ctx.stroke();
    }
    if (sys.station) {
      ctx.fillStyle = '#ffd27d';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('◈ STATION', x + 16, y - 12);
    }
    if (sys.visited) {
      ctx.fillStyle = '#7dff9e';
      ctx.font = '11px monospace';
      ctx.fillText('✓', x + 16, y + 4);
    }
    ctx.fillStyle = isCurrent ? '#ffffff' : '#c8d8f0';
    ctx.font = (isCurrent ? 'bold 13px' : '12px') + ' monospace';
    const sysLabel = sys.name + '  ·  ' + sys.planets.length + ' planet' + (sys.planets.length > 1 ? 's' : '');
    if (x > VIEW.x + VIEW.w - 150) {
      // Right-edge systems: label to the left of the star so it is not cut.
      const wLabel = ctx.measureText(sysLabel).width;
      ctx.fillText(sysLabel, x - 16 - wLabel, y + 18);
    } else {
      ctx.fillText(sysLabel, x + 16, y + 18);
    }
  }

  // Ship marker on the map.
  const sx = mx(state.currentSystem.x), sy = my(state.currentSystem.y);
  drawShipIcon(ctx, sx - 26, sy + 6, 0, 1.0);
  ctx.fillStyle = '#7dff9e';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('YOU', sx - 26, sy + 24);

  ctx.restore();

  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GALAXY MAP — click a system to plot a course, then JUMP. Fuel cost grows with distance.', VIEW.x, VIEW.y + VIEW.h + 18);
}

function drawShipIcon(ctx, x, y, angle, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.moveTo(12, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6ee7ff';
  ctx.fillRect(-4, -2, 5, 4);
  ctx.restore();
}

function drawSystem(ctx, state, t) {
  const sys = state.currentSystem;
  const cx = VIEW.x + VIEW.w / 2, cy = VIEW.y + VIEW.h / 2 + 20;
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();

  // Star.
  const pulse = 1 + 0.05 * Math.sin(t * 1.5);
  ctx.fillStyle = sys.starColor;
  ctx.beginPath(); ctx.arc(cx, cy, 34 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(cx, cy, 52 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(sys.name.toUpperCase() + ' SYSTEM', cx, cy - 48);
  ctx.textAlign = 'left';
  if (sys.flareStar) {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('⚠ FLARE STAR — solar flares drain fuel', VIEW.x + 12, VIEW.y + 20);
  }

  // Orbits and planets.
  for (const p of sys.planets) {
    ctx.strokeStyle = 'rgba(120, 150, 200, 0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy, p.orbitRadius, p.orbitRadius * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    const pos = planetPosition(sys, p, state.timeSec, { cx, cy });
    p.screenX = pos.x; p.screenY = pos.y;
    if (p.ring) {
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y, p.size + 9, (p.size + 9) * 0.35, -0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(pos.x - p.size * 0.3, pos.y - p.size * 0.3, p.size * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.surveyed ? '#7dff9e' : '#e8f4ff';
    ctx.font = (p === state.selectedPlanet ? 'bold 13px' : '12px') + ' monospace';
    ctx.fillText(p.name + (p.surveyed ? ' ✓' : ''), pos.x + p.size + 6, pos.y + 4);
    if (p === state.selectedPlanet) {
      ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size + 8, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // Asteroid belt.
  if (sys.asteroidBelt) {
    for (const a of state.asteroids) {
      ctx.fillStyle = '#8a7f70';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('⚠ ASTEROID BELT — collisions damage hull', VIEW.x + 12, VIEW.y + 38);
  }

  // Station.
  if (sys.station) {
    const sx = cx + 300, sy = cy - 140;
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(sx - 18, sy - 8, 36, 16);
    ctx.fillStyle = '#0d1526';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PORT', sx, sy + 4);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('◈ STATION — press B to open the upgrade shop', sx - 60, sy + 28);
    state.stationPos = { x: sx, y: sy };
  }

  // Scan beam.
  if (state.scanJob) {
    const p = state.scanJob.planet;
    ctx.strokeStyle = '#6ee7ff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(p.screenX, p.screenY); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('SCANNING ' + state.scanJob.planet.name + '… ' + Math.round(state.scanJob.progress * 100) + '%', VIEW.x + 12, VIEW.y + 56);
  }

  // Ship with thrust flame.
  const ship = state.ship;
  if (ship.thrusting) {
    const back = ship.angle + Math.PI;
    ctx.fillStyle = '#ffb36b';
    ctx.beginPath();
    ctx.moveTo(ship.x + Math.cos(back) * 10, ship.y + Math.sin(back) * 10);
    ctx.lineTo(ship.x + Math.cos(back) * 26 - Math.sin(back) * 5, ship.y + Math.sin(back) * 26 + Math.cos(back) * 5);
    ctx.lineTo(ship.x + Math.cos(back) * 26 + Math.sin(back) * 5, ship.y + Math.sin(back) * 26 - Math.cos(back) * 5);
    ctx.closePath(); ctx.fill();
  }
  drawShipIcon(ctx, ship.x, ship.y, ship.angle, 1.7);

  // Autopilot line.
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.6)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(ship.autopilot.x, ship.autopilot.y); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ARROWS / WASD thrust · click a planet to autopilot · E scan · L land · G galaxy map · B shop at a station', VIEW.x, VIEW.y + VIEW.h + 18);
}

function drawRightColumn(ctx, state) {
  const x = PANEL.x, w = PANEL.w;
  // Target box.
  panelBox(ctx, x, PANEL.y, w, 150, state.mode === 'galaxy' ? 'COURSE PLOT' : 'TARGET');
  ctx.font = '12px monospace';
  ctx.fillStyle = '#c8d8f0';
  if (state.mode === 'galaxy') {
    const sel = state.selectedSystem;
    ctx.fillText('From: ' + state.currentSystem.name, x + 10, PANEL.y + 46);
    ctx.fillText('To: ' + (sel ? sel.name : '— select a system —'), x + 10, PANEL.y + 66);
    if (sel && sel !== state.currentSystem) {
      const d = systemDistance(state.currentSystem, sel);
      const cost = Math.ceil(d * CONFIG.jumpFuelPerUnit);
      ctx.fillText('Distance: ' + Math.round(d) + ' ly', x + 10, PANEL.y + 86);
      ctx.fillStyle = cost <= state.ship.fuel ? '#7dff9e' : '#ff6b6b';
      ctx.fillText('Jump fuel: ' + cost + '  (you have ' + Math.round(state.ship.fuel) + ')', x + 10, PANEL.y + 106);
      ctx.fillStyle = '#0d1526';
      ctx.fillStyle = cost <= state.ship.fuel ? '#6ee7ff' : '#5a6b8a';
      ctx.fillRect(x + 10, PANEL.y + 118, 150, 24);
      ctx.fillStyle = '#050914';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('[J] JUMP', x + 22, PANEL.y + 135);
    } else {
      ctx.fillText('Click a system on the map.', x + 10, PANEL.y + 86);
      ctx.fillText('Stations sell upgrades;', x + 10, PANEL.y + 106);
      ctx.fillText('flares and asteroids are hazards.', x + 10, PANEL.y + 126);
    }
  } else {
    const p = state.selectedPlanet;
    if (!p) {
      ctx.fillText('Click a planet to target it.', x + 10, PANEL.y + 46);
      ctx.fillText('Fly close, then SCAN (E),', x + 10, PANEL.y + 66);
      ctx.fillText('then LAND (L) to collect.', x + 10, PANEL.y + 86);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(p.name + ' — ' + p.label, x + 10, PANEL.y + 46);
      ctx.font = '12px monospace';
      ctx.fillStyle = '#c8d8f0';
      ctx.fillText('Status: ' + (p.landed ? 'Harvested' : p.surveyed ? 'Surveyed' : 'Unsurveyed'), x + 10, PANEL.y + 66);
      ctx.fillText(p.surveyed ? ('Ore ' + p.ore + ' · Data +' + p.data + (p.hasRelic ? ' · RELIC!' : '')) : 'Yield unknown — scan to reveal.', x + 10, PANEL.y + 86);
      const d = Math.hypot(state.ship.x - p.screenX, state.ship.y - p.screenY);
      ctx.fillStyle = d <= scanRange(state.ship) ? '#7dff9e' : '#9fb4d8';
      ctx.fillText('Distance: ' + Math.round(d) + '  (scan range ' + Math.round(scanRange(state.ship)) + ')', x + 10, PANEL.y + 106);
      ctx.fillStyle = '#6ee7ff';
      ctx.fillRect(x + 10, PANEL.y + 118, 90, 24);
      ctx.fillRect(x + 110, PANEL.y + 118, 90, 24);
      ctx.fillStyle = '#050914';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('[E] SCAN', x + 22, PANEL.y + 135);
      ctx.fillText('[L] LAND', x + 122, PANEL.y + 135);
    }
  }

  // Charter box.
  const cy = PANEL.y + 162;
  panelBox(ctx, x, cy, w, 218, 'CHARTER — ' + charterDoneCount(state) + ' / 10 GOALS');
  const goals = charterState(state);
  ctx.font = '12px monospace';
  goals.forEach((g, i) => {
    const gy = cy + 46 + i * 16;
    ctx.fillStyle = g.done ? '#7dff9e' : '#5a6b8a';
    ctx.fillText(g.done ? '☑' : '☐', x + 10, gy);
    ctx.fillStyle = g.done ? '#c8d8f0' : '#8a9bb8';
    ctx.fillText(g.label, x + 30, gy);
  });

  // Log box.
  const ly = cy + 230;
  panelBox(ctx, x, ly, w, 208, "CAPTAIN'S LOG");
  ctx.font = '11px monospace';
  state.log.slice(0, 8).forEach((e, i) => {
    ctx.fillStyle = i === 0 ? '#ffd27d' : '#9fb4d8';
    const text = 'SOL ' + e.sol + ' — ' + e.text;
    ctx.fillText(text.length > 52 ? text.slice(0, 52) + '…' : text, x + 10, ly + 46 + i * 18);
  });
  if (state.log.length === 0) {
    ctx.fillStyle = '#5a6b8a';
    ctx.fillText('No entries yet. Scan a planet.', x + 10, ly + 46);
  }
}

function drawMessage(ctx, state) {
  if (!state.message) return;
  ctx.fillStyle = 'rgba(13, 21, 38, 0.95)';
  const w = Math.min(860, ctx.measureText(state.message).width + 32);
  ctx.fillRect(VIEW.x + 10, VIEW.y + VIEW.h - 44, w, 32);
  ctx.strokeStyle = '#6ee7ff';
  ctx.strokeRect(VIEW.x + 10.5, VIEW.y + VIEW.h - 43.5, w - 1, 31);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(state.message, VIEW.x + 26, VIEW.y + VIEW.h - 23);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  const bx = 340, by = 150, bw = 600, bh = 380;
  panelBox(ctx, bx, by, bw, bh, '◈ STATION SHOP — PORT MERIDIAN');
  ctx.font = '13px monospace';
  ctx.fillStyle = '#ffd27d';
  ctx.fillText('Your credits: ' + state.ship.credits, bx + 20, by + 50);
  UPGRADES.forEach((u, i) => {
    const y = by + 84 + i * 68;
    const owned = state.ship.upgrades[u.id];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(u.name, bx + 20, y);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText(u.desc, bx + 20, y + 20);
    ctx.fillStyle = owned ? '#7dff9e' : (state.ship.credits >= u.price ? '#ffd27d' : '#5a6b8a');
    ctx.font = 'bold 13px monospace';
    ctx.fillText(owned ? 'INSTALLED ✓' : '[' + (i + 1) + '] BUY — ' + u.price + ' cr', bx + 380, y + 8);
  });
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText('Press 1–4 to buy, B or Esc to leave. Upgrades persist for the whole charter.', bx + 20, by + bh - 20);
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const bx = 340, by = 240, bw = 600, bh = 200;
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = state.banner.win ? '#7dff9e' : '#ff6b6b';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
  ctx.fillStyle = state.banner.win ? '#7dff9e' : '#ff6b6b';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.title, 640, by + 60);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '14px monospace';
  ctx.fillText(state.banner.sub, 640, by + 100);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText('Press R to fly again — the charter resets with a new seed.', 640, by + 150);
  ctx.textAlign = 'left';
}

function renderGame(ctx, state, t) {
  drawBackground(ctx, state.stars, t);
  drawTopBar(ctx, state);
  if (state.mode === 'galaxy') drawGalaxy(ctx, state, t);
  else drawSystem(ctx, state, t);
  drawRightColumn(ctx, state);
  drawMessage(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.banner) drawBanner(ctx, state);
}
