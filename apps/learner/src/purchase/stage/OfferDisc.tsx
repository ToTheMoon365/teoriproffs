import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { SvgXml } from 'react-native-svg';

import book from '../../../assets/plan/book.webp';
import exam from '../../../assets/plan/exam.webp';
import practice from '../../../assets/plan/practice.webp';
import wheel from '../../../assets/purchase/drive.webp';
import gauge from '../../../assets/purchase/gauge.webp';
import shield from '../../../assets/purchase/shield.webp';
import signs from '../../../assets/purchase/signs.webp';
import sim from '../../../assets/purchase/sim.webp';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { VerdictMark } from '../../exam/VerdictMark';
import { partColours, progressColours } from '../../home/parts';
import type { RingSizes } from '../../part/RingPage';
import { RoundDisc } from '../../part/RoundDisc';
import { settingsColours } from '../../settings/settingsLook';
import { coachAvatar } from '../../welcome/art';
import type { Told } from '../taste';
import type { Followed } from '../wayMotion';

import type { OfferThing } from './offerRow';
import { islandIn, WayIsland } from './WayIsland';

const things: Readonly<Record<Exclude<Told, 'coach'>, ImageSourcePropType>> = {
  book,
  signs,
  practice,
  exam,
  sim,
  drive: wheel,
  progress: gauge,
};
/** How wide each is drawn on its disc, and the check at the foot of the disc, against the width of the disc. */
const shares = { thing: 0.8, sim: 0.92, coach: 0.66, check: 0.25 } as const;
/** How wide the island of the way is, against the ring, over whose edge it goes a little. */
const islandWide = 0.97;
/** The look of the guarantee, in the green of what goes well. */
const safe = { tint: '#e3f4e9', pill: '#c8ead4' } as const;

/** One thing of Hela vägen in the ring of its page (S28, WP-258). Where the learner has access, each part has a check. */
export function OfferDisc({
  thing,
  sizes: { ring, disc },
  opening,
  has,
}: {
  thing: OfferThing;
  sizes: RingSizes;
  /** How far the way has opened. */
  opening: Followed;
  has: boolean;
}) {
  const fit = useFit();
  if (thing.kind === 'way') {
    const side = (islandWide * ring) / islandIn.wide;
    return (
      <View style={{ transform: [{ translateY: (0.5 - islandIn.middle) * side }] }}>
        <WayIsland side={side} opening={opening} />
      </View>
    );
  }
  if (thing.kind !== 'part') {
    return (
      <RoundDisc size={disc} look={safe}>
        <Thing source={shield} side={shares.thing * disc} />
      </RoundDisc>
    );
  }
  const { part } = thing;
  const check = shares.check * disc;
  const look =
    part === 'coach' ? settingsColours : part === 'progress' ? progressColours : partColours[part];
  return (
    <RoundDisc size={disc} look={look}>
      {part === 'coach' ? (
        <SvgXml xml={coachAvatar} width={shares.coach * disc} height={shares.coach * disc} />
      ) : (
        <Thing source={things[part]} side={(part === 'sim' ? shares.sim : shares.thing) * disc} />
      )}
      {has ? (
        <View
          style={[styles.check, { width: check, height: check, borderRadius: check / 2 }]}
          testID={`has-${part}`}
        >
          <VerdictMark passed size={(0.62 * check) / fit} />
        </View>
      ) : null}
    </RoundDisc>
  );
}

function Thing({ source, side }: { source: ImageSourcePropType; side: number }) {
  return <Image source={source} fadeDuration={0} style={{ width: side, height: side }} />;
}

const styles = StyleSheet.create({
  check: {
    position: 'absolute',
    right: '7%',
    bottom: '12%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.16)',
  },
});
