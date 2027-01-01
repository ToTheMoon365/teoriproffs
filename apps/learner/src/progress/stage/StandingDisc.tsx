import Lock from 'lucide-react-native/icons/lock';
import { Image, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { colours } from '../../design/tokens';
import { PassRing } from '../../part/PassRing';
import { ringShares } from '../../part/ringLayout';
import { RingPill, type RingSizes } from '../../part/RingPage';
import { RoundDisc } from '../../part/RoundDisc';
import { areaThing } from '../../practice/things';
import { largeThings } from '../../signpost/pictures';
import { progressLook as look } from '../progressLook';

import type { StandingInRow } from './standings';

/** How large each thing is on its disc, against the width of the disc. */
const shares = { area: 0.62, gauge: 0.86, mark: 0.25, figure: 0.3, of: 0.085 } as const;

/** How the learner stands in the whole test, or in a test area (S16, WP-258): a ring of its own, against the pass mark, round a figure or the thing of the area. */
export function StandingDisc({ of, sizes }: { of: StandingInRow; sizes: RingSizes }) {
  const fit = useFit();
  const { ring, disc } = sizes;
  return (
    <PassRing
      size={ring}
      thick={ringShares.thick * ring}
      share={of.share}
      pass={of.pass}
      look={look}
      colour={look.mark}
    >
      <RoundDisc size={disc} look={look}>
        {of.kind === 'area' ? (
          <Image
            source={areaThing(of.area.id).large}
            fadeDuration={0}
            resizeMode="contain"
            style={[styles.thing, { width: shares.area * disc, height: shares.area * disc }]}
          />
        ) : of.figure === undefined ? (
          <Image
            source={largeThings.progress}
            fadeDuration={0}
            resizeMode="contain"
            style={[
              { width: shares.gauge * disc, height: shares.gauge * disc },
              of.locked && styles.pale,
            ]}
          />
        ) : (
          <>
            <AppText
              maxFontSizeMultiplier={1}
              style={[
                styles.figure,
                {
                  fontSize: (shares.figure * disc) / fit,
                  lineHeight: (1.1 * shares.figure * disc) / fit,
                },
              ]}
            >
              {of.figure.value}
            </AppText>
            <AppText
              maxFontSizeMultiplier={1}
              style={[
                styles.of,
                {
                  fontSize: (shares.of * disc) / fit,
                  lineHeight: (1.4 * shares.of * disc) / fit,
                  color: look.ink,
                },
              ]}
            >
              {of.figure.of}
            </AppText>
          </>
        )}
        {of.kind === 'test' && of.locked ? (
          <View
            style={[
              styles.mark,
              {
                width: shares.mark * disc,
                height: shares.mark * disc,
                borderRadius: (shares.mark * disc) / 2,
              },
            ]}
          >
            <Icon
              icon={Lock}
              colour={look.ink}
              size={(0.46 * shares.mark * disc) / fit}
              strokeWidth={2.4}
            />
          </View>
        ) : null}
      </RoundDisc>
      {of.pill === undefined ? null : (
        <View style={[styles.pill, { top: ring - 20 * fit }]}>
          <RingPill ink={look.ink}>{of.pill}</RingPill>
        </View>
      )}
    </PassRing>
  );
}

const styles = StyleSheet.create({
  // A little over the middle, clear of the pill at the foot of the ring.
  thing: { marginBottom: '6%' },
  pale: { opacity: 0.5 },
  figure: { fontWeight: '600', letterSpacing: -2 },
  of: { fontWeight: '600', textAlign: 'center' },
  mark: {
    position: 'absolute',
    right: '7%',
    bottom: '12%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.16)',
  },
  pill: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
