import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { memo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours } from '../design/tokens';
// Written by `pnpm notices` from the packages that the production bundle
// contains, and kept up to date by `pnpm check:licences` (SWR-APP-142).
import native from '../legal/native-libraries.json';
import notices from '../legal/open-source.json';
import { softWhite } from '../part/SoftRow';
import { ReadingIntro } from '../settings/ReadingPage';
import { settingsColours as look } from '../settings/settingsLook';
import { SettingsPage } from '../settings/SettingsPage';

type Notice = (typeof notices)[number];

/**
 * The libraries that Gradle adds to the Android build, written by
 * `pnpm notices:native`. Many share one licence text, which the file holds
 * once. A library with NOTICE files shows their attribution notices after
 * its licence text, as Apache-2.0 asks.
 */
const nativeTexts: Record<string, string> = native.texts;
const nativeNotices: Notice[] = native.libraries.map((library) => ({
  name: library.name,
  version: library.version,
  licence: library.licence,
  text: [library.text, library.notice]
    .map((key) => (key === undefined ? undefined : nativeTexts[key]))
    .filter((text) => text !== undefined)
    .join('\n\n'),
}));

/** Two versions of a package can be in the app at once. */
const keyOf = ({ name, version }: Notice) => `${name}@${version}`;

/**
 * S27, the open-source software that the app contains: a row with the name,
 * version and licence of each package, and after them of each native library of
 * the Android build. A row opens its full licence text under it, which keeps
 * its original language (SWR-APP-142). Only the rows in view are drawn, since
 * there are more than 200.
 */
export function OpenSourceScreen() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // One function for every row, so that only the row that opens or closes is drawn again.
  const toggle = useCallback((key: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);
  return (
    <SettingsPage
      title={t('openSource.title')}
      line={t('openSource.counts', {
        packages: t('openSource.packages', { count: notices.length }),
        libraries: t('openSource.libraries', { count: nativeNotices.length }),
      })}
      testID="open-source-page"
    >
      {(room) => (
        <SectionList
          sections={[
            { title: undefined, data: notices },
            { title: t('openSource.nativeTitle'), data: nativeNotices },
          ]}
          keyExtractor={keyOf}
          extraData={open}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={<ReadingIntro>{t('openSource.intro')}</ReadingIntro>}
          renderSectionHeader={({ section: { title } }) => <GroupTitle title={title} />}
          renderItem={({ item, index, section: { data } }) => (
            <NoticeRow
              notice={item}
              first={index === 0}
              last={index === data.length - 1}
              expanded={open.has(keyOf(item))}
              onToggle={toggle}
            />
          )}
          scrollIndicatorInsets={{ top: room.paddingTop }}
          contentContainerStyle={room}
          testID="open-source-page-scroll"
        />
      )}
    </SettingsPage>
  );
}

/** The name over a group of rows, or the room over one that needs none. */
function GroupTitle({ title }: { title: string | undefined }) {
  const fit = useFit();
  if (title === undefined) return <View style={{ height: 16 * fit }} />;
  return (
    <AppText
      accessibilityRole="header"
      style={[styles.title, { marginTop: 24 * fit, marginBottom: 8 * fit, marginStart: 6 * fit }]}
    >
      {title}
    </AppText>
  );
}

interface NoticeRowProps {
  notice: Notice;
  /** Whether it is the first and the last of its group, whose ground is round there. */
  first: boolean;
  last: boolean;
  expanded: boolean;
  /** Opens or closes the row of a package or library. */
  onToggle: (key: string) => void;
}

/**
 * One package or library. The names, versions and licence texts are in
 * English, so they are written from left to right also in Arabic, starting at
 * the start edge of the interface (SWR-APP-061).
 */
const NoticeRow = memo(function NoticeRow({
  notice,
  first,
  last,
  expanded,
  onToggle,
}: NoticeRowProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const round = 22 * fit;
  return (
    <View
      style={[
        styles.ground,
        first && { borderTopLeftRadius: round, borderTopRightRadius: round },
        last && { borderBottomLeftRadius: round, borderBottomRightRadius: round },
      ]}
    >
      {first ? null : <View style={[styles.line, { height: fit, marginStart: 16 * fit }]} />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${notice.name}, ${t('openSource.versionAndLicence', {
          version: notice.version,
          licence: notice.licence,
        })}`}
        accessibilityState={{ expanded }}
        onPress={() => {
          onToggle(keyOf(notice));
        }}
        style={[
          styles.row,
          {
            minHeight: 60 * fit,
            gap: 12 * fit,
            paddingVertical: 8 * fit,
            paddingStart: 16 * fit,
            paddingEnd: 12 * fit,
          },
        ]}
      >
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={5} end={5} top={2} bottom={2} onTint />
            <View style={styles.names}>
              <ContentText language="en" style={styles.name}>
                {notice.name}
              </ContentText>
              <ContentText language="en" style={styles.version}>
                {`${notice.version} · ${notice.licence}`}
              </ContentText>
            </View>
            <Icon
              icon={expanded ? ChevronDown : ChevronRight}
              directional={!expanded}
              colour={look.line}
              size={18}
              strokeWidth={2.2}
            />
          </>
        )}
      </Pressable>
      {expanded ? (
        <ContentText
          language="en"
          selectable
          style={[
            styles.licence,
            { marginHorizontal: 16 * fit, marginTop: 2 * fit, marginBottom: 16 * fit },
          ]}
        >
          {notice.text}
        </ContentText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  title: { color: look.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  ground: { backgroundColor: softWhite },
  line: { backgroundColor: 'rgba(43, 74, 128, 0.1)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  names: { flex: 1 },
  name: { alignSelf: 'flex-start', lineHeight: 22, fontWeight: '600' },
  version: { alignSelf: 'flex-start', color: colours.mutedText, fontSize: 14, lineHeight: 20 },
  licence: { color: colours.mutedText, fontSize: 13, lineHeight: 19 },
});
