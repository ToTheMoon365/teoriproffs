import Calendar from 'lucide-react-native/icons/calendar';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { settingsColours } from '../settings/settingsLook';

/**
 * The learner's test day beside the flag of the road (C60, SWR-APP-305), or
 * without one a white pill that asks for it. A tap opens the calendar of the
 * test day, which is the plan's too.
 */
export function TestAtFlag({
  testDay,
  onPress,
}: {
  /** The test day when it lies ahead, or undefined. */
  testDay: string | undefined;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const day = testDay === undefined ? undefined : dayAndMonth(testDay, language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        day === undefined ? t('purchase.chooseTest') : `${t('purchase.test')}, ${day}`
      }
      accessibilityHint={t('calendar.open')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.place,
        { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit },
        pressed && styles.pressed,
      ]}
      testID="way-test-day"
    >
      {day === undefined ? (
        <View
          style={[
            styles.pill,
            {
              minHeight: 36 * fit,
              borderRadius: 18 * fit,
              gap: 6 * fit,
              paddingStart: 11 * fit,
              paddingEnd: 13 * fit,
            },
          ]}
        >
          <Icon icon={Calendar} colour={colours.accent} size={17} />
          <AppText style={styles.choose}>{t('purchase.chooseTest')}</AppText>
        </View>
      ) : (
        <>
          <AppText style={styles.label}>{t('purchase.test')}</AppText>
          <AppText style={styles.day}>{day}</AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  place: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(15, 27, 44, 0.18)',
  },
  choose: {
    color: colours.accent,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  label: {
    color: settingsColours.ink,
    fontSize: 13,
    lineHeight: 17,
  },
  day: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
});
