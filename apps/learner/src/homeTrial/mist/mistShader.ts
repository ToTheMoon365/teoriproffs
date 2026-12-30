// The road where the mist lifts (WP-257), as one picture that the phone puts
// together for every frame: the land with the mist as far as the learner has
// come, the learner's car on the road, and the same land out of focus as the
// eye turns to the signpost. All sizes are dp of the stage.
import { Skia } from '@shopify/react-native-skia';

import { cells, turn } from './road';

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
