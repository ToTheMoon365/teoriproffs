import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fit, useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { BarGround } from './BarGround';
import { groundOf } from './ground';
import { PageBar } from './PageBar';
import { rooms } from './rooms';

/** The widest that the rows and the texts get, in dp at a fit of 1, as on a tablet. */
export const widest = 560;

/** The room round what a page scrolls, in dp of the phone: under its bar, over its foot and at its sides. */
interface Room {
  paddingTop: number;
  paddingBottom: number;
  paddingHorizontal: number;
}

export interface ScrollPageProps {
  look: PartColours;
  title: string;
  /** One line on the page, under its title. */
  line: string;
  /** What stands at the end of the bar. */
  tools?: ReactNode;
  /** What Back does, for a page that a deep link may have opened alone: it then shows this one. */
  under: '/' | '/settings' | '/plan' | '/progress';
  /** What stands still at the foot, such as a button. */
  foot?: ReactNode;
  /** What the page scrolls, with this room round it. */
  children: (room: Room) => ReactNode;
  testID: string;
}

/** A page that scrolls (WP-258): the ground of its part, one bar that says where the learner is, and what goes away under it. */
export function ScrollPage(page: ScrollPageProps) {
  return (
    <Fit>
      <Page {...page} />
    </Fit>
  );
}

function Page({ look, title, line, tools, under, foot, children, testID }: ScrollPageProps) {
  const { direction, language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { width, height } = useSafeAreaFrame();
  const { top, bottom } = useSafeAreaInsets();
  const [footHeight, setFootHeight] = useState(0);
  const bar = top + rooms.bar * fit;
  return (
    <View style={[styles.page, groundOf(look), { direction }]} testID={testID}>
      {children({
        paddingTop: bar + 14 * fit,
        paddingBottom: foot === undefined ? bottom + 32 * fit : footHeight + 8 * fit,
        paddingHorizontal: Math.max(pageMargin * fit, (width - widest * fit) / 2),
      })}
      <View style={styles.bar} pointerEvents="box-none">
        <BarGround look={look} high={bar} tall={height} fit={fit} />
        <PageBar
          look={look}
          title={{ text: title, language }}
          line={line}
          tools={tools}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace(under);
          }}
          testID={testID}
        />
      </View>
      {foot === undefined ? null : (
        <View
          pointerEvents="box-none"
          style={styles.foot}
          onLayout={({ nativeEvent: { layout } }) => {
            setFootHeight(layout.height);
          }}
        >
          <View pointerEvents="none" style={styles.melts} />
          {foot}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { position: 'absolute', top: 0, start: 0, end: 0 },
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  // What the page scrolls goes away under its foot as softly as under its bar.
  melts: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage: `linear-gradient(180deg, ${colours.background}00, ${colours.background} 30%)`,
  },
});
