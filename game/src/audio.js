// Sound: tiny synthesized WebAudio blips, no audio files, no network.
// Everything is created lazily on the first user gesture.
'use strict';

const AudioFX = {
  ctx: null,
  enabled: true,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  blip(freq, dur, type, gain) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  },

  scan() { this.blip(880, 0.12, 'sine', 0.06); },
  discovery() { this.blip(523, 0.18, 'triangle', 0.09); setTimeout(() => this.blip(784, 0.25, 'triangle', 0.09), 120); },
  coin() { this.blip(1046, 0.1, 'square', 0.04); },
  alarm() { this.blip(196, 0.3, 'sawtooth', 0.07); },
  jump() { this.blip(330, 0.35, 'sine', 0.07); setTimeout(() => this.blip(660, 0.3, 'sine', 0.06), 150); },
};
