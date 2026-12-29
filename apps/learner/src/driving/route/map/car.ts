// The car that drives the way again on the map (EP-024): that of the simulator,
// in a layer of its own over the map. One sees it from high above, so it is
// larger than on the road, and its light comes from behind the one who looks,
// whichever way the map turns.
import {
  MercatorCoordinate,
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as MapView,
} from 'maplibre-gl';
import * as THREE from 'three';

import { loadModels } from '../../../simulator/world/models';
import { SkyLight, skies } from '../../../simulator/world/sky';
import { setSeams } from '../../../simulator/world/solid';
import { Vehicle } from '../../../simulator/world/vehicles';

import { Posts } from './posts';
import type { Seat } from './track';

/** How long and wide the car is, in metres. */
const car = { long: 4.6, wide: 1.86, seat: [-0.13, 0.36, 0.43], colour: '#5a97cf' } as const;
/** How long it is on the map at least, in dp: seen from above, and more the more the map leans. */
const sizes = { flat: 28, leaning: 15 };
/** The lamps at its back: how far from the middle, how high and how large they shine, in metres. */
const lamps = { ahead: -2.24, aside: 0.66, high: 0.93, wide: 1.5 };
/** The way to the sun when the map looks to the north. */
const sunWay = new THREE.Vector3(-0.55, -0.5, 0.86).normalize();
/** The wheels turn slower than the car drives, or one would not see that they turn. */
const wheels = 1 / 22;
/** What the earth measures round its middle, in metres. */
const earth = 40_075_016.686;

export class MapCar implements CustomLayerInterface {
  readonly id = 'car';
  readonly type = 'custom';
  readonly renderingMode = '3d';
  /** The signs along the way, which the same picture has. */
  readonly posts = new Posts();
  private readonly map: MapView;
  private readonly vehicle: Vehicle;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera();
  private readonly sun = new THREE.DirectionalLight(skies.day.sunColour, skies.day.sunPower);
  private readonly shadow = shadowOf();
  private readonly brakes = [1, -1].map((side) => lampOf(side));
  private renderer: THREE.WebGLRenderer | undefined;
  private seat: Seat | undefined;

  private constructor(map: MapView, vehicle: Vehicle) {
    this.map = map;
    this.vehicle = vehicle;
    const { scene, camera, sun, shadow, brakes } = this;
    camera.matrixAutoUpdate = false;
    vehicle.detail(0, false);
    vehicle.object.add(...brakes);
    scene.add(vehicle.object, shadow, sun, sun.target);
    scene.environmentIntensity = skies.day.env;
  }

  /** Reads the car, and lays it over all else on the map. */
  static async on(map: MapView): Promise<MapCar> {
    const { models, seams } = await loadModels(['car', 'carFar', 'driver', 'driverFar']);
    setSeams(seams);
    const made = new MapCar(
      map,
      new Vehicle({
        near: models.car,
        far: models.carFar,
        driver: { near: models.driver, far: models.driverFar },
        seat: car.seat,
        colour: car.colour,
      }),
    );
    map.addLayer(made);
    return made;
  }

  /** Puts the car where it was at a moment, or takes it away. */
  stands(seat: Seat | undefined): void {
    this.seat = seat;
    if (seat !== undefined) {
      const { bearing, along, steer, brakes } = seat;
      this.vehicle.object.rotation.z = this.shadow.rotation.z = Math.PI / 2 - radians(bearing);
      this.vehicle.roll(along * wheels, steer);
      for (const lamp of this.brakes) lamp.visible = brakes;
    }
    this.map.triggerRepaint();
  }

  /** The phone gets ready to draw the car before it is asked for, because that takes a moment. */
  prerender(gl: WebGL2RenderingContext): void {
    if (this.renderer !== undefined) return;
    const { map, scene, camera } = this;
    const renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl });
    this.renderer = renderer;
    renderer.autoClear = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = skies.day.exposure;
    renderer.debug.checkShaderErrors = __DEV__;
    renderer.resetState();
    scene.environment = new SkyLight(renderer).of(skies.day);
    renderer.compile(scene, camera);
  }

  render(_gl: WebGL2RenderingContext, { defaultProjectionData }: CustomRenderMethodInput): void {
    const { renderer, seat, scene, camera, map, posts } = this;
    if (renderer === undefined) return;
    const hasPosts = posts.looks(map, defaultProjectionData.mainMatrix);
    if (!hasPosts && seat === undefined) return;
    const { width, height } = map.getCanvas();
    renderer.resetState();
    renderer.setViewport(0, 0, width, height);
    if (hasPosts) renderer.render(posts.scene, posts.camera);
    if (seat === undefined) return;
    this.looks(seat, defaultProjectionData.mainMatrix);
    // The car is never behind a house: it is what the map is about.
    renderer.clearDepth();
    renderer.render(scene, camera);
  }

  onRemove(): void {
    this.renderer?.dispose();
  }

  /** The camera of the map, in metres of the car from the place where it stands. */
  private looks({ at }: Seat, earthToPicture: ArrayLike<number>): void {
    const { map, camera, sun, scene, shadow } = this;
    const [turn, tilt] = [radians(map.getBearing()), radians(map.getPitch())];
    const { x, y } = MercatorCoordinate.fromLngLat([...at]);
    // Seen from the side the car looks shorter than from above.
    const dp = (earth * Math.cos(radians(at[1]))) / (512 * 2 ** map.getZoom());
    const size = Math.max(((sizes.flat + sizes.leaning * Math.sin(tilt)) * dp) / car.long, 1);
    const metre = size / (earth * Math.cos(radians(at[1])));
    const whole = new THREE.Matrix4()
      .fromArray(earthToPicture)
      .multiply(
        new THREE.Matrix4().makeTranslation(x, y, 0).scale(new THREE.Vector3(metre, -metre, metre)),
      );
    camera.matrix.makeRotationFromEuler(new THREE.Euler(tilt, 0, -turn, 'ZXY'));
    camera.matrix.setPosition(eyeOf(whole));
    camera.matrixWorldNeedsUpdate = true;
    camera.updateMatrixWorld();
    camera.projectionMatrix.multiplyMatrices(whole, camera.matrixWorld);
    camera.projectionMatrix.multiplyScalar(-1 / camera.projectionMatrix.elements[11]);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // The light turns with the one who looks.
    sun.position.copy(sunWay).applyAxisAngle(up, -turn).multiplyScalar(20);
    scene.environmentRotation.set(0, 0, -turn);
    shadow.position.copy(sun.position).multiplyScalar(-0.012).setZ(0.02);
  }
}

const up = new THREE.Vector3(0, 0, 1);
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Where the eye is that sees through a matrix: the only place that has no place in the picture. */
function eyeOf(matrix: THREE.Matrix4): THREE.Vector3 {
  const m = matrix.elements;
  const row = (i: number) => new THREE.Vector3(m[i], m[i + 4], m[i + 8]);
  const [a, b, c] = [row(0), row(1), row(3)];
  const rows = new THREE.Matrix3().set(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  return new THREE.Vector3(-m[12], -m[13], -m[15]).applyMatrix3(rows.invert());
}

/** The soft shadow on the ground round the car. */
function shadowOf(): THREE.Mesh {
  const [wide, high] = [96, 56];
  const [long, across] = [6.6, 3.85];
  const dark = new Uint8Array(wide * high * 4);
  for (let i = 0; i < wide * high; i += 1) {
    const x = Math.abs((((i % wide) + 0.5) / wide - 0.5) * long);
    const y = Math.abs(((Math.floor(i / wide) + 0.5) / high - 0.5) * across);
    const round = 0.7;
    const [out, side] = [x - (car.long / 2 - round), y - (car.wide / 2 - round)];
    const away = Math.hypot(Math.max(out, 0), Math.max(side, 0)) - round;
    const part = Math.min(Math.max((away + 0.3) / 0.95, 0), 1);
    dark.set([14, 28, 52, Math.round(118 * (1 - part * part * (3 - 2 * part)))], i * 4);
  }
  const texture = new THREE.DataTexture(dark, wide, high, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(long, across),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

/** A brake light on one side of the car, 1 to the left. */
function lampOf(side: number): THREE.Sprite {
  const size = 32;
  const red = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const [x, y] = [(i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2];
    const away = Math.min(Math.hypot(x, y) / (size / 2), 1);
    const shines = Math.max(1 - away, 0) ** 2 + (away < 0.3 ? 0.5 : 0);
    red.set([255, 34, 20, Math.round(255 * Math.min(shines, 1))], i * 4);
  }
  const texture = new THREE.DataTexture(red, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const lamp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false }),
  );
  lamp.position.set(lamps.ahead, lamps.aside * side, lamps.high);
  lamp.scale.setScalar(lamps.wide);
  lamp.renderOrder = 9;
  return lamp;
}
