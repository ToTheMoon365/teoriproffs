// The road signs that a lesson speaks of (S40), one row each: the sign, its name
// and what it means in the words of Vägmärken, which a press opens (D-240).
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { fontSizes, partSizes } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { SignTile } from '../signs/SignPicture';
import { useRoadSigns } from '../signs/useRoadSigns';

/** The tile of a sign and the room that the sign has on it, in dp. */
const tile = 84;
const room = [68, 64] as const;

interface LessonSignsProps {
  /** The IDs of the signs, such as `se-b-sign-b1`. */
  signs: readonly string[];
  /** The space over them, in dp. */
  marginTop: number;
}

export function LessonSigns({ signs, marginTop }: LessonSignsProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { signById, opens } = useRoadSigns();
  return (
    <View style={{ marginTop, gap: 14 * fit }} testID="lesson-signs">
      {signs
        .flatMap((id) => signById(id) ?? [])
        .map((sign) => {
          const [name, meaning] = [textIn(sign.name, language), textIn(sign.meaning, language)];
          return (
            <Pressable
              key={sign.id}
              accessibilityRole="button"
              accessibilityLabel={`${name.text}. ${meaning.text}`}
              accessibilityHint={t('book.openSign')}
              onPress={() => {
                opens(sign);
              }}
              style={[styles.row, { gap: 14 * fit }]}
              testID={`lesson-sign-${sign.id}`}
            >
              {({ pressed }) => (
                <>
                  <PressGround
                    pressed={pressed}
                    start={-8}
                    end={-8}
                    top={-6}
                    bottom={-6}
                    radius={18}
                  />
                  <SignTile sign={sign} room={room} height={tile} width={tile} />
                  <View style={styles.words}>
                    <ContentText language={name.language} style={styles.name}>
                      {name.text}
                    </ContentText>
                    <ContentText language={meaning.language} style={styles.meaning}>
                      {meaning.text}
                    </ContentText>
                  </View>
                </>
              )}
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  words: {
    flex: 1,
  },
  name: {
    fontSize: fontSizes.body,
    fontWeight: '600',
  },
  meaning: {
    fontSize: partSizes.moment,
  },
});
