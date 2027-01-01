import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { CodeRequest } from '../account/client';
import { isEmail } from '../account/email';
import { afterDrawing } from '../part/motion';
import { stepTo } from '../steps/stepMotion';

import { codeLength, type CodeJob } from './codeJob';
import { CodeStep, type CodeProblem } from './CodeStep';
import { EmailStep, type CodeRefusal, type WrongAddress } from './EmailStep';

/** In ms: how long the code step shows that the code was right before the app goes on (sign-in-flow.png), and how long a wrong code stays in the cells. */
const goOnAfter = 1000;
const wrongStays = 900;

/** What sends the code, and what takes it. */
export interface CodeServer {
  /** Asks the API to send a code to the address. */
  request: (address: string) => Promise<CodeRequest>;
  /**
   * Gives the API the code from the email. After a right one, `goOn` runs once
   * the step has shown it for a second.
   */
  check: (
    address: string,
    code: string,
  ) => Promise<{ goOn: () => void } | { refused: 'wrong code' | 'too many attempts' | 'offline' }>;
}

interface CodeStepsProps {
  job: CodeJob;
  /** Absent in a build without a server, where the button says that the sign-in is not open. */
  server: CodeServer | undefined;
  /** The address that the learner signs in with now, which a change of address does not take (SWR-APP-326). */
  current?: string;
  /** Leaves the first step. */
  onBack: () => void;
  /** Leads to the free tier from the first step; absent without one. */
  onTryFree?: (() => void) | undefined;
  /** How far the first step has come in over the welcome tour, from 0 to 1, and what the tour's button says, in whose place its own stands. */
  handOver?: SharedValue<number> | undefined;
  tourButton?: string | undefined;
  /** The name that greets an account after the right code. */
  greeting?: string | undefined;
  /** How far the second step has left for S31, from 0 to 1. */
  leave?: SharedValue<number>;
}

/**
 * The two steps that prove an address with a one-time code: the address
 * (EmailStep), and the code that went to it (CodeStep). The sixth digit of the
 * code gives it to the API, as the button does.
 *
 * When the code has gone out, the letter of the first step opens in its place,
 * and the keyboard stays up if it was. The round button and the phone's Back
 * lead back to the first step, which keeps the address and the acceptance.
 * When the code is right, the second step says so for a second before the app
 * goes on.
 */
export function CodeSteps({
  job,
  server,
  current,
  onBack,
  onTryFree,
  handOver,
  tourButton,
  greeting,
  leave,
}: CodeStepsProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [wrongAddress, setWrongAddress] = useState<WrongAddress>();
  // Only a sign-in may create an account, so only a sign-in asks for the terms (SWR-APP-082).
  const [accepted, setAccepted] = useState(false);
  const [missingAcceptance, setMissingAcceptance] = useState(false);
  const [refusal, setRefusal] = useState<CodeRefusal>();
  const [code, setCode] = useState('');
  const [codeProblem, setCodeProblem] = useState<CodeProblem>();
  const [needsNewCode, setNeedsNewCode] = useState(false);
  const [freeResend, setFreeResend] = useState(false);
  // The step that the learner is on, and the steps that show: both while one hands over to the other.
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [emailShown, setEmailShown] = useState(true);
  const [codeShown, setCodeShown] = useState(false);
  const [keyboardUp, setKeyboardUp] = useState(false);
  // What each step waits for: the first code of the first step, and a new code or the check of one.
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState<'sending' | 'checking'>();
  const [right, setRight] = useState(false);
  const [sentAt, setSentAt] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  // How far the second step has come in over the first, from 0 to 1.
  const toCode = useSharedValue(0);
  // One request at a time: a second tap while the first waits sends nothing.
  const waiting = useRef(false);
  const goingOn = useRef<ReturnType<typeof setTimeout>>(undefined);
  const emptying = useRef<ReturnType<typeof setTimeout>>(undefined);
  const address = email.trim().toLowerCase();

  useEffect(
    () => () => {
      clearTimeout(goingOn.current);
      clearTimeout(emptying.current);
    },
    [],
  );

  /** A new code has gone out: the old one and what was said about it are gone. */
  function newCodeIsOut() {
    setCode('');
    setCodeProblem(undefined);
    setNeedsNewCode(false);
    setFreeResend(false);
    setSentAt(Date.now());
  }

  // The button always works: it says what is missing, and sends nothing then.
  async function sendCode() {
    if (waiting.current) return;
    const wrong = !isEmail(address)
      ? 'invalidEmail'
      : address === current?.toLowerCase()
        ? 'same'
        : undefined;
    const missing = job === 'signIn' && !accepted;
    setWrongAddress(wrong);
    setMissingAcceptance(missing);
    setRefusal(undefined);
    if (wrong !== undefined || missing) return;
    if (server === undefined) {
      setRefusal('unavailable');
      return;
    }
    waiting.current = true;
    setSending(true);
    const result = await server.request(address);
    waiting.current = false;
    if (result !== 'sent') {
      setSending(false);
      setRefusal(result === 'too many' ? 'tooManyCodes' : 'offline');
      return;
    }
    newCodeIsOut();
    setRight(false);
    setKeyboardUp(Keyboard.isVisible());
    setCodeShown(true);
    setStep('code');
  }

  // The second step comes once the phone has drawn it, over the first, which is still busy until then.
  const onCode = step === 'code';
  useEffect(() => {
    if (!onCode) return undefined;
    return afterDrawing(() => {
      toCode.set(
        stepTo(1, () => {
          setEmailShown(false);
          setSending(false);
          if (!keyboardUp) setFocusKey((key) => key + 1);
        }),
      );
    });
  }, [onCode, keyboardUp, toCode]);

  async function submit(typed = code) {
    if (server === undefined || waiting.current || right) return;
    if (typed.length !== codeLength) {
      setCodeProblem('codeMissing');
      return;
    }
    waiting.current = true;
    setCodeProblem(undefined);
    setBusy('checking');
    const result = await server.check(address, typed);
    waiting.current = false;
    setBusy(undefined);
    if ('goOn' in result) {
      setRight(true);
      goingOn.current = setTimeout(result.goOn, goOnAfter);
      return;
    }
    if (result.refused === 'offline') {
      setCodeProblem('offline');
      return;
    }
    // After a wrong or blocked code, a new code may go out at once.
    setFreeResend(true);
    if (result.refused === 'too many attempts') {
      Keyboard.dismiss();
      setNeedsNewCode(true);
      setCodeProblem('tooManyAttempts');
      return;
    }
    setCodeProblem('wrongCode');
    // The cells are empty again for the next try, while the line still says what went wrong.
    emptying.current = setTimeout(() => {
      setCode((now) => (now === typed ? '' : now));
      setFocusKey((key) => key + 1);
    }, wrongStays);
  }

  async function resend() {
    if (server === undefined || waiting.current || right) return;
    waiting.current = true;
    setBusy('sending');
    const result = await server.request(address);
    waiting.current = false;
    setBusy(undefined);
    if (result !== 'sent') {
      setCodeProblem(result === 'too many' ? 'tooManyCodes' : 'offline');
      return;
    }
    newCodeIsOut();
    setFocusKey((key) => key + 1);
  }

  // Ten minutes after it went out, the code is no use any more, and the button sends a new one.
  const expire = useCallback(() => {
    Keyboard.dismiss();
    setNeedsNewCode(true);
    setFreeResend(true);
    setCodeProblem('codeExpired');
  }, []);

  const toEmail = useCallback(() => {
    Keyboard.dismiss();
    setEmailShown(true);
    setSending(false);
    setStep('email');
    setCodeProblem(undefined);
    toCode.set(
      stepTo(0, () => {
        setCodeShown(false);
      }),
    );
  }, [toCode]);

  // The phone's Back takes the second step back to the first, before the page itself closes. In the
  // second when the code was right it does nothing, since the app is about to go on.
  useFocusEffect(
    useCallback(() => {
      if (!onCode) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!right) toEmail();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [onCode, right, toEmail]),
  );

  return (
    <View style={styles.steps}>
      {emailShown ? (
        <View style={styles.step} pointerEvents={step === 'email' ? 'box-none' : 'none'}>
          <EmailStep
            job={job}
            current={current}
            email={email}
            onEmail={(value) => {
              setEmail(value);
              setWrongAddress(undefined);
              setRefusal(undefined);
            }}
            accepted={accepted}
            onAccept={() => {
              setAccepted(!accepted);
              setMissingAcceptance(false);
            }}
            wrongAddress={wrongAddress}
            missingAcceptance={missingAcceptance}
            refusal={refusal}
            busy={sending}
            onSend={() => {
              void sendCode();
            }}
            onBack={onBack}
            onTryFree={onTryFree}
            handOver={handOver}
            tourButton={tourButton}
            leave={toCode}
          />
        </View>
      ) : null}
      {codeShown ? (
        <View style={styles.step} pointerEvents={step === 'code' ? 'box-none' : 'none'}>
          <CodeStep
            job={job}
            email={address}
            code={code}
            onCode={(value) => {
              if (busy === 'checking') return;
              setCode(value);
              // Typing again clears what went wrong. Empty cells do not.
              if (value !== '') setCodeProblem(undefined);
              // The sixth digit goes to the API, also from autofill or a pasted code.
              if (value.length === codeLength && code.length < codeLength) void submit(value);
            }}
            problem={codeProblem}
            needsNewCode={needsNewCode}
            freeResend={freeResend}
            busy={busy}
            right={right}
            sentAt={sentAt}
            focusKey={focusKey}
            keyboardUp={keyboardUp}
            onSubmit={() => {
              void submit();
            }}
            onResend={() => {
              void resend();
            }}
            onExpire={expire}
            onBack={toEmail}
            emailButton={t(onCode ? 'signIn.sending' : 'signIn.sendCode')}
            arrive={toCode}
            greeting={greeting}
            leave={leave}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flex: 1 },
  step: { ...StyleSheet.absoluteFill },
});
