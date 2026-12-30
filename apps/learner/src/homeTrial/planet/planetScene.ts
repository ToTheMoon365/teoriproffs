// The planet as one picture that the phone puts together for every frame
// (WP-257): the sky of the place, the planet between its two nearest pictures,
// the learner's car, and the milk white that the buttons stand on. Each picture
// is laid on the round ground of the planet and turned to where the car is, so
// that the planet turns under the finger without a step. All sizes are dp of the
// stage, and the lengths of the planet are metres.
import { Skia } from '@shopify/react-native-skia';

import { mod, smooth } from '../stage';

/** The part of the stage that a picture of the planet covers. It is wider than the stage, so that a turned picture still reaches its sides. */
export const planetBox = { x: -48, y: 340, width: 489, height: 405 } as const;

/** The car stands still on the screen, and the planet turns under it. */
const carBox = { x: 34, y: 490, width: 126, height: 90 } as const;
const cells = { across: 8, width: 378, height: 270 } as const;

/** How many places the planet has: the next step, and the six parts. */
export const placeCount = 7;

/** A colour as three numbers from 0 to 1. */
type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const sky = (high: string, middle: string, low: string, sun: string) => ({
  high: rgb(high),
  middle: rgb(middle),
  low: rgb(low),
  sun: rgb(sun),
});

/** The sky of each place, in the colour of its part: from the top, and the light of its sun. */
const skies = [
  sky('#a5ccf4', '#d9e9f8', '#fff3df', '#fff0d6'),
  sky('#cbe3a6', '#e6f2cd', '#fdfbe8', '#fff6db'),
  sky('#fcdc83', '#feebb4', '#fff8e3', '#fff4d2'),
  sky('#93d6de', '#c9ecee', '#f3fbf4', '#fff8e8'),
  sky('#bdabeb', '#dfd5f4', '#fbf1ec', '#ffeee2'),
  sky('#f8ab8d', '#fdd2b4', '#fff1d6', '#ffe3c0'),
  sky('#84b3ec', '#bcd7f6', '#eef6fe', '#fff6ea'),
] as const;

/** The sky between two places. `at` counts the places, and goes on past the last. */
export function skyAt(at: number) {
  'worklet';
  const here = Math.floor(at);
  const share = smooth(0.15, 0.85, at - here);
  const from = skies[mod(here, placeCount)] ?? skies[0];
  const to = skies[mod(here + 1, placeCount)] ?? skies[0];
  const between = (a: Rgb, b: Rgb): number[] => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
  ];
  return {
    high: between(from.high, to.high),
    middle: between(from.middle, to.middle),
    low: between(from.low, to.low),
    sun: between(from.sun, to.sun),
  };
}

/** How long the road is from one place to the next, and between two spokes of a wheel that look the same, in metres. */
const road = 12.03;
const spokes = 0.415;

/**
 * The cell of the car's picture. Its wheels roll as far as the road goes by.
 *
 * @param at Where the car is, in places.
 * @param heading 0 as it drives on, 1 as it drives back, and between them, or between 1 and 2, as it turns round.
 */
export function poseOf(at: number, heading: number): number {
  'worklet';
  const roll = Math.floor(mod((Math.abs(at) * road) / spokes, 1) * 8);
  const turnedBy = mod(heading, 2);
  const step = (share: number) => Math.min(10, Math.max(0, Math.floor(share * 12 - 0.5)));
  if (turnedBy === 0) return roll;
  if (turnedBy < 1) return 8 + step(turnedBy);
  return turnedBy === 1 ? 19 + roll : 27 + step(turnedBy - 1);
}

const source = `
uniform shader a0; uniform shader b0;
uniform shader a1; uniform shader b1;
uniform shader car;
uniform float3 place;
uniform float zoom;
uniform float4 turned;
uniform float2 share;
uniform float grown;
uniform float seenBy;
uniform float pose;
uniform float3 high; uniform float3 middle; uniform float3 low; uniform float3 sun;

const float R = 13.4;
const float F = 2.7;
const float far = 46.;
const float dp = 19.4;
const float cp = .97437;
const float sp = .22495;

float ball(float3 o, float3 d, float z) {
  float3 q = o - float3(0., 0., z);
  float b = dot(q, d);
  float h = b * b - dot(q, q) + R * R;
  return h < 0. ? -1. : -b - sqrt(h);
}
// Where a point of the planet stands in a picture that is turned by a.
float2 spot(float3 p, float a) {
  float s = sin(a);
  float c = cos(a);
  float3 q = float3(c * p.x - s * p.y, s * p.x + c * p.y - R, p.z);
  float k = far / (far - (sp * q.y + cp * q.z));
  return float2(196.5 + dp * q.x * k, 520. - dp * (cp * q.y - sp * q.z) * k);
}
float inside(float2 p) {
  float2 d = min(p - float2(${String(planetBox.x)}., ${String(planetBox.y)}.),
                 float2(${String(planetBox.x + planetBox.width)}., ${String(planetBox.y + planetBox.height)}.) - p);
  return clamp(min(d.x, d.y) * .5, 0., 1.);
}
float hash(float2 p) {
  float3 q = fract(float3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

half4 main(float2 xy) {
  float2 p = (xy - place.xy) / place.z;
  // The sky: its three colours, and the light of the sun.
  float t = p.y / 852.;
  float3 c = t < .32 ? mix(high, middle, max(t, 0.) / .32) : mix(middle, low, min((t - .32) / .28, 1.));
  float light = max(0., 1. - length((p - float2(136., 469.)) / float2(300., 250.)));
  c = mix(c, sun, .6 * light);

  float2 middleOf = float2(196.5, 511.);
  float2 q = middleOf + (p - middleOf) / zoom;
  if (q.y > 338. && p.y < 730.) {
    // The point of the planet behind this pixel: on its road, on the round ground beside it, or in the air behind.
    float3 up = float3(0., cp, -sp);
    float3 back = float3(0., sp, cp);
    float3 E = float3(0., R, 0.) + back * far;
    float3 d = normalize(float3(0., R, 0.) + float3(1., 0., 0.) * (q.x - 196.5) / dp + up * (520. - q.y) / dp - E);
    float at = -1.;
    float a = dot(d.xy, d.xy);
    float b = dot(E.xy, d.xy);
    float h = b * b - a * (dot(E.xy, E.xy) - R * R);
    if (h >= 0.) {
      float s = (-b - sqrt(h)) / a;
      if (abs(E.z + s * d.z) <= F) at = s;
    }
    if (at < 0.) {
      float s = ball(E, d, F);
      if (s > 0. && E.z + s * d.z >= F) at = s;
    }
    if (at < 0.) {
      float s = ball(E, d, -F);
      if (s > 0. && E.z + s * d.z <= -F) at = s;
    }
    if (at < 0.) at = (-4.5 - E.z) / d.z;
    float3 there = E + d * at;

    half4 planet = half4(0.);
    if (grown < 1.) {
      float2 pa = spot(there, turned.x);
      float2 pb = spot(there, turned.y);
      float wa = max(inside(pa) * (1. - share.x), .0001);
      float wb = share.x > 0. ? inside(pb) * share.x : 0.;
      half4 one = a0.eval(pa) * half(wa);
      if (wb > 0.) one += b0.eval(pb) * half(wb);
      planet += one * half((1. - grown) / (wa + wb));
    }
    if (grown > 0.) {
      float2 pa = spot(there, turned.z);
      float2 pb = spot(there, turned.w);
      float wa = max(inside(pa) * (1. - share.y), .0001);
      float wb = share.y > 0. ? inside(pb) * share.y : 0.;
      half4 one = a1.eval(pa) * half(wa);
      if (wb > 0.) one += b1.eval(pb) * half(wb);
      planet += one * half(grown / (wa + wb));
    }
    planet *= half(seenBy);
    c = planet.rgb + c * (1. - planet.a);

    float2 k = (q - float2(${String(carBox.x)}., ${String(carBox.y)}.)) / float2(${String(carBox.width)}., ${String(carBox.height)}.);
    if (k.x > 0. && k.x < 1. && k.y > 0. && k.y < 1.) {
      float2 corner = float2(mod(pose, ${String(cells.across)}.), floor(pose / ${String(cells.across)}.));
      half4 mine = car.eval((corner + clamp(k, .004, .996)) * float2(${String(cells.width)}., ${String(cells.height)}.)) * half(seenBy);
      c = mine.rgb + c * (1. - mine.a);
    }
  }
  // The milk white of the app, which the buttons stand on.
  float m = clamp((p.y - 600.) / 252., 0., 1.);
  float milk = m < .06 ? mix(0., .05, m / .06)
             : m < .23 ? mix(.05, .5, (m - .06) / .17)
             : m < .40 ? mix(.5, .95, (m - .23) / .17)
             : min(1., mix(.95, 1., (m - .40) / .06));
  c = mix(c, float3(.98039, .96863, .94902), milk);
  // A grain too fine to see, so that the sky has no steps.
  c += (hash(xy + 17.) - .5) / 170.;
  return half4(half3(c), 1.);
}
`;

const made = Skia.RuntimeEffect.Make(source);
if (made === null) throw new Error('The phone cannot draw the planet of the new Home.');
export const planetEffect = made;
