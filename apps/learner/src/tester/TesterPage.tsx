import { Redirect, useRouter } from 'expo-router';
import House from 'lucide-react-native/icons/house';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { BarPill } from '../part/BarPill';
import { Group } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';
import { SettingsPage } from '../settings/SettingsPage';

import { AboutGroup } from './AboutGroup';
import { AccountGroup } from './AccountGroup';
import { ChangeGroup } from './ChangeGroup';
import { useChanges } from './changes';
import { JumpGroup } from './JumpGroup';
import { momentOf } from './moments';
import { ResetSheet, type Reset } from './ResetSheet';
import { useTester } from './tester';

/**
 * S50 Test och utveckling (D-206, D-207): the settings of a tester, which only
 * the account of haidar@test.se has, in a development build that signs in with
 * the test server (SWR-APP-334). Its texts are in Swedish only, since no
 * learner reads them.
 */
export function TesterPage() {
  const { state } = useAccount();
  const tester = useTester();
  const router = useRouter();
  const moment = momentOf(useChanges().moment);
  const [resets, setResets] = useState<Reset>();
  if (state.status === 'loading') return null;
  if (tester === undefined) return <Redirect href="/settings" />;
  return (
    <SettingsPage
      title="Test och utveckling"
      line={moment?.name ?? 'Appen idag'}
      tools={
        <BarPill
          icon={House}
          label="Se appen"
          onPress={() => {
            router.dismissTo('/');
          }}
          testID="tester-see"
        />
      }
      testID="tester-page"
    >
      {(room) => (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            scrollIndicatorInsets={{ top: room.paddingTop }}
            contentContainerStyle={room}
            testID="tester-scroll"
          >
            <AccountGroup />
            <JumpGroup />
            <ChangeGroup />
            <AboutGroup />
            <Group title="Börja om">
              <SettingRow
                acts
                icon={RotateCcw}
                name="Nollställ simulatorn"
                onPress={() => {
                  setResets('simulator');
                }}
                testID="reset-simulator"
              />
              <SettingRow
                acts
                icon={Trash2}
                name="Nollställ appen"
                onPress={() => {
                  setResets('app');
                }}
                testID="reset-app"
              />
            </Group>
          </ScrollView>
          <ResetSheet
            what={resets}
            onClose={() => {
              setResets(undefined);
            }}
          />
        </>
      )}
    </SettingsPage>
  );
}
