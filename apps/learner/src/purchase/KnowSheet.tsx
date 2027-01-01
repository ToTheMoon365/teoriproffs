// What else is good to know about Hela vägen (S28, WP-258), in a sheet over its
// page: the guarantee with its terms (SWR-APP-307), what stays and on how many
// devices, who should ask first, and the quiet ways to the terms, the privacy
// notice and a purchase that the learner has made before.
import type { Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import Bookmark from 'lucide-react-native/icons/bookmark';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Smartphone from 'lucide-react-native/icons/smartphone';
import UsersRound from 'lucide-react-native/icons/users-round';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { SmallLink } from '../design/SmallLink';
import { colours } from '../design/tokens';
import { TurnSheet } from '../design/TurnSheet';
import { Group, inGroup } from '../settings/Group';
import { settingsColours as look } from '../settings/settingsLook';
import { useSyncNow } from '../sync/SyncProvider';

import { devicesPerAccount, guaranteeDays } from './guarantee';
import { GuaranteeSteps } from './GuaranteeSteps';

export function KnowSheet({
  open,
  onClose,
  opens,
  has,
  onSignIn,
}: {
  open: boolean;
  onClose: () => void;
  /** Closes the sheet and opens another page over the one under it. */
  opens: (to: Href) => () => void;
  /** Whether the learner has access, and so has nothing to ask before a purchase. */
  has: boolean;
  /** Leads to the sign-in, for a learner without an account. */
  onSignIn: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [terms, setTerms] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTerms(false);
  }
  const { found, restore } = useRestore(onSignIn);
  return (
    <TurnSheet
      open={open}
      onClose={onClose}
      onBack={() => {
        setTerms(false);
      }}
      first={{
        title: t('purchase.know.title'),
        content: (
          <>
            <Group testID="know-card">
              <Row
                icon={ShieldCheck}
                name={t('purchase.sure.title')}
                line={t('purchase.sure.text', { days: guaranteeDays })}
                hint={t('purchase.sure.how')}
                onPress={() => {
                  setTerms(true);
                }}
                testID="sure-how"
              />
              <Row
                icon={Bookmark}
                name={t('purchase.know.kept')}
                line={t('purchase.know.keptLine')}
                testID="know-kept"
              />
              <Row
                icon={Smartphone}
                name={t('purchase.know.devices')}
                line={t('purchase.know.devicesLine', { devices: devicesPerAccount })}
                testID="know-devices"
              />
              {has ? null : (
                <Row
                  icon={UsersRound}
                  name={t('purchase.know.young')}
                  line={t('purchase.know.youngLine')}
                  testID="know-young"
                />
              )}
            </Group>
            <View style={[styles.links, { marginTop: 8 * fit, columnGap: 26 * fit }]}>
              <SmallLink
                label={t('purchase.terms')}
                onPress={opens('/legal?document=terms')}
                testID="offer-terms"
              />
              <SmallLink
                label={t('purchase.privacy')}
                onPress={opens('/legal')}
                testID="offer-privacy"
              />
              <SmallLink label={t('purchase.restore')} onPress={restore} testID="offer-restore" />
            </View>
            {found === undefined ? null : (
              <AppText style={styles.found} testID="offer-restored">
                {t(`purchase.${found}`)}
              </AppText>
            )}
          </>
        ),
        button: <Button label={t('purchase.sure.close')} onPress={onClose} testID="know-close" />,
      }}
      beside={
        terms
          ? {
              title: t('purchase.sure.how'),
              content: <GuaranteeSteps />,
              button: (
                <Button
                  label={t('common.back')}
                  onPress={() => {
                    setTerms(false);
                  }}
                  testID="guarantee-back"
                />
              ),
            }
          : undefined
      }
      testID="know-sheet"
    />
  );
}

/**
 * The way back to a purchase that the learner has made before, on this phone or
 * on another. A purchase belongs to an account, so without one it leads to the
 * sign-in (SWR-APP-308). With one the app asks the API, and the page then shows
 * the access, or a line says that the account has none.
 */
function useRestore(onSignIn: (() => void) | undefined) {
  const { t } = useTranslation();
  const syncNow = useSyncNow();
  const [found, setFound] = useState<'notFound' | 'restoreOffline'>();
  const [asking, setAsking] = useState(false);
  async function ask() {
    setAsking(true);
    const answered = await syncNow();
    const says = answered ? 'notFound' : 'restoreOffline';
    setFound(says);
    setAsking(false);
    AccessibilityInfo.announceForAccessibility(t(`purchase.${says}`));
  }
  return {
    found,
    restore: () => {
      if (onSignIn !== undefined) onSignIn();
      else if (!asking) void ask();
    },
  };
}

/** A row that says one thing in two lines, and opens more about it where it has an arrow. */
function Row({
  icon,
  name,
  line,
  hint,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  name: string;
  line: string;
  /** What a tap does, for a screen reader, where the name does not say it. */
  hint?: string;
  onPress?: () => void;
  testID: string;
}) {
  const fit = useFit();
  const row = {
    minHeight: 62 * fit,
    gap: inGroup.gap * fit,
    paddingStart: inGroup.side * fit,
    paddingEnd: 12 * fit,
    paddingVertical: 9 * fit,
  };
  const says = `${name.replace(/[?.]$/u, '')}. ${line}`;
  const inside = (
    <>
      <Icon icon={icon} colour={look.ink} size={inGroup.icon} strokeWidth={1.8} />
      <View style={styles.words}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </View>
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessible accessibilityLabel={says} style={[styles.row, row]} testID={testID}>
        {inside}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={says}
      accessibilityHint={hint}
      onPress={onPress}
      style={[styles.row, row]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={5} end={5} top={2} bottom={2} onTint />
          {inside}
          <Icon icon={ChevronRight} directional colour={look.line} size={18} strokeWidth={2.2} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1 },
  name: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  line: { color: colours.mutedText, fontSize: 14.5, lineHeight: 20 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  found: { color: colours.mutedText, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
