// The way to see a place of the drive as it is (EP-024): the address of its
// street in Google Maps, some metres before the place and with the eyes ahead,
// as the learner came. The map can lack a sign, and there one sees it. Only a
// press opens it, because Google then learns which place it is.
import { pointOn, type Roads, type Way } from '@teoriproffs/simulator/route';

/** How far before a place one stands, in metres, so that its signs are ahead. */
const before = 25;

export function streetViewOf(roads: Roads, way: Way, along: number): string {
  const [here, ahead] = [
    pointOn(roads, way, along - before),
    pointOn(roads, way, Math.max(along, 1)),
  ];
  const heading = 90 - (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI;
  const [north, east] = earthOf(roads, here);
  const place = `${north.toFixed(6)},${east.toFixed(6)}`;
  const turned = String(Math.round((heading + 360) % 360));
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${place}&heading=${turned}`;
}

/** The place on the earth in degrees, by two places that the roads know in metres. */
function earthOf(roads: Roads, { x, y }: { readonly x: number; readonly y: number }) {
  const [one, other] = [roads.placeOf(57, 14), roads.placeOf(58, 15)];
  return [57 + (y - one.y) / (other.y - one.y), 14 + (x - one.x) / (other.x - one.x)] as const;
}
