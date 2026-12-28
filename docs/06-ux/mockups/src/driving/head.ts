// Where the learner looks, by how the head turns before a camera. MediaPipe's
// Face Landmarker (Apache-2.0) finds the face, and everything is worked out on
// the device: no picture is kept or sent, and only the angle of the head is
// used. The library sends counts of its own use to Google, which the page's
// Content-Security-Policy stops (index.html). It and its model lie beside the
// page and not in the repository.
import type { LookTarget } from '@teoriproffs/simulator';

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Found {
  readonly faceLandmarks: readonly (readonly Point[])[];
  readonly facialTransformationMatrixes?: readonly { readonly data: ArrayLike<number> }[];
  readonly faceBlendshapes?: readonly {
    readonly categories: readonly { readonly categoryName: string; readonly score: number }[];
  }[];
}
export interface Finder {
  detectForVideo(video: HTMLVideoElement, now: number): Found;
}
interface Library {
  readonly FaceLandmarker: {
    createFromOptions(files: object, options: object): Promise<Finder>;
    readonly FACE_LANDMARKS_TESSELATION: readonly {
      readonly start: number;
      readonly end: number;
    }[];
  };
}

const degrees = 180 / Math.PI;
/** From which turn to the side each look counts, in degrees as the library measures them. */
export const turns = { mirror: 10, side: 22, blind: 35 };
/** A look ends when the head has gone this much further back than where it began. */
const slack = 3;
/** How long the head stays before a look counts, and how long a face that is turned away may be gone, in seconds. */
const dwell = 0.15;
const away = 4;

/** What the learner looks at with the head turned so far, to the right above nought. */
function lookAt(yaw: number): LookTarget {
  const size = Math.abs(yaw);
  if (size >= turns.blind) return yaw > 0 ? 'blindRight' : 'blindLeft';
  if (size >= turns.side) return yaw > 0 ? 'sideRight' : 'sideLeft';
  return yaw >= turns.mirror ? 'mirror' : 'ahead';
}

/** Fetches a file and tells how much of it has come. */
async function fetched(
  name: string,
  tell: (bytes: number) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  const answer = await fetch(name);
  if (!answer.ok || answer.body === null) throw new Error(`${name}: ${String(answer.status)}`);
  const parts: Uint8Array[] = [];
  let size = 0;
  for (const reader = answer.body.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    tell(value.length);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

/** The pairs of points between which a face is drawn. */
export type Lines = readonly (readonly [number, number])[];

/** Fetches what finds a face in the pictures of a camera. With the eyes it also tells how they are turned. */
export async function finderOf(
  folder: string,
  tell: (share: number) => void,
  withEyes = false,
): Promise<{ readonly finder: Finder; readonly lines: Lines }> {
  let bytes = 0;
  const come = (more: number) => {
    bytes += more;
    tell(Math.min(1, bytes / 18_500_000));
  };
  const [library, engine, model] = await Promise.all([
    import(new URL(`${folder}/vision_bundle.mjs`, document.baseURI).href) as Promise<Library>,
    fetched(`${folder}/vision_wasm_internal.wasm`, come),
    fetched(`${folder}/face_landmarker.task`, come),
  ]);
  const { FaceLandmarker } = library;
  const from = (wasmBinaryPath: string, delegate = 'GPU') =>
    FaceLandmarker.createFromOptions(
      { wasmLoaderPath: `${folder}/vision_wasm_internal.js`, wasmBinaryPath },
      {
        baseOptions: { modelAssetBuffer: model.slice(), delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFacialTransformationMatrixes: true,
        outputFaceBlendshapes: withEyes,
      },
    );
  const kept = URL.createObjectURL(new Blob([engine], { type: 'application/wasm' }));
  const finder = await from(kept)
    .catch(() => from(`${folder}/vision_wasm_internal.wasm`))
    .catch(() => from(`${folder}/vision_wasm_internal.wasm`, 'CPU'));
  URL.revokeObjectURL(kept);
  const seen = new Set<number>();
  const lines = FaceLandmarker.FACE_LANDMARKS_TESSELATION.flatMap(({ start, end }) => {
    const key = Math.min(start, end) * 1000 + Math.max(start, end);
    if (seen.has(key)) return [];
    seen.add(key);
    return [[start, end] as const];
  });
  return { finder, lines };
}

export class Head {
  /** How far the head is turned, in degrees from straight ahead, to the learner's own right above nought. */
  yaw = 0;
  look: LookTarget = 'ahead';
  /** The points of the face in the picture, from 0 to 1. The last ones stay when the face turns away. */
  points: readonly Point[] = [];
  /** For how long nobody has been there, in seconds. */
  gone = 0;
  readonly lines: Lines;
  private readonly finder: Finder;
  private readonly video = document.createElement('video');
  private zero = 0;
  private raw = 0;
  private recent: { readonly at: number; readonly yaw: number }[] = [];
  private next: { look: LookTarget; for: number } = { look: 'ahead', for: 0 };
  private last = 0;

  private constructor(finder: Finder, lines: Lines, stream: MediaStream) {
    this.finder = finder;
    this.lines = lines;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.srcObject = stream;
  }

  /** Asks for the camera first, because only a press may, and then fetches what finds the face. */
  static async open(folder: string, tell: (share: number) => void): Promise<Head> {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    });
    try {
      const { finder, lines } = await finderOf(folder, tell);
      const head = new Head(finder, lines, stream);
      await head.video.play();
      return head;
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      throw error;
    }
  }

  close(): void {
    (this.video.srcObject as MediaStream | null)?.getTracks().forEach((track) => track.stop());
    this.video.srcObject = null;
  }

  /** Reads the newest picture of the camera, if there is one since the last. */
  read(now: number): void {
    const { video } = this;
    if (video.readyState < 2 || video.currentTime === this.last) return;
    const seconds = Math.min(0.2, Math.max(0, video.currentTime - this.last));
    this.last = video.currentTime;
    const { faceLandmarks, facialTransformationMatrixes } = this.finder.detectForVideo(video, now);
    const turned = facialTransformationMatrixes?.[0]?.data;
    if (turned === undefined) {
      this.gone += seconds;
      // A face that turns away is lost at last, and looks over the shoulder.
      if (Math.abs(this.yaw) > turns.side && this.gone < away) this.settle(this.yaw * 1.5, seconds);
      else this.settle(0, seconds);
      return;
    }
    this.gone = 0;
    this.points = faceLandmarks[0] ?? this.points;
    // The face looks along its own z. In the picture its right is to the left.
    this.raw = Math.atan2(-(turned[8] ?? 0), turned[10] ?? 1) * degrees;
    this.recent.push({ at: now, yaw: this.raw });
    this.recent = this.recent.filter(({ at }) => now - at < 900);
    this.yaw += (this.raw - this.zero - this.yaw) * (1 - Math.exp(-seconds / 0.045));
    this.settle(this.yaw, seconds);
  }

  /** Whether the head has been still for a while. Then what it looks at now is straight ahead. */
  straight(): boolean {
    const { recent } = this;
    const yaws = recent.map(({ yaw }) => yaw);
    const long = (recent.at(-1)?.at ?? 0) - (recent[0]?.at ?? 0) > 700;
    if (this.gone > 0 || !long || Math.max(...yaws) - Math.min(...yaws) > 5) return false;
    this.zero = yaws.reduce((sum, yaw) => sum + yaw, 0) / yaws.length;
    this.yaw = 0;
    return true;
  }

  private settle(yaw: number, seconds: number): void {
    const further = yaw + Math.sign(yaw) * slack;
    const look = lookAt(further) === this.look ? this.look : lookAt(yaw);
    if (look !== this.next.look) this.next = { look, for: 0 };
    else this.next.for += seconds;
    if (this.next.for >= dwell || look === 'ahead') this.look = look;
  }
}
