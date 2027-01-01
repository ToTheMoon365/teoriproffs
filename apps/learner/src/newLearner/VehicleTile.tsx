import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import { onSky, stepLook } from '../steps/stepLook';
import { packageArt } from '../welcome/art';

import type { Vehicle } from './vehicles';

/** In dp at a fit of 1: a tile, its drawing, and the check of the one that is here. */
const sizes = { high: 98, round: 18, art: 42, check: 22 } as const;
/** How much shows of a package that comes later. */
const faded = 0.5;

/** A package of the app (D-129): its vehicle and its name. The one that is here stands on white with a check, and the others are faint until they come. */
export function VehicleTile({
  vehicle,
  isHere,
  width,
  flat = false,
}: {
  vehicle: Vehicle;
  isHere: boolean;
  width: number;
  /** Whether it stands on white already, and casts no shadow. */
  flat?: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.tile,
        { width, minHeight: sizes.high * fit, borderRadius: sizes.round * fit },
        isHere ? [styles.here, flat ? undefined : onSky] : { opacity: faded },
      ]}
    >
      <SvgXml
        xml={packageArt[vehicle].xml}
        width={Math.min(width - 28 * fit, 88 * fit)}
        height={sizes.art * fit}
      />
      <AppText
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={[styles.name, { marginTop: 6 * fit }]}
      >
        {t(`welcome.packages.${vehicle}`)}
      </AppText>
      {isHere ? (
        <View
          style={[
            styles.check,
            {
              top: -7 * fit,
              end: -5 * fit,
              width: sizes.check * fit,
              height: sizes.check * fit,
              borderRadius: (sizes.check / 2) * fit,
            },
          ]}
        >
          <Icon icon={Check} size={14} strokeWidth={3} colour={colours.onAccent} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  here: { borderWidth: 2, borderColor: stepLook.ink, backgroundColor: colours.surface },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  check: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: stepLook.ink,
  },
});
