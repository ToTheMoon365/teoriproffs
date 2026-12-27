// The light and the weather of a scene: the sky with its sun, the shadows, the
// haze, the rain and the snow (SWR-APP-376).
import { clamp, mix, type Light, type Weather } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { shine, type Beam, type Lamp } from './lamps';
import { shadowLayer, shared } from './shared';
import { environment, skies, skyDome, type Sky } from './sky';
import { lightHouses } from './town';
import { Falling } from './weather';

type SkyName = keyof typeof skies;
/** What the sky looks like in the daylight of each kind of weather. In the dark the time of day decides. */
const daylight: Readonly<Record<Weather, SkyName>> = {
  dry: 'day',
  rain: 'grey',
  snow: 'white',
  fog: 'white',
};
/**
 * How far one sees: the shadows are drawn on a square of so many metres from
 * the middle of it, the haze takes over so much farther away, and it has so
 * much of its light. In fog it takes over from so near to so far. On a long
 * road one sees far and drives fast, and the forest at its end melts into the
 * sky, which has so much of the haze at the horizon.
 */
const sights = {
  place: { shadows: 28.5, far: 1, haze: 1, fog: [4, 62], melts: 0 },
  road: { shadows: 50, far: 1.8, haze: 0.83, fog: [10, 150], melts: 0.8 },
} as const;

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
  private readonly domes = new Map<SkyName, ReturnType<typeof skyDome>>();
  private readonly rooms = new Map<SkyName, THREE.Texture>();
  private sky: Sky = skies.day;
  private weather: Weather = 'dry';
  private sight: (typeof sights)[keyof typeof sights] = sights.place;
  /** From where to where the haze takes over, on the ground. */
  private air: readonly [number, number] = [55, 330];
  /** The middle of what one sees on the ground, and the two sides of the picture of the shadows. */
  private middle: readonly [x: number, y: number] = [0, 0];
  private readonly sides: readonly [THREE.Vector3, THREE.Vector3] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadow: number) {
    this.renderer = renderer;
    this.scene = scene;
    const { sun, falling } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.2;
    this.sees('place');
    sun.shadow.camera.layers.set(shadowLayer);
    sun.shadow.map = shadowPicture(shadow);
    scene.fog = this.fog;
    scene.add(sun, sun.target, falling.rain, falling.snow);
  }

  /** From how far away the haze hides everything, in metres. */
  get haze(): number {
    return this.fog.far;
  }

  /** Says whether the scene is a place, which one sees across, or a long road. The next light is made for it. */
  sees(kind: keyof typeof sights): void {
    this.sight = sights[kind];
    const { shadows } = this.sight;
    const { camera } = this.sun.shadow;
    const sides = { left: -shadows, right: shadows, top: shadows, bottom: -shadows };
    Object.assign(camera, { ...sides, near: 1, far: 160 });
    camera.updateProjectionMatrix();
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
      this.hazes(dome);
      this.domes.set(name, dome);
      scene.add(dome);
      this.rooms.set(name, environment(renderer, sky));
    }
    dome.visible = true;
    scene.environment = this.rooms.get(name)!;
    scene.environmentIntensity = sky.env;

    sun.color.copy(sky.sunColour);
    sun.intensity = sky.sunPower;
    // The sides of its picture lie as the sun's own camera has them.
    const looks = new THREE.Matrix4().lookAt(sky.sun, new THREE.Vector3(), sun.shadow.camera.up);
    looks.extractBasis(...this.sides, new THREE.Vector3());
    this.place();
    shared.sunWay.value.copy(sky.sun);
    shared.sunColour.value.copy(sky.sunColour).multiplyScalar(sky.sunPower / 3.6);
    shared.dark.value = this.dark;
    lightHouses(this.dark);
    // The lamps of the scene before go out, and those of this one are lit with its first picture.
    this.shine([], []);

    shared.wet.value = shared.rain.value = weather === 'rain' ? 1 : 0;
    shared.snow.value = weather === 'snow' ? 1 : 0;
    this.falling.rain.visible = weather === 'rain';
    this.falling.snow.visible = weather === 'snow';
    this.falling.tint.value.set(light === 'night' ? '#5f6c80' : '#d6dee7');

    const [near, far] = sky.fog ?? [55, 330];
    const thick = weather !== 'dry' && light !== 'day' ? 0.7 : 1;
    const { far: farther, haze, fog, melts } = this.sight;
    const foggy = weather === 'fog';
    this.air = foggy ? fog : [near, far * thick * farther];
    this.fog.color.copy(sky.haze).multiplyScalar(foggy ? 0.9 : haze);
    // Fog hides the sky as it hides what stands far away, or a tree in it would be lighter than the sky behind it.
    (dome.material.uniforms.melts!.value as THREE.Vector2).set(melts, foggy ? 1 : 0);
  }

  /** Gives a sky the haze as three.js lays it over all else: over the finished colours on the screen, and over the light itself in the mirror. */
  private hazes(dome: ReturnType<typeof skyDome>): void {
    const { fog } = this;
    const haze = dome.material.uniforms.haze!.value as THREE.Color;
    dome.onBeforeRender = (renderer) => {
      const screen = renderer.getRenderTarget() === null;
      fog.color.getRGB(
        haze,
        screen ? renderer.outputColorSpace : THREE.ColorManagement.workingColorSpace,
      );
      dome.material.uniformsNeedUpdate = true;
    };
  }

  /**
   * Puts the square of the shadows round the middle of what one sees. It moves
   * by whole points of its picture, so that no shadow stirs on the way.
   */
  private place(): void {
    const { sun, sides, middle } = this;
    const step = (2 * this.sight.shadows) / sun.shadow.mapSize.x;
    const to = new THREE.Vector3();
    for (const side of sides) {
      const far = middle[0] * side.x + middle[1] * side.y;
      to.addScaledVector(side, Math.round(far / step) * step);
    }
    sun.target.position.copy(to);
    sun.position.copy(this.sky.sun).multiplyScalar(80).add(to);
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Lights the street lamps and the head lamps, which matter only in the dark. On snow they need less. */
  shine(lamps: readonly Lamp[], beams: readonly Beam[]): void {
    const white = this.weather === 'snow';
    shine(
      this.dark,
      white ? lamps.map(([x, y, z, power]): Lamp => [x, y, z, power * 0.5]) : lamps,
      white ? beams.map(([x, y, z, power, way]): Beam => [x, y, z, power * 0.55, way]) : beams,
      this.middle,
    );
  }

  /**
   * Follows the camera with the sky and what falls from it, and the middle of
   * what it sees with the shadows. From above one looks down through a thin
   * layer of fog, rain or snow, and the eye gets used to the dark: the higher
   * the camera is, the clearer everyone is seen.
   */
  follow({ position }: THREE.Camera, [east, north]: readonly [x: number, y: number]): void {
    if (east !== this.middle[0] || north !== this.middle[1]) {
      this.middle = [east, north];
      this.place();
    }
    for (const dome of this.domes.values()) dome.position.copy(position);
    this.falling.eye.value.copy(position);
    this.falling.high.value = this.renderer.domElement.height;
    const up = clamp((position.z - 4) / 22, 0, 1);
    this.renderer.toneMappingExposure = this.sky.exposure * (1 + (this.sky.above ?? 0) * up);
    const [near, far] = this.air;
    const away = Math.hypot(position.x - east, position.y - north, position.z);
    const fog = this.weather === 'fog';
    this.fog.near = mix(near, Math.max(near, away * (fog ? 0.6 : 0.72)), up);
    this.fog.far = mix(far, Math.max(far, away * (fog ? 1.95 : 5)), up);
  }
}
