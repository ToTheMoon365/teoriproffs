// S35 Övningskörning, a sketch of the page behind its door on Home (D-149,
// WP-128): drive, see the drive again lit by one's own looks, and drive that
// turn once more. It holds the last drive as a picture to play, how often each
// look came, one thing for the next drive with words for the supervisor, and
// the way to begin. Its numbers are an example (example.ts).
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
import { Button } from '../design/Button';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { filmParams } from '../simulator/roundScope';

import { BeforeSheet } from './BeforeSheet';
import { trains } from './example';
import { LookIcon } from './LookIcon';
import { night } from './night';
import { TrafficEye } from './TrafficEye';

const look = partColours.drive;
/** The widest that the page is, in dp, so that its cards stay cards on a tablet. */
const widest = 520;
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
  const [before, setBefore] = useState(false);
  const corner = { borderRadius: sizes.corner * fit };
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
            paddingHorizontal: pageMargin * fit,
            paddingTop: 14 * fit,
            paddingBottom: spacing.xl * fit,
            gap: spacing.m * fit,
          },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <View style={{ gap: spacing.xs * fit }}>
          <AppText accessibilityRole="header" style={styles.title}>
            {t('driving.title')}
          </AppText>
          <AppText style={styles.muted}>{t('driving.subtitle')}</AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('driving.last.play')}. ${t('driving.last.title')}. ${t('driving.last.line')}.`}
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
            <Tag text={t('driving.last.when')} />
            <Tag text={t('driving.example')} />
          </View>
          <View style={[styles.foot, { padding: 18 * fit, gap: 12 * fit }]}>
            <View style={styles.grows}>
              <AppText style={styles.wordsTitle}>{t('driving.last.title')}</AppText>
              <AppText style={styles.wordsLine}>{t('driving.last.line')}</AppText>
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

        <View
          style={[styles.white, corner, { padding: 18 * fit, gap: 14 * fit }]}
          testID="next-thing"
        >
          <View style={[styles.next, { gap: 14 * fit }]}>
            <View
              style={[styles.sign, { width: 52 * fit, height: 52 * fit, borderRadius: 26 * fit }]}
            >
              <LookIcon of="blind" colour="#a8391f" size={28} />
            </View>
            <View style={styles.grows}>
              <AppText style={styles.quiet}>{t('driving.next.title')}</AppText>
              <AppText accessibilityRole="header" style={styles.what}>
                {t('driving.next.what')}
              </AppText>
            </View>
          </View>
          <View style={[styles.ask, { borderRadius: 18 * fit, padding: 14 * fit, gap: 2 * fit }]}>
            <AppText style={styles.askTitle}>{t('driving.next.supervisor')}</AppText>
            <AppText style={styles.askLine}>{t('driving.next.ask')}</AppText>
          </View>
          <Button
            variant="soft"
            label={t('driving.next.practise')}
            onPress={() => {
              router.push({
                pathname: '/simulator/practice',
                params: filmParams({ kind: 'exercise', exercise: trains }),
              });
            }}
            testID="practise-next"
          />
        </View>

        <View style={[styles.next, { gap: 10 * fit, paddingHorizontal: 4 * fit }]}>
          <Icon icon={ShieldCheck} colour={look.ink} size={22} />
          <AppText style={[styles.quiet, styles.grows]}>{t('driving.private')}</AppText>
        </View>
      </ScrollView>
      <BookFooter
        label={t('driving.start')}
        onPress={() => {
          setBefore(true);
        }}
        testID="start-drive"
      />
      <BeforeSheet
        open={before}
        onClose={() => {
          setBefore(false);
        }}
        onGo={() => {
          setBefore(false);
          router.push('/driving/drive');
        }}
      />
    </View>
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
  darkTitle: {
    color: night.text,
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  darkLine: {
    color: night.muted,
    fontSize: fontSizes.small,
  },
  white: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 18px rgba(30, 42, 59, 0.07)',
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  sign: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffe3da',
  },
  quiet: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  what: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  ask: {
    backgroundColor: look.tint,
  },
  askTitle: {
    color: look.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  askLine: {
    color: colours.text,
    fontSize: fontSizes.body,
  },
});
