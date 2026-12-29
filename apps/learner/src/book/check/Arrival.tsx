// The words of the next question, which come up softly while its picture does (D-242).
import { useEffect, useState, type ReactNode } from 'react';
import { Animated } from 'react-native';

import { soft } from '../take/camera';

/** Give it a key of its own for each thing that arrives. */
export function Arrival({ still, children }: { still: boolean; children: ReactNode }) {
  const [here] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) return undefined;
    const run = Animated.timing(here, {
      toValue: 1,
      delay: 140,
      duration: 460,
      easing: soft,
      useNativeDriver: true,
      isInteraction: false,
    });
    run.start();
    return () => {
      run.stop();
    };
  }, [here, still]);
  const rise = here.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  return (
    <Animated.View style={{ opacity: here, transform: [{ translateY: rise }] }}>
      {children}
    </Animated.View>
  );
}
