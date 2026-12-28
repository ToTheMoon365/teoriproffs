// The 3D world of the simulator in the tests (setup.ts): what the app last
// told it, and what a finger or a drive in it makes it say.
import { jest } from '@jest/globals';
import {
  Drive,
  isLongRoad,
  isRoundabout,
  RoadDrive,
  type Manner,
  type Moment,
  type RoadManner,
  type Scene,
} from '@teoriproffs/simulator';
import { act } from '@testing-library/react-native';

import { Ride } from '../simulator/ride';
import { Film } from '../simulator/world/film';
import type { DrivePace } from '../simulator/world/pace';
import type { WorldProps } from '../simulator/world/World';

/** A device that draws the scenes, one that cannot, and one whose web view never answers. */
type Drawing = 'draws' | 'cannot' | 'silent';

const { mockWorld: world } = jest.requireMock<{
  mockWorld: {
    told?: WorldProps;
    drawing: Drawing;
    made: number;
    drive?: { readonly run: number; readonly ride: Ride | Film };
  };
}>('../simulator/world/World');

/** What the app last told the world that is on the page. */
export function told(): WorldProps {
  if (world.told === undefined) throw new Error('No scene is on the page.');
  return world.told;
}

/** The scene that the world last got, which is a crossing. */
export function toldCrossing(): Scene {
  const { scene } = told();
  const { place } = scene;
  if (isRoundabout(place) || isLongRoad(place)) {
    throw new Error('The scene on the page is not a crossing.');
  }
  return { ...scene, place };
}

/** The drive that goes on in the world. */
export function ride(): Ride {
  const goes = world.drive?.ride;
  if (!(goes instanceof Ride)) throw new Error('The learner does not drive on the page.');
  return goes;
}

/** The film of an introduction that goes on in the world. */
export function film(): Film {
  const goes = world.drive?.ride;
  if (!(goes instanceof Film)) throw new Error('No film goes on on the page.');
  return goes;
}

/** Where everyone is in the drive on the page, the learner first: now, or in the seconds that play again. */
export function moments(): readonly Moment[] {
  const { drive, at } = ride();
  return (at === undefined ? drive.now() : drive.shotAt(at)).moments;
}

/** Lets the drive go on for some seconds, in pictures as on a phone. */
export const goOnDriving = (seconds: number) => goOnIn(ride(), seconds);
/** Lets the film go on for some seconds. */
export const goOnInFilm = (seconds: number) => goOnIn(film(), seconds);
async function goOnIn(now: Ride | Film, seconds: number) {
  await act(async () => {
    for (let left = seconds; left > 0 && now.moves; left -= 1 / 30) now.advance(1 / 30);
    await Promise.resolve();
  });
}

/** Lets somebody take the drive through the roundabout to its end in the learner's place: by the rules, or with a mistake. */
export async function takeDrive(manner: Manner = {}) {
  const { drive } = ride();
  if (!(drive instanceof Drive)) throw new Error('The learner does not drive in a roundabout.');
  drive.letDrive(manner);
  await goOnDriving(90);
}

/** The same for a drive on a long road. */
export async function takeRoadDrive(manner: RoadManner = {}) {
  const { drive } = ride();
  if (!(drive instanceof RoadDrive)) throw new Error('The learner does not drive on a long road.');
  drive.letDrive(manner);
  await goOnDriving(90);
}

/** Whether a web view with a scene is on the page, and how many the page has had since the last count. */
export const hasWorld = (): boolean => world.told !== undefined;
export function takeMadeWorlds(): number {
  const { made } = world;
  world.made = 0;
  return made;
}

/** Taps road users in the scene, or their labels, one after the other. */
export async function tapInScene(...ids: string[]) {
  for (const id of ids) await act(() => told().onPick(id));
}

/** Lets the drive come to its end, at a pace: everyone has passed, or two almost touch. */
export async function endDrive(pace: DrivePace | null = null) {
  await act(() => told().onPlayed(pace));
}

/** The web view that was silent has its scene now. */
export async function sceneStands() {
  setDrawing('draws');
  await act(async () => {
    const { asked, onReady } = told();
    await onReady(asked);
  });
}

/** Takes the scene from the web view, as a phone does that needs the memory. */
export async function loseScene() {
  await act(async () => {
    void told().onLost();
    await Promise.resolve();
  });
}

/** Changes what the device does with the scenes from now on. */
export function setDrawing(drawing: Drawing) {
  world.drawing = drawing;
}
