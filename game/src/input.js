// Input: keyboard thrust and commands, mouse targeting.
// All input flows through here into the action handlers main.js provides.
'use strict';

function attachInput(state, actions) {
  const keys = { up: false, down: false, left: false, right: false };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = true;
    else if (k === 'arrowdown' || k === 's') keys.down = true;
    else if (k === 'arrowleft' || k === 'a') keys.left = true;
    else if (k === 'arrowright' || k === 'd') keys.right = true;
    else if (k === 'e') actions.scan();
    else if (k === 'l') actions.land();
    else if (k === 'g') actions.toggleMap();
    else if (k === 'j') actions.jump();
    else if (k === 'b') actions.toggleShop();
    else if (k === 'r') actions.restart();
    else if (k === 'escape') actions.closeOverlays();
    else if (k >= '1' && k <= '4') actions.buyUpgrade(Number(k) - 1);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    AudioFX.ensure();
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = false;
    else if (k === 'arrowdown' || k === 's') keys.down = false;
    else if (k === 'arrowleft' || k === 'a') keys.left = false;
    else if (k === 'arrowright' || k === 'd') keys.right = false;
  });

  const canvas = document.getElementById('game');
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    actions.click(x, y);
    AudioFX.ensure();
  });

  return keys;
}
