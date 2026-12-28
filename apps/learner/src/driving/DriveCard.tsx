// The next drive (EP-024): a card with the small world of its moment, which
// stands out over its edge, then the moment and its one goal. It stands on the
// road from stage to stage, and at the top of the page before the drive, as
// the card of the next situation does in the simulator (C83).
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { minTouchSize, pageMargin } from '../design/tokens';
import { partColours } from '../home/parts';
import { HeroGround, heroShape } from '../practice/HeroCard';
import { cardSizes } from '../simulator/NextSituationCard';
import { pictureShape, worldIn } from '../simulator/SituationPicture';

import { FilmButton } from './FilmButton';
import type { Pass } from './passes';
import { doneOf, standOf, useSketch } from './sketch';
import { stageOf } from './stages';
import { StandDots } from './StandSymbol';

const look = partColours.drive;

export function DriveCard({
  pass: { moment, picture },
  over = cardSizes.over,
  onPress,
  onStage,
}: {
  pass: Pass;
  /** The room over the world, where the car stands on the road, in dp. */
  over?: number;
  /** Opens the page before the drive. Without it the card only shows. */
  onPress?: () => void;
  /** Opens the stage of the moment. */
  onStage?: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const now = useSketch();
  const stage = stageOf(moment);
  const moments = stage.moments;
  const wide = cardSizes.wide * fit;
  const high = wide / pictureShape;
  const out = high * cardSizes.out;
  const name = t(`driving.moments.${moment}`);
  const goal =
    standOf(now, moment) === 'once' ? t('driving.road.once') : t(`driving.passes.${moment}.goal`);
  const inStage = t('driving.road.inStage', {
    stage: t(`driving.stages.${stage.id}.name`),
    done: doneOf(now, moments),
    all: moments.length,
  });
  const label = t('driving.road.next');
  const inside = (pressed: boolean): ReactNode => (
    <>
      <View style={[styles.ground, { borderRadius: 24 * fit }]}>
        <HeroGround look={look} />
      </View>
      <PressGround pressed={pressed} start={0} end={0} radius={24} onTint />
      <Image
        source={picture}
        resizeMode="contain"
        fadeDuration={0}
        accessibilityIgnoresInvertColors
        accessible={false}
        style={[styles.world, { top: -out, width: wide, height: high }]}
      />
      <View style={{ paddingHorizontal: 18 * fit, paddingBottom: 18 * fit }}>
        <AppText style={styles.label}>{label}</AppText>
        <AppText
          accessibilityRole={onPress === undefined ? 'header' : undefined}
          style={[styles.title, { marginTop: 2 * fit }]}
        >
          {name}
        </AppText>
        <AppText style={[styles.line, { marginTop: 3 * fit }]}>{goal}</AppText>
        {/* The stage and the film stand here, over the card, with presses of their own. */}
        <View style={{ height: minTouchSize * fit, marginTop: 12 * fit }} />
      </View>
    </>
  );
  const card = [
    heroShape(look, fit),
    styles.card,
    { paddingTop: high * worldIn.bottom - out + 12 * fit },
  ];
  return (
    <View style={{ paddingTop: over * fit + out, paddingHorizontal: (pageMargin - 4) * fit }}>
      {onPress === undefined ? (
        <View style={card} testID="drive-card">
          {inside(false)}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${name}. ${goal}`}
          onPress={onPress}
          style={card}
          testID="next-drive"
        >
          {({ pressed }) => inside(pressed)}
        </Pressable>
      )}
      <View
        style={[
          styles.foot,
          {
            bottom: 14 * fit,
            start: (pageMargin - 4 + 18) * fit,
            end: (pageMargin - 4 + 16) * fit,
            minHeight: minTouchSize * fit,
            gap: 12 * fit,
          },
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          disabled={onStage === undefined}
          accessibilityRole={onStage === undefined ? 'text' : 'button'}
          accessibilityLabel={inStage}
          onPress={onStage}
          style={[styles.stage, { minHeight: minTouchSize * fit }]}
          testID="stage-of-next"
        >
          <View style={[styles.row, { gap: 2 * fit }]}>
            <AppText style={styles.name}>{inStage}</AppText>
            {onStage === undefined ? null : (
              <Icon icon={ChevronRight} directional colour={look.ink} size={16} />
            )}
          </View>
          <View style={{ marginTop: 5 * fit }}>
            <StandDots stands={moments.map((one) => standOf(now, one))} testID="next-dots" />
          </View>
        </Pressable>
        <FilmButton moment={moment} words />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 0,
    minHeight: minTouchSize,
  },
  ground: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  world: {
    position: 'absolute',
    alignSelf: 'center',
  },
  label: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  line: {
    fontSize: 15,
    lineHeight: 22,
  },
  foot: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
  },
});
