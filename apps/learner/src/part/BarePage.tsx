// A page that has little to show (WP-258), such as while the app reads the
// session: the ground of its part and the bar, and a few words in the middle.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { groundOf } from './ground';
import { PageBar } from './PageBar';

export function BarePage({
  look,
  title,
  line = '',
  says,
  onBack,
  testID,
  children,
}: {
  look: PartColours;
  title: string;
  line?: string;
  /** What the page says, in its middle. */
  says?: string;
  onBack: () => void;
  testID: string;
  children?: ReactNode;
}) {
  const { direction, language } = useLanguage();
  const fit = useFit();
  return (
    <View style={[styles.page, { direction }, groundOf(look)]} testID={testID}>
      <View style={[StyleSheet.absoluteFill, styles.middle, { padding: pageMargin * fit }]}>
        {says === undefined ? null : (
          <AppText textBreakStrategy="balanced" variant="muted" style={styles.says}>
            {says}
          </AppText>
        )}
        {children}
      </View>
      <PageBar
        look={look}
        title={{ text: title, language }}
        line={line}
        onPress={onBack}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
  middle: { alignItems: 'center', justifyContent: 'center' },
  says: { textAlign: 'center' },
});
