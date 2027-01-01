import { useRouter } from 'expo-router';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import MailCheck from 'lucide-react-native/icons/mail-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { meaningColours } from '../design/tokens';

import { Group } from './Group';
import { SettingRow } from './SettingRow';

/**
 * Konto in the settings (S24): the address that the learner signs in with,
 * which leads to its change (S25), and the way out.
 */
export function AccountGroup({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  // An address that has changed since the page opened stands in green, with a check on its letter.
  const [before] = useState(email);
  const isNew = email !== before;
  return (
    <Group title={t('account.title')} testID="settings-account">
      <SettingRow
        icon={isNew ? MailCheck : Mail}
        name={t('signIn.email')}
        value={email}
        tone={isNew ? meaningColours.good.ink : undefined}
        onPress={() => {
          router.push('/change-email');
        }}
        testID="settings-email"
      />
      <SettingRow
        acts
        icon={LogOut}
        name={t('account.signOut')}
        onPress={onSignOut}
        testID="settings-sign-out"
      />
    </Group>
  );
}
