// What every material of the scene reads, so that one change reaches them all,
// and the layer of what throws a shadow.
import { Color, Vector3, type Object3D } from 'three';

/** The layer that the sun looks at. What lies in it alone throws a shadow and is not seen itself. */
export const shadowLayer = 1;

/** Lets something throw a shadow. */
export function throwsShadow<Thing extends Object3D>(thing: Thing): Thing {
  thing.castShadow = true;
  thing.layers.enable(shadowLayer);
  return thing;
}

export const shared = {
  /** Seconds, for what moves by itself: the leaves, the flag, the rain and the snow. */
  clock: { value: 0 },
  /** How wet the ground is, how much it rains and how much snow lies, from 0 to 1. */
  wet: { value: 0 },
  rain: { value: 0 },
  snow: { value: 0 },
  /** The way to the sun, and the light that shines through the leaves. */
  sunWay: { value: new Vector3(0, 0, 1) },
  sunColour: { value: new Color('#ffffff') },
  /** The colours of the sky and of the road, as the drops on the windscreen show them. */
  above: { value: new Color('#ffffff') },
  below: { value: new Color('#000000') },
  /** How dark it is, from 0 to 1. */
  dark: { value: 0 },
};
