import Pencil from 'lucide-react-native/icons/pencil';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { GoButton } from '../design/GoButton';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import type { LearnerAnswers } from '../newLearner/answers';
import { LearnerCard, straightCorner } from '../newLearner/LearnerCard';
import { useLearnerOnCard } from '../newLearner/learnerOnCard';

/** In dp at a fit of 1: how wide the card is, also without an account, and the round mark on its corner, with how far that reaches over it. */
const sizes = { card: 236, empty: 176, mark: 38, over: 11 } as const;

/** The learner's licence card at the top of the settings (S24), which opens its name and its picture to be changed. */
export function YourCard({ learner, onPress }: { learner: LearnerAnswers; onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  const width = sizes.card * fit;
  const name = learner.name.trim();
  const mark = sizes.mark * fit;
  const over = -sizes.over * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name === '' ? t('settings.card') : name}, ${t('settings.head.change')}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderRadius: straightCorner(width), marginBottom: 14 * fit },
        pressed && styles.pressed,
      ]}
      testID="settings-card"
    >
      <LearnerCard straight width={width} {...useLearnerOnCard(learner)} />
      <View
        style={[
          styles.mark,
          { end: over, bottom: over, width: mark, height: mark, borderRadius: mark / 2 },
        ]}
      >
        <Icon icon={Pencil} size={17} strokeWidth={2} />
      </View>
    </Pressable>
  );
}

/** What stands in its place while nobody is signed in: an empty card, what an account is for, and the way in (SWR-APP-318). */
export function NobodysCard({ onSignIn }: { onSignIn: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  const width = sizes.empty * fit;
  return (
    <View style={{ gap: 18 * fit, marginBottom: 6 * fit }}>
      <View style={[styles.card, { borderRadius: straightCorner(width) }]}>
        <LearnerCard straight width={width} />
      </View>
      <AppText accessibilityRole="header" style={styles.what} testID="settings-what">
        {t('settings.head.noAccount')}
      </AppText>
      <GoButton on label={t('account.signIn')} onPress={onSignIn} testID="settings-sign-in" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 12px 28px rgba(43, 74, 128, 0.2)',
  },
  pressed: { transform: [{ scale: 0.98 }] },
  mark: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.18)',
  },
  what: { fontSize: 20, lineHeight: 28, fontWeight: '600', textAlign: 'center' },
});
