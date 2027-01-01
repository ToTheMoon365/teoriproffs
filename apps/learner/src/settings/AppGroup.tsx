import { useRouter } from 'expo-router';
import CodeXml from 'lucide-react-native/icons/code-xml';
import Compass from 'lucide-react-native/icons/compass';
import Download from 'lucide-react-native/icons/download';
import FileText from 'lucide-react-native/icons/file-text';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Smartphone from 'lucide-react-native/icons/smartphone';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colours } from '../design/tokens';
import { useUpdates } from '../updates/UpdatesProvider';
import { useVersionCheck } from '../updates/useVersionCheck';
import { appVersion } from '../updates/version';

import { Group } from './Group';
import { SettingRow } from './SettingRow';
import { VersionSheet } from './VersionSheet';

/**
 * Appen in the settings (S24): the welcome tour again (SWR-APP-320), its
 * version, which says when there is a newer one (SWR-APP-322), the privacy
 * notice and the terms (S26), and the open source (S27).
 */
export function AppGroup() {
  const { t } = useTranslation();
  const router = useRouter();
  const { newer } = useUpdates();
  const { says, look, get } = useVersionCheck();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Group title={t('settings.app')} testID="settings-app">
        <SettingRow
          icon={Compass}
          name={t('settings.tour')}
          onPress={() => {
            router.push('/tour');
          }}
          testID="settings-tour"
        />
        <SettingRow
          icon={newer ? Download : Smartphone}
          name={t('updates.version', { version: appVersion })}
          value={t(newer ? 'updates.newer' : 'updates.latest')}
          tone={newer ? colours.accent : undefined}
          onPress={() => {
            look();
            setOpen(true);
          }}
          testID="settings-version"
        />
        <SettingRow
          icon={ShieldCheck}
          name={t('purchase.privacy')}
          onPress={() => {
            router.push('/legal?from=settings');
          }}
          testID="settings-privacy-notice"
        />
        <SettingRow
          icon={FileText}
          name={t('legal.termsOfUse')}
          onPress={() => {
            router.push('/legal?document=terms&from=settings');
          }}
          testID="settings-terms-of-use"
        />
        <SettingRow
          icon={CodeXml}
          name={t('settings.openSource')}
          onPress={() => {
            router.push('/open-source');
          }}
          testID="open-source"
        />
      </Group>
      <VersionSheet
        open={open}
        onClose={() => {
          setOpen(false);
        }}
        says={says}
        onLook={look}
        onGet={get}
      />
    </>
  );
}
