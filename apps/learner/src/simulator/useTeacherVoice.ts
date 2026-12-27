import { useEffect, useRef } from 'react';

import { speakAll, stopSpeaking, voiceFor } from '../readAloud/speech';
import { readSpeed } from '../readAloud/speed';

/** The teacher's words are in Swedish only for now (D-219), so no other voice can read them. */
const language = 'sv';

/** What it asks for is said when the page has opened, and the phone has told whether a screen reader is on, in milliseconds. */
const beforeFirst = 300;

/**
 * Reads each new line of the teacher aloud with the phone's own voice
 * (SWR-APP-433), in place of the one before it. Without a voice for the
 * language it is silent. What the teacher asks for is said when the drive
 * begins, and not once more when it is still what is left after a tip.
 *
 * @param text What the teacher says now, or undefined while it is silent.
 * @param run The drive, by its number.
 * @param asks Whether it is what the teacher asked for at first.
 */
export function useTeacherVoice(text: string | undefined, run: number, asks: boolean): void {
  /** The drive in which the teacher has said what it asks for. */
  const asked = useRef(0);
  useEffect(() => {
    if (text === undefined || (asks && asked.current === run)) return;
    let newer = false;
    const say = async () => {
      const voice = await voiceFor(language);
      if (newer) return;
      if (asks) asked.current = run;
      if (voice === undefined) return;
      stopSpeaking();
      speakAll([text], voice, readSpeed(), () => undefined);
    };
    const timer = setTimeout(() => void say(), asks ? beforeFirst : 0);
    return () => {
      newer = true;
      clearTimeout(timer);
    };
  }, [text, run, asks]);
}
