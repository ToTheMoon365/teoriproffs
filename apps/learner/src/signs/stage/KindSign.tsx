import { Animated, StyleSheet, View } from 'react-native';
import type { StoredRoadSign } from '@teoriproffs/local-store';

import shadow from '../../../assets/signs/shade.webp';
import { useFit } from '../../design/fit';
import { signAspect, SignPicture, signSize } from '../SignPicture';

import { lean, plateOf, shade } from './standing';

/** In dp at a fit of 1: the most room of the plate, how far its post goes on under that, and how thick the post is. */
export const kindRoom = { plate: [84, 53], post: 20, thick: 4.6 } as const;
/** The size of the shadow at its foot against the one on the stage. */
const shadowSize = 0.32;

/** The sign that a kind is known by, on a short post in the ground (S18, WP-258). A marking lies on the road. */
export function KindSign({ sign }: { sign: StoredRoadSign }) {
  const fit = useFit();
  const [wide, high] = kindRoom.plate;
  const { height } = signSize(sign, kindRoom.plate);
  const lies = plateOf(sign, signAspect(sign)).kind === 'leans';
  const s = shadowSize * fit;
  return (
    <View style={{ width: wide * fit, height: (high + kindRoom.post) * fit }}>
      {lies ? null : (
        <>
          <Animated.Image
            source={shadow}
            fadeDuration={0}
            style={[
              styles.at,
              {
                left: (wide / 2) * fit - shade.x * s,
                bottom: -(shade.height - shade.y) * s,
                width: shade.width * s,
                height: shade.height * s,
              },
            ]}
          />
          <View
            style={[
              styles.at,
              styles.post,
              {
                left: ((wide - kindRoom.thick) / 2) * fit,
                top: ((high + height) / 2 - 9) * fit,
                bottom: 0,
                width: kindRoom.thick * fit,
              },
            ]}
          />
        </>
      )}
      <View
        style={[
          styles.plate,
          { height: high * fit },
          lies && {
            marginTop: kindRoom.post * 0.8 * fit,
            transform: [{ perspective: 420 * fit }, { rotateX: `${String(lean)}rad` }],
          },
        ]}
      >
        <SignPicture sign={sign} room={kindRoom.plate} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  plate: { alignItems: 'center', justifyContent: 'center' },
  post: {
    experimental_backgroundImage:
      'linear-gradient(90deg, #8f9bab, #d9dfe6 32%, #b3bcc8 62%, #8b96a6)',
  },
});
