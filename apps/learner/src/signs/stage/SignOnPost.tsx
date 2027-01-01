// A road sign on its post, or a piece of the road on the ground (S18, WP-258):
// a shadow, a post and the plate, all placed from the foot, round which the
// phone makes it larger and smaller. The stage and what flies there from Home
// draw a sign in the very same way.
import { Animated, StyleSheet } from 'react-native';

import shadow from '../../../assets/signs/shade.webp';
import type { RowSign } from '../signFacts';
import { SignFace, signAspect, SmallFace } from '../SignPicture';

import { lean, plateOf, post, shade } from './plates';
import { eyesAway } from './standing';

/** A number or an angle that the phone moves, or one that stays. */
type Moving<Value extends number | string> = Value | Animated.AnimatedInterpolation<Value>;

interface SignOnPostProps {
  sign: RowSign['sign'];
  /** The size of the stage against the sketch. */
  size: number;
  /** How far the plate has turned round the post, as an angle of a style. */
  turn: Moving<string>;
  /** How far the post ends over the ground, in dp, and how much shows of its shadow, for a sign that has not landed. */
  lifted?: Moving<number>;
  shaded?: Moving<number>;
  /** Whether its small picture lies under the large one, which the phone may still be reading as the sign leaves the poster. */
  small?: boolean;
}

export function SignOnPost({
  sign,
  size,
  turn,
  lifted = 0,
  shaded = 1,
  small = false,
}: SignOnPostProps) {
  const plate = plateOf(sign, signAspect(sign));
  const wide = plate.width * size;
  const high = plate.height * size;
  const middle = plate.middle * size;
  const onPost = plate.kind === 'post';
  return (
    <>
      <Animated.Image
        source={shadow}
        fadeDuration={0}
        style={[
          styles.at,
          { opacity: shaded },
          onPost
            ? {
                left: 1 - shade.x * size,
                top: 1 - shade.y * size,
                width: shade.width * size,
                height: shade.height * size,
              }
            : styles.none,
        ]}
      />
      {onPost ? (
        <Animated.View
          style={[
            styles.at,
            styles.post,
            {
              left: 1 - (post / 2) * size,
              bottom: 1,
              width: post * size,
              height: plate.post * size,
              borderTopStartRadius: (post / 2) * size,
              borderTopEndRadius: (post / 2) * size,
              transform: [{ translateY: lifted }],
            },
          ]}
        />
      ) : null}
      <Animated.View
        style={[
          styles.at,
          {
            left: 1 - wide / 2,
            bottom: 1 + middle - high / 2,
            width: wide,
            height: high,
            transform: [
              { perspective: eyesAway * size },
              { rotateY: turn },
              ...(plate.kind === 'leans' ? [{ rotateX: `${String(lean)}rad` }] : []),
            ],
          },
        ]}
      >
        {small ? <SmallFace sign={sign} width={wide} height={high} /> : null}
        <SignFace sign={sign} width={wide} height={high} corner={0.05 * Math.min(wide, high)} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  none: { width: 0, height: 0 },
  post: {
    experimental_backgroundImage:
      'linear-gradient(90deg, #8f9bab, #d9dfe6 32%, #b3bcc8 62%, #8b96a6)',
  },
});
