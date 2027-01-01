import { useRouter } from 'expo-router';
import { useState, useSyncExternalStore, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { sheetLeaving } from '../design/Sheet';
import { learnerAnswers } from '../newLearner/answers';
import { useStudyPackage } from '../practice/useStudyPackage';
import { AccountGroup } from '../settings/AccountGroup';
import { AppGroup } from '../settings/AppGroup';
import { CardSheet } from '../settings/CardSheet';
import { SettingsPage } from '../settings/SettingsPage';
import { SignOutSheet } from '../settings/SignOutSheet';
import { SoundGroup } from '../settings/SoundGroup';
import { StudyGroup } from '../settings/StudyGroup';
import { WayGroup } from '../settings/WayGroup';
import { NobodysCard, YourCard } from '../settings/YourCard';
import { useWaitingAnswers } from '../sync/waiting';

/**
 * The row that leads to the page of a tester (S50, SWR-APP-334), which only a
 * development build has: Metro drops a require in a __DEV__ branch from a
 * production build.
 */
let TesterRow: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the row into every build */
  const { TesterRow: Row } = require('../tester/TesterRow') as typeof import('../tester/TesterRow');
  TesterRow = Row;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/**
 * S24 Inställningar (D-206, D-207, WP-258): the learner's licence card, which
 * they change with a press, and under it every setting in a row of its own
 * with what holds now (SWR-APP-316): Hela vägen, Ditt plugg, Språk och ljud,
 * Konto and Appen. A choice opens in a sheet and holds at once (SWR-APP-317).
 * The bar says whether the account has every answer (SWR-APP-324). Without an
 * account the page offers the sign-in, and what belongs to an account is not
 * there (SWR-APP-318).
 */
export function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, signOut } = useAccount();
  const release = useStudyPackage();
  const waiting = useWaitingAnswers();
  const learner = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const nobody = state.status === 'signed out';
  const [open, setOpen] = useState<'card' | 'signOut'>();
  const close = () => {
    setOpen(undefined);
  };
  return (
    <SettingsPage
      under="/"
      title={t('settings.title')}
      line={
        nobody
          ? t('settings.nobody')
          : waiting === 0
            ? t('settings.saved')
            : t('settings.waiting', { count: waiting })
      }
      testID="settings-page"
    >
      {(room) => (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            // After a sign-out the page begins from its top again, with the way back in.
            key={nobody ? 'nobody' : 'learner'}
            scrollIndicatorInsets={{ top: room.paddingTop }}
            contentContainerStyle={room}
            testID="settings-scroll"
          >
            {nobody ? (
              <NobodysCard
                onSignIn={() => {
                  router.push({ pathname: '/sign-in', params: { from: 'settings' } });
                }}
              />
            ) : (
              <YourCard
                learner={learner}
                onPress={() => {
                  setOpen('card');
                }}
              />
            )}
            {release === undefined ? null : <WayGroup release={release} />}
            {nobody ? null : <StudyGroup learner={learner} release={release} />}
            <SoundGroup />
            {state.status === 'signed in' ? (
              <AccountGroup
                email={state.email}
                onSignOut={() => {
                  setOpen('signOut');
                }}
              />
            ) : null}
            <AppGroup />
            {TesterRow === undefined ? null : <TesterRow />}
          </ScrollView>
          {nobody ? null : <CardSheet open={open === 'card'} onClose={close} learner={learner} />}
          <SignOutSheet
            open={open === 'signOut'}
            onClose={close}
            learner={learner}
            onSignOut={() => {
              close();
              // The question goes out with the learner's card on it, and then the account does.
              setTimeout(() => {
                void signOut();
              }, sheetLeaving);
            }}
          />
        </>
      )}
    </SettingsPage>
  );
}
