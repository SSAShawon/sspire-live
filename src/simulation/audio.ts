/**
 * Lightweight procedural Web Audio synthesizer for SSPIRE interactive simulation.
 * Zero external audio file dependencies. Safe across headless and mobile browsers.
 */
class SspireAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopEngineLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    freqEnd?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio failures
    }
  }

  public playDoor(opening: boolean) {
    this.playTone(opening ? 190 : 250, 0.14, 'triangle', 0.07, opening ? 320 : 120);
  }

  public playLightSwitch(on: boolean) {
    this.playTone(on ? 680 : 420, 0.06, 'square', 0.045, on ? 880 : 280);
  }

  public playInteract() {
    this.playTone(520, 0.09, 'sine', 0.07, 740);
  }

  public playExit() {
    this.playTone(440, 0.1, 'sine', 0.06, 260);
  }

  public playLaserHit(combo = 1) {
    const base = 540 + Math.min(combo, 6) * 55;
    this.playTone(base, 0.11, 'triangle', 0.08, base * 1.45);
  }

  public playShot() {
    this.playTone(340, 0.07, 'sawtooth', 0.05, 130);
  }

  public playGymRep() {
    this.playTone(380, 0.08, 'sine', 0.065, 570);
  }

  public playOrderDing() {
    this.playTone(880, 0.16, 'sine', 0.08);
    window.setTimeout(() => this.playTone(1174, 0.22, 'sine', 0.07), 90);
  }

  public playEatBite() {
    this.playTone(260, 0.06, 'triangle', 0.05, 170);
  }

  public updateEngineLoop(rpm: number, active: boolean) {
    if (!active || this.muted) {
      this.stopEngineLoop();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (!this.engineOsc || !this.engineGain) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        gain.gain.value = 0.024;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this.engineOsc = osc;
        this.engineGain = gain;
      }
      const targetFreq = 42 + (rpm / 8000) * 115;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.05);
      this.engineGain.gain.setTargetAtTime(0.022, ctx.currentTime, 0.05);
    } catch {
      this.stopEngineLoop();
    }
  }

  public stopEngineLoop() {
    try {
      if (this.engineOsc) {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      }
      if (this.engineGain) {
        this.engineGain.disconnect();
      }
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.engineGain = null;
  }
}

export const sspireAudio = new SspireAudioEngine();
