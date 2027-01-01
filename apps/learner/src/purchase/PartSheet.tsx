import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import type { Versions } from '../access/versions';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { partColours, progressColours } from '../home/parts';
import { GaugeThing, PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';
import { settingsColours } from '../settings/settingsLook';

import type { Told } from './taste';

/** What the gauge of Framsteg shows, as it does in the ring. */
const example = { score: 56, of: 65, passMark: 52 } as const;

/**
 * What a part of Hela vägen is (S28, WP-258), in a popup over its page: its
 * thing, what the learner does there and how much of it is free, with the way
 * right into a taste of it. With access the way leads to the part.
 */
export function PartSheet({
  part,
  versions,
  has,
  onClose,
  onOpen,
}: {
  /** The part that it tells about, or undefined while it is closed. */
  part: Told | undefined;
  versions: Versions;
  /** Whether the learner has access. */
  has: boolean;
  onClose: () => void;
  onOpen: (part: Told) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  // What it told about stays there on its way down.
  const [told, setTold] = useState(part);
  if (part !== undefined && part !== told) setTold(part);
  if (told === undefined) return null;
  const look =
    told === 'coach' ? settingsColours : told === 'progress' ? progressColours : partColours[told];
  const free = {
    book: versions.moment.free,
    signs: versions.signs.free,
    practice: versions.practice.free,
    exam: versions.exam.free,
    sim: versions.situations.free,
    coach: versions.coach.free,
  };
  return (
    <Popup
      open={part !== undefined}
      onClose={onClose}
      look={look}
      thing={told === 'progress' ? <GaugeThing {...example} /> : <PartThing thing={told} />}
      title={t(
        told === 'coach'
          ? 'coach.conversations.title'
          : told === 'progress'
            ? 'plan.tiles.progress'
            : `home.parts.${told}`,
      )}
      action={{
        label: t(has || told === 'progress' ? 'purchase.openPart' : 'purchase.tryPart'),
        onPress: () => {
          onOpen(told);
        },
        testID: 'part-open',
      }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'part-not-now' }}
      testID="part-sheet"
    >
      <PopupText testID="part-what">{t(`purchase.what.${told}`)}</PopupText>
      {has ? null : (
        <AppText style={[styles.free, { marginTop: 10 * fit, color: look.ink }]} testID="part-free">
          {told === 'progress' || told === 'drive'
            ? t(`purchase.free.${told}`)
            : t(`purchase.free.${told}`, { count: free[told] })}
        </AppText>
      )}
    </Popup>
  );
}

const styles = StyleSheet.create({
  free: { fontSize: 16, lineHeight: 23, fontWeight: '600', textAlign: 'center' },
});
