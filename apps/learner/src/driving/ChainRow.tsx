// The chain before a turn (EP-024): the rear mirror, the side mirror, over the
// shoulder, and then the turn signal. While a replay goes on it shows what
// came in time. In the learner's own try each link is a button.
import Check from 'lucide-react-native/icons/check';
import X from 'lucide-react-native/icons/x';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';

import { chainLinks, type LinkState } from './chapters';
import { LookIcon } from './LookIcon';
import { night } from './night';

/** The size of a link, and of the mark on it, in dp. */
const sizes = { link: 62, icon: 28, mark: 22 };

type Link = (typeof chainLinks)[number];

export function ChainRow({
  chain,
  onLook,
  at,
}: {
  chain: readonly LinkState[];
  /** The learner looks there, or puts the turn signal on. Without it the row only shows. */
  onLook?: ((link: Link) => void) | undefined;
  /** What the learner looks at now. */
  at?: Link | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const size = sizes.link * fit;
  // Large letters need two rows, so that no name breaks.
  const { fontScale } = useWindowDimensions();
  const basis = fontScale > 1.3 ? '45%' : '20%';
  return (
    <View style={[styles.row, { rowGap: 10 * fit }]} testID="chain">
      {chainLinks.map((link, index) => {
        const state = chain[index] ?? 'waits';
        const lit = at === link;
        const colour = lit ? night.ground : state === 'missed' ? night.missed : night.text;
        const name = t(`driving.links.${link}`);
        return (
          <Pressable
            key={link}
            disabled={onLook === undefined}
            accessibilityRole={onLook === undefined ? 'text' : 'button'}
            accessibilityLabel={`${name}, ${t(`driving.states.${state}`)}`}
            feel="none"
            onPressIn={() => onLook?.(link)}
            // A screen reader presses without a finger that goes down.
            onPress={() => onLook?.(link)}
            style={[styles.link, { flexBasis: basis, gap: 6 * fit }]}
            testID={`link-${link}`}
          >
            <View
              style={[
                styles.round,
                { width: size, height: size, borderRadius: size / 2 },
                onLook !== undefined && styles.button,
                state === 'done' && styles.done,
                state === 'missed' && styles.missed,
                lit && styles.lit,
              ]}
            >
              <LookIcon of={link} colour={colour} size={sizes.icon} />
              {state === 'waits' ? null : (
                <Animated.View
                  key={state}
                  entering={(state === 'done' ? ZoomIn : FadeIn)
                    .duration(180)
                    .reduceMotion(ReduceMotion.System)}
                  style={[
                    styles.mark,
                    {
                      width: sizes.mark * fit,
                      height: sizes.mark * fit,
                      borderRadius: (sizes.mark / 2) * fit,
                      backgroundColor: state === 'done' ? night.lit : night.missed,
                    },
                  ]}
                >
                  <Icon
                    icon={state === 'done' ? Check : X}
                    size={14}
                    strokeWidth={3.4}
                    colour={night.ground}
                  />
                </Animated.View>
              )}
            </View>
            <AppText style={[styles.name, state === 'missed' && styles.missedName]}>{name}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  link: {
    flexGrow: 1,
    minHeight: 72,
    alignItems: 'center',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  button: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  done: {
    borderColor: night.lit,
  },
  missed: {
    borderColor: night.missed,
    backgroundColor: night.missedGround,
  },
  lit: {
    backgroundColor: night.light,
    borderColor: night.light,
    boxShadow: '0 0 26px rgba(255, 224, 160, 0.55)',
  },
  mark: {
    position: 'absolute',
    top: -4,
    end: -4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: night.muted,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  missedName: {
    color: night.missed,
  },
});
