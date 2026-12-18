import type { SoundEvent } from "./types";

export type MusicMode = "stage" | "boss" | null;

interface Track {
  /** 16분음표 하나의 길이(초) */
  step: number;
  /** MIDI 음높이. 0은 쉼표 */
  bass: number[];
  lead: number[];
}

const TRACKS: Record<"stage" | "boss", Track> = {
  stage: {
    step: 0.115,
    bass: [
      36, 0, 48, 36, 0, 36, 48, 0, 41, 0, 53, 41, 0, 41, 53, 0,
      45, 0, 57, 45, 0, 45, 57, 0, 43, 0, 55, 43, 0, 43, 55, 47,
    ],
    lead: [
      72, 0, 76, 79, 0, 76, 84, 0, 81, 0, 77, 0, 72, 77, 81, 0,
      76, 0, 72, 69, 0, 72, 76, 0, 74, 0, 79, 0, 83, 79, 74, 0,
    ],
  },
  boss: {
    step: 0.1,
    bass: [33, 33, 45, 33, 33, 45, 33, 44, 34, 34, 46, 34, 34, 46, 34, 45],
    lead: [69, 0, 0, 70, 0, 0, 69, 0, 75, 0, 0, 74, 0, 0, 70, 0],
  },
};

const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** 음원 파일 없이 Web Audio로 합성하는 효과음 */
export class GameAudio {
  muted = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicMode: MusicMode = null;
  private musicStep = 0;
  private nextNoteAt = 0;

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

  /** 매 프레임 호출한다. 곧 연주할 음만 조금씩 예약해 즉시 멈출 수 있게 한다. */
  updateMusic(mode: MusicMode): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    if (mode !== this.musicMode) {
      this.musicMode = mode;
      this.musicStep = 0;
      // 시작음·보스 경고음과 겹치지 않게 잠시 뒤에 시작한다
      this.nextNoteAt = now + (mode === "boss" ? 1.3 : 0.7);
    }
    if (!mode) return;
    // 음소거나 프레임 지연으로 밀린 음은 건너뛴다
    if (this.nextNoteAt < now) this.nextNoteAt = now;

    const { step, bass, lead } = TRACKS[mode];
    while (this.nextNoteAt < now + 0.12) {
      const i = this.musicStep++;
      const delay = this.nextNoteAt - now;
      this.nextNoteAt += step;
      if (this.muted) continue;
      const low = bass[i % bass.length];
      const high = lead[i % lead.length];
      if (low) {
        this.tone("triangle", midiToHz(low), midiToHz(low), step * 1.4, 0.3, delay);
      }
      if (high) {
        this.tone("square", midiToHz(high), midiToHz(high), step * 1.2, 0.05, delay);
      }
      if (i % 4 === 2) this.noise(0.04, 7000, 0.07, delay);
    }
  }

  play(event: SoundEvent): void {
    if (this.muted || !this.context) return;
    switch (event) {
      case "shot":
        return this.tone("square", 1300, 420, 0.07, 0.12);
      case "shotHeavy":
        this.tone("square", 1700, 300, 0.09, 0.1);
        return this.tone("sawtooth", 700, 160, 0.1, 0.09);
      case "enemyShot":
        return this.tone("triangle", 300, 620, 0.1, 0.16);
      case "bomb":
        return this.tone("sine", 900, 180, 0.45, 0.35);
      case "airHit":
        this.tone("square", 500, 90, 0.14, 0.2);
        return this.noise(0.16, 2400, 0.35);
      case "groundHit":
        this.tone("sine", 160, 40, 0.35, 0.5);
        return this.noise(0.4, 900, 0.8);
      case "bossHit":
        this.tone("sawtooth", 240, 60, 0.3, 0.35);
        return this.noise(0.3, 1800, 0.6);
      case "reveal":
        return this.melody([523, 784, 1047, 1568], 0.07, "triangle");
      case "itemDrop":
        return this.melody([1319, 1760], 0.07, "sine");
      case "clang":
        return this.tone("triangle", 2200, 1900, 0.09, 0.3);
      case "playerHit":
        this.tone("sawtooth", 420, 40, 0.8, 0.4);
        return this.noise(0.9, 1200, 0.9);
      case "extend":
        return this.melody([784, 988, 1175, 1568], 0.08);
      case "powerUp":
        return this.melody([523, 659, 784, 1047, 1319], 0.055);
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

  private noise(
    duration: number,
    cutoff: number,
    volume: number,
    delay = 0,
  ): void {
    if (!this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    source.connect(filter);
    const at = this.context.currentTime + delay;
    this.envelope(source, filter, at, duration, volume);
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
