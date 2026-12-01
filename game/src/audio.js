// EMBER DRIFT — tiny WebAudio synth. No audio files: every sound is built in code.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }
  unlock() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  pickup(risky) {
    this.tone(risky ? 880 : 620, 0.09, 'sine', 0.14, risky ? 1320 : 930);
    if (risky) this.tone(1560, 0.12, 'triangle', 0.1, 2100);
  }
  dash() { this.tone(300, 0.14, 'sawtooth', 0.08, 720); }
  hit() { this.tone(220, 0.35, 'sawtooth', 0.18, 55); this.tone(110, 0.3, 'square', 0.1, 40); }
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.12), i * 70)); }
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.28, 'triangle', 0.13), i * 160)); }
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [110, 0, 110, 0, 131, 0, 98, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const f = bass[this.musicStep % bass.length];
      this.musicStep++;
      if (f) this.tone(f, 0.22, 'triangle', 0.05);
    }, 240);
  }
}
