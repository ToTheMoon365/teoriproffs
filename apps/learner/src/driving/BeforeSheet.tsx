// Innan ni rullar (EP-024): what stands ready before a practice drive. The
// supervisor sits beside the learner and counts as the driver
// (körkortsförordningen, chapter 4, sections 6 and 7), and the certificate is in
// the car (section 9). The car shows that somebody practises in it (section 5),
// and nobody holds the phone (trafikförordningen, chapter 4, section 10 e).
import CarFront from 'lucide-react-native/icons/car-front';
import type { LucideIcon } from 'lucide-react-native';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Users from 'lucide-react-native/icons/users';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Sheet } from '../design/Sheet';
import { colours, fontSizes } from '../design/tokens';
import { partColours } from '../home/parts';

const look = partColours.drive;

const rows: readonly { id: 'holder' | 'beside' | 'sign'; icon: LucideIcon }[] = [
  { id: 'holder', icon: Smartphone },
  { id: 'beside', icon: Users },
  { id: 'sign', icon: CarFront },
];

export function BeforeSheet({
  open,
  onClose,
  onGo,
}: {
  open: boolean;
  onClose: () => void;
  onGo: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('driving.before.title')}
      action={{ label: t('driving.before.go'), onPress: onGo, testID: 'go-drive' }}
      quiet={{ label: t('driving.before.notNow'), onPress: onClose, testID: 'not-now' }}
      testID="before-drive"
    >
      <View style={{ gap: 18 * fit, marginTop: 16 * fit, marginBottom: 8 * fit }}>
        {rows.map(({ id, icon }) => (
          <View key={id} style={[styles.row, { gap: 14 * fit }]}>
            <View
              style={[styles.round, { width: 44 * fit, height: 44 * fit, borderRadius: 22 * fit }]}
            >
              <Icon icon={icon} colour={look.ink} size={22} />
            </View>
            <View style={styles.words}>
              <AppText style={styles.title}>{t(`driving.before.${id}.title`)}</AppText>
              <AppText style={styles.line}>{t(`driving.before.${id}.line`)}</AppText>
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.pill,
  },
  words: {
    flex: 1,
  },
  title: {
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
});
