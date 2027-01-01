import Globe from 'lucide-react-native/icons/globe';
import Languages from 'lucide-react-native/icons/languages';
import Vibrate from 'lucide-react-native/icons/vibrate';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { choiceHaptic, readHaptics, writeHaptics } from '../design/haptics';
import { useLanguage } from '../i18n/LanguageProvider';
import { languages, ownNames, type Language } from '../i18n/languages';
import { readSpeed, writeSpeed, type ReadAloudSpeed } from '../readAloud/speed';
import { markSettingsChanged } from '../sync/settings';

import { ChoiceSheet } from './ChoiceSheet';
import { Group } from './Group';
import { SettingRow } from './SettingRow';
import { SpeedSheet, speedWords } from './SpeedSheet';

/**
 * Språk och ljud in the settings (S24): the language of the app
 * (SWR-APP-058) and the second one of the questions (SWR-APP-145), how fast
 * the app reads aloud (SWR-APP-067), and the vibrations (SWR-APP-227), whose
 * row is itself a switch.
 */
export function SoundGroup() {
  const { t } = useTranslation();
  const { language, setLanguage, secondary, setSecondary } = useLanguage();
  const [open, setOpen] = useState<'language' | 'secondary' | 'speed'>();
  const [speed, setSpeed] = useState(readSpeed);
  const [haptics, setHaptics] = useState(readHaptics);
  const close = () => {
    setOpen(undefined);
  };
  /** A language by its own name, which a learner finds whatever the app shows. Screen readers say it in the app's language too. */
  const optionOf = (value: Language) => {
    const label = ownNames[value];
    const name = t(`languageNames.${value}`);
    return { value, label, spoken: label === name ? label : `${label}, ${name}` };
  };
  function choose(next: ReadAloudSpeed) {
    writeSpeed(next);
    setSpeed(next);
    markSettingsChanged();
  }
  return (
    <>
      <Group title={t('settings.sound')} testID="settings-sound">
        <SettingRow
          icon={Globe}
          name={t('settings.language')}
          value={ownNames[language]}
          onPress={() => {
            setOpen('language');
          }}
          testID="settings-language"
        />
        <SettingRow
          icon={Languages}
          name={t('settings.secondaryLanguage')}
          value={secondary === undefined ? t('settings.noSecondaryLanguage') : ownNames[secondary]}
          onPress={() => {
            setOpen('secondary');
          }}
          testID="settings-secondary"
        />
        <SettingRow
          icon={Volume2}
          name={t('settings.readAloud')}
          value={t(`settings.speed.${speedWords[speed]}`)}
          onPress={() => {
            setOpen('speed');
          }}
          testID="settings-speed"
        />
        <SettingRow
          icon={Vibrate}
          name={t('settings.haptics')}
          on={haptics}
          // The click follows the choice: it comes as the vibrations go on, and not as they go off.
          feel="none"
          onPress={() => {
            writeHaptics(!haptics);
            setHaptics(!haptics);
            choiceHaptic();
          }}
          testID="settings-haptics"
        />
      </Group>
      <ChoiceSheet
        open={open === 'language'}
        onClose={close}
        title={t('settings.language')}
        line={t('settings.languageHint')}
        options={languages.map((value) => ({ ...optionOf(value), testID: `language-${value}` }))}
        chosen={language}
        onChoose={setLanguage}
        testID="language-sheet"
      />
      <ChoiceSheet<Language | undefined>
        open={open === 'secondary'}
        onClose={close}
        title={t('settings.secondaryLanguage')}
        line={t('settings.secondaryLanguageHint')}
        options={[
          { value: undefined, label: t('settings.noSecondaryLanguage'), testID: 'secondary-none' },
          ...languages
            .filter((value) => value !== language)
            .map((value) => ({ ...optionOf(value), testID: `secondary-${value}` })),
        ]}
        chosen={secondary}
        onChoose={setSecondary}
        testID="secondary-sheet"
      />
      <SpeedSheet open={open === 'speed'} onClose={close} speed={speed} onChoose={choose} />
    </>
  );
}
