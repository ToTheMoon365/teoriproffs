// What one hears in a drive besides the teacher (SWR-APP-434): the relay of
// the learner's turn signal, and somebody who uses the horn. Both are made
// here, so there is no file to load.

/** The two tones of a horn, in Hz, and the two times that it sounds: from when and for how long, in seconds. */
const horn = {
  tones: [410, 515],
  times: [
    [0, 0.1],
    [0.2, 0.26],
  ],
} as const;

export class Sound {
  private box: AudioContext | null = null;

  /** Somebody uses the horn: two short ones, as from someone who waits behind you. */
  horn(): void {
    for (const [from, long] of horn.times) {
      for (const pitch of horn.tones) this.tone('sawtooth', pitch, { from, long, loud: 0.07 });
    }
  }

  /** The relay of the turn signal: a tick when the lamps light, and a lower one when they go out. */
  tick(lit: boolean): void {
    this.tone('square', lit ? 1150 : 820, { from: 0, long: 0.004, loud: 0.035 });
  }

  private tone(
    kind: OscillatorType,
    pitch: number,
    { from, long, loud }: { from: number; long: number; loud: number },
  ): void {
    this.box ??= new AudioContext();
    const { box } = this;
    // A page that has been in the background wakes up here, and is silent until then.
    if (box.state !== 'running') {
      void box.resume();
      return;
    }
    const at = box.currentTime + from;
    const [wave, soft, level] = [
      box.createOscillator(),
      box.createBiquadFilter(),
      box.createGain(),
    ];
    wave.type = kind;
    wave.frequency.value = pitch;
    soft.type = 'lowpass';
    soft.frequency.value = 1500;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.012);
    level.gain.setValueAtTime(loud, at + Math.max(long, 0.012));
    level.gain.linearRampToValueAtTime(0, at + long + 0.05);
    wave.connect(soft).connect(level).connect(box.destination);
    wave.start(at);
    wave.stop(at + long + 0.06);
  }

  /** Goes silent for good, with the page. */
  close(): void {
    void this.box?.close();
    this.box = null;
  }
}
