// The sign that a round of practice asks about (S19, WP-258), on its post as
// on the road of Vägmärken. When the next question comes, the sign turns round
// and has the next one on its back.
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Ground } from './SignStage';
import { SignOnPost } from './SignOnPost';
import { stage } from './standing';
import { angle, turnsRound } from './turns';
import { afterDrawing, move, native } from './useStage';

/** In ms: how long the sign takes to turn round. */
export const turnTime = 520;
/** At one speed: a turn is soft at its ends by itself. */
const even = (share: number) => share;

interface AskedSignProps {
  sign: StoredRoadSign;
  /** The room for it, in dp. */
  width: number;
  height: number;
}

export function AskedSign({ sign, width, height }: AskedSignProps) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const [spin] = useState(() => native(0));
  const [ground] = useState(() => ({ at: native(0), others: native(1) }));
  const [now, setNow] = useState<{ sign: StoredRoadSign; before?: StoredRoadSign; turn: number }>({
    sign,
    turn: 0,
  });
  if (now.sign.id !== sign.id) setNow({ sign, before: now.sign, turn: now.turn + 1 });
  const { before, turn } = now;
  useEffect(() => {
    if (turn === 0) return undefined;
    return afterDrawing(() => {
      move(spin, turn, still ? 0 : turnTime, even).start(({ finished }) => {
        if (finished) setNow((last) => (last.turn === turn ? { sign: last.sign, turn } : last));
      });
    });
  }, [turn, still, spin]);
  const size = Math.min(1, height / (stage.over + stage.under));
  const signs = [
    ...(before === undefined ? [] : [{ sign: before, comes: false }]),
    { sign: now.sign, comes: true },
  ];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('signs.round.theSign')}
      style={{ height }}
      testID="round-picture"
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.at, { left: width / 2, top: height - stage.under * size }]}
      >
        <Ground values={ground} size={size} />
        {signs.map(({ sign: one, comes }) => {
          // The first sign of the round stands there from the start.
          const { shown, turned } = turnsRound(spin, comes, turn - 1);
          return (
            <Animated.View key={one.id} style={[styles.at, styles.foot, { opacity: shown }]}>
              <SignOnPost sign={one} size={size} turn={angle(turned)} />
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  foot: { left: -1, top: -1, width: 2, height: 2 },
});
