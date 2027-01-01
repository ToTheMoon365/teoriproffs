import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';

import { levels, type Level } from './answers';

/**
 * The level question of S31 (D-140): three options, each with what it means
 * for practice. None is chosen until the learner taps one, and without a
 * choice practice starts with the basics (SWR-APP-155).
 */
export function LevelChoices({
  chosen,
  onChoose,
}: {
  chosen: Level | '';
  onChoose: (level: Level) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 10 * fit }} testID="level-choices">
      {levels.map((level) => (
        <Choice
          key={level}
          onSky
          role="radio"
          label={t(`newLearner.levels.${level}`)}
          detail={t(`newLearner.levels.${level}Detail`)}
          checked={chosen === level}
          onPress={() => {
            onChoose(level);
          }}
          testID={`level-${level}`}
        />
      ))}
    </View>
  );
}
