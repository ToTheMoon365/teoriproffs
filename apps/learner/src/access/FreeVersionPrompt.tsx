// The popup of the free version (C53, D-193): once on Home, it tells a learner
// without access what they have, instead of a notice that always stood
// there (SWR-APP-265). It comes once without an account, and once for an
// account with the free version. After that the locks say the rest (C52).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { InstalledRelease } from '@teoriproffs/local-store';

import { useFit } from '../design/fit';
import { useCalm, useWindowTurn } from '../design/windowTurn';
import { Popup, PopupText } from '../part/Popup';
import { settingsColours as look } from '../settings/settingsLook';
import { useStore } from '../store/StoreProvider';
import { useAccessChecked } from '../sync/SyncProvider';

import { freeVersionTold, type FreeAccess } from './freeVersionTold';
import { HeldThings } from './HeldThings';
import { useAccess } from './useAccess';
import { versionsOf } from './versions';

export function FreeVersionPrompt({
  release,
  open,
}: {
  release: InstalledRelease;
  /** Whether Home is in view, and nothing covers it. */
  open: boolean;
}) {
  const access = useAccess();
  const checked = useAccessChecked();
  // An account's access is known once its first sync has ended.
  if (access !== 'signed out' && !(access === 'none' && checked)) return null;
  return <Prompt key={access} release={release} access={access} open={open} />;
}

function Prompt({
  release,
  access,
  open,
}: {
  release: InstalledRelease;
  access: FreeAccess;
  open: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const fit = useFit();
  const [closed, setClosed] = useState(() => freeVersionTold.has(access));
  const [versions] = useState(() => versionsOf(db, release));
  const shown = useWindowTurn(open && !closed);
  const takesTap = useCalm(shown);
  const account = access === 'none';

  function close(): boolean {
    if (!takesTap()) return false;
    freeVersionTold.note(access);
    setClosed(true);
    return true;
  }

  return (
    <Popup
      open={shown}
      onClose={close}
      look={look}
      title={t(account ? 'freeVersion.account' : 'freeVersion.trying')}
      action={{ label: t('freeVersion.goOn'), onPress: close, testID: 'free-version-go-on' }}
      quiet={{
        label: account ? t('lock.seeWholeWay') : t('account.signIn'),
        onPress: () => {
          if (close()) router.push(account ? '/purchase' : '/sign-in');
        },
        testID: account ? 'free-version-whole-way' : 'free-version-sign-in',
      }}
      testID="free-version"
    >
      <PopupText>{t('freeVersion.holds')}</PopupText>
      <View style={{ marginTop: 20 * fit, marginBottom: 12 * fit }}>
        <HeldThings
          versions={versions}
          version="free"
          coach={account}
          size={56}
          testID="free-version-holds"
        />
      </View>
      <PopupText>{t(account ? 'freeVersion.withWholeWay' : 'freeVersion.withAccount')}</PopupText>
    </Popup>
  );
}
