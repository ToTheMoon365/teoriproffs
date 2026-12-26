import Square from 'lucide-react-native/icons/square';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { useTranslation } from 'react-i18next';

import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours } from '../design/tokens';
import type { Language } from '../i18n/languages';

import { useReadAloud } from './useReadAloud';

interface ReadAloudButtonProps {
  /** The texts to read, in order. */
  texts: readonly string[];
  /** The language that the texts are in. */
  language: Language;
  /** Hands the screen a notice to show, such as that the device lacks a voice, or takes it away. */
  onNotice: (notice: string | undefined) => void;
}

/**
 * Reads the question, its options and its explanation aloud, at the
 * learner's speed (SWR-APP-064, SWR-APP-067), from a round tool at the top of
 * the question (D-175). Without a device voice for the language, it tells the
 * learner how to add one instead (SWR-APP-065). Somali comes with the
 * generated audio (SWR-APP-066). Give it a key that changes with the question
 * and the language, so that a new question stops the reading.
 */
export function ReadAloudButton({ texts, language, onNotice }: ReadAloudButtonProps) {
  const { speaking, toggle } = useReadAloud(texts, language, onNotice);
  return <VoiceTool speaking={speaking} onPress={toggle} />;
}

/** The round tool of the voice, for a screen that starts and stops the reading itself. */
export function VoiceTool({
  speaking,
  onPress,
  overPicture,
}: {
  speaking: boolean;
  onPress: () => void;
  overPicture?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <RoundTool
      label={speaking ? t('readAloud.stop') : t('readAloud.read')}
      {...(overPicture === undefined ? {} : { overPicture })}
      onPress={onPress}
      testID="read-aloud"
    >
      <Icon icon={speaking ? Square : Volume2} colour={colours.text} size={20} />
    </RoundTool>
  );
}
