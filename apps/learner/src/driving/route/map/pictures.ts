// The small pictures on the map (EP-024): the official signs, the numbers of
// what to practise, the shields of the road numbers, and the ends of the drive.
import type { Map as MapView, StyleImageMetadata } from 'maplibre-gl';

import { mapColours } from '../mapColours';
import { met, metPictures } from '../signs';

/** How many points a dp of a picture has. */
const sharp = 3;
/** How large a sign, a traffic light and a number are, in dp. A light is narrow, so it is higher than a sign. */
const sizes = { sign: 30, light: 36, number: 30, end: 20 };

type Draws = (pen: CanvasRenderingContext2D) => void;

function drawn(width: number, height: number, draws: Draws): ImageData {
  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [width * sharp, height * sharp];
  const pen = paper.getContext('2d');
  if (pen === null) throw new Error('No paper to draw on.');
  pen.scale(sharp, sharp);
  draws(pen);
  return pen.getImageData(0, 0, paper.width, paper.height);
}

/** A sign from its file. It has its own proportions, in a square. */
async function signOf(xml: string, size: number): Promise<ImageData> {
  const [, , wide = 1, high = 1] = (/viewBox="([^"]+)"/u.exec(xml)?.[1] ?? '')
    .split(' ')
    .map(Number);
  const larger = size / Math.max(wide, high);
  const [width, height] = [wide * larger, high * larger];
  // Without a size of its own a browser draws the picture small and then makes it larger.
  const sized = xml.replace(
    '<svg ',
    `<svg width="${String(width * sharp)}" height="${String(height * sharp)}" `,
  );
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  await picture.decode();
  return drawn(size, size, (pen) => {
    pen.drawImage(picture, (size - width) / 2, (size - height) / 2, width, height);
  });
}

function circle(pen: CanvasRenderingContext2D, size: number, radius: number, colour: string) {
  pen.beginPath();
  pen.arc(size / 2, size / 2, radius, 0, 2 * Math.PI);
  pen.fillStyle = colour;
  pen.fill();
}

const numberOf = (number: string) =>
  drawn(sizes.number, sizes.number, (pen) => {
    circle(pen, sizes.number, 14, '#ffffff');
    circle(pen, sizes.number, 12, '#cf5f0a');
    pen.fillStyle = '#ffffff';
    pen.font = '600 14px "Map Strong", sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(number, sizes.number / 2, sizes.number / 2 + 0.8);
  });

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

/** The pictures that are no signs and no numbers, by their names in the style of the map. */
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

async function pictureOf(name: string): Promise<ImageData | undefined> {
  const sign = met.find((one) => one === name);
  if (sign !== undefined) {
    return signOf(metPictures[sign], sign === 'signals' ? sizes.light : sizes.sign);
  }
  const [, number] = /^number-(\d+)$/u.exec(name) ?? [];
  return number === undefined ? others[name]?.() : numberOf(number);
}

/** Lets the map get each picture when it first needs it. */
export function bringPictures(map: MapView): void {
  map.setMissingStyleImageResolver(async (name) => {
    const picture = await pictureOf(name);
    if (picture === undefined || map.hasImage(name)) return;
    map.addImage(name, picture, {
      pixelRatio: sharp,
      ...(name.startsWith('shield') ? stretches : {}),
    });
  });
}
