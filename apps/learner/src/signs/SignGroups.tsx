// The groups of road signs on the sheet of S18 (D-196, WP-258): each with its
// typical sign, whose shape and colour the learner sees on the road, its name,
// and how many of its signs the learner knows, which the ring round its arrow
// shows too. In the free version, the groups that come with Hela vägen have a
// lock in the place of the arrow (SWR-APP-267), under the row that opens them.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { Fragment, useDeferredValue, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { ShareRing } from '../part/ShareRing';
import { SheetRow } from '../part/SheetRow';

import type { SignGroup } from './signFacts';
import { SignTile } from './SignPicture';

/** How many groups show at most as the page opens. */
const atFirst = 5;

interface SignGroupsProps {
  groups: readonly SignGroup[];
  /** The way to the locked groups, which stands over the first of them. */
  unlock: ReactNode;
  onOpen: (group: SignGroup) => void;
  /** Says why a group is locked. */
  onLocked: () => void;
}

export function SignGroups({ groups, unlock, onOpen, onLocked }: SignGroupsProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const firstLocked = groups.findIndex(({ open }) => !open);
  // First the groups that show, and then those further down, so that the page opens at once.
  const near = useDeferredValue(groups.length, atFirst);
  return (
    <View testID="sign-groups">
      {groups.slice(0, near).map((group, index) => {
        const { category, face, open, counts, signs } = group;
        const name = textIn(category.name, language);
        const total = signs.length;
        const count = t('signs.count', { count: total });
        return (
          <Fragment key={category.id}>
            {index === firstLocked ? unlock : null}
            <SheetRow
              art={<SignTile sign={face} room={[42, 40]} height={56} width={56} radius={16} />}
              name={name}
              line={
                open && counts.known > 0
                  ? t('signs.group.figure', { known: counts.known, count: total })
                  : count
              }
              end={
                open ? (
                  <ShareRing share={counts.known / total}>
                    <Icon icon={ChevronRight} directional colour={colours.text} size={20} />
                  </ShareRing>
                ) : (
                  <Icon icon={Lock} colour={colours.border} size={18} />
                )
              }
              spoken={
                open
                  ? t('signs.page.groupSpoken', { group: name.text, known: counts.known, total })
                  : t('access.lockedWholeWay', { name: `${name.text}, ${count}` })
              }
              parted={index > 0 && index !== firstLocked}
              onPress={() => {
                if (open) onOpen(group);
                else onLocked();
              }}
              testID={`sign-group-${category.id}`}
            />
          </Fragment>
        );
      })}
    </View>
  );
}
