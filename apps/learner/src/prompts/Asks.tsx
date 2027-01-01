import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { useFit } from '../design/fit';
import { useCalm } from '../design/windowTurn';
import { Popup, PopupText } from '../part/Popup';
import { settingsColours as look } from '../settings/settingsLook';

/** How long the button says thank you before the sheet goes down, in ms. */
const thanksTime = 1100;

interface AsksProps {
  open: boolean;
  title: string;
  /** One short sentence under the title. */
  line: string;
  thing?: ReactNode;
  children: ReactNode;
  send: {
    label: string;
    /** What the button says once it is sent. */
    sent: string;
    /** What a screen reader hears then. */
    thanks: string;
    /** Whether there is nothing to send yet. */
    disabled: boolean;
    onSend: () => void;
    testID: string;
  };
  skip: { label: string; onSkip: () => void; testID: string };
  /** Runs when the learner has answered or skipped, and the sheet may go down. */
  onDone: () => void;
  testID: string;
}

/**
 * A sheet that asks the learner something as the app starts (S22, S23): what
 * there is to answer, the green button that sends it, and a quiet way to skip
 * it. Once it is sent the button says thank you, and the sheet goes down by
 * itself. It comes by itself too, so it takes no tap in its first moment.
 */
export function Asks({
  open,
  title,
  line,
  thing,
  children,
  send,
  skip,
  onDone,
  testID,
}: AsksProps) {
  const fit = useFit();
  const takesTap = useCalm(open);
  const [sent, setSent] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!sent) return undefined;
    const timer = setTimeout(() => {
      done.current();
    }, thanksTime);
    return () => {
      clearTimeout(timer);
    };
  }, [sent]);

  function skips() {
    if (sent || !takesTap()) return;
    skip.onSkip();
    onDone();
  }

  return (
    <Popup
      open={open}
      onClose={skips}
      look={look}
      thing={thing}
      title={title}
      action={{
        label: sent ? send.sent : send.label,
        disabled: send.disabled && !sent,
        onPress: () => {
          if (sent || !takesTap()) return;
          send.onSend();
          setSent(true);
          AccessibilityInfo.announceForAccessibility(send.thanks);
        },
        testID: send.testID,
      }}
      quiet={{ label: skip.label, onPress: skips, testID: skip.testID }}
      testID={testID}
    >
      <PopupText>{line}</PopupText>
      <View style={{ marginTop: 16 * fit, gap: 9 * fit }}>{children}</View>
    </Popup>
  );
}
