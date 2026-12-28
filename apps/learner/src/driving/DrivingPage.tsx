// S35 Övningskörning, a sketch of the page behind its door on Home (D-149,
// WP-128). At the top is what only this app has: the last drive as a picture to
// play, lit by the learner's own looks, and how often each look came. Under it
// goes the road to the driving test, with the next drive and its one goal. Its
// numbers are an example (example.ts, sketch.ts).
import { useRouter } from 'expo-router';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import replay from '../../assets/driving/replay.webp';
import { BookFooter } from '../book/BookFooter';
import { PartBar } from '../book/PartBar';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize, pageMargin, partSizes, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { widest } from './DrivePage';
import { night } from './night';
import { nextPass, showLearner, useSketch } from './sketch';
import { StagesRoad } from './StagesRoad';
import { TrafficEye } from './TrafficEye';

const look = partColours.drive;
/** The corner of a card, and the round play button on the picture, in dp. */
const sizes = { corner: 26, play: 58 };

export function DrivingPage() {
  return (
    <Fit>
      <Driving />
    </Fit>
  );
}

function Driving() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const [scrolled, setScrolled] = useState(false);
  const now = useSketch();
  const isNew = now.learner === 'new';
  const { moment } = nextPass(now);
  const { last } = now;
  // Whoever has never driven has no replay of their own yet, and sees an example.
  const words = isNew ? 'first' : 'last';
  const denied = last?.phoneRight === false;
  const [title, line, play] = [
    t(`driving.${words}.title`),
    denied ? t('driving.last.denied') : t(`driving.${words}.line`),
    t(`driving.${words}.play`),
  ];
  const corner = { borderRadius: sizes.corner * fit };
  const prepare = () => {
    router.push('/driving/before');
  };
  return (
    <View style={[styles.screen, { direction }]} testID="driving">
      <PartBar
        part="drive"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingTop: 14 * fit,
            paddingBottom: spacing.xl * fit,
          },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <View style={{ paddingHorizontal: pageMargin * fit, gap: spacing.m * fit }}>
          <View style={{ gap: spacing.xs * fit }}>
            <AppText accessibilityRole="header" style={styles.title}>
              {t('driving.title')}
            </AppText>
            <AppText style={styles.muted}>{t('driving.subtitle')}</AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${play}. ${title}. ${line}.`}
            onPress={() => {
              router.push('/driving/replay');
            }}
            style={[styles.dark, corner]}
            testID="open-replay"
          >
            <View style={styles.picture}>
              <Image
                source={replay}
                style={styles.filled}
                resizeMode="cover"
                fadeDuration={0}
                accessibilityIgnoresInvertColors
              />
            </View>
            <Shade />
            <View style={[styles.tags, { top: 14 * fit, start: 14 * fit, gap: 6 * fit }]}>
              {isNew ? null : (
                <Tag text={t(last?.moment === 'turn' ? 'driving.last.now' : 'driving.last.when')} />
              )}
              <Tag text={t('driving.example')} />
            </View>
            <View style={[styles.foot, { padding: 18 * fit, gap: 12 * fit }]}>
              <View style={styles.grows}>
                <AppText style={styles.wordsTitle}>{title}</AppText>
                <AppText style={[styles.wordsLine, (isNew || denied) && styles.example]}>
                  {line}
                </AppText>
              </View>
              <View
                style={[
                  styles.play,
                  {
                    width: sizes.play * fit,
                    height: sizes.play * fit,
                    borderRadius: (sizes.play / 2) * fit,
                  },
                ]}
              >
                <Svg width={26 * fit} height={26 * fit} viewBox="0 0 30 30">
                  <Path
                    d="M9 5.600a1.600 1.600 0 0 1 2.400-1.400l14 8.900a1.900 1.900 0 0 1 0 3.300l-14 8.900a1.600 1.600 0 0 1-2.400-1.400z"
                    fill={night.ground}
                  />
                </Svg>
              </View>
            </View>
          </Pressable>

          {isNew ? null : (
            <View
              style={[styles.dark, corner, { paddingTop: 18 * fit, paddingBottom: 14 * fit }]}
              testID="traffic-eye-card"
            >
              <View style={{ paddingHorizontal: 18 * fit, gap: 2 * fit }}>
                <AppText accessibilityRole="header" style={styles.darkTitle}>
                  {t('driving.eye.title')}
                </AppText>
                <AppText style={styles.darkLine}>{t('driving.eye.line')}</AppText>
              </View>
              <TrafficEye />
            </View>
          )}

          <View style={[styles.next, { gap: 10 * fit, paddingHorizontal: 4 * fit }]}>
            <Icon icon={ShieldCheck} colour={look.ink} size={22} />
            <AppText style={[styles.quiet, styles.grows]}>{t('driving.private')}</AppText>
          </View>
        </View>

        <View style={{ marginTop: 28 * fit }}>
          <StagesRoad
            onDrive={prepare}
            onStage={({ id }) => {
              router.push({ pathname: '/driving/stage', params: { id } });
            }}
          />
        </View>
        <SketchSwitch isNew={isNew} />
      </ScrollView>
      <BookFooter
        label={t('driving.prepare')}
        quiet={t('driving.nextIs', { moment: t(`driving.moments.${moment}`) })}
        onPress={prepare}
        testID="prepare-drive"
      />
    </View>
  );
}

/** Only in the sketch: the page of a learner who has never driven, and back. */
function SketchSwitch({ isNew }: { isNew: boolean }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        showLearner(isNew ? 'onTheWay' : 'new');
      }}
      style={({ pressed }) => [
        styles.switch,
        {
          minHeight: minTouchSize * fit,
          borderRadius: 16 * fit,
          marginTop: 34 * fit,
          marginHorizontal: pageMargin * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="sketch-switch"
    >
      <AppText style={styles.quiet}>
        {t(isNew ? 'driving.sketch.onTheWay' : 'driving.sketch.new')}
      </AppText>
    </Pressable>
  );
}

/** The dark at the foot of the picture, on which its words stand. */
function Shade() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id="shade" x1="0.5" y1="0.3" x2="0.18" y2="1">
          <Stop offset="0.3" stopColor={night.ground} stopOpacity={0} />
          <Stop offset="0.9" stopColor={night.ground} stopOpacity={0.94} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#shade)" />
    </Svg>
  );
}

function Tag({ text }: { text: string }) {
  const fit = useFit();
  return (
    <View style={[styles.tag, { borderRadius: 12 * fit, paddingHorizontal: 10 * fit }]}>
      <AppText style={styles.tagText}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  dark: {
    minHeight: 200,
    overflow: 'hidden',
    backgroundColor: night.ground,
    boxShadow: '0 8px 24px rgba(13, 26, 46, 0.22)',
  },
  picture: {
    width: '100%',
    aspectRatio: 1080 / 765,
  },
  filled: {
    width: '100%',
    height: '100%',
  },
  tags: {
    position: 'absolute',
    flexDirection: 'row',
  },
  tag: {
    backgroundColor: 'rgba(13, 26, 46, 0.78)',
    paddingVertical: 3,
  },
  tagText: {
    color: night.text,
    fontSize: 13,
    lineHeight: 18,
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    boxShadow: '0 6px 22px rgba(0, 0, 0, 0.35)',
  },
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  wordsTitle: {
    color: night.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  wordsLine: {
    color: night.missed,
    fontSize: fontSizes.body,
  },
  example: {
    color: night.muted,
  },
  darkTitle: {
    color: night.text,
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  darkLine: {
    color: night.muted,
    fontSize: fontSizes.small,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  quiet: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  switch: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colours.divider,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
