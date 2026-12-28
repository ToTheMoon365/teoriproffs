// The map on top of the page of the drives (EP-024): every way that they have
// driven, the last one on top in its own colours. It draws itself when the page
// opens, and a press lets it grow to the full screen.
import { useMemo, type ComponentProps, type ReactNode } from 'react';

import { Credit } from './Credit';
import { DriveMap } from './DriveMap';
import type { Track } from './map/track';
import { exampleArea, type Result } from './results';

const none: ComponentProps<typeof DriveMap>['pins'] = [];

export function AllWays({
  results,
  children,
  ...rest
}: Pick<
  ComponentProps<typeof DriveMap>,
  'card' | 'screen' | 'corner' | 'full' | 'top' | 'scrolled' | 'covered' | 'handle' | 'onOpen'
> & {
  /** What the app found on the drives of one area, the newest first. */
  results: readonly [Result, ...Result[]];
  /** What stands on the map of the page. */
  children: ReactNode;
}) {
  const [{ area, credit }] = results;
  const track = useMemo(() => trackOfAll(results), [results]);
  const map = useMemo(() => (area === exampleArea ? 'example' : { area }), [area]);
  return (
    <DriveMap map={map} track={track} pins={none} {...rest}>
      {children}
      <Credit text={credit} />
    </DriveMap>
  );
}

function trackOfAll(results: readonly Result[]): Track {
  const [newest, ...before] = results;
  return {
    of: results.map(({ lines }) => String(lines[0]?.points[0])).join(' '),
    lines: [
      ...before
        .flatMap(({ lines }) => lines)
        .map(({ points }) => ({ ground: 'before' as const, points })),
      ...(newest?.lines ?? []),
    ],
    ways: [],
    earth: { at: [0, 0], metre: [0, 0] },
    inks: [],
  };
}
