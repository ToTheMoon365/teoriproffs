// How a drive went, in short (EP-024): the signs of what there is to practise,
// the most dangerous first, or a green check when there is nothing.
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useFit } from '../../../design/fit';
import { Icon } from '../../../design/Icon';
import { meaningColours } from '../../../design/tokens';
import type { Result } from '../results';
import { pictureOf } from '../signs';

/** So many signs stand there at most, and how large each is, in dp at a fit of 1. */
const most = 3;
const size = 32;

/** What the row of a drive says: how it went, or that the phone still reads it. */
export function useWent() {
  const { t } = useTranslation();
  return (result: Result | undefined, reads: boolean): string => {
    if (result === undefined) return t(reads ? 'driving.reads' : 'driving.drives.see');
    const count = result.practise.length;
    return count === 0 ? t('driving.drives.well') : t('driving.verdict.practise', { count });
  };
}

export function Went({ result }: { result: Result | undefined }) {
  const fit = useFit();
  if (result === undefined) return null;
  const { practise } = result;
  const side = size * fit;
  if (practise.length === 0) {
    return (
      <View style={[styles.check, { width: side, height: side, borderRadius: side / 2 }]}>
        <Icon icon={Check} colour={meaningColours.good.ink} size={18} strokeWidth={3} />
      </View>
    );
  }
  return (
    <View style={[styles.signs, { gap: 6 * fit }]}>
      {practise.slice(0, most).map((picture, i) => (
        <SvgXml key={i} xml={pictureOf(picture)} width={side} height={side} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  signs: { flexDirection: 'row', alignItems: 'center' },
  check: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: meaningColours.good.ground,
  },
});
