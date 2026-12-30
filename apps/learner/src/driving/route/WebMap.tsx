// The web part that draws the map of a drive (EP-024). When it has drawn nothing
// for long it begins again: in a development build it comes from the computer,
// which may be too busy to answer, and a web view does not say that it found no
// page.
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import AreaMap, { type AreaMapHandle, type AreaMapProps } from './map/AreaMap';

const nothing = () => Promise.resolve();
/** What a map gets that stands still on a page, and that no finger lands on. */
export const standsStill = {
  ...{ stops: [], pins: [], few: false, covered: { top: 0, bottom: 0 } },
  ...{ open: false, tilted: false },
  ...{ onReady: nothing, onPlace: nothing, onNotice: nothing, onOpen: nothing },
  ...{ onMoves: nothing, onRests: nothing, onFree: nothing },
} satisfies Partial<AreaMapProps>;

/** How long the first try may take and how long the longest, in seconds. */
const [first, longest] = [20, 60] as const;

export function WebMap({ onReady, onLost, ...props }: Omit<AreaMapProps, 'dom'>) {
  const [tries, setTries] = useState(0);
  const [isDone, setDone] = useState(false);
  useEffect(() => {
    if (isDone) return undefined;
    const again = setTimeout(
      () => {
        setTries(tries + 1);
      },
      Math.min(first * 2 ** tries, longest) * 1000,
    );
    return () => {
      clearTimeout(again);
    };
  }, [isDone, tries]);
  const loses = () => {
    setDone(true);
    return onLost();
  };
  return (
    <OneTry
      key={tries}
      {...props}
      onReady={() => {
        setDone(true);
        return onReady();
      }}
      onLost={loses}
      dom={{
        style: styles.fills,
        containerStyle: styles.fills,
        scrollEnabled: false,
        bounces: false,
        overScrollMode: 'never',
        onRenderProcessGone: () => void loses(),
        onContentProcessDidTerminate: () => void loses(),
      }}
    />
  );
}

/** One try has a handle of its own, because Expo leaves the handle of the first web part in a ref for good. */
function OneTry({ ref = null, ...props }: AreaMapProps) {
  const web = useRef<AreaMapHandle>(null);
  useImperativeHandle(
    ref,
    () => ({
      tell: (order) => {
        web.current?.tell(order);
      },
    }),
    [],
  );
  return <AreaMap ref={web} {...props} />;
}

const styles = StyleSheet.create({
  fills: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
