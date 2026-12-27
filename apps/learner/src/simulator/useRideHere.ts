import { useEffect, useEffectEvent, useRef } from 'react';

import { Ride, type RideOrders, type RideState } from './ride';

/**
 * Lets a drive go on in the app itself, when the phone cannot draw its scene
 * (SWR-APP-372). The learner then chooses from the list, and the drive is
 * worked out in short whiles, between which the page answers.
 *
 * @param orders What the app says of it, or undefined while the scene has it.
 */
export function useRideHere(
  orders: RideOrders | undefined,
  onState: (state: RideState) => void,
): void {
  const last = useRef<{ readonly run: number; readonly ride: Ride }>(undefined);
  const tell = useEffectEvent(onState);
  // What the page says changes with every rendering, as it does for the web view.
  useEffect(() => {
    if (orders === undefined) {
      last.current = undefined;
      return;
    }
    const { run } = orders;
    if (last.current?.run === run) last.current.ride.follow(orders);
    else {
      last.current = {
        run,
        ride: new Ride(orders, (state) => {
          tell(state);
        }),
      };
    }
    const { ride } = last.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const work = (): void => {
      if (!ride.works) return;
      ride.advance(0);
      timer = setTimeout(work);
    };
    timer = setTimeout(work);
    return () => {
      clearTimeout(timer);
    };
  });
}
