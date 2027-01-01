import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { Checkbox } from '../design/Checkbox';
import { useFit } from '../design/fit';
import { TextField } from '../design/TextField';
import { TextLink } from '../design/TextLink';
import { QuietWay } from '../part/QuietWay';
import { LetterThing } from '../steps/LetterThing';
import { StepPage } from '../steps/StepPage';
import { stepLook } from '../steps/stepLook';
import type { StepLine } from '../steps/StepWords';

import type { CodeJob } from './codeJob';
import { MainButton } from './MainButton';

/** Why no code was sent: the server's answer, or no server in this build. */
export type CodeRefusal = 'offline' | 'tooManyCodes' | 'unavailable';

/** Why no code goes to the address: it is no address, or it is the learner's own (SWR-APP-326). */
export type WrongAddress = 'invalidEmail' | 'same';

interface EmailStepProps {
  job: CodeJob;
  /** The address that the learner has now, which a change of address says. */
  current: string | undefined;
  email: string;
  onEmail: (email: string) => void;
  accepted: boolean;
  onAccept: () => void;
  wrongAddress: WrongAddress | undefined;
  missingAcceptance: boolean;
  refusal: CodeRefusal | undefined;
  busy: boolean;
  onSend: () => void;
  onBack: () => void;
  /** Leads to the free tier; absent when the package has none. */
  onTryFree: (() => void) | undefined;
  /** How far the step has come in over the welcome tour, from 0 to 1; absent on a screen of its own. */
  handOver?: SharedValue<number> | undefined;
  /** What the button of the tour says, in whose place this one stands. */
  tourButton?: string | undefined;
  /** How far the step has left for S03, from 0 to 1. */
  leave?: SharedValue<number> | undefined;
}

/**
 * S02, the first step of the sign-in: the email address and the acceptance of
 * the terms (SWR-APP-081, SWR-APP-082), on the page that every step of the way
 * in has (StepPage, WP-258), with a letter as its thing.
 *
 * The button always works. A tap with a wrong address or without the
 * acceptance sends nothing, and the line under the title says what is missing.
 * The same line says why no code went out.
 *
 * The change of the account's address (S25) is the same step in other words:
 * it says which address the learner has now, and has nothing to accept.
 */
export function EmailStep({
  job,
  current,
  email,
  onEmail,
  accepted,
  onAccept,
  wrongAddress,
  missingAcceptance,
  refusal,
  busy,
  onSend,
  onBack,
  onTryFree,
  handOver,
  tourButton,
  leave,
}: EmailStepProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const here = useSharedValue(1);
  const signsIn = job === 'signIn';
  const problem =
    wrongAddress !== undefined
      ? t(wrongAddress === 'same' ? 'changeEmail.same' : 'signIn.invalidEmail')
      : missingAcceptance
        ? t('signIn.acceptMissing')
        : refusal === undefined
          ? undefined
          : refusal === 'unavailable'
            ? t('account.unavailable')
            : t(`signIn.${refusal}`);
  const line: StepLine =
    problem === undefined
      ? {
          // An address reads from left to right in every language.
          text: signsIn
            ? t('signIn.intro')
            : t('changeEmail.intro', { email: `\u2066${current ?? ''}\u2069` }),
        }
      : { text: problem, tone: 'wrong', key: problem, testID: 'sign-in-problem' };
  return (
    <StepPage
      thing={(high) => <LetterThing isOpen={false} high={high} />}
      title={signsIn ? t('signIn.title') : t('changeEmail.title')}
      line={line}
      button={
        <MainButton
          label={t('signIn.sendCode')}
          busyLabel={t('signIn.sending')}
          busy={busy}
          onPress={onSend}
          handOver={handOver ?? here}
          leavingLabel={tourButton}
          testID="send-code"
        />
      }
      quiet={
        onTryFree === undefined ? null : (
          <QuietWay
            look={stepLook}
            label={t('signIn.tryFree')}
            onPress={onTryFree}
            testID="try-free"
          />
        )
      }
      onBack={onBack}
      arrive={handOver}
      leave={leave}
      testID="sign-in-email-step"
    >
      <TextField
        alone
        label={signsIn ? t('signIn.email') : t('changeEmail.newEmail')}
        value={email}
        onChangeText={onEmail}
        placeholder={signsIn ? t('signIn.emailHint') : t('changeEmail.newEmail')}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        inputMode="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="done"
        wrong={wrongAddress !== undefined}
        testID="sign-in-email"
      />
      {signsIn ? (
        <View style={{ marginTop: 14 * fit }}>
          <Checkbox
            small
            label={t('signIn.acceptTerms')}
            detail={t('signIn.acceptGuardian')}
            checked={accepted}
            onPress={onAccept}
            wrong={missingAcceptance}
            testID="accept-terms"
          />
          <View style={[styles.links, { columnGap: 22 * fit }]}>
            <TextLink
              href={{ pathname: '/legal', params: { document: 'terms' } }}
              label={t('legal.termsOfUse')}
              testID="terms-of-use"
            />
            <TextLink
              href={{ pathname: '/legal', params: { document: 'privacy' } }}
              label={t('legal.privacyNotice')}
              testID="privacy-notice"
            />
          </View>
        </View>
      ) : null}
    </StepPage>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
