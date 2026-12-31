// The cards of Övning as they are drawn (S43, WP-258), in the shapes and the
// colours of the three cards on the sign of Home: the white one with a question
// mark, or with what it practises, and the mint and the navy one behind it.
import type { ReactNode } from 'react';
import { Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import mint from '../../../assets/cards/base/mint.webp';
import navy from '../../../assets/cards/base/navy.webp';
import shadow from '../../../assets/cards/base/shadow.webp';
import white from '../../../assets/cards/base/white.webp';
import { AppText } from '../../design/AppText';
import { Unfitted } from '../../design/fit';
import { colours, meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { PassRing } from '../../part/PassRing';
import { areaThing, wayThings, type Thing } from '../things';

import { ringOf, type CardOf } from './cards';
import { card, type Colour } from './deck';

const look = partColours.practice;

/**
 * Each card is a finished picture with its light and its edge, and so is its
 * shadow, so that the phone only moves pictures: a gradient, round corners and
 * a shadow that it draws anew in every frame make a swipe halt. The numbers
 * are in heights of a card: the rim round the card in its picture, and how
 * large the pictures are.
 */
const bodies: Readonly<Record<Colour, ImageSourcePropType>> = { white, mint, navy };
const print = { rim: 4 / 1080, width: 787 / 1080, height: 1094 / 1080 } as const;
const shaded = { width: 255 / 240, height: 322 / 240 } as const;
/** The colour of the question mark on the sign. */
const markColour = '#4c5361';

/** In heights of a card: the question mark on the back, and on a face with a ring its middle, its size, how thick it is, the thing in it and the figure under it. A face without a ring has only the thing. */
const back = 0.44;
const face = {
  ring: 0.5,
  middle: 0.405,
  thick: 0.038,
  thing: 0.375,
  mark: 0.29,
  alone: 0.6,
} as const;
const figure = { middle: 0.8, size: 0.118 } as const;

interface CardShapeProps {
  colour: Colour;
  /** How high the card is, in dp. */
  height: number;
  /** How much shows of its shadow. */
  shade?: number | Animated.AnimatedInterpolation<number>;
  children?: ReactNode;
}

/** A card with its shadow, round its middle. */
export function CardShape({ colour, height, shade = 1, children }: CardShapeProps) {
  const width = height * card.aspect;
  const left = 1 - width / 2;
  const top = 1 - height / 2;
  return (
    <>
      <Animated.Image
        source={shadow}
        fadeDuration={0}
        style={[
          styles.at,
          {
            left: left - card.air * height,
            top: top - card.air * height,
            width: shaded.width * height,
            height: shaded.height * height,
            opacity: shade,
          },
        ]}
      />
      <Image
        source={bodies[colour]}
        fadeDuration={0}
        style={[
          styles.at,
          {
            left: left - print.rim * height,
            top: top - print.rim * height,
            width: print.width * height,
            height: print.height * height,
          },
        ]}
      />
      {children === undefined ? null : (
        <View style={[styles.at, { left, top, width, height }]}>{children}</View>
      )}
    </>
  );
}

/**
 * A text that belongs to the picture of a card, so it keeps its size at every
 * text size of the phone. Android keeps a picture of it, because letters that
 * lean are drawn anew at every angle.
 */
function Drawn({ size, colour, children }: { size: number; colour: string; children: string }) {
  return (
    <View renderToHardwareTextureAndroid style={{ paddingHorizontal: 0.1 * size }}>
      <Unfitted>
        <AppText
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.drawn,
            { color: colour, fontSize: size, lineHeight: size * 1.25, letterSpacing: -0.02 * size },
          ]}
        >
          {children}
        </AppText>
      </Unfitted>
    </View>
  );
}

/** The white card as on the sign, with its question mark. */
export function QuestionBack({ height }: { height: number }) {
  return (
    <CardShape colour="white" height={height}>
      <View style={styles.whole}>
        <Drawn size={back * height} colour={markColour}>
          ?
        </Drawn>
      </View>
    </CardShape>
  );
}

/** What a card practises: its thing in a ring that fills, with the figure of the ring under it, or the thing alone. */
export function CardFace({
  of,
  height,
  pass,
  says,
  shade,
}: {
  of: CardOf;
  height: number;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** The figure under the ring, such as 64 %. */
  says: string | undefined;
  shade?: number | Animated.AnimatedInterpolation<number>;
}) {
  const ring = ringOf(of, pass);
  const thing = thingOf(of);
  if (says === undefined) {
    return (
      <CardShape colour="white" height={height} shade={shade}>
        <View style={styles.whole}>
          <Picture thing={thing} size={face.alone * height} mark={back * height} />
        </View>
      </CardShape>
    );
  }
  const inside = <Picture thing={thing} size={face.thing * height} mark={face.mark * height} />;
  const ringSize = face.ring * height;
  return (
    <CardShape colour="white" height={height} shade={shade}>
      <View style={[styles.across, { top: (face.middle - face.ring / 2) * height }]}>
        {ring === undefined ? (
          <View style={[styles.middle, { width: ringSize, height: ringSize }]}>
            <Picture thing={thing} size={ringSize} mark={back * height} />
          </View>
        ) : (
          <PassRing size={ringSize} thick={face.thick * height} {...ring} look={look}>
            {inside}
          </PassRing>
        )}
      </View>
      <View style={[styles.across, { top: figure.middle * height - figure.size * height * 0.625 }]}>
        <Drawn size={figure.size * height} colour={figureColour(of, pass)}>
          {says}
        </Drawn>
      </View>
    </CardShape>
  );
}

/** The thing of a card, or the question mark of its sign for questions from every area. */
function Picture({ thing, size, mark }: { thing: Thing | undefined; size: number; mark: number }) {
  return thing === undefined ? (
    <Drawn size={mark} colour={markColour}>
      ?
    </Drawn>
  ) : (
    <Image source={thing.large} fadeDuration={0} style={{ width: size, height: size }} />
  );
}

function thingOf(of: CardOf): Thing | undefined {
  switch (of.kind) {
    case 'area':
      return areaThing(of.area.id);
    case 'mistakes':
      return wayThings.mistakes;
    case 'ready':
      return wayThings.exam;
    default:
      return undefined;
  }
}

function figureColour(of: CardOf, pass: number): string {
  if (of.kind === 'mistakes') return meaningColours.wrong.ink;
  if (of.kind === 'ready') return meaningColours.good.ink;
  if (of.kind !== 'area' || of.area.share === undefined) return colours.text;
  return (of.area.share >= pass ? meaningColours.good : meaningColours.gap).ink;
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  whole: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  across: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  drawn: { fontWeight: '600', textAlign: 'center', includeFontPadding: false },
});
