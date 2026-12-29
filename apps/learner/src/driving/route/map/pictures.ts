// The small pictures on the map (EP-024): the official signs, those of what to
// practise as pins with an orange edge, the shields of the road numbers, and the
// ends of the drive.
import type { Map as MapView, StyleImageMetadata } from 'maplibre-gl';

import { mapColours } from '../mapColours';
import { meaningColours } from '../../../design/tokens';
import { pinShape } from '../pinShape';
import { met, metPictures, pictureOf, type Picture } from '../signs';

/** How many points a dp of a picture has. */
const sharp = 3;
/** How large a sign, a traffic light, a pin with the sign in it and an end are, in dp. A light is narrow, so it is higher than a sign. */
const sizes = { sign: 30, light: 36, pin: 42, inside: 24, point: 9, end: 20 };
/** The room around a pin for its shadow, in dp. */
const shade = 4;

type Draws = (pen: CanvasRenderingContext2D) => void;

function drawnOn(width: number, height: number, draws: Draws, fine: number) {
  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [width * fine, height * fine];
  const pen = paper.getContext('2d');
  if (pen === null) throw new Error('No paper to draw on.');
  pen.scale(fine, fine);
  draws(pen);
  return { paper, pen };
}

function drawn(width: number, height: number, draws: Draws): ImageData {
  const { paper, pen } = drawnOn(width, height, draws, sharp);
  return pen.getImageData(0, 0, paper.width, paper.height);
}

/** A sign from its file as a picture of a size, and how wide and high it is in dp. It has its own proportions. */
async function loaded(xml: string, size: number, fine = sharp) {
  const [, , wide = 1, high = 1] = (/viewBox="([^"]+)"/u.exec(xml)?.[1] ?? '')
    .split(' ')
    .map(Number);
  const larger = size / Math.max(wide, high);
  const [width, height] = [wide * larger, high * larger];
  // Without a size of its own a browser draws the picture small and then makes it larger.
  const sized = xml.replace(
    '<svg ',
    `<svg width="${String(width * fine)}" height="${String(height * fine)}" `,
  );
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  await picture.decode();
  return { picture, width, height };
}

async function signOf(xml: string, size: number): Promise<ImageData> {
  const { picture, width, height } = await loaded(xml, size);
  return drawn(size, size, (pen) => {
    pen.drawImage(picture, (size - width) / 2, (size - height) / 2, width, height);
  });
}

/** How large the plate on a post is, in points for its picture, and the edge of one that tells what to practise. */
const plate = { size: 46, fine: 6, edge: 3.4, corner: 11 };

/** The sign of a post. What there is to practise has an orange edge. */
export async function plateOf(name: Picture, practise: boolean): Promise<HTMLCanvasElement> {
  const { size, fine, edge, corner } = plate;
  const inside = practise ? size - 4 * edge : size - 2;
  const { picture, width, height } = await loaded(pictureOf(name), inside, fine);
  const { paper } = drawnOn(
    size,
    size,
    (pen) => {
      if (practise) {
        for (const [by, colour] of [
          [1, meaningColours.gap.mark],
          [1 + edge, '#ffffff'],
        ] as const) {
          pen.beginPath();
          pen.roundRect(by, by, size - 2 * by, size - 2 * by, corner - by);
          pen.fillStyle = colour;
          pen.fill();
        }
      }
      pen.drawImage(picture, (size - width) / 2, (size - height) / 2, width, height);
    },
    fine,
  );
  return paper;
}

/** A sign on a white pin with an orange edge. Its point is at the lower edge of the picture. */
async function pinOf(xml: string): Promise<ImageData> {
  const { pin, inside, point } = sizes;
  const { picture, width, height } = await loaded(xml, inside);
  return drawn(pin + 2 * shade, pin + point + shade, (pen) => {
    pen.translate(shade, shade);
    pen.shadowColor = 'rgba(90, 45, 5, 0.42)';
    pen.shadowBlur = 4 * sharp;
    pen.shadowOffsetY = 1.5 * sharp;
    pen.fillStyle = meaningColours.gap.mark;
    pen.fill(new Path2D(pinShape(pin, point)));
    pen.shadowColor = 'transparent';
    pen.beginPath();
    pen.arc(pin / 2, pin / 2, pin / 2 - 3.2, 0, 2 * Math.PI);
    pen.fillStyle = '#ffffff';
    pen.fill();
    pen.drawImage(picture, (pin - width) / 2, (pin - height) / 2, width, height);
  });
}

function circle(pen: CanvasRenderingContext2D, size: number, radius: number, colour: string) {
  pen.beginPath();
  pen.arc(size / 2, size / 2, radius, 0, 2 * Math.PI);
  pen.fillStyle = colour;
  pen.fill();
}

const endOf = (inside: string, ring: string) =>
  drawn(sizes.end, sizes.end, (pen) => {
    circle(pen, sizes.end, 9.4, '#ffffff');
    circle(pen, sizes.end, 7.4, ring);
    circle(pen, sizes.end, 3.8, inside);
  });

/** The arrow on a street that leads one way. */
const oneWay = () =>
  drawn(14, 10, (pen) => {
    pen.strokeStyle = '#a49d8f';
    pen.lineWidth = 1.4;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(2, 5);
    pen.lineTo(11.6, 5);
    pen.moveTo(8.6, 2.2);
    pen.lineTo(11.6, 5);
    pen.lineTo(8.6, 7.8);
    pen.stroke();
  });

/** The sign behind the number of a road, which stretches with the number. */
const shield = (colour: string) =>
  drawn(22, 16, (pen) => {
    pen.fillStyle = '#ffffff';
    pen.beginPath();
    pen.roundRect(0, 0, 22, 16, 4);
    pen.fill();
    pen.fillStyle = colour;
    pen.beginPath();
    pen.roundRect(1.3, 1.3, 19.4, 13.4, 3);
    pen.fill();
  });

/** The pictures that are no signs, by their names in the style of the map. */
const others: Readonly<Record<string, () => ImageData>> = {
  begins: () => endOf('#ffffff', '#2560a8'),
  ends: () => endOf('#ffffff', mapColours.end),
  'one-way': oneWay,
  // The signs of Sweden have the numbers of the European roads on green, and the others on blue.
  'shield-e': () => shield('#00704a'),
  shield: () => shield('#0b5cab'),
};

/** How a shield grows with its number: its middle does, and its corners stay round. */
const stretches: Partial<StyleImageMetadata> = {
  stretchX: [[8 * sharp, 14 * sharp]],
  stretchY: [[6 * sharp, 10 * sharp]],
  content: [4 * sharp, 2 * sharp, 18 * sharp, 14 * sharp],
};

async function drawnFor(name: string): Promise<ImageData | undefined> {
  if (name === 'changesLaneRight') return signOf(pictureOf(name), sizes.sign);
  const sign = met.find((one) => one === name);
  if (sign !== undefined) {
    return signOf(metPictures[sign], sign === 'signals' ? sizes.light : sizes.sign);
  }
  return name.startsWith('pin-')
    ? pinOf(pictureOf(name.slice('pin-'.length) as Picture))
    : others[name]?.();
}

/** Lets the map get each picture when it first needs it. */
export function bringPictures(map: MapView): void {
  map.setMissingStyleImageResolver(async (name) => {
    const picture = await drawnFor(name);
    if (picture === undefined || map.hasImage(name)) return;
    map.addImage(name, picture, {
      pixelRatio: sharp,
      ...(name.startsWith('shield') ? stretches : {}),
    });
  });
}
