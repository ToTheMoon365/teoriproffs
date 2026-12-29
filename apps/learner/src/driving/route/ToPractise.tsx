// What there is to practise after a drive (EP-024), on the light blue of the door:
// the most dangerous first, each with its sign and what the phone measured. When
// there is nothing, it says that. What does not count stands under it, because
// whoever waits at a red light or in a queue drives right.
import type { Notice } from '@teoriproffs/simulator/route';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { heroShape, HeroGround } from '../../practice/HeroCard';

import { pictureOfNotice } from './lessons';
import { noticeWords } from './noticeWords';
import type { Round } from './round';
import { metPictures, pictureOf } from './signs';

const look = partColours.drive;
/** In dp: the sign of a row, and how far from the side of the card its text begins. */
const sizes = { sign: 48, text: 78 };
/** How many things to practise the page and its map show at most. The others stand with their moments. */
export const mostToPractise = 3;

export function ToPractise({
  practise,
  held,
  onNotice,
}: {
  /** As toPractise has it. */
  practise: readonly { readonly notice: Notice; readonly others: number }[];
  held: Round['held'];
  onNotice: (notice: Notice) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <View
        style={[styles.card, heroShape(look, fit), { marginTop: 10 * fit }]}
        testID="to-practise"
      >
        <HeroGround look={look} />
        {practise.length === 0 ? (
          <View
            style={[styles.row, { gap: 14 * fit, padding: 16 * fit }]}
            accessible
            testID="went-well"
          >
            <View
              style={[
                styles.check,
                {
                  width: sizes.sign * fit,
                  height: sizes.sign * fit,
                  borderRadius: (sizes.sign / 2) * fit,
                },
              ]}
            >
              <Icon icon={Check} colour={meaningColours.good.ink} size={26} strokeWidth={2.8} />
            </View>
            <Words title={t('driving.verdict.good')} line={t('driving.verdict.goodLine')} />
          </View>
        ) : (
          practise.slice(0, mostToPractise).map(({ notice, others }, i) => {
            const { title, line } = noticeWords(notice, t);
            const more = others === 0 ? [] : [t('driving.look.more', { count: others })];
            const said = [line, ...more].join(' ');
            return (
              <Pressable
                key={`${notice.kind}-${String(notice.at)}`}
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${said}`}
                onPress={() => {
                  onNotice(notice);
                }}
                style={({ pressed }) => [
                  styles.row,
                  {
                    minHeight: 76 * fit,
                    gap: 14 * fit,
                    paddingVertical: 14 * fit,
                    paddingStart: 16 * fit,
                    paddingEnd: 12 * fit,
                  },
                  pressed && styles.pressed,
                ]}
                testID={`practise-${String(i + 1)}`}
              >
                {i === 0 ? null : (
                  <View style={[styles.line, { start: sizes.text * fit, end: 16 * fit }]} />
                )}
                <SvgXml
                  xml={pictureOf(pictureOfNotice(notice))}
                  width={sizes.sign * fit}
                  height={sizes.sign * fit}
                />
                <Words title={title} line={said} />
                <Icon icon={ChevronRight} directional colour={look.ink} size={22} />
              </Pressable>
            );
          })
        )}
      </View>
      <Waited held={held} />
    </>
  );
}

function Words({ title, line }: { title: string; line: string }) {
  return (
    <View style={styles.grows}>
      <AppText style={styles.title}>{title}</AppText>
      <AppText style={styles.said}>{line}</AppText>
    </View>
  );
}

/** The red lights and the queues, which do not count. */
function Waited({ held }: { held: Round['held'] }) {
  const { t } = useTranslation();
  const fit = useFit();
  const lights = held.filter(({ by }) => by === 'lights').length;
  const queue = Math.round(
    held.reduce((sum, { by, lasted }) => sum + (by === 'traffic' ? lasted : 0), 0) / 60,
  );
  const waited = [
    ...(lights === 0 ? [] : [t('driving.verdict.lights', { count: lights })]),
    ...(queue === 0 ? [] : [t('driving.verdict.queue', { count: queue })]),
  ].join(` ${t('simulator.and')} `);
  if (waited === '') return null;
  return (
    <View
      style={[styles.row, { gap: 10 * fit, marginTop: 14 * fit, paddingHorizontal: 6 * fit }]}
      accessible
      testID="waited"
    >
      <SvgXml xml={metPictures.signals} width={13 * fit} height={22 * fit} />
      <AppText style={[styles.said, styles.grows]}>{t('driving.verdict.held', { waited })}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  check: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontWeight: '600',
  },
  said: {
    color: '#3d5270',
    fontSize: 15,
    lineHeight: 21,
  },
  line: {
    position: 'absolute',
    top: 0,
    height: 1,
    backgroundColor: '#b4cdee',
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
});
