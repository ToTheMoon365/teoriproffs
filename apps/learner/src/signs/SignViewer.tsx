// The signs of a page that is not Vägmärken itself, along the road (WP-258,
// SWR-APP-281): the hits of a search, or the signs of a round that has ended.
// It lies over that page, begins with the sign that the learner pressed, and
// shows a sign as Vägmärken does, with all that there is to know about it.
import type { Provision } from '@teoriproffs/content-schema';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  BackHandler,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { partColours } from '../home/parts';
import type { ShownText } from '../i18n/contentText';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { useRising } from '../part/rising';
import { rooms } from '../part/rooms';

import { inRow, type SignFacts } from './signFacts';
import { signsLayout } from './stage/layout';
import { RoadView } from './stage/RoadView';
import { apart } from './stage/standing';
import { useStage } from './stage/useStage';

const look = partColours.signs;

interface SignViewerProps {
  /** The signs along the road, in their order. */
  signs: readonly StoredRoadSign[];
  /** The ID of the sign that it opens with, or undefined while it is closed. */
  shown: string | undefined;
  /** Which signs these are, and how many. */
  title: ShownText;
  line: string;
  facts: SignFacts;
  provisions: readonly Provision[];
  onClose: () => void;
}

export function SignViewer({ shown, onClose, ...page }: SignViewerProps) {
  const { shown: up, there } = useRising(shown);
  // The phone's Back closes it, and not the page under it.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const open = shown !== undefined;
  useFocusEffect(
    useCallback(() => {
      if (!open) return undefined;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        close.current();
        return true;
      });
      return () => {
        listener.remove();
      };
    }, [open]),
  );
  if (there === undefined) return null;
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.page,
        {
          // It is there before the signs under it have gone.
          opacity: up.interpolate({
            inputRange: [0, 0.4],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          }),
        },
      ]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}
      testID="sign-viewer"
    >
      <Viewer key={there} first={there} onClose={onClose} {...page} />
    </Animated.View>
  );
}

function Viewer({
  signs,
  first,
  title,
  line,
  facts,
  provisions,
  onClose,
}: Omit<SignViewerProps, 'shown'> & { first: string }) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = signsLayout(screen, bars, fit, fontScale);
  const row = { id: 'viewer', signs: inRow(signs, facts) };
  const at = Math.max(
    0,
    row.signs.findIndex(({ sign }) => sign.id === first),
  );
  const moving = useStage({ row, at }, apart * layout.size);
  return (
    <>
      <ScrollView
        scrollEnabled={layout.height > screen.height + 1}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          height: layout.height,
          paddingTop: bars.top + rooms.bar * fit,
        }}
      >
        <RoadView
          moving={moving}
          layout={layout}
          width={screen.width}
          facts={facts}
          provisions={provisions}
        />
      </ScrollView>
      <View style={styles.top} pointerEvents="box-none">
        <PageBar look={look} title={title} line={line} onPress={onClose} testID="viewer" />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  page: groundOf(look),
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
});
