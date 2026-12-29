// The sounds of the page, made on the spot: each link of the chain adds a tone,
// so that four in the right order make a chord, and the turn signal ticks.
import type { chainLinks } from '../../../../../apps/learner/src/driving/chapters';

type Link = (typeof chainLinks)[number];
const tones: Readonly<Record<Link, number>> = { mirror: 392, side: 493.9, blind: 587.3, signal: 784 };

export class Sounds {
  on = true;
  private context?: AudioContext;
  private ticks?: ReturnType<typeof setInterval>;

  /** Only a press may let sound out. */
  wake(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  link(link: Link): void {
    this.tone(tones[link], 0.5, 0.11);
    this.tone(tones[link] * 2, 0.3, 0.03);
  }

  whole(): void {
    Object.values(tones).forEach((tone, index) => {
      this.tone(tone, 1.6, 0.06, index * 0.07);
    });
  }

  missed(): void {
    this.tone(146.8, 0.9, 0.13);
    this.tone(138.6, 0.9, 0.1);
  }

  signal(on: boolean): void {
    clearInterval(this.ticks);
    this.ticks = undefined;
    if (!on) return;
    let high = true;
    const tick = () => {
      this.tone(high ? 1900 : 1500, 0.03, 0.07, 0, 'square');
      high = !high;
    };
    tick();
    this.ticks = setInterval(tick, 380);
  }

  private tone(
    hertz: number,
    seconds: number,
    loud: number,
    after = 0,
    shape: OscillatorType = 'sine',
  ): void {
    const { context } = this;
    if (context === undefined || !this.on) return;
    const from = context.currentTime + after;
    const voice = new OscillatorNode(context, { type: shape, frequency: hertz });
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(loud, from + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + seconds);
    voice.connect(volume).connect(context.destination);
    voice.start(from);
    voice.stop(from + seconds);
  }
}
