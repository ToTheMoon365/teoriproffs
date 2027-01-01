import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, SvgXml } from 'react-native-svg';

import { brandColours, colours, fontFamily } from '../design/tokens';
import { packageArt } from '../welcome/art';

import { avatars, type AvatarId } from './avatars';

/**
 * The part of the card's box that the card fills, turned as it is: x, y,
 * width and height in a box of 1024 by 1024.
 */
export const cardView = { x: 130, y: 195, width: 770, height: 570 } as const;
/** The card itself in that box: its corner, its size and how round it is, and the line round it. */
const sheet = { x: 169, y: 259, width: 664, height: 418, round: 52, edge: 4 } as const;
/** How round the corners of a straight card of this width are. It fills its box, without the line. */
export const straightCorner = (width: number) => (sheet.round * width) / sheet.width;
/**
 * The middle of the turned card in the box's units, round which the card
 * turns, and how far its corners reach from it. The ring beside the title
 * holds the card by these.
 */
export const cardMiddle = { x: 501, y: 459, reach: 392 } as const;

/** The card turns by 10 degrees, like a licence held out in a hand. */
const turn = -10;
/** The lines of the card, which are bars as long as they are empty. */
const lines = { start: 483, name: 381, nameSize: 66, nameEnd: 790 } as const;
/**
 * The second line, the licence, as new-learner-flow-v2.png draws it: the
 * licence's letter, white in a blue box, and the package's name after it.
 */
const licenceLine = {
  box: { x: 483, y: 397, width: 84, height: 52, radius: 14 },
  markSize: 42,
  markBaseline: 438,
  name: 589,
  nameSize: 48,
  nameBaseline: 440,
} as const;
/** The third line, the day of the test, such as Prov 14 mars, in the muted ink. */
const testLine = { size: 46, baseline: 506 } as const;
/**
 * The vehicle of the licence, as the welcome tour draws it, under the lines,
 * where the card has room below the photo and the check of the end stays
 * clear of it (D-141).
 */
const vehicleArt = { x: 483, y: 568, width: 150 } as const;
const photo = {
  x: 221,
  y: 317,
  width: 196,
  height: 246,
  radius: 28,
  letterSize: 130,
  letterBaseline: 486,
};
/** A chosen picture fills the photo's height, from 25 units before its start, as the drawings place it. */
const picturePlace = { x: 196, size: 246 };
/**
 * Readex Pro's line is 1.25 of its size, with the baseline one size below
 * its top, so a text whose line height is 1.25 of its size has its baseline
 * one size below the top of its box.
 */
const lineShare = 1.25;

/**
 * The learner's licence card (S31, D-140), which fills in as the learner
 * answers. The photo shows the picture that the learner chose, or else the
 * initial of the name, or a plain person without a name, the first line
 * shows the name, the second the licence, and the third the day of the test,
 * with the licence's vehicle under them. The lines that are not answered yet
 * stay empty bars.
 * It leans as in a hand, or lies `straight` at the top of the settings (S24).
 *
 * It is a picture: screen readers skip it, and its texts keep their size in
 * the picture at every system text size, while the name shrinks to fit its
 * line. The name itself is in the field, which follows the text size.
 */
export function LearnerCard({
  width,
  name = '',
  letter = '',
  picture = '',
  licence,
  test = '',
  straight = false,
}: {
  width: number;
  name?: string;
  letter?: string;
  picture?: AvatarId | '';
  /** The licence's letter, such as B, the package's name, such as Bil, and its vehicle. */
  licence?: { mark: string; name: string; vehicle: keyof typeof packageArt };
  /** The day of the test, such as Prov 14 mars. */
  test?: string;
  straight?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const view = straight ? sheet : cardView;
  const leans = straight ? 0 : turn;
  const height = (width * view.height) / view.width;
  const scale = width / view.width;
  // The texts of the picture keep their size in it, which the system text size would change.
  const size = (units: number) => (units * scale) / fontScale;
  const reach = 420 * scale;
  // A square round the middle of the card, turned as the card is, in which the texts stand.
  const plane = {
    left: (cardMiddle.x - view.x) * scale - reach,
    top: (cardMiddle.y - view.y) * scale - reach,
    width: 2 * reach,
    height: 2 * reach,
  };
  const at = (x: number, y: number) => ({
    left: (x - cardMiddle.x) * scale + reach,
    top: (y - cardMiddle.y) * scale + reach,
  });
  return (
    <View
      style={{ width, height }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="learner-card"
    >
      <Svg
        width={width}
        height={height}
        viewBox={`${String(view.x)} ${String(view.y)} ${String(view.width)} ${String(view.height)}`}
      >
        <Defs>
          <LinearGradient id="learner-card" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brandColours.card} />
            <Stop offset="1" stopColor={brandColours.cardShade} />
          </LinearGradient>
        </Defs>
        <G transform={`rotate(${String(leans)} ${String(cardMiddle.x)} ${String(cardMiddle.y)})`}>
          <Rect
            transform={`translate(${String(sheet.x)} ${String(sheet.y)})`}
            width={sheet.width}
            height={sheet.height}
            rx={sheet.round}
            fill="url(#learner-card)"
            stroke={brandColours.cardEdge}
            strokeWidth={straight ? 0 : sheet.edge}
          />
          <Rect
            transform={`translate(${String(photo.x)} ${String(photo.y)})`}
            width={photo.width}
            height={photo.height}
            rx={photo.radius}
            fill={brandColours.photo}
          />
          {letter === '' && picture === '' ? (
            <>
              <Circle cx={319} cy={409} r={50} fill={brandColours.person} />
              <Path d="M241 563 C251 489 387 489 397 563 Z" fill={brandColours.person} />
            </>
          ) : null}
          <Path
            d={`${name === '' ? 'M501 357 H757 ' : ''}${licence ? '' : 'M501 423 H677 '}${test === '' ? 'M501 489 H717' : ''}`}
            stroke={brandColours.line}
            strokeWidth={36}
            strokeLinecap="round"
          />
          {licence ? (
            <Rect
              transform={`translate(${String(licenceLine.box.x)} ${String(licenceLine.box.y)})`}
              width={licenceLine.box.width}
              height={licenceLine.box.height}
              rx={licenceLine.box.radius}
              fill={colours.accent}
            />
          ) : null}
        </G>
      </Svg>
      <View style={[styles.plane, plane, { transform: [{ rotate: `${String(leans)}deg` }] }]}>
        {picture === '' ? null : (
          <View
            style={[
              styles.photo,
              at(photo.x, photo.y),
              {
                width: photo.width * scale,
                height: photo.height * scale,
                borderRadius: photo.radius * scale,
              },
            ]}
            testID="learner-card-picture"
          >
            <SvgXml
              xml={avatars.find(({ id }) => id === picture)?.xml ?? null}
              width={picturePlace.size * scale}
              height={picturePlace.size * scale}
              style={{ marginLeft: (picturePlace.x - photo.x) * scale }}
            />
          </View>
        )}
        {letter === '' || picture !== '' ? null : (
          <Text
            style={[
              styles.letter,
              at(photo.x, photo.letterBaseline - photo.letterSize),
              {
                width: photo.width * scale,
                fontSize: size(photo.letterSize),
                lineHeight: size(photo.letterSize * lineShare),
              },
            ]}
            numberOfLines={1}
            testID="learner-card-letter"
          >
            {letter}
          </Text>
        )}
        {name === '' ? null : (
          <Text
            style={[
              styles.name,
              at(lines.start, lines.name - lines.nameSize),
              {
                width: (lines.nameEnd - lines.start) * scale,
                fontSize: size(lines.nameSize),
                lineHeight: size(lines.nameSize * lineShare),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
            testID="learner-card-name"
          >
            {name}
          </Text>
        )}
        {licence ? (
          <>
            <Text
              style={[
                styles.mark,
                at(licenceLine.box.x, licenceLine.markBaseline - licenceLine.markSize),
                {
                  width: licenceLine.box.width * scale,
                  fontSize: size(licenceLine.markSize),
                  lineHeight: size(licenceLine.markSize * lineShare),
                },
              ]}
              numberOfLines={1}
              testID="learner-card-licence"
            >
              {licence.mark}
            </Text>
            <Text
              style={[
                styles.name,
                at(licenceLine.name, licenceLine.nameBaseline - licenceLine.nameSize),
                {
                  width: (lines.nameEnd - licenceLine.name) * scale,
                  fontSize: size(licenceLine.nameSize),
                  lineHeight: size(licenceLine.nameSize * lineShare),
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.4}
            >
              {licence.name}
            </Text>
          </>
        ) : null}
        {licence ? (
          <SvgXml
            xml={packageArt[licence.vehicle].xml}
            width={vehicleArt.width * scale}
            height={
              (vehicleArt.width * scale * packageArt[licence.vehicle].height) /
              packageArt[licence.vehicle].width
            }
            style={[styles.vehicle, at(vehicleArt.x, vehicleArt.y)]}
            testID="learner-card-vehicle"
          />
        ) : null}
        {test === '' ? null : (
          <Text
            style={[
              styles.test,
              at(lines.start, testLine.baseline - testLine.size),
              {
                width: (lines.nameEnd - lines.start) * scale,
                fontSize: size(testLine.size),
                lineHeight: size(testLine.size * lineShare),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
            testID="learner-card-test"
          >
            {test}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The card is a picture, which reads from left to right in every language.
  plane: {
    position: 'absolute',
    direction: 'ltr',
  },
  photo: {
    position: 'absolute',
    overflow: 'hidden',
  },
  letter: {
    position: 'absolute',
    color: colours.accent,
    fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  mark: {
    position: 'absolute',
    color: colours.onAccent,
    fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  vehicle: {
    position: 'absolute',
  },
  test: {
    position: 'absolute',
    color: colours.mutedText,
    fontFamily,
    textAlign: 'left',
    includeFontPadding: false,
  },
  name: {
    position: 'absolute',
    color: brandColours.name,
    fontFamily,
    fontWeight: '600',
    textAlign: 'left',
    includeFontPadding: false,
  },
});
