// The bar at the top of the pages of a part, such as Vägmärken and Simulator:
// back, the part's tag, and at the end a round tool where the page has one,
// such as the search of the road signs.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { partColours, type Part } from '../home/parts';
import { QuestionTop } from '../practice/QuestionTop';

import { BookBar, PartTag } from './BookBar';

interface PartBarProps {
  part: Exclude<Part, 'plan'>;
  scrolled: boolean;
  onBack: () => void;
  /** The round tool at the end of the bar. */
  tool?: ReactNode;
  /** Whether what lies under the bar shows through, as a map in full screen does. */
  clear?: boolean;
}

export function PartBar({ part, scrolled, onBack, tool, clear = false }: PartBarProps) {
  const { t } = useTranslation();
  const { pill, ink } = partColours[part];
  return (
    <BookBar kind="back" scrolled={scrolled} onPress={onBack} clear={clear}>
      <QuestionTop
        heading={
          <View style={styles.tag}>
            <PartTag label={t(`home.parts.${part}`)} pill={pill} ink={ink} />
          </View>
        }
        tools={tool}
      />
    </BookBar>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignItems: 'flex-start',
  },
});
