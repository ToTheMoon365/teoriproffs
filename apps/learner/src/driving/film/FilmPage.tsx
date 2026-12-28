// S38's sister, a sketch (EP-024): the film of a round in 3D. It begins as the
// map of the page. Then the camera comes down, their own streets stand up with
// their houses and trees, and the car drives the round again. At each thing to
// look at time stands still, and one sees how far the car would have gone.
import type { Notice } from '@teoriproffs/simulator/route';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import X from 'lucide-react-native/icons/x';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { Button } from '../../design/Button';
import { Fit, useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { RoundTool } from '../../design/RoundTool';
import { colours, fontSizes, minTouchSize, pageMargin } from '../../design/tokens';
import { useLanguage } from '../../i18n/LanguageProvider';
import { stopSpeaking } from '../../readAloud/speech';
import { keepSharpness, keepSound, readSharpness, readSound } from '../../simulator/choices';
import { FilmCover } from '../../simulator/FilmCover';
import { answers } from '../../simulator/play';
import { SceneIcon } from '../../simulator/SceneIcon';
import { StepLine } from '../../simulator/StepLine';
import { useScene } from '../../simulator/useScene';
import { useTeacherVoice } from '../../simulator/useTeacherVoice';
import RoundWorld from '../../simulator/world/round/RoundWorld';
import { LawTag } from '../LawTag';
import { Credit } from '../route/FullMap';
import { mapColours } from '../route/mapColours';
import type { Round } from '../route/round';
import { met as kinds, metPictures } from '../route/signs';
import { useRound } from '../route/useRound';

import type { FilmState } from './film';
import { filmWords } from './filmWords';
import { handed } from './hands';
import { filmSceneOf, type FilmMet } from './scene';

/** The corner of the panel, and how high its words are at least, in dp, so that the picture keeps its place. */
const sizes = { corner: 28, words: 138, most: 0.4 };

/** The film of a whole drive, or of one place of it. */
export function FilmPage() {
  const [given] = useState(handed);
  return (
    <Fit>
      {given === undefined ? <Worked /> : <Film round={given.round} notice={given.notice} />}
    </Fit>
  );
}

/** The film of a drive that no page has handed over: `drive` is its number, and `at` the second of a thing to look at. */
function Worked() {
  const { drive, at } = useLocalSearchParams<{ drive?: string; at?: string }>();
  const { round } = useRound(drive === undefined ? undefined : Number(drive));
  if (round === undefined) return <View style={styles.screen} />;
  return (
    <Film round={round} notice={round.notices.find((one) => Math.round(one.at) === Number(at))} />
  );
}

function Film({ round, notice }: { round: Round; notice: Notice | undefined }) {
  const { t, i18n } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const fit = useFit();
  const { height } = useWindowDimensions();
  const scene = useMemo(() => filmSceneOf(round, notice), [round, notice]);
  const world = useScene(() => undefined);
  const [sharpness] = useState(readSharpness);
  const [sound, setSound] = useState(readSound);
  const [run, setRun] = useState(1);
  const [paused, setPaused] = useState(false);
  const [jump, setJump] = useState({ chapter: 0, jumps: 0 });
  const [state, setState] = useState<FilmState>();
  const [high, setHigh] = useState(0);
  useEffect(() => stopSpeaking, []);

  const parts = filmWords(round, scene, t, i18n.language);
  const chapter = state?.chapter ?? 0;
  const words = parts[chapter]?.[state?.words ?? 0] ?? parts[0]?.[0];
  const open = world.stands;
  const over = state?.over === true;
  useTeacherVoice(
    open && sound && words !== undefined ? `${words.title}. ${words.line ?? ''}` : undefined,
    run,
    false,
  );

  const covered = Math.max(0, high - sizes.corner * fit);
  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/driving');
  }
  function goTo(next: number) {
    stopSpeaking();
    setPaused(false);
    setJump({ chapter: next, jumps: jump.jumps + 1 });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="round-film">
      <StatusBar style="dark" />
      {world.world === undefined || high === 0 ? null : (
        <RoundWorld
          key={world.world}
          orders={{ run, plays: open && focused && !paused, ...jump, covered, still }}
          sharpness={sharpness}
          onLoad={() => Promise.resolve({ scene, signs: metPictures })}
          onReady={answers(() => {
            world.onBuilt(world.asked);
          })}
          onState={answers(setState)}
          onSharpness={answers(keepSharpness)}
          onLost={() => {
            world.onLoss();
            // This web view goes away, so nobody is there to answer.
            return new Promise<void>(() => undefined);
          }}
          dom={{
            style: styles.world,
            containerStyle: styles.world,
            scrollEnabled: false,
            bounces: false,
            overScrollMode: 'never',
            onRenderProcessGone: world.onLoss,
            onContentProcessDidTerminate: world.onLoss,
          }}
        />
      )}
      {open ? null : (
        <Animated.View
          exiting={FadeOut.duration(500)}
          style={[StyleSheet.absoluteFill, styles.comes]}
        >
          <AppText style={styles.muted}>
            {t(world.lost ? 'driving.scene.lost' : 'driving.scene.comes')}
          </AppText>
        </Animated.View>
      )}
      <View style={[StyleSheet.absoluteFill, { bottom: high }]} pointerEvents="none">
        <Credit text={round.roads.credit} />
      </View>
      {open && !over ? (
        <FilmCover
          paused={paused}
          bottom={covered}
          onPress={() => {
            if (!paused) stopSpeaking();
            setPaused(!paused);
          }}
        />
      ) : null}

      <View
        style={[
          styles.head,
          { top: insets.top + 12 * fit, paddingHorizontal: 16 * fit, gap: 12 * fit },
        ]}
      >
        <RoundTool label={t('driving.close')} overPicture onPress={leave} testID="close-film">
          <Icon icon={X} colour={colours.text} size={22} />
        </RoundTool>
        <View style={styles.grows}>
          <StepLine
            count={parts.length}
            step={chapter}
            over={over}
            lasts={state?.lasts}
            plays={open && !paused && !over}
            jumps={jump.jumps + run * 1000}
            still={still}
          />
          <View style={[StyleSheet.absoluteFill, styles.steps]}>
            {parts.map((each, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={each.at(-1)?.title}
                onPress={() => {
                  goTo(i);
                }}
                style={[styles.grows, { height: minTouchSize * fit }]}
                testID={`film-part-${String(i + 1)}`}
              />
            ))}
          </View>
        </View>
        <RoundTool
          label={t(sound ? 'simulator.driving.soundOff' : 'simulator.driving.soundOn')}
          overPicture
          onPress={() => {
            if (sound) stopSpeaking();
            keepSound(!sound);
            setSound(!sound);
          }}
          testID="film-sound"
        >
          <SceneIcon of={sound ? 'voice' : 'mute'} colour={colours.text} />
        </RoundTool>
      </View>

      <Animated.View
        layout={LinearTransition.duration(240)}
        onLayout={({ nativeEvent }) => {
          // The picture keeps its place when the buttons come at the end.
          if (high === 0) setHigh(nativeEvent.layout.height);
        }}
        style={[
          styles.panel,
          {
            borderTopStartRadius: sizes.corner * fit,
            borderTopEndRadius: sizes.corner * fit,
            paddingTop: 20 * fit,
            paddingHorizontal: pageMargin * fit,
            paddingBottom: insets.bottom + 16 * fit,
            gap: 14 * fit,
          },
        ]}
        testID="film-panel"
      >
        <ScrollView style={[styles.words, { maxHeight: height * sizes.most }]} bounces={false}>
          {words === undefined ? null : (
            <Animated.View
              key={`${String(chapter)}-${words.title}`}
              entering={FadeIn.duration(260)}
              style={{ minHeight: (over ? 0 : sizes.words) * fit, gap: 5 * fit }}
              accessibilityLiveRegion="polite"
            >
              <AppText accessibilityRole="header" style={styles.title}>
                {words.title}
              </AppText>
              {words.line === undefined ? null : (
                <AppText style={styles.line}>{words.line}</AppText>
              )}
              {words.counts === true ? (
                <Counts met={scene.met} passed={state?.passed ?? 0} />
              ) : null}
              {words.sections === undefined && words.note === undefined ? null : (
                <View style={[styles.under, { gap: 8 * fit, marginTop: 5 * fit }]}>
                  {words.sections === undefined ? null : (
                    <LawTag sections={words.sections} open={false} onPress={undefined} />
                  )}
                  {words.note === undefined ? null : (
                    <AppText style={styles.note}>{words.note}</AppText>
                  )}
                </View>
              )}
            </Animated.View>
          )}
        </ScrollView>
        {over ? (
          <Animated.View
            entering={FadeIn.duration(260)}
            style={[styles.row, { gap: 12 * fit }]}
            testID="action-bar"
          >
            <Button
              half
              variant="soft"
              label={t('driving.again')}
              onPress={() => {
                stopSpeaking();
                setPaused(false);
                setRun(run + 1);
              }}
              testID="film-again"
            />
            <Button half label={t('driving.scene.done')} onPress={leave} testID="film-done" />
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** The signs of what they have met, which count up as the car passes them. */
function Counts({ met, passed }: { met: readonly FilmMet[]; passed: number }) {
  const fit = useFit();
  const counts = new Map(met.map(({ met: kind }) => [kind, 0]));
  for (const { met: kind } of met.slice(0, passed)) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return (
    <View style={[styles.counts, { gap: 8 * fit, marginTop: 8 * fit }]}>
      {kinds
        .filter((kind) => counts.has(kind))
        .map((kind) => (
          <View key={kind} style={[styles.count, { opacity: counts.get(kind) === 0 ? 0.35 : 1 }]}>
            <SvgXml xml={metPictures[kind]} width={26 * fit} height={26 * fit} />
            <AppText style={styles.number}>{counts.get(kind)}</AppText>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: mapColours.ground,
    overflow: 'hidden',
  },
  world: {
    flex: 1,
    backgroundColor: mapColours.ground,
  },
  comes: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mapColours.ground,
  },
  muted: {
    color: colours.mutedText,
  },
  head: {
    position: 'absolute',
    start: 0,
    end: 0,
    flexDirection: 'row',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: colours.surface,
    boxShadow: '0 -10px 30px rgba(30, 42, 59, 0.16)',
  },
  words: {
    flexGrow: 0,
  },
  title: {
    fontSize: fontSizes.question,
    fontWeight: '700',
  },
  line: {
    color: colours.mutedText,
  },
  counts: {
    flexDirection: 'row',
  },
  count: {
    flex: 1,
    alignItems: 'center',
  },
  number: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  under: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  note: {
    flexShrink: 1,
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
  row: {
    flexDirection: 'row',
  },
});
