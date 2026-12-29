'use dom';

// The 3D world of the simulator, in a web view of its own inside the app
// (ADR-013). It draws the scene and the labels over it. The texts, the buttons
// and the list lie around it and are the app's own.
import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

import type { ReplayState } from '../../driving/chapters';
import type { RideState } from '../ride';

import { labelStyle } from './labels';
import { lowerEdgeStyle } from './lower-edge';
import { upperEdgeStyle } from './upper-edge';
import type { DrivePace, Sharpness } from './pace';
import { Stage, type StageProps } from './stage';

export interface WorldProps extends StageProps {
  /** How sharp the picture was the last time on this phone. */
  readonly sharpness?: Sharpness | undefined;
  readonly onReady: (asked: number | undefined) => Promise<void>;
  readonly onPick: (id: string) => Promise<void>;
  readonly onPlayed: (pace: DrivePace | null) => Promise<void>;
  /** The learner's drive has come to something new. */
  readonly onDrive: (state: RideState) => Promise<void>;
  /** The replay of a drive has come to something new. */
  readonly onReplay?: (state: ReplayState) => Promise<void>;
  readonly onSharpness: (kept: Sharpness) => Promise<void>;
  readonly onTurned: () => Promise<void>;
  /** The phone cannot draw the scene, or no longer has it. The app then takes this web view away. */
  readonly onLost: () => Promise<void>;
  readonly dom?: DOMProps;
}

const page = `
html, body, #root { height: 100%; margin: 0; background: transparent; overflow: hidden; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; visibility: hidden; touch-action: none; }
* { -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
`;

export default function World(props: WorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const latest = useRef(props);

  useEffect(() => {
    latest.current = props;
    void stage.current?.update(props);
  });

  useEffect(() => {
    let left = false;
    const [element, over] = [canvas.current, labels.current];
    if (element === null || over === null) return undefined;
    const lost = (): void => {
      if (left) return;
      left = true;
      void latest.current.onLost();
    };
    element.addEventListener('webglcontextlost', lost);
    Stage.create(element, over, latest.current.sharpness, {
      ready: (asked) => void latest.current.onReady(asked),
      pick: (id) => void latest.current.onPick(id),
      played: (pace) => void latest.current.onPlayed(pace),
      drive: (state) => void latest.current.onDrive(state),
      replay: (state) => void latest.current.onReplay?.(state),
      sharpness: (kept) => void latest.current.onSharpness(kept),
      turned: () => void latest.current.onTurned(),
    })
      .then(async (made) => {
        if (left) {
          made.stop();
          return;
        }
        stage.current = made;
        if (__DEV__) {
          /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the pictures of the tool into every build */
          const { Islands } = require('./island') as typeof import('./island');
          /* eslint-enable @typescript-eslint/no-require-imports */
          // `pnpm world:pictures` takes its pictures through this.
          Object.assign(window, { islands: new Islands(made) });
        }
        await made.update(latest.current);
      })
      .catch(lost);
    return () => {
      left = true;
      element.removeEventListener('webglcontextlost', lost);
      stage.current?.stop();
      stage.current = null;
    };
  }, []);

  return (
    <div aria-hidden>
      <style>{page + labelStyle + lowerEdgeStyle + upperEdgeStyle}</style>
      <canvas ref={canvas} />
      <div ref={labels} className="labels" />
    </div>
  );
}
