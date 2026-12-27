// Where the scene jumps, the last picture melts into the next one: when the
// camera goes in or out of the car, when everyone is back at the line, and when
// the learner changes the light or the weather.
import * as THREE from 'three';

/** The layer of what lies on the screen itself, which the mirror does not show. */
export const screenLayer = 2;

/** A picture of the screen, which has no alpha channel (stage.ts). A copy with one would stay black. */
function screenPicture(wide: number, high: number): THREE.FramebufferTexture {
  const picture = new THREE.FramebufferTexture(wide, high);
  picture.format = THREE.RGBFormat;
  picture.internalFormat = 'RGB8';
  picture.minFilter = picture.magFilter = THREE.LinearFilter;
  return picture;
}

export class Melt {
  /** The last picture over the whole screen. */
  readonly object: THREE.Mesh;
  private readonly picture = { value: screenPicture(1, 1) };
  /** How much is left of it, from 1 to 0, and how much it has grown when nothing is. */
  private readonly left = { value: 0 };
  private readonly grows = { value: 0 };
  private readonly size = new THREE.Vector2();
  private part = 0;
  private takes = 1;

  constructor() {
    // One triangle that is larger than the screen.
    const shape = new THREE.BufferGeometry();
    shape.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    );
    const { picture, left, grows } = this;
    const material = new THREE.ShaderMaterial({
      uniforms: { picture, left, grows },
      vertexShader: `varying vec2 spot;
void main() { spot = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `varying vec2 spot; uniform sampler2D picture; uniform float left, grows;
void main() { gl_FragColor = vec4(texture2D(picture, (spot - 0.5) * (1.0 - grows * (1.0 - left)) + 0.5).rgb, left); }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.object = new THREE.Mesh(shape, material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 100;
    this.object.visible = false;
    this.object.layers.set(screenLayer);
  }

  /**
   * Keeps the picture that was just drawn, which melts away in some seconds.
   * It is gone from the screen's memory as soon as the page has shown it, so
   * this has to come right after the drawing.
   */
  take(renderer: THREE.WebGLRenderer, seconds: number, grows = 0): void {
    const { picture, size } = this;
    renderer.getDrawingBufferSize(size);
    const { width, height } = picture.value.image;
    if (width !== size.x || height !== size.y) {
      picture.value.dispose();
      picture.value = screenPicture(size.x, size.y);
    }
    renderer.copyFramebufferToTexture(picture.value);
    this.grows.value = grows;
    this.takes = seconds;
    this.part = 1;
    this.step(0);
  }

  /** Lets go of the picture. */
  end(): void {
    this.part = 0;
    this.step(0);
  }

  step(seconds: number): void {
    this.part = Math.max(0, this.part - seconds / this.takes);
    const { part } = this;
    this.left.value = part * part * (3 - 2 * part);
    this.object.visible = part > 0;
  }
}
