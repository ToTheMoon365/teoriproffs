// The official signs of the places on a route (EP-024), as text. Those that the
// simulator draws come from there, and the others are the files of
// content/se-b/media, letter for letter. What has no sign has white lines on the
// grey of the road.
import { limitPicture, signPictures } from '../../simulator/signPictures';

import { faceOf, isFace, type Face } from './signFaces';

const { B1, B2, B3, B4, D3 } = signPictures;

/** What a drive can meet, in the order of the page: the crossroads and the turns, the roundabouts, the people, the changes of lanes, the great roads, and what else stands along the road. */
export const met = [
  'signals',
  'giveWay',
  'stop',
  'rightHand',
  'tRight',
  'mainRoad',
  'right',
  'left',
  'ring',
  'ringTwo',
  'ringSmall',
  'walkers',
  'cyclists',
  'changesLane',
  'joins',
  'motorway',
  'motorwayEnds',
  'leaves',
  'rail',
  'busStop',
  'hump',
  'camera',
  'park',
] as const;
export type Met = (typeof met)[number];

/** Over the line between two lanes, to the left. */
const toTheLeft =
  '<path d="M50 12v14M50 74v14" stroke="#9fa9b5" stroke-width="8" stroke-linecap="round"/><path d="M74 88v-12c0-26-48-20-48-42" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 10l-18 26h36z" fill="#ffffff"/>';

export const metPictures: Readonly<Record<Met, string>> = {
  // No sign tells that the right-hand rule holds, so these are the streets that meet, with whoever comes from the right.
  rightHand: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M36 10h28v80h-28v-26h-26v-28h26z" fill="#ffffff"/><path d="M93 43h-9v-9L67 50l17 16v-9h9z" fill="#ffc53d"/></svg>`,
  tRight: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M30 10h28v80h-28z" fill="#ffffff"/><path d="M93 43h-9v-9L67 50l17 16v-9h9z" fill="#ffc53d"/></svg>`,
  giveWay: B1,
  stop: B2,
  // No sign, but the light itself. The law gives it a black screen with a white edge (Vägmärkesförordningen 3 kap. 3 §).
  signals: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 104"><rect width="60" height="104" rx="14" fill="#ffffff"/><rect x="3.6" y="3.6" width="52.8" height="96.8" rx="10.6" fill="#1d232c"/><circle cx="30" cy="20.5" r="13" fill="#ee3a42"/><circle cx="30" cy="52" r="13" fill="#ffd204"/><circle cx="30" cy="83.5" r="13" fill="#1fae5f"/></svg>`,
  ring: D3,
  ringTwo: D3,
  ringSmall: D3,
  // No sign tells of a turn or of a slip road, so these are arrows as on the lanes.
  left: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M57 86v-37a7 7 0 0 0-7-7h-12v13l-24-20 24-20v13h14a19 19 0 0 1 19 19v39z" fill="#ffffff"/></svg>`,
  right: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><g transform="translate(100) scale(-1 1)"><path d="M57 86v-37a7 7 0 0 0-7-7h-12v13l-24-20 24-20v13h14a19 19 0 0 1 19 19v39z" fill="#ffffff"/></g></svg>`,
  walkers: B3,
  // Where a cycle way crosses the road, with a sign or without one.
  cyclists: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><g fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="62" r="15"/><circle cx="73" cy="62" r="15"/><path d="M27 62l14-26h23l9 26M41 36l9 26 14-26M50 62h-23M35 29h11M60 27h9l-5 9"/></g></svg>`,
  mainRoad: B4,
  changesLane: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/>${toTheLeft}</svg>`,
  motorway: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 341.2 454.5"><path d="M0.5 0.5h340.2v453.5h-340.2v-453.5z" fill="#008065" stroke="#008065" stroke-width="1"/><path d="M20.3 0.5h300.5c11 0 19.9 8.9 19.9 19.8v413.9c0 11-8.9 19.8-19.9 19.8h-300.5c-10.9 0-19.8-8.8-19.8-19.8v-413.9c0-10.9 8.9-19.8 19.8-19.8z" fill="#ffffff"/><path d="M20.3 9h300.5c3 0 5.9 1.2 8 3.3c2.2 2.2 3.4 5 3.4 8v413.9c0 3-1.2 5.9-3.4 8c-2.1 2.1-5 3.3-8 3.3h-300.5c-3 0-5.8-1.2-8-3.3c-2.1-2.1-3.3-5-3.3-8v-413.9c0-6.2 5.1-11.3 11.3-11.3z" fill="#008065"/><path d="M213.7 156.4l-20.7-121.9h-14.2l4.5 121.9h30.4z" fill="#ffffff"/><path d="M126.8 156.4l20.8-121.9h14.2l-4.5 121.9h-30.5z" fill="#ffffff"/><path d="M312 181.9h-42.5l5.7 28.4h-34l5.6-28.4h-152.8l5.7 28.4h-34l5.7-28.4h-42.6v-14.2h283.2v14.2z" fill="#ffffff"/><path d="M193 417.2l-7.7-206.9h37.6l35.3 206.9h-65.2z" fill="#ffffff"/><path d="M117.7 210.3h37.6l-7.7 206.9h-65.2l35.3-206.9z" fill="#ffffff"/></svg>`,
  motorwayEnds: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 341.2 454.5"><path d="M0.5 0.5h340.2v453.5h-340.2v-453.5z" fill="#008065" stroke="#008065" stroke-width="1"/><path d="M20.3 0.5h300.5c11 0 19.9 8.9 19.9 19.8v413.9c0 11-8.9 19.8-19.9 19.8h-300.5c-10.9 0-19.8-8.8-19.8-19.8v-413.9c0-10.9 8.9-19.8 19.8-19.8z" fill="#ffffff"/><path d="M20.3 9h300.5c3 0 5.9 1.2 8 3.3c2.2 2.2 3.4 5 3.4 8v413.9c0 3-1.2 5.9-3.4 8c-2.1 2.1-5 3.3-8 3.3h-300.5c-3 0-5.8-1.2-8-3.3c-2.1-2.1-3.3-5-3.3-8v-413.9c0-3 1.2-5.8 3.3-8c2.2-2.1 5-3.3 8-3.3z" fill="#008065"/><path d="M126.8 156.4l20.8-121.9h14.2l-4.5 121.9h-30.5z" fill="#ffffff"/><path d="M9 395.5l289.8-386.5h22c3 0 5.9 1.2 8 3.3c2.2 2.2 3.4 5 3.4 8v38.8l-289.9 386.4h-22c-3 0-5.8-1.2-8-3.3c-2.1-2.1-3.3-5-3.3-8v-38.7z" fill="#ee3a42"/><path d="M152 299.3l-4.4 117.9h-65.2l5.5-32.5l64.1-85.4z" fill="#ffffff"/><path d="M169.2 181.9h-75.2l5.7 28.4h-34l5.7-28.4h-42.6v-14.2h151l-10.6 14.2z" fill="#ffffff"/><path d="M209 128.8l-16-94.3h-14.2l4.5 121.9h5l20.7-27.6z" fill="#ffffff"/><path d="M312 181.9h-42.5l5.7 28.4h-34l5.6-28.4h-6.8l10.7-14.2h61.3v14.2z" fill="#ffffff"/><path d="M218.8 210.3h4.1l35.3 206.9h-65.2l-6.1-164.4l31.9-42.5z" fill="#ffffff"/><path d="M108.8 262.4l8.9-52.1h30.2l-39.1 52.1z" fill="#ffffff"/></svg>`,
  joins: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M42 86v-50M74 86c0-24-32-20-32-46" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 12l-17 25h34z" fill="#ffffff"/></svg>`,
  leaves: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M34 86v-72" fill="none" stroke="#9fa9b5" stroke-width="10" stroke-linecap="round"/><path d="M34 80c0-28 30-22 33-42" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 12l-19 24 32 5z" fill="#ffffff"/></svg>`,
  rail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 719.5 495.6"><path d="M359.8 305.9l303 175l56.7-98.2l-246.4-142.3l246.4-142.2l-56.7-98.2l-303 175l-303.1-175l-56.7 98.2l246.4 142.2l-246.4 142.3l56.7 98.2l303.1-175z" fill="#959ca1"/><path d="M56.7 480.9l245.5-141.8l-25.5-44.1l-245.5 141.7l25.5 44.2z" fill="#ffd204"/><path d="M25.5 426.9l245.5-141.8l-25.5-44.2l-245.5 141.8l25.5 44.2z" fill="#ee3a42"/><path d="M474 239.9l245.5-141.7l-25.5-44.2l-245.5 141.7l25.5 44.2z" fill="#ee3a42"/><path d="M442.8 185.9l245.5-141.7l-25.5-44.2l-245.5 141.7l25.5 44.2z" fill="#ffd204"/><path d="M662.8 480.9l-245.5-141.8l25.5-44.1l245.5 141.7l-25.5 44.2z" fill="#ffd204"/><path d="M694 426.9l-245.5-141.8l25.5-44.2l245.5 141.8l-25.5 44.2z" fill="#ee3a42"/><path d="M245.5 239.9l-245.5-141.7l25.5-44.2l245.5 141.7l-25.5 44.2z" fill="#ee3a42"/><path d="M276.7 185.9l-245.5-141.7l25.5-44.2l245.5 141.7l-25.5 44.2z" fill="#ffd204"/><path d="M351.3 170.1v-128.1h-34.1v108.4l34.1 19.7z" fill="#959ca1"/><path d="M402.3 150.4v-108.4h-34v128.1l34-19.7z" fill="#959ca1"/><path d="M368.3 53.3h-17v17.1h17v-17.1z" fill="#959ca1"/><path d="M317.2 330.4v165.2h34.1v-184.8l-34.1 19.6z" fill="#959ca1"/><path d="M368.3 310.8v184.8h34v-165.2l-34-19.6z" fill="#959ca1"/></svg>`,
  hump: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 456.3 405"><path d="M36.9 405c-13.2 0-25.4-7-32-18.4c-6.5-11.4-6.5-25.4 0-36.8l191.3-331.4c6.6-11.4 18.8-18.4 31.9-18.4c13.2 0 25.4 7 32 18.4l191.2 331.4c6.6 11.4 6.6 25.4 0 36.8c-6.5 11.4-18.7 18.4-31.9 18.4h-382.5z" fill="#ee3a42"/><path d="M46.7 362.5l181.4-314.3l181.5 314.3h-362.9z" fill="#ffd204"/><path d="M296.2 297.3h51v36.9h-238.1v-36.9h51c16.6-20.4 41.6-32.3 68-32.3c26.4 0 51.4 11.9 68.1 32.3z" fill="#000000"/></svg>`,
  busStop: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 227.77 114.39"><path d="M0.5 0.5v113.39h226.77v-113.39h-226.77z" fill="#005596" stroke="#005596" stroke-width="1"/><path d="M0.5 17.51v79.37c0 4.51 1.79 8.84 4.98 12.02c3.19 3.19 7.52 4.99 12.03 4.99h192.75c4.51 0 8.84-1.8 12.03-4.99c3.19-3.18 4.98-7.51 4.98-12.02v-79.37c0-4.51-1.79-8.84-4.98-12.03c-3.19-3.19-7.52-4.98-12.03-4.98h-192.75c-4.51 0-8.84 1.79-12.03 4.98c-3.19 3.19-4.98 7.52-4.98 12.03z" fill="#ffffff"/><path d="M9 17.51v79.37c0 4.69 3.81 8.5 8.51 8.5h192.75c2.26 0 4.42-0.89 6.02-2.49c1.59-1.59 2.49-3.76 2.49-6.01v-79.37c0-4.7-3.81-8.51-8.51-8.51h-192.75c-4.7 0-8.51 3.81-8.51 8.51z" fill="#005596"/><path d="M45.42 29.35c-1.46 0-2.77 0.92-3.27 2.29l-7.4 20.32v17.39c0 0.93 0.37 1.81 1.02 2.46c0.65 0.66 1.54 1.02 2.46 1.02h7.12h-7.12h7.28c-1.6 5.11 0.24 10.67 4.58 13.8c4.34 3.13 10.2 3.13 14.54 0c4.34-3.13 6.19-8.69 4.58-13.8h75.52c-1.74 5.13 0.06 10.8 4.43 14c4.37 3.2 10.31 3.2 14.68 0c4.37-3.2 6.16-8.87 4.43-14h21.27c1.92 0 3.48-1.56 3.48-3.48v-36.52c0-1.92-1.56-3.48-3.48-3.48h-144.12z" fill="#ffffff"/><path d="M184.08 51.96v-14.16h-19.14v14.16h19.14z" fill="#005596"/><path d="M161.22 37.8h-22.61v14.16h22.61v-14.16z" fill="#005596"/><path d="M134.88 37.8h-22.61v14.16h22.61v-14.16z" fill="#005596"/><path d="M108.55 37.8v14.16h-22.61v-14.16h22.61z" fill="#005596"/><path d="M59.6 51.96h22.61v-14.16h-22.61v14.16z" fill="#005596"/><path d="M41.96 51.96h13.91v-14.16h-8.76l-5.15 14.16z" fill="#005596"/></svg>`,
  camera: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 341.16 341.16"><path d="M0.5 340.66h340.16v-340.16h-340.16v340.16z" fill="#005596" stroke="#005596" stroke-width="1"/><path d="M23.18 340.66h294.8c6.01 0 11.78-2.39 16.04-6.64c4.25-4.26 6.64-10.03 6.64-16.04v-294.8c0-12.53-10.16-22.68-22.68-22.68h-294.8c-6.02 0-11.79 2.39-16.04 6.64c-4.25 4.26-6.64 10.02-6.64 16.04v294.8c0 12.52 10.15 22.68 22.68 22.68z" fill="#ffffff"/><path d="M23.18 329.32h294.8c6.26 0 11.34-5.08 11.34-11.34v-294.8c0-6.26-5.08-11.34-11.34-11.34h-294.8c-3.01 0-5.89 1.19-8.02 3.32c-2.13 2.13-3.32 5.01-3.32 8.02v294.8c0 3.01 1.19 5.89 3.32 8.02c2.13 2.12 5.01 3.32 8.02 3.32z" fill="#005596"/><path d="M191.25 300.99v-104.98l17.12-9.75v114.73h-17.12z" fill="#ffffff"/><path d="M63.13 230.57l33.67-31.91l-13.11-23.02l-44.63 12.66l24.07 42.27z" fill="#ffffff"/><path d="M295.87 109.46c3.43 6.03 1.32 13.7-4.71 17.13l-159.56 90.85c-6.03 3.43-13.7 1.33-17.13-4.7l-33.87-59.48c-1.65-2.9-2.08-6.33-1.2-9.54c0.88-3.22 3.01-5.95 5.9-7.6l159.56-90.85c6.03-3.43 13.71-1.32 17.14 4.71l33.87 59.48z" fill="#ffffff"/></svg>`,
  park: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 227.77 227.77"><path d="M0.5 227.27h226.77v-226.77h-226.77v226.77z" fill="#005596" stroke="#005596" stroke-width="1"/><path d="M20.34 227.27h187.09c10.96 0 19.84-8.88 19.84-19.84v-187.09c0-10.96-8.88-19.84-19.84-19.84h-187.09c-5.26 0-10.31 2.09-14.03 5.81c-3.72 3.72-5.81 8.77-5.81 14.03v187.09c0 10.96 8.88 19.84 19.84 19.84z" fill="#ffffff"/><path d="M20.34 218.77h187.09c6.26 0 11.34-5.08 11.34-11.34v-187.09c0-6.26-5.08-11.34-11.34-11.34h-187.09c-3 0-5.89 1.2-8.02 3.32c-2.12 2.13-3.32 5.02-3.32 8.02v187.09c0 3.01 1.2 5.89 3.32 8.02c2.13 2.12 5.02 3.32 8.02 3.32z" fill="#005596"/><path d="M96.71 198.92h-31.01v-90.04v-80.03h66.03c27.9 0 50.52 22.62 50.52 50.52c0 27.9-22.62 50.52-50.52 50.52h-35.02v69.03z" fill="#ffffff"/><path d="M96.71 98.88v-39.02h35.02c10.77 0 19.51 8.74 19.51 19.51c0 10.77-8.74 19.51-19.51 19.51h-35.02z" fill="#005596"/></svg>`,
};

/** A car from behind with its brake lights on. */
const braking =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M22 76h13v7a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5zM65 76h13v7a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" fill="#222b38"/><path d="M34 20h32a7 7 0 0 1 6.6 4.7L79 43a13 13 0 0 1 7 11.5V72a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V54.5A13 13 0 0 1 21 43l6.4-18.3A7 7 0 0 1 34 20z" fill="#ffffff"/><path d="M36.5 27h27a2.5 2.5 0 0 1 2.4 1.7L70.5 42h-41l4.6-13.3A2.5 2.5 0 0 1 36.5 27z" fill="#4d5866"/><rect x="18" y="51" width="19" height="13" rx="4" fill="#e4002b"/><rect x="63" y="51" width="19" height="13" rx="4" fill="#e4002b"/><rect x="42" y="59" width="16" height="8" rx="2" fill="#aab4c2"/></svg>';

/** Both turns, for what the two have in common. */
const turns =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><path d="M50 88v-28a14 14 0 0 0-14-14h-6M50 60a14 14 0 0 1 14-14h6" fill="none" stroke="#ffffff" stroke-width="10.5"/><path d="M33 28v36l-23-18zM67 28v36l23-18z" fill="#ffffff"/></svg>';

/** Over to the lane on the right. */
const changesLaneRight = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#4d5866"/><g transform="translate(100) scale(-1 1)">${toTheLeft}</g></svg>`;

/** What a picture shows: a kind of place, a limit, a hard brake, both turns, a change of lanes to the right, a sign by its code, or that a motorway ends in so many metres. */
export type Picture =
  | Met
  | 'braking'
  | 'turns'
  | 'changesLaneRight'
  | `limit-${string}`
  | `sign-${string}`
  | `endsIn-${string}`;

/** The signs that a kind of place has as its picture. */
const ofPlaces = {
  ...({ a9: 'hump', a39: 'rail', b1: 'giveWay', b2: 'stop', b3: 'walkers' } as const),
  ...({ b4: 'mainRoad', d3: 'ring', e1: 'motorway', e2: 'motorwayEnds', e22: 'busStop' } as const),
  ...({ e24: 'camera', f7: 'leaves' } as const),
} satisfies Readonly<Record<string, Met>>;
const isOfPlace = (code: string): code is keyof typeof ofPlaces => code in ofPlaces;

/** The signs that the app knows, by their codes in vägmärkesförordningen. */
export type SignCode = Face | keyof typeof ofPlaces | 'c31';
export const isSignCode = (code: string): code is SignCode =>
  isFace(code) || isOfPlace(code) || code === 'c31';

/** The picture of a sign by its code, such as b1, c31-50 and c25-right. One that tells of the end of a motorway some hundred metres before it says how many. */
export function pictureOfSign(sign: string, ahead?: number): Picture {
  if (sign === 'e2' && ahead !== undefined) {
    return `endsIn-${String(Math.max(Math.round(ahead / 100), 1) * 100)}`;
  }
  if (isOfPlace(sign)) return ofPlaces[sign];
  return sign.startsWith('c31-') ? `limit-${sign.slice(4)}` : `sign-${sign}`;
}

/** The code of the sign on a picture, or nothing where it shows no sign, such as the lights or the arrow of a turn. */
export function codeOfPicture(picture: Picture): string | undefined {
  if (picture.startsWith('limit-')) return 'c31';
  if (picture.startsWith('sign-')) return picture.slice('sign-'.length).replace(/-.*$/u, '');
  if (picture.startsWith('endsIn-')) return 'e2';
  if (picture === 'ringTwo' || picture === 'ringSmall') return 'd3';
  // An exit has an arrow here, and not its sign.
  return Object.entries(ofPlaces).find(([, met]) => met === picture && met !== 'leaves')?.[0];
}

/** The sign that a motorway ends, with the plate under it that says how far away that is, white on the green of the sign. */
function endsIn(metres: string): string {
  const { motorwayEnds } = metPictures;
  const parts = motorwayEnds.slice(motorwayEnds.indexOf('>') + 1);
  const plate = [
    '<rect x="0.5" y="466" width="340.2" height="124" rx="20" fill="#ffffff"/>',
    '<rect x="9" y="474.500" width="323.2" height="107" rx="12" fill="#008065"/>',
    '<text x="170.6" y="559" text-anchor="middle" font-family="Arial, Roboto, sans-serif"',
    ` font-size="86" font-weight="700" fill="#ffffff">${metres} m</text>`,
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 341.2 590.5">${parts.replace('</svg>', plate)}</svg>`;
}

export function pictureOf(picture: Picture): string {
  if (picture === 'braking') return braking;
  if (picture === 'turns') return turns;
  if (picture === 'changesLaneRight') return changesLaneRight;
  const [, of, name = ''] = /^(limit|sign|endsIn)-(.+)$/u.exec(picture) ?? [];
  if (of === 'limit') return limitPicture(Number(name));
  if (of === 'endsIn') return endsIn(name);
  return of === 'sign' ? (faceOf(name) ?? '') : metPictures[picture as Met];
}
