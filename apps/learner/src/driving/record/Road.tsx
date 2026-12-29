'use dom';

// The road ahead at dusk (S37, EP-024), a film without an end. It plays in a web
// view inside the app (ADR-013), because the phone has the player there already.
// The page shows a picture of its beginning under it, until it rolls.
import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

import address from '../../../assets/driving/road.mp4';

interface RoadProps {
  /** Whether the road rolls, or only waits. */
  readonly rolls: boolean;
  /** The road has begun to roll. */
  readonly onRolls: () => Promise<void>;
  readonly dom?: DOMProps;
}

const page = `
html, body, #root { height: 100%; margin: 0; background: transparent; overflow: hidden; }
video { position: absolute; left: 0; top: 0; width: 100%; display: block; }
`;
/** The car sets off slowly: so fast at first, and so much faster each second until it goes as the film does. */
const setsOff = { from: 0.2, more: 0.42 };

export default function Road({ rolls, onRolls }: RoadProps) {
  const film = useRef<HTMLVideoElement>(null);
  const latest = useRef(onRolls);
  useEffect(() => {
    latest.current = onRolls;
  });

  // All of the film lies in the memory, so that it goes round without a stop.
  useEffect(() => {
    let source: string | undefined;
    let left = false;
    void fetch(address)
      .then((answer) => answer.blob())
      .then((whole) => {
        if (left || film.current === null) return;
        source = URL.createObjectURL(whole);
        film.current.src = source;
      })
      // Without the film the picture stands still, and nothing else changes.
      .catch(() => undefined);
    return () => {
      left = true;
      if (source !== undefined) URL.revokeObjectURL(source);
    };
  }, []);

  useEffect(() => {
    const video = film.current;
    if (video === null || !rolls) return;
    let frame = 0;
    let from = 0;
    const faster = (now: number) => {
      from ||= now;
      video.playbackRate = Math.min(setsOff.from + ((now - from) / 1000) * setsOff.more, 1);
      if (video.playbackRate < 1) frame = requestAnimationFrame(faster);
    };
    const begins = () => {
      video.playbackRate = setsOff.from;
      video
        .play()
        .then(() => {
          frame = requestAnimationFrame(faster);
          return latest.current();
        })
        .catch(() => undefined);
    };
    if (video.readyState >= 3) begins();
    else video.addEventListener('canplay', begins, { once: true });
    return () => {
      video.removeEventListener('canplay', begins);
      cancelAnimationFrame(frame);
    };
  }, [rolls]);

  return (
    <>
      <style>{page}</style>
      <video ref={film} muted loop playsInline preload="auto" />
    </>
  );
}
