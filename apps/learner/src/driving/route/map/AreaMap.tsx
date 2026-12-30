'use dom';

// The map of a drive in a web view of its own inside the app (EP-024). The
// texts, the buttons and the sheets lie around it and are the app's own.
import { useDOMImperativeHandle, type DOMImperativeFactory, type DOMProps } from 'expo/dom';
import { useEffect, useRef, type Ref } from 'react';

import { areaFile, workerFile } from './files';
import { Chart, type ChartProps } from './chart';

/** What the app tells the map while a finger moves, without all the rest. */
export type Order =
  /** Shows the car where it was at a second of the drive, or takes it away. */
  | { readonly kind: 'seek'; readonly second: number | null }
  /** Lets the car drive the way again from a second, or from the start, or lets it stop. */
  | { readonly kind: 'play'; readonly on: boolean; readonly from: number | null }
  /** Flies to where the car was at a second. */
  | { readonly kind: 'go'; readonly second: number }
  /** Comes nearer by so many steps, or goes farther away. */
  | { readonly kind: 'zoom'; readonly by: number }
  /** Shows the whole drive, or goes with the car again. */
  | { readonly kind: 'sees'; readonly what: 'drive' | 'car' }
  /** A finger on the map of the page, which stands still. */
  | { readonly kind: 'tap'; readonly x: number; readonly y: number };

/** What may cross from the app to a web part. */
type Said = Parameters<DOMImperativeFactory[string]>;
export interface AreaMapHandle extends DOMImperativeFactory {
  /** Gets one Order. */
  tell: (...orders: Said) => void;
}

export interface AreaMapProps extends ChartProps {
  /** The name of the area's file, or nothing for the example. */
  readonly area: string | undefined;
  /** A picture of the finished map stands there already, so nothing draws itself. */
  readonly still?: boolean;
  readonly onReady: () => Promise<void>;
  /** The finished map of a drive as a picture, for the app to keep. When it gets another drive it draws that one, and gives its picture too. */
  readonly onPicture?: (picture: string, of: string) => Promise<void>;
  readonly onPlace: (id: number) => Promise<void>;
  readonly onNotice: (index: number) => Promise<void>;
  /** A finger on the map of the page that met nothing. */
  readonly onOpen: () => Promise<void>;
  readonly onMoves: (second: number) => Promise<void>;
  readonly onRests: () => Promise<void>;
  /** The map has left the car that drives on, or is with it again. */
  readonly onFree: (isFree: boolean) => Promise<void>;
  /** The phone cannot draw the map, or the app has none of the area. */
  readonly onLost: () => Promise<void>;
  readonly ref?: Ref<AreaMapHandle>;
  readonly dom?: DOMProps;
}

const page = `
html, body, #root { height: 100%; margin: 0; background: #f3f0e9; overflow: hidden; }
* { -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
.map { position: absolute; inset: 0; overflow: hidden; }
.maplibregl-canvas { position: absolute; left: 0; top: 0; outline: none; }
.maplibregl-canvas-container.maplibregl-touch-zoom-rotate.maplibregl-touch-drag-pan .maplibregl-canvas { touch-action: none; }
.maplibregl-marker { position: absolute; left: 0; top: 0; will-change: transform; }
.maplibregl-marker svg { display: block; filter: drop-shadow(0 2px 3px rgba(15, 42, 82, .35)); }
.maplibregl-control-container { display: none; }
.comes { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.far { position: absolute; left: 0; top: 0; height: 96px; background: linear-gradient(rgba(245, 242, 234, .88), rgba(245, 242, 234, 0)); transition: opacity .42s; pointer-events: none; }
`;

export default function AreaMap({ ref = null, ...props }: AreaMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<Chart | null>(null);
  const latest = useRef(props);
  /** Gives the finished map to the app as a picture. */
  const gives = (made: Chart) => {
    const { still, open, onPicture, track } = latest.current;
    if (chart.current !== made || open || still === true || onPicture === undefined) return;
    made
      .picture()
      .then((picture) => onPicture(picture, track.of))
      .catch((error: unknown) => {
        console.warn('The map gave no picture:', error);
      });
  };

  useDOMImperativeHandle(
    ref,
    () => ({
      tell: (said) => {
        const order = said as Order;
        if (order.kind === 'seek') chart.current?.seek(order.second);
        else if (order.kind === 'play') chart.current?.play(order.on, order.from);
        else if (order.kind === 'go') chart.current?.go(order.second);
        else if (order.kind === 'zoom') chart.current?.zoom(order.by);
        else if (order.kind === 'sees') chart.current?.sees(order.what);
        else if (chart.current?.hit(order.x, order.y) !== true) void latest.current.onOpen();
      },
    }),
    [],
  );

  useEffect(() => {
    const { track } = latest.current;
    latest.current = props;
    const made = chart.current;
    if (made === null) return;
    made.update(props);
    if (props.track.of !== track.of) {
      made.rests(() => {
        gives(made);
      });
    }
  });

  useEffect(() => {
    let left = false;
    const file = areaFile(latest.current.area);
    const container = box.current;
    if (container === null || file === undefined) {
      void latest.current.onLost();
      return undefined;
    }
    Chart.create(container, file, workerFile, latest.current, {
      place: (id) => void latest.current.onPlace(id),
      notice: (index) => void latest.current.onNotice(index),
      moves: (second) => void latest.current.onMoves(second),
      rests: () => void latest.current.onRests(),
      frees: (isFree) => void latest.current.onFree(isFree),
    })
      .then((made) => {
        if (left) {
          made.stop();
          return;
        }
        chart.current = made;
        if (__DEV__) Object.assign(window, { chart: made });
        made.update(latest.current);
        void latest.current.onReady();
        const { still, card } = latest.current;
        made.comes(still === true || card.isSmall === true, () => {
          gives(made);
        });
      })
      .catch((error: unknown) => {
        console.warn('The map cannot show:', error);
        if (!left) void latest.current.onLost();
      });
    return () => {
      left = true;
      chart.current?.stop();
      chart.current = null;
    };
  }, []);

  return (
    <div aria-hidden>
      <style>{page}</style>
      <div ref={box} className="map" />
      {props.card.isRound === true ? null : (
        <div className="far" style={{ width: props.card.width, opacity: props.open ? 0 : 1 }} />
      )}
    </div>
  );
}
