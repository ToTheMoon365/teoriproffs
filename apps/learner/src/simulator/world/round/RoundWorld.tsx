'use dom';

// The film of a round in 3D (EP-024), in a web view of its own inside the app
// (ADR-013). The words and the buttons lie around it and are the app's own.
import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

import type { FilmContent, FilmOrders, FilmState } from '../../../driving/film/film';
import type { Sharpness } from '../pace';

import { RoundStage } from './round-stage';
import { tagStyle } from './tags';

export interface RoundWorldProps {
  readonly orders: FilmOrders;
  readonly sharpness?: Sharpness | undefined;
  /** Gives all that the film shows. The web view asks for it once. */
  readonly onLoad: () => Promise<FilmContent>;
  readonly onReady: () => Promise<void>;
  readonly onState: (state: FilmState) => Promise<void>;
  readonly onSharpness: (kept: Sharpness) => Promise<void>;
  /** The phone cannot draw it, or no longer has it. The app then takes this web view away. */
  readonly onLost: () => Promise<void>;
  readonly dom?: DOMProps;
}

const page = `
html, body, #root { height: 100%; margin: 0; background: #dfe9f5; overflow: hidden; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; visibility: hidden; touch-action: none; }
* { -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
`;

export default function RoundWorld(props: RoundWorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const stage = useRef<RoundStage | null>(null);
  const latest = useRef(props);

  useEffect(() => {
    latest.current = props;
    stage.current?.update(props.orders);
  });

  useEffect(() => {
    let left = false;
    const [element, words] = [canvas.current, over.current];
    if (element === null || words === null) return undefined;
    const lost = (): void => {
      if (left) return;
      left = true;
      void latest.current.onLost();
    };
    element.addEventListener('webglcontextlost', lost);
    RoundStage.create(element, words, latest.current.sharpness, latest.current.onLoad, {
      ready: () => void latest.current.onReady(),
      state: (state) => void latest.current.onState(state),
      sharpness: (kept) => void latest.current.onSharpness(kept),
    })
      .then((made) => {
        if (left) {
          made.stop();
          return;
        }
        stage.current = made;
        if (__DEV__) Object.assign(window, { round: made });
        made.update(latest.current.orders);
      })
      .catch((error: unknown) => {
        if (__DEV__) console.error(error);
        lost();
      });
    return () => {
      left = true;
      element.removeEventListener('webglcontextlost', lost);
      stage.current?.stop();
      stage.current = null;
    };
  }, []);

  return (
    <div aria-hidden>
      <style>{page + tagStyle}</style>
      <canvas ref={canvas} />
      <div ref={over} />
    </div>
  );
}
