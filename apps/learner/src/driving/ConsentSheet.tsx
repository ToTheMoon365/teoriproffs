// The sheets around a practice drive (EP-024): before the first one the app asks
// whether it may record where they drive, and after one that was too short to
// keep it says so.
import type { LucideIcon } from 'lucide-react-native';
import MapPin from 'lucide-react-native/icons/map-pin';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, fontSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';

import { softWhite } from '../part/SoftRow';

import { shortestDrive } from './record/recorder';

const look = partColours.drive;

interface Row {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly line: string;
}

/** Asks once whether the app may record where they drive, how fast and how the car turns, before the phone itself asks. */
export function ConsentSheet({
  open,
  onClose,
  onGo,
}: {
  open: boolean;
  onClose: () => void;
  onGo: () => void;
}) {
  const { t } = useTranslation();
  const row = (id: 'what' | 'where' | 'gone', icon: LucideIcon): Row => ({
    icon,
    title: t(`driving.consent.${id}.title`),
    line: t(`driving.consent.${id}.line`),
  });
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={<PartThing thing="drive" />}
      title={t('driving.consent.title')}
      action={{ label: t('driving.consent.yes'), onPress: onGo, testID: 'consent-yes' }}
      quiet={{ label: t('driving.consent.no'), onPress: onClose, testID: 'consent-no' }}
      testID="consent"
    >
      <Rows rows={[row('what', MapPin), row('where', Smartphone), row('gone', Trash2)]} />
    </Popup>
  );
}

/** Says that they drove too short a way to keep, and how far they need to go. */
export function NoDriveSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={<PartThing thing="drive" />}
      title={t('driving.none.title')}
      action={{ label: t('sync.ok'), onPress: onClose, testID: 'no-drive-ok' }}
      testID="no-drive"
    >
      <PopupText>{t('driving.none.line', { metres: shortestDrive })}</PopupText>
    </Popup>
  );
}

function Rows({ rows }: { rows: readonly Row[] }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.rows,
        { gap: 15 * fit, marginTop: 16 * fit, padding: 16 * fit, borderRadius: 24 * fit },
      ]}
    >
      {rows.map(({ icon, title, line }) => (
        <View key={title} style={[styles.row, { gap: 14 * fit }]}>
          <View
            style={[styles.round, { width: 44 * fit, height: 44 * fit, borderRadius: 22 * fit }]}
          >
            <Icon icon={icon} colour={look.ink} size={22} />
          </View>
          <View style={styles.words}>
            <AppText style={styles.title}>{title}</AppText>
            <AppText textBreakStrategy="balanced" style={styles.line}>
              {line}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    backgroundColor: softWhite,
  },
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
