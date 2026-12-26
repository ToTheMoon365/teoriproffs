'use dom';

// The 3D world of the simulator, in a web view of its own inside the app
// (ADR-013). It draws the scene and the labels over it. The texts, the buttons
// and the list lie around it and are the app's own.
import { isRoundabout, type Place, type RoundaboutPlace, type Scene } from '@teoriproffs/simulator';
import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

import type { RideOrders, RideState } from '../ride';

import { labelStyle } from './labels';
import type { DrivePace, Sharpness } from './pace';
import { Stage, type StageProps } from './stage';

export interface WorldProps extends Omit<StageProps, 'scene'> {
  /** A crossing or a roundabout, with those who wait there. */
  readonly scene: Scene<Place | RoundaboutPlace>;
  /** What the learner does in a drive, and whether it has sound (SWR-APP-434). */
  readonly drive?: (RideOrders & { readonly sounds: boolean }) | undefined;
  /** The drive has come to something new. */
  readonly onDrive: (state: RideState) => Promise<void>;
  /** How sharp the picture was the last time on this phone. */
  readonly sharpness?: Sharpness | undefined;
  readonly onReady: () => Promise<void>;
  readonly onPick: (id: string) => Promise<void>;
  readonly onPlayed: (pace: DrivePace | null) => Promise<void>;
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

/** What the stage draws, or undefined when it is a roundabout, which it cannot draw yet. */
function inCrossing({ scene, ...props }: WorldProps): StageProps | undefined {
  const { place } = scene;
  return isRoundabout(place) ? undefined : { ...props, scene: { ...scene, place } };
}

export default function World(props: WorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const latest = useRef(props);

  useEffect(() => {
    latest.current = props;
    const drawn = inCrossing(props);
    if (drawn === undefined) void props.onLost();
    else void stage.current?.update(drawn);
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
      ready: () => void latest.current.onReady(),
      pick: (id) => void latest.current.onPick(id),
      played: (pace) => void latest.current.onPlayed(pace),
      sharpness: (kept) => void latest.current.onSharpness(kept),
      turned: () => void latest.current.onTurned(),
    })
      .then(async (made) => {
        if (left) {
          made.stop();
          return;
        }
        stage.current = made;
        const drawn = inCrossing(latest.current);
        if (drawn !== undefined) await made.update(drawn);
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
      <style>{page + labelStyle}</style>
      <canvas ref={canvas} />
      <div ref={labels} className="labels" />
    </div>
  );
}
