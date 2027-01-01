// The planet as one picture that the phone puts together for every frame
// (WP-257): the sky of the place, the planet between its two nearest pictures,
// the learner's car, and the milk white that the buttons stand on. Each picture
// is laid on the round ground of the planet and turned to where the car is, so
// that the planet turns under the finger without a step. All sizes are dp of the
// stage, and the lengths of the planet are metres.
import { Skia } from '@shopify/react-native-skia';

/** The part of the stage that a picture of the planet covers. It is wider than the stage, so that a turned picture still reaches its sides. */
export const planetBox = { x: -48, y: 340, width: 489, height: 405 } as const;

/** The car stands still on the screen, and the planet turns under it. */
const carBox = { x: 34, y: 490, width: 126, height: 90 } as const;
const cells = { across: 8, width: 378, height: 270 } as const;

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
