// The signs that stand at a kind of place (EP-024), large on their posts in the
// land of the door, each with its name and what it means in the sky beside it, in
// the words of Vägmärken. A press opens the sign there.
import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { imageXml } from '../../content/images';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useRoadSigns } from '../../signs/useRoadSigns';

import { signsAt } from './knowHow';
import { landSizes, OnPost, SignLand } from './SignLand';
import type { Met } from './signs';

/** In dp: the largest that a sign is, its upper edge, the middle of its post, where its words begin and how wide a sign with its words is where there are more. The words stand in the sky, over the woods. */
const sizes = { sign: 96, top: 38, middle: 68, words: 132, slot: 356 };

export function SignsHere({ of, inPage }: { of: Met; inPage: StyleProp<ViewStyle> }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { signOf, opens } = useRoadSigns();
  const signs = signsAt[of].flatMap((code) => signOf(code) ?? []);
  if (signs.length === 0) return null;
  // One sign has all of the land. Of more, one sees the edge of the next.
  const slot = signs.length === 1 ? Math.min(width, 420 * fit) : sizes.slot * fit;
  return (
    <>
      <View style={inPage}>
        <AppText accessibilityRole="header" style={styles.head}>
          {t('driving.about.signs', { count: signs.length })}
        </AppText>
      </View>
      <SignLand
        all={signs.length * slot}
        {...(signs.length === 1 ? {} : { snap: slot })}
        testID="signs-here"
      >
        {signs.map((sign) => {
          const [name, meaning] = [textIn(sign.name, language), textIn(sign.meaning, language)];
          return (
            <Pressable
              key={sign.id}
              accessibilityRole="button"
              accessibilityLabel={`${name.text}. ${meaning.text}`}
              accessibilityHint={t('driving.about.openSign')}
              onPress={() => {
                opens(sign);
              }}
              style={({ pressed }) => [
                { width: slot, minHeight: landSizes.high * fit },
                pressed && styles.pressed,
              ]}
              testID={`sign-${sign.id}`}
            >
              <OnPost
                picture={imageXml(sign.package, sign.image) ?? ''}
                size={sizes.sign}
                top={sizes.top}
                middle={sizes.middle}
              />
              <View
                style={[styles.words, { top: 24 * fit, left: sizes.words * fit, right: 12 * fit }]}
              >
                <ContentText language={name.language} style={styles.name}>
                  {name.text}
                </ContentText>
                <ContentText
                  language={meaning.language}
                  numberOfLines={5}
                  style={[styles.meaning, { marginTop: 2 * fit }]}
                >
                  {meaning.text}
                </ContentText>
              </View>
            </Pressable>
          );
        })}
      </SignLand>
    </>
  );
}

const styles = StyleSheet.create({
  head: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
  words: {
    position: 'absolute',
  },
  name: {
    color: colours.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  meaning: {
    color: '#3d5270',
    fontSize: 15,
    lineHeight: 21,
  },
});
