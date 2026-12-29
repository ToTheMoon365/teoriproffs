// The words of the steps of a place (EP-024), one step at a time under its lens:
// what one does, in one sentence, with its provision, which opens its wording, or
// that it is advice (D-230). They follow the take, and a finger draws the next or
// the last one there, and the take with it.
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { SourceLine } from '../../book/SourceLine';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useStudyPackage } from '../../practice/useStudyPackage';
import type { Step } from '../route/knowHow';
import { laws } from '../route/lessons';
import { widest } from '../route/pageWidth';

const look = partColours.drive;
const none: never[] = [];

export function StepWords({
  steps,
  now,
  onStep,
}: {
  steps: readonly Step[];
  now: number;
  onStep: (step: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const provisions = useStudyPackage()?.provisions ?? none;
  const pages = useRef<ScrollViewInstance>(null);
  /** Whether a finger moves the words, and not the take. */
  const drawn = useRef(false);
  useEffect(() => {
    if (!drawn.current) pages.current?.scrollTo({ x: now * width, animated: true });
  }, [now, width]);
  return (
    <ScrollView
      ref={pages}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => {
        drawn.current = true;
      }}
      onMomentumScrollEnd={({ nativeEvent }) => {
        if (!drawn.current) return;
        drawn.current = false;
        const step = Math.round(nativeEvent.contentOffset.x / width);
        if (step !== now) onStep(step);
      }}
      style={{ width }}
      testID="steps"
    >
      {steps.map(({ id, law, sections }) => (
        <View key={id} style={[styles.page, { width, paddingHorizontal: pageMargin * fit }]}>
          <AppText style={styles.title}>{t(`driving.steps.${id}.title`)}</AppText>
          <AppText
            textBreakStrategy="balanced"
            style={[styles.line, { maxWidth: 336 * fit, marginTop: 4 * fit }]}
          >
            {t(`driving.steps.${id}.line`)}
          </AppText>
          {sections.length === 0 ? (
            <AppText style={[styles.advice, { marginTop: 8 * fit }]}>{t('driving.advice')}</AppText>
          ) : (
            <View style={styles.law}>
              <SourceLine
                sources={sections.map((section) => ({ ...laws[law], section }))}
                provisions={provisions}
                ink={look.ink}
                centred
                onOpen={(provision) => {
                  router.push({ pathname: '/book/provision', params: { id: provision } });
                }}
              />
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    alignItems: 'center',
    maxWidth: widest * 2,
  },
  title: {
    color: look.ink,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    textAlign: 'center',
  },
  law: {
    alignSelf: 'stretch',
  },
  advice: {
    color: '#3d5270',
    fontSize: 14,
    lineHeight: 20,
  },
});
