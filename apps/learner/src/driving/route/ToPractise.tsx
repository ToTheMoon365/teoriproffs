// What there is to practise after a drive (EP-024): the most dangerous first, each
// with its sign and what the phone measured. When there is nothing, it says that.
// What does not count stands under it, because whoever waits at a red light or in
// a queue drives right.
import type { Notice } from '@teoriproffs/simulator/route';
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { SoftRow } from '../../part/SoftRow';

import { pictureOfNotice } from './lessons';
import { noticeWords } from './noticeWords';
import type { Round } from './round';
import { metPictures, pictureOf } from './signs';

const look = partColours.drive;
/** How large the sign of a row is, in dp. */
const sign = 44;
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
      <View style={{ marginTop: 10 * fit, gap: 10 * fit }} testID="to-practise">
        {practise.length === 0 ? (
          <SoftRow
            white
            look={look}
            art={<WentWell />}
            title={t('driving.verdict.good')}
            line={t('driving.verdict.goodLine')}
            onPress={undefined}
            testID="went-well"
          />
        ) : (
          practise.slice(0, mostToPractise).map(({ notice, others }, i) => {
            const { title, line } = noticeWords(notice, t);
            const more = others === 0 ? [] : [t('driving.look.more', { count: others })];
            return (
              <SoftRow
                key={`${notice.kind}-${String(notice.at)}`}
                white
                look={look}
                art={
                  <SvgXml
                    xml={pictureOf(pictureOfNotice(notice))}
                    width={sign * fit}
                    height={sign * fit}
                  />
                }
                title={title}
                line={[line, ...more].join(' ')}
                onPress={() => {
                  onNotice(notice);
                }}
                testID={`practise-${String(i + 1)}`}
              />
            );
          })
        )}
      </View>
      <Waited held={held} />
    </>
  );
}

function WentWell() {
  const fit = useFit();
  const { ground, ink } = meaningColours.good;
  return (
    <View
      style={[
        styles.check,
        {
          width: sign * fit,
          height: sign * fit,
          borderRadius: (sign / 2) * fit,
          backgroundColor: ground,
        },
      ]}
    >
      <Icon icon={Check} colour={ink} size={24} strokeWidth={2.8} />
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
      style={[styles.waited, { gap: 10 * fit, marginTop: 14 * fit, paddingHorizontal: 6 * fit }]}
      accessible
      testID="waited"
    >
      <SvgXml xml={metPictures.signals} width={13 * fit} height={22 * fit} />
      <AppText style={styles.said}>{t('driving.verdict.held', { waited })}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  check: { alignItems: 'center', justifyContent: 'center' },
  waited: { flexDirection: 'row', alignItems: 'center' },
  said: { flex: 1, color: look.ink, fontSize: 15, lineHeight: 21 },
});
