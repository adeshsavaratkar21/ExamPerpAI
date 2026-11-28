/**
 * Tactical Military Sound Synthesizer (Web Audio API)
 * Zero external audio files required — synthesizes crisp military HUD telemetry audio effects.
 */

class TacticalAudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('examprep_sfx_muted') === 'true';
  }

  _getCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('examprep_sfx_muted', String(this.muted));
    if (!this.muted) {
      this.playTacticalBeep();
    }
    return this.muted;
  }

  // Short radar pip for menu navigation & clicks
  playTacticalBeep(freq = 980, duration = 0.05) {
    if (this.muted) return;
    try {
      const ctx = this._getCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.3, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  // Target lock-on double chirp for question selection
  playTargetLock() {
    if (this.muted) return;
    try {
      const ctx = this._getCtx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Pulse 1
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1200, t);
      gain1.gain.setValueAtTime(0.09, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(t);
      osc1.stop(t + 0.04);

      // Pulse 2 (higher lock-on)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1760, t + 0.06);
      gain2.gain.setValueAtTime(0.12, t + 0.06);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(t + 0.06);
      osc2.stop(t + 0.12);
    } catch (e) {}
  }

  // Combat victory fanfare when finishing a quiz or marking a PYQ practiced
  playMissionVictory() {
    if (this.muted) return;
    try {
      const ctx = this._getCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Major victory arpeggio)

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteTime = t + idx * 0.09;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.1, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.35);
      });
    } catch (e) {}
  }
}

export const tacticalAudio = new TacticalAudioSynthesizer();
export default tacticalAudio;
