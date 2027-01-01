// S47 The rest of a road sign (D-189, D-196, SWR-APP-281, WP-258), in a sheet
// over the road, over the hits of a search or over the end of a round: its code
// and its group, how well the learner knows it, what it means, aloud too, the
// law behind it, and the signs that this learner easily takes it for. One of
// those opens beside the sign, and the law too, and Klar goes back to the sign
// (SWR-APP-282).
import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@teoriproffs/content-schema';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import Scale from 'lucide-react-native/icons/scale';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sourceGroups } from '../book/SourceLine';
import { AppText } from '../design/AppText';
import { Aside } from '../design/Aside';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { toPage } from '../design/pageMotion';
import { mostSheetHeight, SheetFrame, sheetGround } from '../design/Sheet';
import { colours, pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { Foot } from '../part/Foot';
import { SoftRow } from '../part/SoftRow';
import { provisionOf, provisionsOf, rulesFirst } from '../practice/legalBasis';
import { ProvisionWording } from '../practice/ProvisionWording';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';

import { lookAlikes, type RowSign, type SignFacts } from './signFacts';
import { SignPair } from './SignPair';
import { SignPicture } from './SignPicture';
import { inkOfSignState, SignStateSymbol, useSignStateWord } from './SignState';

const look = partColours.signs;

/** The least height of the sheet in dp at a fit of 1. What opens beside the sign has room in it, and scrolls when it is longer. */
const least = 440;

/** What opens beside the sign: another sign to compare it with, or the wording of the law. */
type Beside = { kind: 'pair'; other: StoredRoadSign } | { kind: 'law' };

interface SignSheetProps {
  /** The sign that it is about, or undefined while it is closed. */
  item: RowSign | undefined;
  facts: Pick<SignFacts, 'open' | 'answers' | 'records'>;
  /** The wording of the law in the release on the device. */
  provisions: readonly Provision[];
  onClose: () => void;
}

export function SignSheet({ item, facts, provisions, onClose }: SignSheetProps) {
  const open = item !== undefined;
  // The sheet keeps what it shows while it goes out, and opens with the sign itself.
  const [kept, setKept] = useState(item);
  const [beside, setBeside] = useState<Beside>();
  if (open && kept !== item) setKept(item);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setBeside(undefined);
  }
  const back = () => {
    setBeside(undefined);
  };
  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      onBack={beside === undefined ? onClose : back}
      testID="sign-sheet"
    >
      {kept === undefined ? null : (
        <Pages
          key={kept.sign.id}
          item={kept}
          beside={beside}
          facts={facts}
          provisions={provisions}
          onBeside={setBeside}
          onDone={beside === undefined ? onClose : back}
        />
      )}
    </SheetFrame>
  );
}

interface PagesProps extends Pick<SignSheetProps, 'facts' | 'provisions'> {
  item: RowSign;
  beside: Beside | undefined;
  onBeside: (beside: Beside) => void;
  onDone: () => void;
}

/** The sign, and what opens beside it, over one button. */
function Pages({ item, beside, facts, provisions, onBeside, onDone }: PagesProps) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const still = useReducedMotion();
  const most = mostSheetHeight(window.height, insets.top, fit);
  // What stood beside the sign stays there, out of sight, so that it can leave as it came.
  const [last, setLast] = useState(beside);
  if (beside !== undefined && beside !== last) setLast(beside);
  /** The way from the sign, 0, to what opens beside it, 1. */
  const move = useSharedValue(0);
  const onSign = beside === undefined;
  useEffect(() => {
    move.set(toPage(onSign ? 0 : 1, still));
  }, [onSign, move, still]);
  const room = {
    paddingTop: spacing.l * fit,
    paddingHorizontal: pageMargin * fit,
    paddingBottom: spacing.m * fit,
  };
  return (
    <View style={[sheetGround(fit), { minHeight: Math.min(least * fit, most), maxHeight: most }]}>
      <View style={styles.pages}>
        <Aside move={move} at={0} shown={onSign} inFlow>
          <ScrollView
            contentContainerStyle={room}
            overScrollMode="never"
            alwaysBounceVertical={false}
          >
            <About item={item} facts={facts} provisions={provisions} onBeside={onBeside} />
          </ScrollView>
        </Aside>
        {last === undefined ? null : (
          <Aside move={move} at={1} shown={!onSign}>
            <ScrollView
              contentContainerStyle={room}
              overScrollMode="never"
              alwaysBounceVertical={false}
              scrollsChildToFocus={false}
            >
              <BesideSign sign={item.sign} beside={last} provisions={provisions} />
            </ScrollView>
          </Aside>
        )}
      </View>
      <Foot
        look={look}
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        testID={onSign ? 'sign-sheet-done' : 'sign-beside-done'}
      />
    </View>
  );
}

/** Everything about the sign. */
function About({
  item: { sign, group },
  facts,
  provisions,
  onBeside,
}: Pick<PagesProps, 'item' | 'facts' | 'provisions' | 'onBeside'>) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const [notice, setNotice] = useState<string>();
  const state = facts.records.get(sign.id)?.state ?? 'new';
  const name = textIn(sign.name, language);
  const meaning = textIn(sign.meaning, language);
  const alikes = lookAlikes(sign, facts);
  return (
    <>
      <View style={[styles.head, { gap: 14 * fit }]}>
        <SignPicture sign={sign} room={[64, 64]} />
        <View style={styles.fill}>
          <ContentText language={name.language} accessibilityRole="header" style={styles.name}>
            {name.text}
          </ContentText>
          <AppText style={styles.fact}>
            {`${sign.code} · ${textIn(group.category.name, language).text}`}
          </AppText>
        </View>
        <ReadAloudButton
          texts={[name.text, meaning.text]}
          language={meaning.language}
          onNotice={setNotice}
        />
      </View>
      {notice === undefined ? null : (
        <AppText
          accessibilityLiveRegion="polite"
          variant="muted"
          style={{ marginTop: spacing.s * fit }}
          testID="read-aloud-notice"
        >
          {notice}
        </AppText>
      )}
      <ContentText language={meaning.language} style={[styles.meaning, { marginTop: 14 * fit }]}>
        {meaning.text}
      </ContentText>
      {/* A sign without an answer has no state to tell. */}
      {state === 'new' ? null : (
        <View style={[styles.state, { gap: 7 * fit, marginTop: 10 * fit }]}>
          <SignStateSymbol state={state} size={18} />
          <AppText style={[styles.stateWord, { color: inkOfSignState(state) }]} testID="sign-state">
            {stateWord(state)}
          </AppText>
        </View>
      )}
      <Law
        sources={sign.sources}
        provisions={provisions}
        onOpen={() => {
          onBeside({ kind: 'law' });
        }}
      />
      {alikes.length === 0 ? null : (
        <View style={{ marginTop: 18 * fit, gap: 8 * fit }} testID="sign-look-alikes">
          <AppText accessibilityRole="header" style={styles.alikes}>
            {t('signs.sheet.similar')}
          </AppText>
          {alikes.map((other) => (
            <SoftRow
              key={other.id}
              look={look}
              white
              art={
                <View style={[styles.art, { width: 44 * fit }]}>
                  <SignPicture sign={other} room={[44, 42]} />
                </View>
              }
              title={textIn(other.name, language)}
              onPress={() => {
                onBeside({ kind: 'pair', other });
              }}
              testID={`sign-look-alike-${other.id}`}
            />
          ))}
        </View>
      )}
    </>
  );
}

/** The law behind the sign, whose wording opens beside it. */
function Law({
  sources: cited,
  provisions,
  onOpen,
}: {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const sources = rulesFirst(cited);
  const first = sourceGroups(sources, provisions)[0];
  const section = first?.sections[0]?.source.section;
  if (first === undefined || section === undefined) return null;
  if (!sources.some((source) => provisionOf(provisions, source) !== undefined)) return null;
  const others = sources.length - 1;
  const references = sources.map((source) => formatSourceReference(source));
  return (
    <View style={{ marginTop: 16 * fit }}>
      <SoftRow
        look={look}
        white
        art={
          <View style={[styles.art, { width: 44 * fit }]}>
            <Icon icon={Scale} colour={look.ink} size={22} />
          </View>
        }
        title={{ text: first.name, language: 'sv' }}
        line={others === 0 ? section : `${section} ${t('practice.moreSources', { count: others })}`}
        spoken={
          others === 0
            ? references.join('')
            : t('practice.sourcesSpoken', { sources: references.join(', ') })
        }
        onPress={onOpen}
        testID="practice-sources"
      />
    </View>
  );
}

/** The two signs side by side, or the wording of the law behind the sign. */
function BesideSign({
  sign,
  beside,
  provisions,
}: {
  sign: StoredRoadSign;
  beside: Beside;
  provisions: readonly Provision[];
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  if (beside.kind === 'pair') {
    return (
      <>
        <AppText accessibilityRole="header" style={styles.name}>
          {t('signs.sheet.pair')}
        </AppText>
        <SignPair
          signs={[{ sign }, { sign: beside.other }]}
          language={language}
          testID="sign-pair"
        />
      </>
    );
  }
  const cited = provisionsOf(sign.sources, provisions);
  const [first, ...more] = cited;
  return (
    <>
      <AppText accessibilityRole="header" style={[styles.name, { marginBottom: 2 * fit }]}>
        {more.length > 0 || first === undefined ? t('practice.legalBasis') : first.section}
      </AppText>
      <ProvisionWording provisions={cited} look={look} />
    </>
  );
}

const styles = StyleSheet.create({
  pages: { flexGrow: 1, flexShrink: 1, overflow: 'hidden' },
  fill: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  fact: { color: look.ink, fontSize: 14, lineHeight: 20 },
  meaning: { fontSize: 16.5, lineHeight: 25 },
  state: { flexDirection: 'row', alignItems: 'center' },
  stateWord: { fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  alikes: { color: colours.text, fontSize: 15.5, lineHeight: 21, fontWeight: '600' },
  art: { alignItems: 'center', justifyContent: 'center' },
});
