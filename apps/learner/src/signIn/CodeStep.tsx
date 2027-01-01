import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import { colours } from '../design/tokens';
import { QuietWay } from '../part/QuietWay';
import { LetterThing } from '../steps/LetterThing';
import { StepPage } from '../steps/StepPage';
import { stepLook } from '../steps/stepLook';
import type { StepLine } from '../steps/StepWords';

import { CodeCells } from './CodeCells';
import { codeLength, type CodeJob } from './codeJob';
import { MainButton } from './MainButton';

/** What S03 says when something is wrong. */
export type CodeProblem =
  'codeMissing' | 'wrongCode' | 'tooManyAttempts' | 'codeExpired' | 'offline' | 'tooManyCodes';

/** In seconds: how long after a code a new one can be sent, and how long a code signs in (SWR-API-009). */
const resendAfter = 60;
const codeValidFor = 10 * 60;
/** In ms: the ways out of the step go, once the learner is in. */
const goesAway = 150;

/** The words that say what the code is for. */
const words = {
  signIn: {
    sent: 'signIn.codeSent',
    submit: 'signIn.submit',
    checking: 'signIn.checking',
    done: 'signIn.done',
  },
  changeEmail: {
    sent: 'changeEmail.codeSent',
    submit: 'changeEmail.submit',
    checking: 'changeEmail.checking',
    done: 'changeEmail.done',
  },
} as const;

/** A wait in seconds as m:ss. */
function waitText(seconds: number): string {
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The seconds left of `total` since `sentAt`, which count down once a second until none are left. Only what shows them is drawn again. */
function useSecondsLeft(sentAt: number, total: number): number {
  const [now, setNow] = useState(Date.now);
  const left = Math.min(total, Math.max(0, total - Math.floor((now - sentAt) / 1000)));
  const running = left > 0;
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [running, sentAt]);
  return left;
}

interface CodeStepProps {
  job: CodeJob;
  email: string;
  code: string;
  onCode: (code: string) => void;
  problem: CodeProblem | undefined;
  /** Whether the code can no longer sign in, after too many wrong tries or when it has expired, until a new one goes out. */
  needsNewCode: boolean;
  /** Whether a new code may go out at once, as after a wrong or blocked code. */
  freeResend: boolean;
  /** What the step waits for: the check of the code, or a new code. */
  busy: 'checking' | 'sending' | undefined;
  /** Whether the code was right. */
  right: boolean;
  /** When the last code went out, in ms since 1970. */
  sentAt: number;
  focusKey: number;
  /** Whether the keyboard is up as the step comes, and stays. */
  keyboardUp: boolean;
  onSubmit: () => void;
  onResend: () => void;
  /** Called once when the code has expired, 10 minutes after it went out. */
  onExpire: () => void;
  /** Back to S02, to change the address. */
  onBack: () => void;
  /** What the button of S02 says, in whose place this one stands. */
  emailButton: string;
  /** How far the step has come in over S02, from 0 to 1, and how far it has left for S31 after the right code of a new account. */
  arrive: SharedValue<number>;
  leave?: SharedValue<number> | undefined;
  /** The name that the learner chose, which greets an account that has one after the right code (SWR-APP-156). */
  greeting?: string | undefined;
}

/**
 * S03, the second step of the sign-in: the code from the email (SWR-APP-081).
 * The letter of S02 has opened in its place (StepPage, WP-258). The sixth digit
 * signs in, and so does the button, which always works. The line under the
 * title says where the code went, or what went wrong. Under the cells stands
 * how long the code still signs in. The line under the button first says where
 * to look for the email, and after a minute it sends a new code.
 *
 * A wrong code turns the cells red and shakes them once. The right one turns
 * them green one after another, and the ways out of the step go.
 *
 * The change of the account's address (S25) is the same step in other words.
 */
export function CodeStep({
  job,
  email,
  code,
  onCode,
  problem,
  needsNewCode,
  freeResend,
  busy,
  right,
  sentAt,
  focusKey,
  keyboardUp,
  onSubmit,
  onResend,
  onExpire,
  onBack,
  emailButton,
  arrive,
  leave,
  greeting,
}: CodeStepProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const away = useSharedValue(0);
  const wrong = problem === 'wrongCode' || problem === 'tooManyAttempts';

  // The code expires 10 minutes after it went out, also while an error shows.
  useEffect(() => {
    if (sentAt === 0 || right) return undefined;
    const timer = setTimeout(onExpire, Math.max(0, sentAt + codeValidFor * 1000 - Date.now()));
    return () => {
      clearTimeout(timer);
    };
  }, [sentAt, right, onExpire]);
  useEffect(() => {
    if (wrong) notificationHaptic(Haptics.NotificationFeedbackType.Error);
  }, [wrong]);
  useEffect(() => {
    if (!right) return;
    away.set(withTiming(1, { duration: goesAway, reduceMotion: ReduceMotion.Never }));
    Keyboard.dismiss();
    notificationHaptic(Haptics.NotificationFeedbackType.Success);
  }, [right, away]);
  const timerStyle = useAnimatedStyle(() => ({ opacity: 1 - away.get() }));

  const [before = '', after = ''] = t(words[job].sent, { email: '\u0000' }).split('\u0000');
  const line: StepLine = right
    ? {
        text:
          greeting === undefined ? t(words[job].done) : t('signIn.welcomeBack', { name: greeting }),
        tone: 'good',
        testID: 'code-done',
      }
    : problem !== undefined
      ? { text: t(`signIn.${problem}`), tone: 'wrong', key: problem, testID: 'code-problem' }
      : {
          text: (
            <>
              {before}
              {/* An address reads from left to right in every language. */}
              <AppText style={styles.address}>{`\u2066${email}\u2069`}</AppText>
              {after}
            </>
          ),
        };
  return (
    <StepPage
      thing={(high) => <LetterThing isOpen high={high} />}
      title={t('signIn.codeTitle')}
      line={line}
      button={
        <MainButton
          label={needsNewCode ? t('signIn.newCode') : t(words[job].submit)}
          busyLabel={busy === 'sending' ? t('signIn.sending') : t(words[job].checking)}
          busy={busy !== undefined}
          onPress={needsNewCode ? onResend : onSubmit}
          handOver={arrive}
          leavingLabel={emailButton}
          testID="sign-in-submit"
        />
      }
      quiet={
        <NewCode
          sentAt={sentAt}
          // The button sends one when the code is no use any more.
          ready={freeResend && !needsNewCode}
          waits={needsNewCode}
          onResend={busy === undefined ? onResend : undefined}
        />
      }
      quietRides
      onBack={onBack}
      backLabel={t('signIn.changeAddress')}
      arrive={arrive}
      leave={leave}
      away={away}
      buttonWaits
      testID="sign-in-code-step"
    >
      <CodeCells
        code={code}
        onCode={onCode}
        wrong={wrong && code.length === codeLength}
        right={right}
        // While a code is checked it stays open, or an Android phone would close the keyboard.
        editable={!right && !needsNewCode}
        focusKey={focusKey}
        focusNow={keyboardUp}
      />
      <Animated.View
        style={[{ marginTop: 14 * fit, minHeight: 21 * fit }, timerStyle]}
        testID="code-timer"
      >
        {needsNewCode ? null : <CodeTimer sentAt={sentAt} />}
      </Animated.View>
    </StepPage>
  );
}

/** How long the code still signs in, as m:ss. */
function CodeTimer({ sentAt }: { sentAt: number }) {
  const { t } = useTranslation();
  const left = useSecondsLeft(sentAt, codeValidFor);
  const [before = '', after = ''] = t('signIn.codeExpiresIn', { time: '\u0000' }).split('\u0000');
  return (
    <AppText style={styles.timer}>
      {before}
      <AppText style={[styles.timer, styles.time]} testID="code-time-left">
        {`\u2066${waitText(left)}\u2069`}
      </AppText>
      {after}
    </AppText>
  );
}

/** The line under the button: where to look for the email, and after a minute the way to a new code. */
function NewCode({
  sentAt,
  ready,
  waits,
  onResend,
}: {
  sentAt: number;
  /** Whether a new code may go out at once, without the wait. */
  ready: boolean;
  /** Whether the line only says where to look. */
  waits: boolean;
  /** Sends a new code, or nothing while the step waits. */
  onResend: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const wait = useSecondsLeft(sentAt, resendAfter);
  if (waits || (wait > 0 && !ready)) {
    return (
      <AppText textBreakStrategy="balanced" style={styles.advice} testID="code-spam">
        {t('signIn.codeSpam')}
      </AppText>
    );
  }
  return (
    <QuietWay
      look={stepLook}
      label={t('signIn.newCode')}
      onPress={() => onResend?.()}
      testID="new-code"
    />
  );
}

const styles = StyleSheet.create({
  address: { color: colours.text, fontSize: 16, lineHeight: 23, fontWeight: '600' },
  timer: { color: colours.mutedText, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  // Figures of one width, so that the line stands still.
  time: { color: colours.text, fontWeight: '600', fontVariant: ['tabular-nums'] },
  advice: { color: colours.mutedText, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
