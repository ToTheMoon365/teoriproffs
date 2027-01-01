// The popups of Framsteg that explain a figure (WP-258): how the app counts the
// likely score, the chance to pass, and what the page shows once the learner
// has answered more questions (SWR-APP-286, SWR-APP-292, SWR-APP-295, D-200).
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { GaugeThing, PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';

import { progressLook as look } from './progressLook';
import type { Chance } from './progressPage';
import { ChanceArt } from './stage/progressArt';

/** What a popup of Framsteg is about. */
export type Explained =
  | { kind: 'how'; score: { score: number; of: number; passMark: number } }
  | { kind: 'chance'; chance: Chance; passMark: number }
  /** What comes after so many answers: the likely score with its curve, or the chance to pass. */
  | { kind: 'later'; shows: 'curve' | 'chance'; after: number }
  /** The package lacks questions in some area, so that it cannot say anything yet. */
  | { kind: 'none' };

/** The chance to pass as a card says it, such as 8 av 10. */
export function chanceWords(t: TFunction, { words, times }: Chance): string {
  return t(`progress.stage.chanceOf.${words}`, { times });
}

export function ProgressSheet({
  of,
  open,
  onClose,
}: {
  /** What it explains, which stays while the popup goes out. */
  of: Explained | undefined;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  if (of === undefined) return null;
  const popup = {
    open,
    onClose,
    look,
    action: { label: t('progress.area.close'), onPress: onClose, testID: 'progress-sheet-close' },
    testID: `progress-${of.kind}-sheet`,
  };
  switch (of.kind) {
    case 'how':
      return (
        <Popup {...popup} thing={<GaugeThing {...of.score} />} title={t('progress.how.title')}>
          <PopupText>{t('progress.how.says')}</PopupText>
        </Popup>
      );
    case 'chance':
      return (
        <Popup
          {...popup}
          thing={<ChanceArt parts={of.chance.parts} size={2.4} />}
          title={t(`progress.stage.chanceTitle.${of.chance.words}`, { count: of.chance.times })}
        >
          <PopupText>{t('progress.stage.chanceSays', { passMark: of.passMark })}</PopupText>
        </Popup>
      );
    case 'later':
      return (
        <Popup
          {...popup}
          thing={<PartThing thing="progress" />}
          title={t('progress.stage.after', { count: of.after })}
        >
          <PopupText>{t(`progress.stage.later.${of.shows}`)}</PopupText>
        </Popup>
      );
    case 'none':
      return (
        <Popup {...popup} thing={<PartThing thing="progress" />} title={t('plan.tiles.noScore')}>
          <PopupText>{t('home.noScore')}</PopupText>
        </Popup>
      );
  }
}
