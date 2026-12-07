// Seeded random numbers (mulberry32). One seed drives the whole galaxy, so
// every screenshot and every playthrough starts from the same sky.
'use strict';

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function range(rng, min, max) {
  return min + rng() * (max - min);
}

function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
