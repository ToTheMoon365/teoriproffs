import { useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Calendar from 'lucide-react-native/icons/calendar';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import ChartNoAxesColumnIncreasing from 'lucide-react-native/icons/chart-no-axes-column-increasing';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Smartphone from 'lucide-react-native/icons/smartphone';
import UsersRound from 'lucide-react-native/icons/users-round';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours } from '../design/tokens';
import { Group, inGroup } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';
import { settingsColours as look } from '../settings/settingsLook';

import { devicesPerAccount, guaranteeDays } from './guarantee';

/**
 * What else is good to know about Hela vägen, as calm rows at the end of its
 * page: how the app says when the learner is ready, with the guarantee and its
 * terms (SWR-APP-307), and what stays and on how many devices. Who should ask
 * first stands only before a purchase, and with access the plan and the progress
 * are a tap away.
 */
export function WayRows({
  has,
  onMore,
  onHow,
}: {
  /** Whether the learner has access. */
  has: boolean;
  /** Leads to more time, for a learner who has access (SWR-APP-314). */
  onMore: (() => void) | undefined;
  /** Opens the terms of the guarantee. */
  onHow: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  function to(page: '/plan' | '/progress') {
    if (!has) return {};
    return {
      onPress: () => {
        router.push(page);
      },
    };
  }
  return (
    <>
      {onMore === undefined ? null : (
        <Group>
          <SettingRow
            icon={CalendarPlus}
            name={t('purchase.more.title')}
            onPress={onMore}
            testID="add-time"
          />
        </Group>
      )}
      <Group title={t('purchase.ready.title')} testID="ready-card">
        <Row
          icon={Calendar}
          name={t('home.parts.plan')}
          line={t('purchase.ready.plan')}
          {...to('/plan')}
          testID="ready-plan"
        />
        <Row
          icon={ChartNoAxesColumnIncreasing}
          name={t('start.progress')}
          line={t('purchase.ready.progress')}
          {...to('/progress')}
          testID="ready-progress"
        />
        <Row
          icon={ShieldCheck}
          name={t('purchase.sure.title')}
          line={t('purchase.sure.text', { days: guaranteeDays })}
          hint={t('purchase.sure.how')}
          onPress={onHow}
          testID="sure-how"
        />
      </Group>
      <Group title={t('purchase.know.title')} testID="know-card">
        <Row
          icon={Bookmark}
          name={t('purchase.know.kept')}
          line={t('purchase.know.keptLine')}
          testID="know-kept"
        />
        <Row
          icon={Smartphone}
          name={t('purchase.know.devices')}
          line={t('purchase.know.devicesLine', { devices: devicesPerAccount })}
          testID="know-devices"
        />
        {has ? null : (
          <Row
            icon={UsersRound}
            name={t('purchase.know.young')}
            line={t('purchase.know.youngLine')}
            testID="know-young"
          />
        )}
      </Group>
    </>
  );
}

/** A row that says one thing in two lines, and opens more about it where it has an arrow. */
function Row({
  icon,
  name,
  line,
  hint,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  name: string;
  line: string;
  /** What a tap does, for a screen reader, where the name does not say it. */
  hint?: string;
  onPress?: () => void;
  testID: string;
}) {
  const fit = useFit();
  const row = {
    minHeight: 62 * fit,
    gap: inGroup.gap * fit,
    paddingStart: inGroup.side * fit,
    paddingEnd: 12 * fit,
    paddingVertical: 9 * fit,
  };
  const says = `${name.replace(/[?.]$/u, '')}. ${line}`;
  const inside = (
    <>
      <Icon icon={icon} colour={look.ink} size={inGroup.icon} strokeWidth={1.8} />
      <View style={styles.words}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </View>
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessible accessibilityLabel={says} style={[styles.row, row]} testID={testID}>
        {inside}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={says}
      accessibilityHint={hint}
      onPress={onPress}
      style={[styles.row, row]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={5} end={5} top={2} bottom={2} onTint />
          {inside}
          <Icon icon={ChevronRight} directional colour={look.line} size={18} strokeWidth={2.2} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1 },
  name: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  line: { color: colours.mutedText, fontSize: 14.5, lineHeight: 20 },
});
