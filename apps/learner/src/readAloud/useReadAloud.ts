import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '../i18n/languages';

import { speakAll, stopSpeaking, voiceFor } from './speech';
import { readSpeed } from './speed';

/**
 * Reads texts aloud with the device's own voice, at the learner's speed
 * (SWR-APP-064, SWR-APP-067), for each button that offers it. Without a voice
 * for the language it hands over a notice that tells the learner how to add
 * one instead (SWR-APP-065). The reading stops when the button goes.
 */
export function useReadAloud(
  texts: readonly string[],
  language: Language,
  onNotice: (notice: string | undefined) => void,
): { speaking: boolean; toggle: () => void; stop: () => void } {
  const { t } = useTranslation();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => stopSpeaking, []);

  async function start() {
    onNotice(undefined);
    if (language === 'so') {
      onNotice(t('readAloud.somaliLater'));
      return;
    }
    const voice = await voiceFor(language);
    if (voice === undefined) {
      onNotice(t('readAloud.noVoice', { language: t(`languageNames.${language}`) }));
      return;
    }
    setSpeaking(true);
    speakAll(texts, voice, readSpeed(), () => {
      setSpeaking(false);
    });
  }

  /** Ends the reading, as when the page says something else than what is read. */
  function stop() {
    stopSpeaking();
    setSpeaking(false);
  }

  function toggle() {
    if (speaking) stop();
    else void start();
  }

  return { speaking, toggle, stop };
}
