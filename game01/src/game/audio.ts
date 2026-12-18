import type { SoundEvent } from "./types";

/** 음원 파일 없이 Web Audio로 합성하는 효과음 */
export class GameAudio {
  muted = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  /** 브라우저 정책상 사용자 입력 이벤트 안에서 호출해야 소리가 난다. */
  unlock(): void {
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      this.master = context.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(context.destination);
      const { sampleRate } = context;
      const buffer = context.createBuffer(1, sampleRate, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    if (this.context.state === "suspended") void this.context.resume();
  }

  close(): void {
    void this.context?.close();
    this.context = null;
  }

  play(event: SoundEvent): void {
    if (this.muted || !this.context) return;
    switch (event) {
      case "shot":
        return this.tone("square", 1300, 420, 0.07, 0.12);
      case "bomb":
        return this.tone("sine", 900, 180, 0.45, 0.35);
      case "airHit":
        this.tone("square", 500, 90, 0.14, 0.2);
        return this.noise(0.16, 2400, 0.35);
      case "groundHit":
        return this.noise(0.4, 900, 0.8);
      case "clang":
        return this.tone("triangle", 2200, 1900, 0.09, 0.3);
      case "playerHit":
        this.tone("sawtooth", 420, 40, 0.8, 0.4);
        return this.noise(0.9, 1200, 0.9);
      case "extend":
        return this.melody([784, 988, 1175, 1568], 0.08);
      case "powerUp":
        return this.melody([659, 880, 1319], 0.06);
      case "shieldBreak":
        return this.tone("triangle", 1500, 200, 0.35, 0.45);
      case "start":
        return this.melody([392, 523, 659, 784, 659, 1047], 0.1);
      case "boss":
        return this.melody([110, 147, 110, 147, 110, 165], 0.2, "sawtooth");
      case "bossDown":
        this.noise(1.6, 700, 1);
        return this.melody([523, 659, 784, 1047, 1319], 0.12);
      case "gameover":
        return this.melody([523, 440, 349, 262], 0.22);
    }
  }

  private melody(
    notes: number[],
    gap: number,
    type: OscillatorType = "square",
  ): void {
    notes.forEach((f, i) => this.tone(type, f, f, gap * 0.95, 0.18, i * gap));
  }

  private tone(
    type: OscillatorType,
    from: number,
    to: number,
    duration: number,
    volume: number,
    delay = 0,
  ): void {
    if (!this.context) return;
    const osc = this.context.createOscillator();
    const at = this.context.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    this.envelope(osc, osc, at, duration, volume);
  }

  private noise(duration: number, cutoff: number, volume: number): void {
    if (!this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    source.connect(filter);
    this.envelope(source, filter, this.context.currentTime, duration, volume);
  }

  /** output에서 나오는 소리를 duration 동안 줄여 가며 재생한다. */
  private envelope(
    source: AudioScheduledSourceNode,
    output: AudioNode,
    at: number,
    duration: number,
    volume: number,
  ): void {
    if (!this.context || !this.master) return;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    output.connect(gain).connect(this.master);
    source.start(at);
    source.stop(at + duration);
  }
}
