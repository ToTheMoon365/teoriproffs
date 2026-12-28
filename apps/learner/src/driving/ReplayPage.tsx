// S38, a sketch of a recorded drive (EP-024): the turn to the right once more
// in the 3D world, lit only by the learner's looks. The replay goes through its
// chapters in one take, and then the learner drives the same turn with looks of
// their own. The scene lives in a web view (ADR-013) and says what it has come to.
import {
  learner,
  replayPlace,
  type AnyPlace,
  type LookTarget,
  type Scene,
} from '@teoriproffs/simulator';
import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import X from 'lucide-react-native/icons/x';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Fit, useFit } from '../design/fit';
import { answerHaptic, choiceHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours, pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { stopSpeaking } from '../readAloud/speech';
import { keepSharpness, keepSound, readSharpness, readSound } from '../simulator/choices';
import { FilmCover } from '../simulator/FilmCover';
import { answers, noOrder } from '../simulator/play';
import { SceneIcon } from '../simulator/SceneIcon';
import { StepLine } from '../simulator/StepLine';
import { useScene } from '../simulator/useScene';
import { useTeacherVoice } from '../simulator/useTeacherVoice';
import World from '../simulator/world/World';

import { ChainRow } from './ChainRow';
import {
  chapters,
  type chainLinks,
  type LinkState,
  type ReplayOrders,
  type ReplayState,
  type StoryState,
  type TryState,
} from './chapters';
import { night } from './night';

const scene: Scene<AnyPlace> = {
  place: replayPlace,
  light: 'day',
  weather: 'dry',
  roadUsers: [{ id: learner, kind: 'car', from: 'south', to: 'east' }],
};
/** How long the eyes stay where the learner taps, in milliseconds. */
const glance = 950;
/**
 * The corner of the panel, and how high its words are at least, in dp, so that
 * the scene keeps its place. Large letters take at most this part of the page,
 * and scroll.
 */
const sizes = { corner: 28, words: 112, most: 0.34 };
/** The words that rest on a provision, which stands under them. */
const lawful = ['story.someone', 'story.teacher'] as const;
const nothing: readonly LinkState[] = ['waits', 'waits', 'waits', 'waits'];

interface Story {
  readonly kind: 'story';
  readonly run: number;
  readonly jumps: number;
  readonly paused: boolean;
  readonly state?: StoryState;
}
interface Own {
  readonly kind: 'try';
  readonly run: number;
  /** Whether the car has set off. Until then one can look round. */
  readonly begun: boolean;
  readonly look: LookTarget;
  readonly signals: boolean;
  readonly state?: TryState;
}
const storyOf = (run: number): Story => ({ kind: 'story', run, jumps: 0, paused: false });
const ownOf = (run: number): Own => ({
  kind: 'try',
  run,
  begun: false,
  look: 'ahead',
  signals: false,
});

/** What the learner looks at when they tap a link of the chain. */
const looksAt: Readonly<Record<Exclude<Link, 'signal'>, LookTarget>> = {
  mirror: 'mirror',
  side: 'sideRight',
  blind: 'blindRight',
};
type Link = (typeof chainLinks)[number];

/** How the learner's own turn went, once it is over. */
function resultOf({
  ended,
  chain,
}: TryState): 'whole' | 'noSignal' | 'almost' | 'stopped' | undefined {
  if (ended === undefined) return undefined;
  if (ended === 'stopped') return 'stopped';
  const looks = chain.slice(0, 3);
  if (looks.some((state) => state !== 'done')) return 'almost';
  return chain[3] === 'done' ? 'whole' : 'noSignal';
}

export function ReplayPage() {
  return (
    <Fit>
      <Replay />
    </Fit>
  );
}

function Replay() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const fit = useFit();
  const { height } = useWindowDimensions();
  const world = useScene(() => undefined);
  const [sharpness] = useState(readSharpness);
  const [sound, setSound] = useState(readSound);
  const [show, setShow] = useState<Story | Own>(() => storyOf(1));
  const [high, setHigh] = useState(0);
  const back = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(back.current);
      stopSpeaking();
    },
    [],
  );

  const open = world.stands;
  const chapter = chapters[show.kind === 'story' ? (show.state?.chapter ?? 0) : 0] ?? chapters[0];
  const result = show.kind === 'try' && show.state !== undefined ? resultOf(show.state) : undefined;
  // The end of a try is said when the scene has shown it.
  const told = show.kind === 'try' && show.state?.over === true ? result : undefined;
  const words =
    show.kind === 'story' ? (`story.${chapter.id}` as const) : (`try.${told ?? 'ask'}` as const);
  const title = t(`driving.${words}.title`);
  const line = t(`driving.${words}.line`);
  const law = lawful.find((each) => each === words);
  const over = show.kind === 'story' ? show.state?.over === true : told !== undefined;
  useTeacherVoice(open && sound ? `${title}. ${line}` : undefined, show.run, false);

  useEffect(() => {
    if (told !== undefined) answerHaptic(told === 'whole');
  }, [told]);

  const names = {
    mirror: t('driving.names.mirror'),
    side: t('driving.names.side'),
    blind: t('driving.names.blind'),
    cyclist: t('driving.names.cyclist'),
  };
  const orders: ReplayOrders =
    show.kind === 'story'
      ? {
          kind: 'story',
          run: show.run,
          plays: open && focused && !show.paused,
          names,
          jumps: show.jumps,
          chapter: 0,
        }
      : {
          kind: 'try',
          run: show.run,
          plays: open && focused && show.begun,
          names,
          look: show.look,
          signals: show.signals,
        };

  /** The scene says what it has come to. What it says of a run before counts no more. */
  function follow(state: ReplayState) {
    setShow((before) => {
      if (before.kind === 'story' && state.kind === 'story') return { ...before, state };
      if (before.kind === 'try' && state.kind === 'try' && state.run === before.run) {
        return { ...before, state };
      }
      return before;
    });
  }

  function begin(next: Story | Own) {
    clearTimeout(back.current);
    stopSpeaking();
    setShow(next);
  }

  function tap(link: Link) {
    if (show.kind !== 'try') return;
    const same = link === 'signal' ? show.signals : show.look === looksAt[link];
    if (!same) choiceHaptic();
    setShow((before) => {
      if (before.kind !== 'try') return before;
      return link === 'signal'
        ? { ...before, signals: before.begun }
        : { ...before, look: looksAt[link] };
    });
    if (link === 'signal') return;
    clearTimeout(back.current);
    back.current = setTimeout(() => {
      setShow((before) => (before.kind === 'try' ? { ...before, look: 'ahead' } : before));
    }, glance);
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/driving');
  }

  const covered = Math.max(0, high - sizes.corner * fit);
  const chain = show.state?.chain ?? nothing;
  const top = insets.top + 12 * fit;
  const drives = show.kind === 'try' && told === undefined;
  return (
    <View style={[styles.screen, { direction }]} testID="drive-replay">
      <StatusBar style="light" />
      {world.world === undefined ? null : (
        <World
          key={world.world}
          scene={scene}
          light="day"
          weather="dry"
          view="above"
          {...noOrder}
          run={1}
          replay={orders}
          covered={covered}
          floor={high}
          bar={{ side: 'right', from: 0, to: 0, wide: 0 }}
          holds={false}
          still={false}
          sleeps={!focused}
          asked={world.asked}
          sharpness={sharpness}
          onReady={answers(world.onBuilt)}
          onPick={answers(() => undefined)}
          onPlayed={answers(() => undefined)}
          onDrive={answers(() => undefined)}
          onReplay={answers(follow)}
          onSharpness={answers(keepSharpness)}
          onTurned={answers(() => undefined)}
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
          exiting={FadeOut.duration(600)}
          style={[StyleSheet.absoluteFill, styles.dark]}
        >
          <AppText style={styles.muted}>{t(world.lost ? 'driving.lost' : 'driving.comes')}</AppText>
        </Animated.View>
      )}
      {show.kind === 'story' && open && !over ? (
        <FilmCover
          paused={show.paused}
          bottom={covered}
          onPress={() => {
            if (!show.paused) stopSpeaking();
            setShow({ ...show, paused: !show.paused });
          }}
        />
      ) : null}

      <View style={[styles.head, { top, paddingHorizontal: 16 * fit, gap: 12 * fit }]}>
        <RoundTool label={t('driving.close')} overPicture onPress={leave} testID="close-replay">
          <Icon icon={X} colour={colours.text} size={22} />
        </RoundTool>
        <View style={styles.grows}>
          {show.kind === 'story' ? (
            <StepLine
              count={chapters.length}
              step={show.state?.chapter ?? 0}
              over={over}
              lasts={chapter.lasts}
              plays={open && !show.paused && !over}
              jumps={show.jumps}
              still={false}
            />
          ) : null}
        </View>
        <RoundTool
          label={t(sound ? 'simulator.driving.soundOff' : 'simulator.driving.soundOn')}
          overPicture
          onPress={() => {
            if (sound) stopSpeaking();
            keepSound(!sound);
            setSound(!sound);
          }}
          testID="replay-sound"
        >
          <SceneIcon of={sound ? 'voice' : 'mute'} colour={colours.text} />
        </RoundTool>
      </View>

      <Animated.View
        layout={LinearTransition.duration(240)}
        onLayout={({ nativeEvent }) => {
          setHigh(nativeEvent.layout.height);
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
        testID="replay-panel"
      >
        <ScrollView style={[styles.words, { maxHeight: height * sizes.most }]} bounces={false}>
          <Animated.View
            key={words}
            entering={FadeIn.duration(260)}
            style={{ minHeight: sizes.words * fit, gap: 5 * fit }}
            accessibilityLiveRegion="polite"
          >
            <AppText accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            <AppText style={styles.line}>{line}</AppText>
            {law === undefined ? null : (
              <AppText style={styles.law}>{t(`driving.${law}.law`)}</AppText>
            )}
          </Animated.View>
        </ScrollView>
        <View style={{ gap: 14 * fit }} testID="action-bar">
          <ChainRow
            chain={chain}
            at={show.kind === 'try' ? linkAt(show, drives) : undefined}
            onLook={drives ? tap : undefined}
          />
          {show.kind === 'story' && over ? (
            <Row>
              <Button
                half
                variant="soft"
                label={t('driving.again')}
                onPress={() => {
                  begin(storyOf(show.run + 1));
                }}
                testID="replay-again"
              />
              <Button
                half
                label={t('driving.driveIt')}
                onPress={() => {
                  begin(ownOf(show.run + 1));
                }}
                testID="drive-it"
              />
            </Row>
          ) : null}
          {show.kind === 'try' && !show.begun ? (
            <Button
              label={t('driving.go')}
              onPress={() => {
                setShow({ ...show, begun: true });
              }}
              testID="go"
            />
          ) : null}
          {told === undefined ? null : (
            <Row>
              <Button
                half
                variant="soft"
                label={t('driving.done')}
                onPress={leave}
                testID="replay-done"
              />
              <Button
                half
                label={t('driving.driveIt')}
                onPress={() => {
                  begin(ownOf(show.run + 1));
                }}
                testID="drive-it-again"
              />
            </Row>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

/** Which link of the chain is lit while the learner drives. */
function linkAt({ look }: Own, drives: boolean): Link | undefined {
  if (!drives) return undefined;
  return (['mirror', 'side', 'blind'] as const).find((link) => looksAt[link] === look);
}

function Row({ children }: { children: React.ReactNode }) {
  const fit = useFit();
  return <View style={[styles.row, { gap: 12 * fit }]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: night.ground,
    overflow: 'hidden',
  },
  world: {
    flex: 1,
    backgroundColor: night.ground,
  },
  dark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: night.ground,
  },
  muted: {
    color: night.muted,
  },
  head: {
    position: 'absolute',
    start: 0,
    end: 0,
    flexDirection: 'row',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  grows: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: night.ground,
    borderTopWidth: 1,
    borderColor: night.line,
    boxShadow: '0 -12px 34px rgba(5, 11, 21, 0.5)',
  },
  words: {
    flexGrow: 0,
  },
  title: {
    color: night.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '600',
  },
  line: {
    color: night.muted,
    fontSize: 16,
    lineHeight: 23,
  },
  law: {
    color: night.light,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
  },
});
