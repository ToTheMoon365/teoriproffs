// What is written over the picture of a round (EP-024): the signs that they
// met, how fast the car went, and how far it would have gone. They lie over
// the scene as elements of the page, so that they are as sharp as its words.
import * as THREE from 'three';

export const tagStyle = `
.tags { position: absolute; inset: 0; overflow: hidden; pointer-events: none; font: 600 15px 'Readex Pro', system-ui, sans-serif; }
.tag { position: absolute; left: 0; top: 0; will-change: transform; visibility: hidden; }
.tag > * { position: absolute; left: 0; bottom: 0; transform: translateX(-50%) scale(0); transform-origin: 50% 100%; transition: transform .22s ease-in, opacity .22s; white-space: nowrap; }
.tag.on > * { transform: translateX(-50%) scale(var(--size, 1)); transition: transform .46s cubic-bezier(.3, 1.75, .5, 1), opacity .2s; }
.tag .sign { height: 34px; filter: drop-shadow(0 2px 3px rgba(15, 35, 64, .35)); }
.tag .sign svg { display: block; height: 34px; width: auto; }
.tag .pill { padding: 5px 11px 6px; border-radius: 999px; color: #fff; background: #0f2340; box-shadow: 0 3px 10px rgba(15, 35, 64, .3); font-variant-numeric: tabular-nums; }
.tag .pill.far { background: #c25f08; }
.tag .pill.calm { background: #14823f; }
.tag .pill small { font-size: 12px; font-weight: 600; opacity: .86; }
`;

/** One thing that is written at a place of the scene. */
export interface Tag {
  /** Where it stands, in metres. */
  readonly at: THREE.Vector3;
  /** Says whether one sees it, and how large it is. */
  show: (shows: boolean, size?: number) => void;
  write: (words: string) => void;
  /** Changes what it is, which gives a pill another colour. */
  look: (kind: TagKind) => void;
}
export type TagKind = 'sign' | 'pill' | 'pill far' | 'pill calm';

export class Tags {
  private readonly root: HTMLElement;
  private readonly all: { tag: Tag; element: HTMLElement; shows: boolean }[] = [];
  private readonly spot = new THREE.Vector3();

  constructor(over: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'tags';
    over.append(this.root);
  }

  /** Adds a sign, as the text of its picture, or a pill with words. */
  add(kind: TagKind, content = ''): Tag {
    const element = document.createElement('div');
    element.className = 'tag';
    const inner = document.createElement('div');
    inner.className = kind;
    if (kind === 'sign') inner.innerHTML = content;
    else inner.textContent = content;
    element.append(inner);
    this.root.append(element);
    let [wrote, sized] = [content, 1];
    const one: (typeof this.all)[number] = {
      element,
      shows: false,
      tag: {
        at: new THREE.Vector3(),
        show: (shows, size = 1) => {
          if (size !== sized) element.style.setProperty('--size', String((sized = size)));
          if (shows === one.shows) return;
          one.shows = shows;
          element.classList.toggle('on', shows);
        },
        write: (words) => {
          if (words !== wrote) inner.textContent = wrote = words;
        },
        look: (next) => {
          if (inner.className !== next) inner.className = next;
        },
      },
    };
    this.all.push(one);
    return one.tag;
  }

  /** Puts everything where it is on a screen of so many dp. */
  place(camera: THREE.Camera, wide: number, high: number): void {
    for (const { tag, element, shows } of this.all) {
      this.spot.copy(tag.at).project(camera);
      const { x, y, z } = this.spot;
      const isSeen = z < 1 && Math.abs(x) < 1.25 && Math.abs(y) < 1.25;
      element.style.visibility = isSeen ? 'visible' : 'hidden';
      if (!isSeen || (!shows && element.style.transform === '')) continue;
      // Words stay whole inside the picture, also when their place comes close to its edge.
      const least = element.firstElementChild!.className === 'sign' ? -Infinity : 48;
      const [left, top] = [
        Math.min(Math.max(((x + 1) / 2) * wide, least), wide - least),
        ((1 - y) / 2) * high,
      ];
      element.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    }
  }

  stop(): void {
    this.root.remove();
  }
}
