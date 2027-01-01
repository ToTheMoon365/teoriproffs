// The parts of what explains a lock (C52, D-193), which the popup and the page
// of a locked part share: the part's thing with a lock at its foot, and what
// the free version and Hela vägen hold, side by side as equal halves.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { CoachPart } from '../coach/coachPart';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { partColours, progressColours, type PartColours } from '../home/parts';
import { PartThing } from '../part/PartThing';
import { softWhite } from '../part/SoftRow';

import { CountFigure } from './CountFigure';
import type { Locked } from './locks';

/** The part whose thing and colours a lock has. The progress and the coach have things of their own. */
function partOf(what: Locked, coachPart: CoachPart) {
  switch (what) {
    case 'practice':
    case 'practiceUsedUp':
      return 'practice';
    case 'exam':
    case 'examUsedUp':
      return 'exam';
    case 'moment':
      return 'book';
    case 'signs':
      return 'signs';
    case 'situations':
      return 'sim';
    case 'coach':
    case 'coachUsedUp':
      return coachPart;
    case 'progress':
    case 'score':
      return undefined;
  }
}

export function lockColours(what: Locked, coachPart: CoachPart = 'practice'): PartColours {
  const part = partOf(what, coachPart);
  return part === undefined ? progressColours : partColours[part];
}

/** The thing of what is locked. What the learner has used up is not locked, so it has no lock. */
export function LockThing({ what, coachPart }: { what: Locked; coachPart?: CoachPart }) {
  const usedUp = what === 'practiceUsedUp' || what === 'examUsedUp' || what === 'coachUsedUp';
  const coach = what === 'coach' || what === 'coachUsedUp';
  return (
    <PartThing
      thing={coach ? 'coach' : (partOf(what, 'practice') ?? 'progress')}
      locked={usedUp ? undefined : lockColours(what, coachPart)}
      testID={usedUp ? 'lock-art-used-up' : 'lock-art'}
    />
  );
}

/** What the free version and Hela vägen hold, side by side as equal halves. */
export function TwoVersions({
  free,
  whole,
  look,
}: {
  free: string;
  whole: string;
  look: PartColours;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.versions,
        { marginTop: 18 * fit, borderRadius: 22 * fit, paddingVertical: 13 * fit },
      ]}
      testID="lock-versions"
    >
      <Version name={t('lock.free')} holds={free} ink={colours.mutedText} />
      <View style={[styles.between, { backgroundColor: look.pill, marginVertical: 4 * fit }]} />
      <Version name={t('lock.wholeWay')} holds={whole} ink={look.ink} strong />
    </View>
  );
}

function Version({
  name,
  holds,
  ink,
  strong = false,
}: {
  name: string;
  holds: string;
  ink: string;
  strong?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={`${name}, ${holds}`} style={styles.version}>
      <AppText style={[styles.name, { color: ink }]}>{name}</AppText>
      <CountFigure text={holds} size={27} colour={strong ? ink : colours.mutedText} />
    </View>
  );
}

const styles = StyleSheet.create({
  versions: { flexDirection: 'row', backgroundColor: softWhite },
  version: { flex: 1, alignItems: 'center' },
  between: { width: 1.5 },
  name: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
