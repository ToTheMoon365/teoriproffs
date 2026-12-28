// Before a drive (EP-024, WP-128): its one goal, the film of it from the
// simulator, and its steps. The learner and the supervisor read the same steps,
// each from their own seat, so that both know what to look for. Each step names
// its provision, which opens its wording, or says that it is advice (D-230).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, pageMargin, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { ProvisionSheet } from '../practice/AnswerSheets';
import { provisionsOf } from '../practice/legalBasis';
import { useStudyPackage } from '../practice/useStudyPackage';
import { sectionsText } from '../simulator/situationWords';

import { BeforeSheet } from './BeforeSheet';
import { DriveCard } from './DriveCard';
import { DrivePage } from './DrivePage';
import { seats, type Law, type Seat } from './passes';
import { nextPass, useSketch } from './sketch';

const look = partColours.drive;

export function BeforePage() {
  return (
    <Fit>
      <Before />
    </Fit>
  );
}

function Before() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const pass = nextPass(useSketch());
  const provisions = useStudyPackage()?.provisions ?? [];
  const [seat, setSeat] = useState<Seat>('you');
  const [ready, setReady] = useState(false);
  const [law, setLaw] = useState<Law>([]);
  return (
    <DrivePage
      foot={
        <BookFooter
          label={t('driving.ready')}
          onPress={() => {
            setReady(true);
          }}
          testID="ready"
        />
      }
      testID="before"
    >
      <DriveCard pass={pass} over={0} />
      <View style={{ paddingHorizontal: (pageMargin - 4) * fit, gap: 12 * fit }}>
        <SeatChoice chosen={seat} onChoose={setSeat} />
        <View
          style={[styles.card, { borderRadius: 24 * fit, paddingVertical: 6 * fit }]}
          testID="steps"
        >
          {pass.steps.map(({ words, law: rests }, index) => (
            <View
              key={words}
              style={[
                styles.step,
                { gap: 14 * fit, paddingHorizontal: 16 * fit, paddingVertical: 11 * fit },
              ]}
            >
              <View
                style={[
                  styles.number,
                  { width: 34 * fit, height: 34 * fit, borderRadius: 17 * fit },
                ]}
              >
                <AppText style={styles.figure}>{index + 1}</AppText>
              </View>
              <View style={styles.words}>
                <View style={[styles.top, { gap: 8 * fit }]}>
                  <AppText style={styles.name}>{t(`${words}.title`)}</AppText>
                  <LawTag
                    law={rests[seat]}
                    opens={provisionsOf(rests[seat], provisions).length > 0}
                    onOpen={setLaw}
                  />
                </View>
                <Animated.View key={seat} entering={FadeIn.duration(180)}>
                  <AppText style={styles.line}>{t(`${words}.${seat}`)}</AppText>
                </Animated.View>
              </View>
            </View>
          ))}
        </View>
      </View>
      <ProvisionSheet
        provisions={provisionsOf(law, provisions)}
        look={look}
        back={t('driving.close')}
        onClose={() => {
          setLaw([]);
        }}
      />
      <BeforeSheet
        open={ready}
        onClose={() => {
          setReady(false);
        }}
        onGo={() => {
          setReady(false);
          router.push('/driving/drive');
        }}
      />
    </DrivePage>
  );
}

/** Who holds the phone: the learner who drives, or the supervisor beside them. The names stand still, and only the ground moves. */
function SeatChoice({ chosen, onChoose }: { chosen: Seat; onChoose: (seat: Seat) => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('driving.seats.label')}
      style={[styles.seats, { borderRadius: 16 * fit, padding: 4 * fit, marginTop: 14 * fit }]}
    >
      {seats.map((seat) => {
        const on = seat === chosen;
        return (
          <Pressable
            key={seat}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              onChoose(seat);
            }}
            style={[
              styles.seat,
              { minHeight: minTouchSize * fit, borderRadius: 12 * fit },
              on && styles.on,
            ]}
            testID={`seat-${seat}`}
          >
            <AppText style={[styles.seatName, on && styles.onName]}>
              {t(`driving.seats.${seat}`)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** What a step rests on: the sections, which open their wording, or that it is advice. */
function LawTag({
  law,
  opens,
  onOpen,
}: {
  law: Law;
  /** Whether the release on the device holds the wording. */
  opens: boolean;
  onOpen: (law: Law) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [first] = law;
  const shape = [
    styles.tag,
    { minHeight: 24 * fit, borderRadius: 12 * fit, paddingHorizontal: 9 * fit },
  ];
  if (first === undefined) {
    return (
      <View style={[shape, styles.advice]}>
        <AppText style={styles.adviceText}>{t('driving.advice')}</AppText>
      </View>
    );
  }
  const sections = sectionsText(
    law.map(({ section }) => section),
    t('simulator.and'),
  );
  return (
    <Pressable
      disabled={!opens}
      accessibilityRole={opens ? 'link' : 'text'}
      accessibilityLabel={`${first.name} ${sections}`}
      hitSlop={((minTouchSize - 24) / 2) * fit}
      onPress={() => {
        onOpen(law);
      }}
      style={({ pressed }) => [
        shape,
        styles.law,
        { minWidth: minTouchSize * fit },
        pressed && styles.lawPressed,
      ]}
      testID="law-of-step"
    >
      <AppText style={styles.lawText}>{sections}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.08)',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.pill,
  },
  figure: {
    color: look.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 21,
  },
  seats: {
    flexDirection: 'row',
    backgroundColor: look.tint,
  },
  seat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.14)',
  },
  seatName: {
    color: look.ink,
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
  onName: {
    color: colours.text,
  },
  tag: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  law: {
    backgroundColor: look.tint,
  },
  lawPressed: {
    backgroundColor: look.pill,
  },
  lawText: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
  },
  advice: {
    backgroundColor: '#eeebe5',
  },
  adviceText: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
});
