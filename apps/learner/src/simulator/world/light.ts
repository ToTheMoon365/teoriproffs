// The light and the weather of a scene: the sky with its sun, the shadows, the
// haze, the rain and the snow (SWR-APP-376).
import { clamp, mix, type Light, type Weather } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { shine, type Beam } from './lamps';
import { shadowLayer, shared } from './shared';
import { SkyLight, skies, skyDome, type Sky } from './sky';
import { Falling } from './weather';

type SkyName = keyof typeof skies;
/** What the sky looks like in the daylight of each kind of weather. In the dark the time of day decides. */
const daylight: Readonly<Record<Weather, SkyName>> = {
  dry: 'day',
  rain: 'grey',
  snow: 'white',
  fog: 'white',
};
/** The shadows are drawn on a square of so many metres from the middle of the crossing. */
const shadowReach = 28.5;

/** The road before the car in the light of its head lamps. */
const litRoad = new THREE.Color('#8f8a80');

/** The picture of the shadows, which only says how far the light reached. It is half as heavy as the one that three makes. */
function shadowPicture(size: number): THREE.WebGLRenderTarget {
  const depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedShortType);
  depthTexture.compareFunction = THREE.LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RedFormat,
    depthTexture,
  });
}

export class Daylight {
  readonly sun = new THREE.DirectionalLight('#ffffff', 1);
  readonly falling = new Falling();
  /** How dark it is, from 0 to 1. */
  dark = 0;
  private readonly fog = new THREE.Fog('#ffffff', 55, 330);
  private readonly domes = new Map<SkyName, THREE.Mesh>();
  private readonly rooms = new Map<SkyName, THREE.Texture>();
  private sky: Sky = skies.day;
  private weather: Weather = 'dry';
  /** From where to where the haze takes over, on the ground. */
  private air: readonly [number, number] = [55, 330];

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly skyLight: SkyLight;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadow: number) {
    this.renderer = renderer;
    this.scene = scene;
    const { sun, falling } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.2;
    Object.assign(sun.shadow.camera, {
      left: -shadowReach,
      right: shadowReach,
      top: shadowReach,
      bottom: -shadowReach,
      near: 1,
      far: 160,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.camera.layers.set(shadowLayer);
    sun.shadow.map = shadowPicture(shadow);
    scene.fog = this.fog;
    this.skyLight = new SkyLight(renderer);
    scene.environment = this.skyLight.prepare();
    scene.add(sun, sun.target, falling.rain, falling.snow);
  }

  /** Sets the time of day and the weather. */
  set(light: Light, weather: Weather): void {
    const name: SkyName = light === 'day' ? daylight[weather] : light;
    const { renderer, scene, sun } = this;
    const sky: Sky = skies[name];
    this.sky = sky;
    this.weather = weather;
    this.dark = sky.night ?? 0;
    // A sky that was made before comes back, because its light takes time to work out.
    for (const dome of this.domes.values()) dome.visible = false;
    let dome = this.domes.get(name);
    if (dome === undefined) {
      dome = skyDome(sky);
      dome.scale.setScalar(700);
      // After the ground, which hides most of it.
      dome.renderOrder = 4;
      dome.frustumCulled = false;
      this.domes.set(name, dome);
      scene.add(dome);
      this.rooms.set(name, this.skyLight.of(sky));
    }
    dome.visible = true;
    scene.environment = this.rooms.get(name)!;
    scene.environmentIntensity = sky.env;

    sun.color.copy(sky.sunColour);
    sun.intensity = sky.sunPower;
    sun.position.copy(sky.sun).multiplyScalar(80);
    renderer.shadowMap.needsUpdate = true;
    shared.sunWay.value.copy(sky.sun);
    shared.sunColour.value.copy(sky.sunColour).multiplyScalar(sky.sunPower / 3.6);
    shared.dark.value = this.dark;
    // The head lamps light the road.
    shared.above.value.copy(sky.horizon);
    shared.below.value
      .copy(sky.ground)
      .multiplyScalar(0.45)
      .lerp(litRoad, 0.3 * this.dark);
    // The head lamps of the scene before go out, and those of this one are lit with its first picture.
    this.shine([]);

    shared.wet.value = shared.rain.value = weather === 'rain' ? 1 : 0;
    shared.snow.value = weather === 'snow' ? 1 : 0;
    this.falling.rain.visible = weather === 'rain';
    this.falling.snow.visible = weather === 'snow';
    this.falling.tint.value.set(light === 'night' ? '#5f6c80' : '#d6dee7');

    const [near, far] = sky.fog ?? [55, 330];
    this.air =
      weather === 'fog' ? [4, 62] : [near, weather !== 'dry' && light !== 'day' ? far * 0.7 : far];
    this.fog.color.copy(sky.haze);
  }

  /** Lights the street lamps and the head lamps, which matter only in the dark. On snow they need less. */
  shine(beams: readonly Beam[]): void {
    shine(this.dark, beams, this.weather === 'snow' ? [0.5, 0.55] : [1, 1]);
  }

  /**
   * Follows the camera with the sky and what falls from it. From above one
   * looks down through a thin layer of fog, rain or snow, and the eye gets used
   * to the dark: the higher the camera is, the clearer everyone is seen.
   */
  follow({ position }: THREE.Camera): void {
    for (const dome of this.domes.values()) dome.position.copy(position);
    this.falling.eye.value.copy(position);
    this.falling.high.value = this.renderer.domElement.height;
    const up = clamp((position.z - 4) / 22, 0, 1);
    this.renderer.toneMappingExposure = this.sky.exposure * (1 + (this.sky.above ?? 0) * up);
    const [near, far] = this.air;
    const away = position.length();
    const fog = this.weather === 'fog';
    this.fog.near = mix(near, Math.max(near, away * (fog ? 0.6 : 0.72)), up);
    this.fog.far = mix(far, Math.max(far, away * (fog ? 1.95 : 5)), up);
  }
}
