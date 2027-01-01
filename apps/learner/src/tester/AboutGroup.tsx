import type { Database } from '@teoriproffs/local-store';
import ShareIcon from 'lucide-react-native/icons/share-2';
import { useSyncExternalStore } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { dateOf, dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { Group, inGroup } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';
import { readFirstScene, readPace } from '../simulator/choices';
import { useStore } from '../store/StoreProvider';
import { onStudy } from '../sync/changes';
import { useWaitingAnswers } from '../sync/waiting';
import { appVersion } from '../updates/version';

import { contents } from './contents';

/** How many answers to the questions of the package the store has. */
function answersIn(db: Database, packageId: string | undefined): number {
  const [row] = db.getAllSync<{ answers: number }>(
    'SELECT COUNT(*) AS answers FROM answer_events WHERE package = ?',
    [packageId ?? ''],
  );
  return row?.answers ?? 0;
}

const number = new Intl.NumberFormat('sv-SE');
const tenth = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 });

/** How the last drive in the simulator went on this phone, once there has been one (SWR-APP-380). */
function drawing(): { name: string; value: string; testID: string }[] {
  const [pace, first] = [readPace(), readFirstScene()];
  return [
    ...(pace === undefined
      ? []
      : [
          {
            name: 'Simulatorn',
            value: `${number.format(Math.round(pace.pictures))} bilder/s, skärpa ${tenth.format(pace.sharpness)}`,
            testID: 'fact-pictures',
          },
          {
            name: '95 % av bilderna',
            value: `inom ${tenth.format(pace.within)} ms`,
            testID: 'fact-within',
          },
        ]),
    ...(first === undefined
      ? []
      : [
          {
            name: 'Första scenen',
            value: `${tenth.format(first / 1000)} s`,
            testID: 'fact-first-scene',
          },
        ]),
  ];
}

/**
 * Om bygget: what the app is and holds, how the simulator draws on this
 * phone, and Dela, which sends the same facts as text, so that a tester who
 * finds a fault can say in which build it was (SWR-APP-345).
 */
export function AboutGroup() {
  const fit = useFit();
  const db = useStore();
  const release = useStudyPackage();
  const answers = useSyncExternalStore(onStudy, () => answersIn(db, release?.package));
  const waiting = useWaitingAnswers();
  const content =
    release === undefined
      ? 'Inget innehåll'
      : `${contents[release.package]?.name ?? release.package}, ${dayAndMonth(dateOf(new Date(release.builtAt)), 'sv')}`;
  const facts = [
    { name: 'Version', value: `${appVersion}, utveckling`, testID: 'fact-version' },
    { name: 'Innehåll', value: content, testID: 'fact-content' },
    { name: 'Svar på telefonen', value: number.format(answers), testID: 'fact-answers' },
    {
      name: 'Synk',
      value: waiting === 0 ? 'Allt är skickat' : `${number.format(waiting)} svar väntar`,
      testID: 'fact-sync',
    },
    ...drawing(),
  ];
  return (
    <Group title="Om bygget" testID="tester-about">
      <View style={{ paddingHorizontal: inGroup.side * fit, paddingVertical: 6 * fit }}>
        {facts.map(({ name, value, testID }) => (
          <View
            key={name}
            accessible
            accessibilityLabel={`${name}, ${value}`}
            style={[styles.fact, { minHeight: 34 * fit, gap: 12 * fit }]}
            testID={testID}
          >
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={styles.value}>{value}</AppText>
          </View>
        ))}
      </View>
      <SettingRow
        acts
        icon={ShareIcon}
        name="Dela"
        onPress={() => {
          void Share.share({
            message: facts.map(({ name, value }) => `${name}: ${value}`).join('\n'),
          });
        }}
        testID="share-facts"
      />
    </Group>
  );
}

const styles = StyleSheet.create({
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flexShrink: 1,
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
});
