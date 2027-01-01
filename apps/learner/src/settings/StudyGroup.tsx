import type { InstalledRelease } from '@teoriproffs/local-store';
import Calendar from 'lucide-react-native/icons/calendar';
import ChartNoAxesColumnIncreasing from 'lucide-react-native/icons/chart-no-axes-column-increasing';
import IdCard from 'lucide-react-native/icons/id-card';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';

import { useOffer } from '../access/useAccess';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { pageMargin, spacing } from '../design/tokens';
import { examsOf } from '../exam/exams';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers, levels, type LearnerAnswers } from '../newLearner/answers';
import { LicenceChoices } from '../newLearner/LicenceChoices';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStore } from '../store/StoreProvider';
import { useToday } from '../today';

import { ChoiceSheet } from './ChoiceSheet';
import { Group } from './Group';
import { SettingRow } from './SettingRow';
import { testLine } from './settingsWords';

/**
 * Ditt plugg in the settings (S24): the answers of the first questions that
 * Din plan goes by (SWR-APP-157), each with its sheet: the licence, the level
 * and the day of the test.
 */
export function StudyGroup({
  learner,
  release,
}: {
  learner: LearnerAnswers;
  release: InstalledRelease | undefined;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { width } = useWindowDimensions();
  const fit = useFit();
  const db = useStore();
  const today = useToday();
  const free = useOffer() === 'free tier';
  const [open, setOpen] = useState<'licence' | 'level' | 'test'>();
  // The free version has one exam. Once it is taken, the third level can only start with questions.
  const [examTaken, setExamTaken] = useState(false);
  const level = learner.level === '' ? 'begun' : learner.level;
  const close = () => {
    setOpen(undefined);
  };
  return (
    <>
      <Group title={t('settings.study')} testID="settings-study">
        <SettingRow
          icon={IdCard}
          name={t('settings.licence')}
          value={t('welcome.packages.car')}
          onPress={() => {
            setOpen('licence');
          }}
          testID="settings-licence"
        />
        <SettingRow
          icon={ChartNoAxesColumnIncreasing}
          name={t('settings.level')}
          value={t(`newLearner.levels.${level}`)}
          onPress={() => {
            setExamTaken(
              free && release !== undefined && examsOf(db, release.package, true).length > 0,
            );
            setOpen('level');
          }}
          testID="settings-level"
        />
        <SettingRow
          icon={Calendar}
          name={t('newLearner.testLabel')}
          value={testLine(t, language, learner.test, today)}
          onPress={() => {
            setOpen('test');
          }}
          testID="settings-test-day"
        />
      </Group>
      <Sheet
        open={open === 'licence'}
        onClose={close}
        title={t('newLearner.licenceTitle')}
        line={t('settings.licenceLater')}
        action={{ label: t('settings.done'), onPress: close, testID: 'licence-sheet-done' }}
        testID="licence-sheet"
      >
        <LicenceChoices
          width={width - 2 * pageMargin * fit}
          top={spacing.m}
          onChoose={(licence) => {
            learnerAnswers.set({ licence });
          }}
        />
      </Sheet>
      <ChoiceSheet
        open={open === 'level'}
        onClose={close}
        title={t('newLearner.levelTitle')}
        line={t('settings.levelHint')}
        options={levels.map((value) => ({
          value,
          label: t(`newLearner.levels.${value}`),
          detail: t(`settings.levelDoes.${value === 'soon' && examTaken ? 'some' : value}`),
          testID: `level-${value}`,
        }))}
        chosen={level}
        onChoose={(chosen) => {
          learnerAnswers.changeLevel(chosen);
        }}
        testID="level-sheet"
      />
      <TestDaySheet open={open === 'test'} onClose={close} />
    </>
  );
}
