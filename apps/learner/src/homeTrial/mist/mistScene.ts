// The road where the mist lifts (WP-257), as one picture that the phone puts
// together for every frame: the land with the mist as far as the learner has
// come, the learner's car on the road, and the same land out of focus as the
// eye turns to the signpost. All sizes are dp of the stage.
import { Skia } from '@shopify/react-native-skia';

/** How far the eye turns to the signpost. */
export const turn = 150;
/** The land beside the road is as wide as the stage and the turn. */
export const wideLand = { width: 393 + turn, height: 852 } as const;

/** The cells of the car's picture. */
const cells = { across: 4, width: 378, height: 300 } as const;
/**
 * Where the car is on the road, one row for each of its cells: how many metres
 * ahead, and the box that its cell fills. The first is the car at rest, and in
 * the last it has gone behind the hill.
 */
const boxes = [
  [43.4, 137.32, 613.68, 126, 100],
  [45.13, 144.98, 603.93, 121.17, 96.17],
  [46.93, 152.93, 594.33, 116.53, 92.48],
  [48.8, 161.18, 584.62, 112.06, 88.94],
  [50.74, 169.36, 575.07, 107.76, 85.53],
  [52.77, 177.07, 565.81, 103.63, 82.25],
  [54.87, 184.39, 557.07, 99.66, 79.1],
  [57.06, 191.34, 548.73, 95.84, 76.06],
  [59.33, 197.65, 540.99, 92.17, 73.15],
  [61.7, 203.06, 535.49, 88.64, 70.35],
  [64.15, 207.64, 534.7, 85.24, 67.65],
  [66.71, 211.77, 538.03, 81.97, 65.06],
  [69.37, 215.96, 543.72, 78.83, 62.56],
  [72.14, 220.5, 550.83, 75.81, 60.16],
  [75.01, 223.86, 560.38, 72.9, 57.86],
  [78, 224.43, 588.14, 70.11, 55.64],
] as const;

/** The box and the cell of the car when it has driven `gone` of its way, from 0 to 1. */
export function carAt(gone: number): { box: [number, number, number, number]; cell: number } {
  'worklet';
  const metres = boxes[0][0] + gone * (78 - boxes[0][0]);
  let i = 0;
  while (i < boxes.length - 2 && (boxes[i + 1]?.[0] ?? 0) <= metres) i += 1;
  const here = boxes[i] ?? boxes[0];
  const there = boxes[i + 1] ?? here;
  const part = Math.min(1, Math.max(0, (metres - here[0]) / Math.max(0.01, there[0] - here[0])));
  const between = (at: 1 | 2 | 3 | 4) => here[at] + (there[at] - here[at]) * part;
  return {
    box: [between(1), between(2), between(3), between(4)],
    cell: part < 0.5 ? i : i + 1,
  };
}

const source = `
uniform shader m0; uniform shader m1; uniform shader m2; uniform shader m3;
uniform shader m4; uniform shader m5; uniform shader m6;
uniform shader wide;
uniform shader car;
uniform float3 place;
uniform float level;
uniform float look;
uniform float soft;
uniform float time;
uniform float zoom;
uniform float3 finger;
uniform float4 box;
uniform float cell;

float hash(float2 p) {
  float3 q = fract(float3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + float2(1., 0.)), f.x),
             mix(hash(i + float2(0., 1.)), hash(i + float2(1., 1.)), f.x), f.y);
}

half4 main(float2 xy) {
  float2 p = (xy - place.xy) / place.z;
  float2 eye = float2(222., 540.);
  p = eye + (p - eye) / zoom;
  float2 w = float2(p.x + ${String(turn)}. * look, p.y);
  half3 c = half3(0.);
  if (soft < 1.) {
    // The mist drifts: some of it has lifted more than the rest, and it clears round the finger.
    float drift = noise(w / float2(104., 46.) + float2(time * .055, 0.)) * .62
                + noise(w / float2(43., 22.) + float2(time * .095, 7.)) * .38 - .5;
    float away = distance(p, finger.xy) / 78.;
    float lifted = level + drift * .34 * (1. - .8 * level) + finger.z * exp(-away * away) * .62;
    float at = clamp(lifted, 0., 1.) * 6.;
    float4 a = max(1. - abs(float4(0., 1., 2., 3.) - at), 0.);
    float3 b = max(1. - abs(float3(4., 5., 6.) - at), 0.);
    if (a.x > 0.) c += m0.eval(w).rgb * a.x;
    if (a.y > 0.) c += m1.eval(w).rgb * a.y;
    if (a.z > 0.) c += m2.eval(w).rgb * a.z;
    if (a.w > 0.) c += m3.eval(w).rgb * a.w;
    if (b.x > 0.) c += m4.eval(w).rgb * b.x;
    if (b.y > 0.) c += m5.eval(w).rgb * b.y;
    if (b.z > 0.) c += m6.eval(w).rgb * b.z;
    float2 q = (w - box.xy) / box.zw;
    if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
      float2 corner = float2(mod(cell, ${String(cells.across)}.), floor(cell / ${String(cells.across)}.));
      half4 k = car.eval((corner + clamp(q, .004, .996)) * float2(${String(cells.width)}., ${String(cells.height)}.));
      c = k.rgb + c * (1. - k.a);
    }
  }
  if (soft > 0.) {
    // On the first day the land beside the road lies in mist too.
    half3 beside = wide.eval(w).rgb;
    float thick = .55 * (1. - smoothstep(0., .5, level)) * (1. - smoothstep(560., 700., p.y));
    beside = mix(beside, mix(half3(.70, .78, .94), half3(.90, .91, .95), half(smoothstep(60., 420., p.y))), half(thick));
    c = mix(c, beside, half(soft));
  }
  // A grain too fine to see, so that the sky has no steps.
  c += half((hash(xy + 17.) - .5) / 170.);
  return half4(c, 1.);
}
`;

const made = Skia.RuntimeEffect.Make(source);
if (made === null) throw new Error('The phone cannot draw the mist of the new Home.');
export const mistEffect = made;
