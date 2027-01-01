// How an exam went in each test area (S14, WP-258), dealt to the table as the
// cards of Övning: the share of right answers in a ring against the pass mark,
// the weakest first (SWR-APP-020, SWR-APP-212). A tap practises the area. Under
// them lie the moments behind the mistakes, with the most mistakes first
// (SWR-APP-253), and after a free exam the way to the whole one (SWR-APP-262).
import type { AreaOutcome } from '@teoriproffs/local-store';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type Animated } from 'react-native';

import type { BookMoment } from '../../book/book';
import type { MissedMoment } from '../../book/momentsBehind';
import { LockMark, StateSymbol } from '../../book/StateSymbol';
import { useStateWord } from '../../book/stateWords';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { meaningColours } from '../../design/tokens';
import { areaNameIn, textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { CardTable, type TableRoom } from '../../part/CardTable';
import { PassRing } from '../../part/PassRing';
import { SoftRow } from '../../part/SoftRow';
import { cardStyles, shadowOf, ThingCard } from '../../part/ThingCard';
import { areaThing } from '../../practice/things';
import { examLook as look } from '../examLook';
import { areaShare, foldList } from '../exams';
import type { ExamResultFacts } from '../readResult';

/** In dp at a fit of 1: the ring on the wide card, how thick it is, and the thing in it. */
const ring = { size: 60, thick: 5.5, thing: 42 } as const;

interface ResultTableProps {
  result: ExamResultFacts;
  /** What the way to the whole exam says, after a free one. */
  unlock: { title: string; line: string } | undefined;
  room: TableRoom;
  /** The middle of the watch on the page, from which the cards are dealt. */
  from: { x: number; y: number };
  shown: Animated.Value;
  onPractise: (testArea: string) => void;
  /** Opens the lesson of a moment, or says why it is locked. */
  onMoment: (item: BookMoment) => void;
  onUnlock: () => void;
}

export function ResultTable({
  result: { exam, went, testAreas, practised, behind },
  unlock,
  room,
  from,
  shown,
  onPractise,
  onMoment,
  onUnlock,
}: ResultTableProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [all, setAll] = useState(false);
  const pass = exam.passMark / exam.scored;
  const { shown: some, folded } = foldList(behind);
  const moments = all ? behind : some;
  const said = (outcome: AreaOutcome) => {
    const share = areaShare(outcome);
    const name = areaNameIn(testAreas, outcome.testArea, language);
    const percent = Math.round(100 * share);
    return {
      name,
      share,
      percent,
      ink: (share >= pass ? meaningColours.good : meaningColours.gap).ink,
      spoken: t('practice.page.areaSpoken', {
        area: name.text,
        percent,
        pass: Math.round(100 * pass),
      }),
    };
  };
  // The weakest one lies there wide when the others then lie two in a row.
  const [weakest, ...others] = went.areas;
  const leads = weakest !== undefined && went.areas.length % 2 === 1;
  return (
    <CardTable
      room={room}
      from={from}
      shown={shown}
      first={
        leads
          ? {
              key: weakest.testArea,
              face: (
                <Weakest
                  {...said(weakest)}
                  testArea={weakest.testArea}
                  pass={pass}
                  empty={!practised.has(weakest.testArea)}
                  onPress={() => {
                    onPractise(weakest.testArea);
                  }}
                />
              ),
            }
          : undefined
      }
      cards={(leads ? others : went.areas).map((outcome) => {
        const { testArea } = outcome;
        const { percent, ...says } = said(outcome);
        return {
          key: testArea,
          face: ({ lean }) => (
            <ThingCard
              look={look}
              {...says}
              line={t('practice.page.percent', { percent })}
              thing={areaThing(testArea).small}
              pass={pass}
              lean={lean}
              empty={!practised.has(testArea)}
              onPress={() => {
                onPractise(testArea);
              }}
              testID={`exam-area-${testArea}`}
            />
          ),
        };
      })}
      title={behind.length === 0 ? undefined : t('plan.steps.checks')}
      rows={[
        ...moments.map((moment) => ({
          key: moment.item.moment.id,
          face: <MomentRow {...moment} onOpen={onMoment} />,
        })),
        ...(folded.length === 0
          ? []
          : [
              {
                key: 'fold',
                face: (
                  <SoftRow
                    look={look}
                    white
                    title={
                      all
                        ? t('exam.page.fewer')
                        : t('exam.result.allMoments', { number: behind.length })
                    }
                    end={<Icon icon={all ? ChevronUp : ChevronDown} colour={look.ink} size={20} />}
                    onPress={() => {
                      setAll(!all);
                    }}
                    testID="behind-mistakes-fold"
                  />
                ),
              },
            ]),
        ...(unlock === undefined
          ? []
          : [
              {
                key: 'unlock',
                face: (
                  <SoftRow look={look} white {...unlock} onPress={onUnlock} testID="exam-unlock" />
                ),
              },
            ]),
      ]}
      testID="exam-areas"
    />
  );
}

/** The weakest test area of the exam, which is the first to practise. */
function Weakest({
  name,
  share,
  percent,
  ink,
  spoken,
  testArea,
  pass,
  empty,
  onPress,
}: {
  name: { text: string; language: 'sv' | 'en' | 'ar' | 'so' };
  share: number;
  percent: number;
  ink: string;
  spoken: string;
  testArea: string;
  pass: number;
  empty: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: empty }}
      disabled={empty}
      onPress={onPress}
      style={({ pressed }) => [
        cardStyles.card,
        shadowOf(look),
        styles.wide,
        { borderRadius: 22 * fit, gap: 14 * fit, paddingHorizontal: 16 * fit },
        pressed && cardStyles.pressed,
      ]}
      testID={`exam-area-${testArea}`}
    >
      <PassRing
        size={ring.size * fit}
        thick={ring.thick * fit}
        share={share}
        pass={pass}
        look={look}
      >
        <Image
          source={areaThing(testArea).small}
          fadeDuration={0}
          style={{ width: ring.thing * fit, height: ring.thing * fit }}
        />
      </PassRing>
      <View style={styles.fill}>
        <ContentText language={name.language} numberOfLines={2} style={styles.name}>
          {name.text}
        </ContentText>
        <AppText style={[styles.line, { color: ink }]} testID={`exam-area-${testArea}-line`}>
          {t(share < pass ? 'exam.stage.weakest' : 'exam.stage.areaRight', { percent })}
        </AppText>
      </View>
      {empty ? null : <Icon icon={ChevronRight} directional colour={look.ink} size={20} />}
    </Pressable>
  );
}

/** A moment behind the learner's mistakes, with the symbol of its state and the way to its lesson. */
function MomentRow({
  item,
  missed,
  onOpen,
}: MissedMoment & { onOpen: (item: BookMoment) => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const stateWord = useStateWord();
  const name = textIn(item.moment.name, language);
  const count = t('plan.steps.mistakesFlag', { count: missed });
  const locked = item.lock === 'locked';
  return (
    <SoftRow
      look={look}
      white
      art={locked ? <LockMark /> : <StateSymbol state={item.state} />}
      title={name}
      line={count}
      ink={meaningColours.wrong.ink}
      spoken={
        locked
          ? `${t('access.lockedWholeWay', { name: name.text })} ${count}`
          : `${name.text}, ${stateWord(item.state)}, ${count}`
      }
      // While the app checks the access, the moment has no way in.
      onPress={
        item.lock === 'hidden'
          ? undefined
          : () => {
              onOpen(item);
            }
      }
      testID={`behind-${item.moment.id}`}
    />
  );
}

const styles = StyleSheet.create({
  wide: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  name: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  line: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
});
