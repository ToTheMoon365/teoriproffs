// Innan ni rullar (EP-024): what stands ready before a practice drive. The
// supervisor sits beside the learner and counts as the driver
// (körkortsförordningen, chapter 4, sections 6 and 7), and the certificate is in
// the car (section 9). The car shows that somebody practises in it (section 5),
// and nobody holds the phone (trafikförordningen, chapter 4, section 10 e).
// Before the first drive a sheet of the same shape asks for the recording, and
// after a drive that was too short to keep another says so.
import CarFront from 'lucide-react-native/icons/car-front';
import type { LucideIcon } from 'lucide-react-native';
import MapPin from 'lucide-react-native/icons/map-pin';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Users from 'lucide-react-native/icons/users';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Sheet } from '../design/Sheet';
import { colours, fontSizes } from '../design/tokens';
import { partColours } from '../home/parts';

import { shortestDrive } from './record/recorder';

const look = partColours.drive;

interface Row {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly line: string;
}
interface Steps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onGo: () => void;
}

export function BeforeSheet({ open, onClose, onGo }: Steps) {
  const { t } = useTranslation();
  const row = (id: 'holder' | 'beside' | 'sign', icon: LucideIcon): Row => ({
    icon,
    title: t(`driving.before.${id}.title`),
    line: t(`driving.before.${id}.line`),
  });
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('driving.before.title')}
      action={{ label: t('driving.before.go'), onPress: onGo, testID: 'go-drive' }}
      quiet={{ label: t('driving.before.notNow'), onPress: onClose, testID: 'not-now' }}
      testID="before-drive"
    >
      <Rows rows={[row('holder', Smartphone), row('beside', Users), row('sign', CarFront)]} />
    </Sheet>
  );
}

/** Asks once whether the app may record where they drive and how fast, before the phone itself asks. */
export function ConsentSheet({ open, onClose, onGo }: Steps) {
  const { t } = useTranslation();
  const row = (id: 'what' | 'where' | 'gone', icon: LucideIcon): Row => ({
    icon,
    title: t(`driving.consent.${id}.title`),
    line: t(`driving.consent.${id}.line`),
  });
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('driving.consent.title')}
      action={{ label: t('driving.consent.yes'), onPress: onGo, testID: 'consent-yes' }}
      quiet={{ label: t('driving.before.notNow'), onPress: onClose, testID: 'consent-no' }}
      testID="consent"
    >
      <Rows rows={[row('what', MapPin), row('where', Smartphone), row('gone', Trash2)]} />
    </Sheet>
  );
}

/** Says that they drove too short a way to keep, and how far they need to go. */
export function NoDriveSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('driving.none.title')}
      line={t('driving.none.line', { metres: shortestDrive })}
      action={{ label: t('sync.ok'), onPress: onClose, testID: 'no-drive-ok' }}
      testID="no-drive"
    />
  );
}

function Rows({ rows }: { rows: readonly Row[] }) {
  const fit = useFit();
  return (
    <View style={{ gap: 18 * fit, marginTop: 16 * fit, marginBottom: 8 * fit }}>
      {rows.map(({ icon, title, line }) => (
        <View key={title} style={[styles.row, { gap: 14 * fit }]}>
          <View
            style={[styles.round, { width: 44 * fit, height: 44 * fit, borderRadius: 22 * fit }]}
          >
            <Icon icon={icon} colour={look.ink} size={22} />
          </View>
          <View style={styles.words}>
            <AppText style={styles.title}>{title}</AppText>
            <AppText style={styles.line}>{line}</AppText>
          </View>
        </View>
      ))}
    </View>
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
