// The planet on the screen (WP-257). It redraws only while something moves.
import { Canvas, Fill, ImageShader, rect, Shader } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useStage } from '../stage';

import type { Growth } from './planetPictures';
import { planetBox, planetEffect, poseOf, skyAt } from './planetScene';
import { around, nothing, useLap } from './useLap';

/** What moves on the planet. */
export interface PlanetMotion {
  /** Where the car is, in places. It goes on past the last place, and below the first. */
  at: SharedValue<number>;
  /** How far the car has driven on into the crossing, in places, while the sky stays. */
  ahead: SharedValue<number>;
  /** 0 as the car drives on, 1 as it drives back, and between them as it turns round. */
  heading: SharedValue<number>;
  zoom: SharedValue<number>;
  /** How far the planet has grown, from 0 to 1. */
  grown: SharedValue<number>;
}

/** How far the planet has grown when it looks as in the pictures `half`. */
const halfAt = 0.55;

/** The two stages that the planet stands between at `level`, or one of them when it stands on it. */
export function stagesAt(level: number): { low: Growth | undefined; high: Growth | undefined } {
  if (level <= 0) return { low: 'white', high: undefined };
  if (level >= 1) return { low: undefined, high: 'green' };
  return level <= halfAt ? { low: 'white', high: 'half' } : { low: 'half', high: 'green' };
}

const box = rect(planetBox.x, planetBox.y, planetBox.width, planetBox.height);

export function PlanetWorld({
  motion,
  level,
  place,
  onReady,
}: {
  motion: PlanetMotion;
  /** How far the learner has come, from 0 to 1, which says which pictures the planet needs. */
  level: number;
  /** The place nearest to the car. */
  place: number;
  onReady: () => void;
}) {
  const { scale, left, top } = useStage();
  const { at, ahead, heading, zoom, grown } = motion;
  const { low, high } = stagesAt(level);
  const { laps, car, stands } = useLap(low, high, place);

  const shown = useSharedValue(0);
  useEffect(() => {
    if (!stands || car === undefined) return;
    shown.set(withTiming(1, { duration: 260 }));
    onReady();
    // It is told when the planet stands there, and not when the function changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stands, car, shown]);

  const picked = useDerivedValue(() => {
    const { low: under, high: over } = laps.get();
    const where = at.get() + ahead.get();
    return { low: around(under, where), high: around(over, where) };
  });
  const a0 = useDerivedValue(() => picked.get().low.a ?? nothing);
  const b0 = useDerivedValue(() => picked.get().low.b ?? nothing);
  const a1 = useDerivedValue(() => picked.get().high.a ?? nothing);
  const b1 = useDerivedValue(() => picked.get().high.b ?? nothing);
  const first = low === undefined ? 1 : low === 'white' ? 0 : halfAt;
  const uniforms = useDerivedValue(() => {
    const { low: under, high: over } = picked.get();
    const much = grown.get();
    // How far the planet has come from the lower of its two stages to the upper.
    const part = first === 1 ? 1 : first === 0 ? much / halfAt : (much - halfAt) / (1 - halfAt);
    const upper = over.a === null ? 0 : under.a === null ? 1 : Math.min(1, Math.max(0, part));
    return {
      place: [left, top, scale],
      zoom: zoom.get(),
      turned: [under.turnA, under.turnB, over.turnA, over.turnB],
      share: [under.share, over.share],
      grown: upper,
      seenBy: shown.get(),
      pose: poseOf(at.get() + ahead.get(), heading.get()),
      ...skyAt(at.get()),
    };
  });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb">
        <Fill>
          <Shader source={planetEffect} uniforms={uniforms}>
            <ImageShader image={a0} tx="clamp" ty="clamp" fit="fill" rect={box} />
            <ImageShader image={b0} tx="clamp" ty="clamp" fit="fill" rect={box} />
            <ImageShader image={a1} tx="clamp" ty="clamp" fit="fill" rect={box} />
            <ImageShader image={b1} tx="clamp" ty="clamp" fit="fill" rect={box} />
            <ImageShader image={car ?? nothing} tx="clamp" ty="clamp" fit="none" />
          </Shader>
        </Fill>
      </Canvas>
    </View>
  );
}
