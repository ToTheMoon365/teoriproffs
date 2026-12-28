// The signs that stand at a kind of place (EP-024), each with its name and what
// it means, in the words of Vägmärken. A press opens the sign there.
import { publishedRoadSigns } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { Hairline, RowGround, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { SignTile } from '../../signs/SignPicture';
import { useStore } from '../../store/StoreProvider';

import type { Met } from './signs';
import { signsAt } from './knowHow';

const look = partColours.drive;
/** How large the tile of a sign is, in dp. */
const tile = 92;

export function SignsHere({ of, headStyle }: { of: Met; headStyle: object }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const db = useStore();
  const release = useStudyPackage();
  const all = useMemo(
    () => (release === undefined ? [] : publishedRoadSigns(db, release.package)),
    [db, release],
  );
  const signs = signsAt[of].flatMap(
    (code) => all.find(({ id }) => id.endsWith(`-sign-${code}`)) ?? [],
  );
  if (signs.length === 0) return null;
  return (
    <>
      <AppText accessibilityRole="header" style={headStyle}>
        {t('driving.about.signs', { count: signs.length })}
      </AppText>
      <View style={{ marginTop: 12 * fit }}>
        <WhiteCard testID="signs-here">
          {signs.map((sign, i) => {
            const [name, meaning] = [textIn(sign.name, language), textIn(sign.meaning, language)];
            return (
              <Fragment key={sign.id}>
                {i === 0 ? null : <Hairline start={tile + 28} />}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${name.text}. ${meaning.text}`}
                  accessibilityHint={t('driving.about.openSign')}
                  onPress={() => {
                    router.push({
                      pathname: '/signs/group',
                      params: { id: sign.category, sign: sign.id },
                    });
                  }}
                  style={[styles.row, { minHeight: 120 * fit, gap: 14 * fit, padding: 14 * fit }]}
                  testID={`sign-${sign.id}`}
                >
                  {({ pressed }) => (
                    <>
                      <RowGround pressed={pressed} lines />
                      <SignTile
                        sign={sign}
                        room={[64, 64]}
                        height={tile}
                        width={tile}
                        radius={24}
                        ground={look.tint}
                      />
                      <View style={styles.grows}>
                        <ContentText language={name.language} style={styles.name}>
                          {name.text}
                        </ContentText>
                        <ContentText language={meaning.language} style={styles.meaning}>
                          {meaning.text}
                        </ContentText>
                      </View>
                      <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
                    </>
                  )}
                </Pressable>
              </Fragment>
            );
          })}
        </WhiteCard>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontWeight: '600',
  },
  meaning: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
});
