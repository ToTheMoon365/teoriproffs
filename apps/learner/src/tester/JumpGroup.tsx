import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Fact, Facts } from '../design/Facts';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Sheet, sheetLeaving } from '../design/Sheet';
import { colours, fontSizes } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { Group } from '../settings/Group';
import { settingsColours as look } from '../settings/settingsLook';
import { useStore } from '../store/StoreProvider';

import { useChanges } from './changes';
import { useJump } from './jump';
import { factsAt } from './jumpFacts';
import { moments, type Moment } from './moments';
import { useTesterAddress } from './tester';
import { changed } from './testerLook';
import { useBought } from './useBought';

/** What the question before a jump says: the moment, and what the app will hold there. */
interface Question {
  moment: Moment;
  facts: ReturnType<typeof factsAt>;
}

/**
 * Hoppa till: the moments on a learner's way, and the question before the
 * account is put at one, which says what the app will hold (SWR-APP-339,
 * SWR-APP-340).
 */
export function JumpGroup() {
  const db = useStore();
  const release = useStudyPackage();
  const free = useBought() === null;
  const { moment: now } = useChanges();
  const jump = useJump();
  const email = useTesterAddress();
  // The question keeps its words while its sheet goes out.
  const [question, setQuestion] = useState<Question>();
  const [open, setOpen] = useState(false);
  const [jumping, setJumping] = useState(false);

  function ask(moment: Moment) {
    if (release === undefined) return;
    setQuestion({ moment, facts: factsAt(moment, { db, release, free }) });
    setOpen(true);
  }

  function close() {
    if (!jumping) setOpen(false);
  }

  function go({ moment }: Question) {
    setJumping(true);
    void jump(moment).finally(() => {
      setOpen(false);
      setTimeout(() => {
        setJumping(false);
      }, sheetLeaving);
    });
  }

  return (
    <>
      <Group title="Hoppa till" testID="tester-jump">
        {moments.map((moment, index) => (
          <Step
            key={moment.id}
            number={index + 1}
            moment={moment}
            now={moment.id === now}
            onPress={() => {
              ask(moment);
            }}
          />
        ))}
      </Group>
      {question === undefined ? null : (
        <Sheet
          open={open}
          onClose={close}
          title={`Hoppa till ${question.moment.name}?`}
          line={`Ersätter det ${email} har gjort här.`}
          action={{
            label: jumping ? 'Hoppar…' : 'Hoppa',
            onPress: () => {
              go(question);
            },
            disabled: jumping,
            testID: 'confirm-jump',
          }}
          quiet={{ label: 'Avbryt', onPress: close, testID: 'cancel-jump' }}
          testID="jump-sheet"
        >
          <Facts testID="jump-facts">
            {question.facts.map(({ name, value }, index) => (
              <Fact key={name} name={name} value={value} first={index === 0} />
            ))}
          </Facts>
        </Sheet>
      )}
    </>
  );
}

/** A moment with its number on the way, which stands in orange with a mark while the account is there. */
function Step({
  number,
  moment: { id, name, line: what },
  now,
  onPress,
}: {
  number: number;
  moment: Moment;
  now: boolean;
  onPress: () => void;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${String(number)}. ${name}${now ? ', nu' : ''}. ${what}`}
      onPress={onPress}
      style={[
        styles.step,
        { minHeight: 58 * fit, gap: 12 * fit, paddingStart: 13 * fit, paddingEnd: 12 * fit },
      ]}
      testID={`jump-${id.replaceAll(' ', '-')}`}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={5} end={5} top={2} bottom={2} onTint />
          <View
            style={[
              styles.number,
              { width: 28 * fit, height: 28 * fit, borderRadius: 14 * fit },
              now && styles.numberNow,
            ]}
          >
            <AppText style={styles.numberText}>{String(number)}</AppText>
          </View>
          <View style={styles.texts}>
            <View style={[styles.nameRow, { gap: 8 * fit }]}>
              <AppText style={styles.name}>{name}</AppText>
              {now ? (
                <View
                  style={[styles.now, { borderRadius: 10 * fit, paddingHorizontal: 9 * fit }]}
                  testID="jump-now"
                >
                  <AppText style={styles.nowText}>Nu</AppText>
                </View>
              ) : null}
            </View>
            <AppText style={[styles.what, { marginTop: fit }]} numberOfLines={1}>
              {what}
            </AppText>
          </View>
          <Icon icon={ChevronRight} directional colour={look.line} size={18} strokeWidth={2.2} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.ink,
  },
  numberNow: {
    backgroundColor: changed.mark,
  },
  numberText: {
    color: colours.surface,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  now: {
    backgroundColor: changed.tint,
  },
  nowText: {
    color: changed.ink,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
  },
  what: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
