// All the signs that a drive met (EP-024), on their posts in a land that one draws
// past with a finger: large, in the order of their groups, each with its name and
// how often they met it. A press opens the sign in Vägmärken.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { imageXml } from '../../content/images';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useRoadSigns } from '../../signs/useRoadSigns';

import { useMomentWords } from './evaluationWords';
import { landSizes, OnPost, roomOf, SignLand } from './SignLand';
import { pictureOf } from './signs';
import { codeOf, keyOf, pictureOn, type SignOnWay } from './signsOn';

const look = partColours.drive;
/** In dp: the room of a sign, the air at the ends of the row, the largest that a sign is, and its upper edge. */
const sizes = { slot: 124, side: 6, sign: 84, top: 36 };
/** No two posts beside each other are as high. */
const lifts = [0, 10, 3, 14, 6];

export function SignsMet({
  signs,
  inPage,
}: {
  signs: readonly SignOnWay[];
  /** How the words stand in the column of the page. The land goes over all of its width. */
  inPage: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { signOf } = useRoadSigns();
  // A sign that neither the package nor the app has a drawing of does not stand there.
  const shown = signs.filter(
    (sign) => pictureOn(sign) !== undefined || signOf(codeOf(sign)) !== undefined,
  );
  if (shown.length === 0) return null;
  return (
    <>
      <View style={inPage}>
        <AppText accessibilityRole="header" style={styles.head}>
          {t('driving.signsMet.title')}
        </AppText>
        <AppText style={styles.muted}>{t('driving.signsMet.line')}</AppText>
      </View>
      <SignLand all={shown.length * sizes.slot * fit} side={sizes.side * fit} testID="signs-met">
        {shown.map((sign, i) => (
          <OnItsPost key={keyOf(sign)} sign={sign} lift={lifts[i % lifts.length] ?? 0} />
        ))}
      </SignLand>
    </>
  );
}

function OnItsPost({ sign, lift }: { sign: SignOnWay; lift: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const { signOf, opens } = useRoadSigns();
  const { farOf } = useMomentWords();
  const { name, limit, times = 0, metres } = sign;
  const known = signOf(codeOf(sign));
  // The sign of the package has only one of the limits.
  const own = limit === undefined && known ? imageXml(known.package, known.image) : undefined;
  const other = pictureOn(sign);
  const picture = own ?? (other === undefined ? '' : pictureOf(other));
  const called = t(`driving.signsMet.names.${name}`, { limit });
  const often = metres === undefined ? t('driving.moment.times', { count: times }) : farOf(metres);
  const top = sizes.top - lift;
  const foot = top + (sizes.sign + roomOf(picture, sizes.sign)[1]) / 2;
  return (
    <Pressable
      disabled={known === undefined}
      accessibilityRole={known === undefined ? 'text' : 'button'}
      accessibilityLabel={`${called}, ${often}`}
      onPress={() => {
        if (known !== undefined) opens(known);
      }}
      style={({ pressed }) => [
        styles.slot,
        { width: sizes.slot * fit, minHeight: landSizes.high * fit },
        pressed && styles.pressed,
      ]}
      testID={`way-sign-${keyOf(sign)}`}
    >
      <OnPost picture={picture} size={sizes.sign} top={top} middle={sizes.slot / 2} />
      <View
        style={[
          styles.plate,
          {
            top: (foot + 7) * fit,
            minHeight: 24 * fit,
            borderRadius: 6 * fit,
            paddingHorizontal: 8 * fit,
          },
        ]}
      >
        <AppText style={styles.often}>{often}</AppText>
      </View>
      <AppText style={[styles.name, { top: (landSizes.ground + 11) * fit }]}>{called}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  slot: {
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  plate: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.22)',
  },
  often: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  name: {
    position: 'absolute',
    start: 2,
    end: 2,
    color: colours.text,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
