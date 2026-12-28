// How the driving comes on (EP-024): every moment under its main kind with a dot
// for each of the last drives, and what they have not met yet. A press on one
// opens its rule, its theory, its film and its exercise, and the drives that had
// it. So the next drive has something to look for.
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { Hairline, WhiteCard } from '../../design/WhiteCard';
import type { Drive } from '../record/drives';

import { useDriveWords } from './driveName';
import { useMomentWords } from './evaluationWords';
import { grouped } from './groups';
import { Lately } from './Lately';
import type { MomentKind } from './lessons';
import { GroupCard, pictureOfGroup, TypeCell, useGroupName } from './MomentGroups';
import { Mark, MomentRow, rowMark } from './MomentRow';
import { MomentSheet } from './MomentSheet';
import { unmetOf, type Progress } from './progress';
import { typePictureOf } from './signs';

export function ComingOn({
  drives,
  progress,
  onDrive,
}: {
  drives: readonly Drive[];
  progress: readonly Progress[];
  onDrive: (drive: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const nameOf = useGroupName();
  const { sumOf, lineOf, figureOf } = useMomentWords();
  const [shown, setShown] = useState<MomentKind>();
  const all = grouped(progress);
  const alone = all
    .filter(({ id }) => id === 'speed' || id === 'braking')
    .flatMap(({ moments: [one] }) => one);
  const unmet = unmetOf(progress);
  /** What a screen reader says for a moment: its dots in words, and how often. */
  const saidOf = ({ kind, tally, lately }: Progress) => {
    const well = { count: lately.length, well: lately.filter(Boolean).length };
    return [
      [
        t(`driving.met.${kind}`),
        ...(lately.length === 0 ? [] : [t('driving.progress.well', well)]),
      ].join(', '),
      sumOf([tally]),
      t(`driving.types.${kind}`),
    ].join('. ');
  };
  return (
    <>
      <AppText
        accessibilityRole="header"
        style={[styles.title, { marginTop: 26 * fit }]}
        testID="coming-on"
      >
        {t('driving.progress.title')}
      </AppText>
      <AppText style={styles.line}>{t('driving.progress.line')}</AppText>
      {alone.length === 0 ? null : (
        <WhiteCard>
          {alone.map((one, i) => (
            <Fragment key={one.kind}>
              {i === 0 ? null : <Hairline start={rowMark.text} />}
              <MomentRow
                mark={
                  <SvgXml
                    xml={typePictureOf(one.kind)}
                    width={rowMark.size * fit}
                    height={rowMark.size * fit}
                  />
                }
                name={t(`driving.met.${one.kind}`)}
                line={lineOf(one.tally)}
                end={<Lately went={one.lately} />}
                onPress={() => {
                  setShown(one.kind);
                }}
                testID={`moment-${one.kind}`}
              />
            </Fragment>
          ))}
        </WhiteCard>
      )}
      {all
        .filter(({ id }) => id !== 'speed' && id !== 'braking')
        .map(({ id, moments }) => {
          const kinds = moments.map(({ kind }) => kind);
          return (
            <GroupCard
              key={id}
              id={id}
              name={nameOf(id, kinds)}
              picture={pictureOfGroup(id, [moments[0].kind, ...kinds])}
              line={sumOf(moments.map(({ tally }) => tally))}
            >
              {moments.map((one) => (
                <TypeCell
                  key={one.kind}
                  kind={one.kind}
                  spoken={saidOf(one)}
                  tone={one.lately.at(-1) === false ? 'practise' : 'plain'}
                  onPress={() => {
                    setShown(one.kind);
                  }}
                >
                  {one.lately.length === 0 ? (
                    <AppText style={styles.figure}>{figureOf(one.tally)}</AppText>
                  ) : (
                    <Lately went={one.lately} />
                  )}
                </TypeCell>
              ))}
            </GroupCard>
          );
        })}
      {unmet.length === 0 ? null : (
        <GroupCard
          id="unmet"
          name={t('driving.progress.unmet')}
          line={t('driving.progress.unmetLine')}
        >
          {unmet.map((kind) => (
            <TypeCell
              key={kind}
              kind={kind}
              spoken={t('driving.progress.not', { name: t(`driving.met.${kind}`) })}
              tone="unmet"
              onPress={() => {
                setShown(kind);
              }}
            />
          ))}
        </GroupCard>
      )}
      <Moment
        drives={drives}
        kind={shown}
        progress={progress}
        onClose={() => {
          setShown(undefined);
        }}
        onDrive={(drive) => {
          setShown(undefined);
          onDrive(drive);
        }}
      />
    </>
  );
}

/** One moment over all drives: its rule, what one learns about it, and the drives that had it. */
function Moment({
  drives,
  kind,
  progress,
  onClose,
  onDrive,
}: {
  drives: readonly Drive[];
  /** What the sheet is about, or nothing while it is closed. */
  kind: MomentKind | undefined;
  progress: readonly Progress[];
  onClose: () => void;
  onDrive: (drive: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { nameOf } = useDriveWords();
  const { sumOf, lineOf } = useMomentWords();
  // The sheet keeps what it is about while it goes out.
  const [kept, setKept] = useState(kind);
  if (kind !== undefined && kind !== kept) setKept(kind);
  if (kept === undefined) return null;
  const met = progress.find((one) => one.kind === kept);
  return (
    <MomentSheet
      open={kind !== undefined}
      kind={kept}
      line={
        met === undefined
          ? t('driving.progress.notYet')
          : [
              t('driving.progress.drives', { count: met.on.length }),
              kept === 'speed' || kept === 'braking' ? lineOf(met.tally) : sumOf([met.tally]),
            ].join(' ')
      }
      art={
        <View style={[styles.art, { paddingTop: 6 * fit }]}>
          <SvgXml xml={typePictureOf(kept)} width={76 * fit} height={76 * fit} />
        </View>
      }
      title={t('driving.drives.title')}
      rows={(met?.on ?? []).flatMap(({ drive: id, tally }) => {
        const drive = drives.find((one) => one.id === id);
        if (drive === undefined) return [];
        const { judged } = tally;
        const isSpeed = kept === 'speed' || kept === 'braking';
        return [
          <MomentRow
            key={String(id)}
            mark={
              <Mark
                of={judged === undefined ? 'place' : judged.practise > 0 ? 'practise' : 'well'}
              />
            }
            name={nameOf(drive)}
            line={isSpeed ? lineOf(tally) : sumOf([tally])}
            onPress={() => {
              onDrive(id);
            }}
            testID={`had-${String(id)}`}
          />,
        ];
      })}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  figure: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
  art: {
    alignItems: 'center',
  },
});
