// Where the words of a part come from (D-158, D-242): a small box at its end that is out
// of the way of the reading. It opens the sources, each with the way to its wording (S10).
import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@teoriproffs/content-schema';
import BookMarked from 'lucide-react-native/icons/book-marked';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import FileText from 'lucide-react-native/icons/file-text';
import Scale from 'lucide-react-native/icons/scale';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { PressGround } from '../../design/PressGround';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { colours, minTouchSize } from '../../design/tokens';
import { provisionOf } from '../../practice/legalBasis';
import { bookColours } from '../bookColours';
import { isRule } from '../SourceLine';

import type { Look } from './looks';

interface SourceBoxProps {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
  look: Look;
  /** The room over it, in dp. */
  over?: number;
}

export function SourceBox({
  sources,
  provisions,
  onOpenProvision,
  look,
  over = 34,
}: SourceBoxProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('book.sourceCount', { count: sources.length })}
        onPress={() => {
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.box,
          {
            minHeight: minTouchSize * fit,
            marginTop: over * fit,
            gap: 9 * fit,
            borderRadius: 15 * fit,
            paddingStart: 13 * fit,
            paddingEnd: 16 * fit,
            backgroundColor: pressed ? look.boxPressed : look.box,
          },
        ]}
        testID="source-box"
      >
        <Icon icon={BookMarked} colour={look.ink} size={19} />
        <AppText style={[styles.label, { color: look.ink }]}>{t('book.sources')}</AppText>
      </Pressable>
      <Sheet
        open={open}
        onClose={close}
        title={t('book.sources')}
        line={t('book.sourcesLine')}
        ground={sheetGroundOf(bookColours)}
        quiet={{ label: t('book.meaning.close'), onPress: close, testID: 'sources-close' }}
        toRead
        testID="sources-sheet"
      >
        <View style={{ marginTop: 10 * fit }}>
          {sources.map((source) => (
            <Source
              key={formatSourceReference(source)}
              source={source}
              provision={provisionOf(provisions, source)}
              onOpen={(id) => {
                close();
                onOpenProvision(id);
              }}
            />
          ))}
        </View>
      </Sheet>
    </>
  );
}

/** A source: its section, which one looks for in a law, over its name, and its page the other way round. */
function Source({
  source,
  provision,
  onOpen,
}: {
  source: SourceReference;
  provision: Provision | undefined;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = provision?.short ?? source.name;
  const rule = isRule(source);
  const row = [styles.source, { gap: 14 * fit, minHeight: 62 * fit }];
  const words = (
    <>
      <View style={[styles.sign, { width: 38 * fit, height: 38 * fit, borderRadius: 13 * fit }]}>
        <Icon icon={rule ? Scale : FileText} colour={bookColours.ink} size={19} />
      </View>
      <View style={styles.names}>
        <ContentText language="sv" style={styles.name}>
          {rule ? name : source.section}
        </ContentText>
        <ContentText language="sv" style={styles.section}>
          {rule ? source.section : name}
        </ContentText>
      </View>
    </>
  );
  if (provision === undefined) return <View style={row}>{words}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={formatSourceReference(source)}
      accessibilityHint={t('practice.openProvision')}
      onPress={() => {
        onOpen(provision.id);
      }}
      style={row}
      testID={`source-${provision.id}`}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={-10} top={2} bottom={2} />
          {words}
          <Icon icon={ChevronRight} directional colour={colours.mutedText} size={20} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sign: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  names: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  section: {
    fontSize: 14,
    lineHeight: 20,
    color: colours.mutedText,
  },
});
