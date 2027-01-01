import { giveStopReason, replyToSurvey } from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { Fit } from '../design/fit';
import { sheetLeaving } from '../design/Sheet';
import { useWindowTurn } from '../design/windowTurn';
import { useLaunched } from '../launch/LaunchCover';
import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';
import { sessionGapMs } from '../telemetry/telemetry';

import { BreakPrompt } from './BreakPrompt';
import {
  closePrompt,
  leaveApp,
  noteReach,
  promptOf,
  returnToApp,
  startPrompts,
  subscribe,
  type Prompt,
  type Reach,
} from './prompts';
import { SurveyPrompt } from './SurveyPrompt';

/** The random bytes of an ID. */
const idBytes = 10;

const clock = () => ({ now: Date.now(), random: getRandomBytes(idBytes) });

/**
 * Asks the learner, over the screen where the app starts, for the reason
 * after a break (S23, SWR-APP-121) or to answer a survey (S22,
 * SWR-APP-120), as prompts.ts decides. A reply waits on the device and goes
 * to the API with the next sync, which it asks for at once. A prompt opens
 * only after the launch screen, so that it never slides over it (S29), and
 * after the popup of an exam that the learner left (D-188).
 */
export function StartPrompts() {
  const db = useStore();
  const { state, apiUrl } = useAccount();
  const prompt = useSyncExternalStore(subscribe, () => promptOf(db));
  const launched = useLaunched();
  // The question whose sheet goes down, after which it is forgotten.
  const [done, setDone] = useState<Prompt>();
  const shown = useWindowTurn(launched && prompt !== undefined && done !== prompt);

  const reach: Reach =
    apiUrl === undefined || state.status === 'signed out'
      ? 'no'
      : state.status === 'signed in'
        ? 'yes'
        : 'unknown';

  useEffect(() => {
    startPrompts(db, Date.now(), getRandomBytes(idBytes));
    let backgroundSince: number | undefined;
    const subscription = AppState.addEventListener('change', (next) => {
      const now = Date.now();
      if (next === 'background') {
        backgroundSince ??= now;
        leaveApp(db, now);
      } else if (next === 'active') {
        returnToApp(
          db,
          now,
          backgroundSince !== undefined && now - backgroundSince >= sessionGapMs,
        );
        backgroundSince = undefined;
      }
    });
    return () => {
      subscription.remove();
    };
  }, [db]);

  useEffect(() => {
    noteReach(db, reach);
  }, [db, reach]);

  useEffect(() => {
    if (done === undefined) return undefined;
    const timer = setTimeout(() => {
      setDone(undefined);
      closePrompt(db);
    }, sheetLeaving);
    return () => {
      clearTimeout(timer);
    };
  }, [db, done]);
  function onDone() {
    setDone(prompt);
  }

  if (prompt === undefined) return null;
  return (
    <Fit>
      {prompt.kind === 'survey' ? (
        <SurveyPrompt
          key={prompt.survey.id}
          open={shown}
          survey={prompt.survey}
          onReply={(answers) => {
            replyToSurvey(db, prompt.survey.id, answers, clock());
            noteChange();
          }}
          onDone={onDone}
        />
      ) : (
        <BreakPrompt
          open={shown}
          onAnswer={(answer) => {
            giveStopReason(db, { occasion: 'break', ...answer }, clock());
            noteChange();
          }}
          onDone={onDone}
        />
      )}
    </Fit>
  );
}
