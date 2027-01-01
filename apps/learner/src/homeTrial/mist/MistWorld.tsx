// The land of the mist on the screen (WP-257). It redraws only while something
// moves in it.
import { Canvas, Fill, ImageShader, rect, Shader, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import car from '../../../assets/homeTrial/mist/car.webp';
import mist0 from '../../../assets/homeTrial/mist/mist-0.webp';
import mist1 from '../../../assets/homeTrial/mist/mist-1.webp';
import mist2 from '../../../assets/homeTrial/mist/mist-2.webp';
import mist3 from '../../../assets/homeTrial/mist/mist-3.webp';
import mist4 from '../../../assets/homeTrial/mist/mist-4.webp';
import mist5 from '../../../assets/homeTrial/mist/mist-5.webp';
import mist6 from '../../../assets/homeTrial/mist/mist-6.webp';
import beside from '../../../assets/homeTrial/mist/turned.webp';
import { readPicture, unpack } from '../pictures';
import { stageSize, useStage } from '../stage';

import { mistEffect } from './mistShader';
import { carAt, wideLand } from './road';

/** What moves in the land. */
export interface MistMotion {
  /** How far the mist has lifted, from 0 to 1. */
  level: SharedValue<number>;
  /** How far the eye has turned to the signpost, from 0 to 1, and how much it is out of focus. */
  look: SharedValue<number>;
  soft: SharedValue<number>;
  /** How far the car has driven of its way over the hill, from 0 to 1. */
  gone: SharedValue<number>;
  /** The time of the mist's drift, in seconds. */
  time: SharedValue<number>;
  /** The finger on the mist, in dp of the screen, and how much it clears there, from 0 to 1. */
  finger: SharedValue<{ x: number; y: number }>;
  clears: SharedValue<number>;
}

const pictures = [mist0, mist1, mist2, mist3, mist4, mist5, mist6, beside, car];
const land = rect(0, 0, stageSize.width, stageSize.height);
const wide = rect(0, 0, wideLand.width, wideLand.height);

/** The pictures once they are unpacked, kept for a Home that mounts again. */
let unpacked: SkImage[] | undefined;

async function readAll(): Promise<SkImage[]> {
  const packed = await Promise.all(pictures.map((picture) => readPicture(picture)));
  return packed.map(unpack);
}

export function MistWorld({ motion, onReady }: { motion: MistMotion; onReady: () => void }) {
  const [images, setImages] = useState(unpacked);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (images !== undefined || failed) return undefined;
    let here = true;
    readAll()
      .then((all) => {
        unpacked = all;
        if (here) setImages(all);
      })
      .catch(() => {
        // The computer that serves the pictures was out of reach. Try again in a while.
        if (here) setFailed(true);
      });
    return () => {
      here = false;
    };
  }, [images, failed]);
  useEffect(() => {
    if (!failed) return undefined;
    const timer = setTimeout(() => {
      setFailed(false);
    }, 1500);
    return () => {
      clearTimeout(timer);
    };
  }, [failed]);
  return images === undefined ? null : <Land images={images} motion={motion} onReady={onReady} />;
}

function Land({
  images,
  motion,
  onReady,
}: {
  images: readonly SkImage[];
  motion: MistMotion;
  onReady: () => void;
}) {
  const { scale, left, top } = useStage();
  const { level, look, soft, gone, time, finger, clears } = motion;
  const uniforms = useDerivedValue(() => {
    const { box, cell } = carAt(gone.get());
    const { x, y } = finger.get();
    return {
      place: [left, top, scale],
      level: level.get(),
      look: look.get(),
      soft: soft.get(),
      time: time.get(),
      zoom: 1 + 0.16 * gone.get() * gone.get(),
      finger: [(x - left) / scale, (y - top) / scale, clears.get()],
      box,
      cell,
    };
  });
  // It comes softly over the milk white of the app.
  const seen = useSharedValue(0);
  const comes = useAnimatedStyle(() => ({ opacity: seen.get() }));
  useEffect(() => {
    seen.set(withTiming(1, { duration: 240 }));
    onReady();
    // It is told once, when the land stands there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, comes]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb">
        <Fill>
          <Shader source={mistEffect} uniforms={uniforms}>
            {images.map((image, i) => (
              <ImageShader
                key={i}
                image={image}
                tx="clamp"
                ty="clamp"
                {...(i === images.length - 1
                  ? { fit: 'none' }
                  : { fit: 'fill', rect: i === images.length - 2 ? wide : land })}
              />
            ))}
          </Shader>
        </Fill>
      </Canvas>
    </Animated.View>
  );
}
