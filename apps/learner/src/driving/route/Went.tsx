// Så gick det (EP-024): the drive area by area, as the driving test looks at
// it. What there is to practise stands first, the most dangerous on top, with
// the number that it has on the map. Then comes what the app does not know
// before they have said it. The last line says what a phone never sees, which
// the supervisor does.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Assessed } from '@teoriproffs/simulator/route';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, minTouchSize } from '../../design/tokens';
import { Hairline, RowGround, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';

const look = partColours.drive;
/** The side of the mark before a name, in dp. */
const mark = 26;

export function Went({
  areas,
  asks,
  onOpen,
  onAsk,
}: {
  /** The areas in the order of the page (inOrder). */
  areas: readonly Assessed[];
  /** At how many crossroads the app does not know whether a sign stands. */
  asks: number;
  /** Opens what there is to practise of an area. */
  onOpen: (area: Assessed) => void;
  onAsk: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View testID="how-it-went">
      <WhiteCard>
        {areas.map((assessed, i) => {
          const { area, all, well, notices } = assessed;
          const fine = notices.length === 0;
          return (
            <Fragment key={area}>
              {i === 0 ? null : <Hairline start={56} />}
              <Row
                name={t(`driving.went.${area}`)}
                // The speed counts seconds, and the others count times.
                figure={
                  area === 'speed'
                    ? t('practice.page.percent', { percent: Math.floor((100 * well) / all) })
                    : t('practice.page.ofCount', { done: well, total: all })
                }
                mark={
                  fine ? (
                    <Mark ground={meaningColours.good.ground}>
                      <View
                        style={[
                          styles.dot,
                          { width: 10 * fit, height: 10 * fit, borderRadius: 5 * fit },
                        ]}
                      />
                    </Mark>
                  ) : (
                    <Mark ground={meaningColours.gap.mark}>
                      <AppText style={styles.number}>{i + 1}</AppText>
                    </Mark>
                  )
                }
                {...(fine
                  ? {}
                  : {
                      ink: meaningColours.gap.ink,
                      onPress: () => {
                        onOpen(assessed);
                      },
                    })}
                testID={`went-${area}`}
              />
            </Fragment>
          );
        })}
        {asks === 0 ? null : (
          <>
            <Hairline start={56} />
            <Row
              name={t('driving.sign.asks')}
              figure={String(asks)}
              mark={
                <Mark ground={look.ink}>
                  <AppText style={styles.number}>?</AppText>
                </Mark>
              }
              ink={look.ink}
              onPress={onAsk}
              testID="ask-signs"
            />
          </>
        )}
      </WhiteCard>
      <AppText style={[styles.unseen, { marginTop: 10 * fit }]}>{t('driving.went.unseen')}</AppText>
    </View>
  );
}

function Mark({ ground, children }: { ground: string; children: ReactNode }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.mark,
        {
          width: mark * fit,
          height: mark * fit,
          borderRadius: (mark / 2) * fit,
          backgroundColor: ground,
        },
      ]}
    >
      {children}
    </View>
  );
}

function Row({
  name,
  figure,
  mark: before,
  ink,
  onPress,
  testID,
}: {
  name: string;
  figure: string;
  mark: ReactNode;
  /** The colour of the figure, where it asks for a look. */
  ink?: string;
  /** What a press opens. A row without it only says how it went. */
  onPress?: () => void;
  testID: string;
}) {
  const fit = useFit();
  const opens = onPress !== undefined;
  return (
    <Pressable
      accessibilityRole={opens ? 'button' : 'text'}
      accessibilityLabel={`${name}, ${figure}`}
      disabled={!opens}
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: minTouchSize * fit,
          gap: 14 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 12 * fit,
        },
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          {before}
          <AppText style={styles.name}>{name}</AppText>
          <View style={[styles.row, { gap: 6 * fit }]}>
            <AppText style={[styles.figure, ink !== undefined && { color: ink }]}>{figure}</AppText>
            <View style={{ width: 20 * fit }}>
              {opens ? <Icon icon={ChevronRight} directional colour={look.ink} size={20} /> : null}
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    backgroundColor: meaningColours.good.mark,
  },
  number: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  name: {
    flex: 1,
    fontWeight: '600',
  },
  figure: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  unseen: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
