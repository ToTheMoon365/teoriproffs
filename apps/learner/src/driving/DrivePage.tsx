// What the pages of a drive share (EP-024): the bar of the part, the page that
// scrolls under it, and the way on at the foot.
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookBar, PartTag } from '../book/BookBar';
import { PartBar } from '../book/PartBar';
import { useFit } from '../design/fit';
import { colours, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

/** The widest that a page is, in dp, so that its cards stay cards on a tablet. */
export const widest = 520;

export function DrivePage({
  after = false,
  foot,
  children,
  testID,
}: {
  /** Whether the drive is over, when the only way back is to the door. */
  after?: boolean;
  foot?: ReactNode;
  children: ReactNode;
  testID: string;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const [scrolled, setScrolled] = useState(false);
  const { pill, ink } = partColours.drive;
  return (
    <View style={[styles.screen, { direction }]} testID={testID}>
      {after ? (
        <BookBar
          kind="close"
          label={t('driving.close')}
          scrolled={scrolled}
          onPress={() => {
            router.dismissTo('/driving');
          }}
        >
          <PartTag label={t('home.parts.drive')} pill={pill} ink={ink} />
        </BookBar>
      ) : (
        <PartBar
          part="drive"
          scrolled={scrolled}
          onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/driving');
          }}
        />
      )}
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { maxWidth: widest * fit, paddingTop: 14 * fit, paddingBottom: spacing.xl * fit },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        {children}
      </ScrollView>
      {foot}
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
});
