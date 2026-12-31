// The map of one drive on its page (EP-024): the way, the signs of what there is
// to practise as pins, and in full screen the car that drives the way again.
// Until the web part has drawn it, and where it cannot, the simple map of the
// app stands there.
import type { Notice } from '@teoriproffs/simulator/route';
import { useMemo, type ComponentProps } from 'react';

import { useFit } from '../../design/fit';

import { DriveMap } from './DriveMap';
import { pictureOfNotice } from './lessons';
import type { TrackStop } from './map/track';
import { degreesIn, trackOf } from './map/trackOf';
import type { Round } from './round';
import { RouteMap } from './RouteMap';
import type { SignPost } from './signPosts';
import type { Stop } from './stops';

type MapProps = ComponentProps<typeof DriveMap>;

/** What the two in the car have said that changes the way on the map: whether they were too fast somewhere, how many lanes a roundabout has, and which one they took. */
const saidOf = ({ notices, asks, places }: Round): string =>
  [
    ...[notices.length, asks.length],
    ...places.map((place) =>
      place.kind === 'ring' ? place.size.charAt(0) + (place.took?.lane.charAt(0) ?? '') : '',
    ),
  ].join('-');

export function RoundMap({
  round,
  name,
  room,
  over,
  pinned,
  stops,
  posts,
  onStop,
  onSign,
  onNotice,
  ...rest
}: Omit<
  MapProps,
  'map' | 'track' | 'pins' | 'stops' | 'card' | 'under' | 'onPlace' | 'onNotice'
> & {
  round: Round;
  /** Which drive it is. */
  name: string;
  /** How large the map is on the page, in dp at a fit of 1. */
  room: readonly [width: number, height: number];
  /** How much of it the way leaves free above and below, in dp at a fit of 1. */
  over: { readonly top: number; readonly bottom: number };
  /** What there is to practise, whose signs are pins on the map. */
  pinned: readonly Notice[];
  /** The places whose signs stand along the way, and the signs there that stand by themselves. */
  stops: readonly Stop[];
  posts: readonly SignPost[];
  onStop: (stop: Stop) => void;
  onSign: (post: SignPost) => void;
  onNotice: (notice: Notice) => void;
}) {
  const fit = useFit();
  const said = saidOf(round);
  const track = useMemo(() => trackOf(round, name, said), [round, name, said]);
  const signs = useMemo(
    () =>
      [...stops, ...posts].map(
        ({ id, picture, rank, practise, tells, calm, way, along, at }): TrackStop => ({
          ...{ id, picture, rank, practise, tells, calm, way, along, at },
        }),
      ),
    [stops, posts],
  );
  const pins = useMemo(
    () =>
      pinned.map((notice) => ({
        at: degreesIn(round.roads)(notice),
        picture: pictureOfNotice(notice),
      })),
    [pinned, round],
  );
  const [wide, high] = [room[0] * fit, room[1] * fit];
  const [above, below] = [over.top * fit, over.bottom * fit];
  const card = useMemo(
    () => ({ width: wide, height: high, free: { top: above, bottom: below } }),
    [wide, high, above, below],
  );
  return (
    <DriveMap
      {...rest}
      map={round.map}
      track={track}
      pins={pins}
      stops={signs}
      card={card}
      under={(now) => (
        <RouteMap
          round={round}
          room={room}
          way={now === 'lost' ? 'draws' : 'waits'}
          pinned={pinned}
          onNotice={onNotice}
        />
      )}
      onPlace={(id) => {
        const stop = stops.find((one) => one.id === id);
        const post = posts.find((one) => one.id === id);
        if (stop !== undefined) onStop(stop);
        else if (post !== undefined) onSign(post);
      }}
      onNotice={(index) => {
        const notice = pinned[index];
        if (notice !== undefined) onNotice(notice);
      }}
    />
  );
}
