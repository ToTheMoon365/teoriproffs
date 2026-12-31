import { expect, test } from '@jest/globals';

import faces from './signFaces.json';
import { faceOf } from './signFaces';
import { codeOfPicture, isSignCode, pictureOf, pictureOfSign } from './signs';

test('TC-APP-477 A sign along the way has its official picture', () => {
  expect(faceOf('a19')).toBe(faces.a19);
  expect(pictureOf(pictureOfSign('a19'))).toBe(faces.a19);
  expect(pictureOf(pictureOfSign('c31-60'))).toContain('60');
  expect(pictureOfSign('e2')).toBe('motorwayEnds');
  expect(faceOf('b1')).toBeUndefined();
  expect(isSignCode('b1') && isSignCode('a19') && isSignCode('c31')).toBe(true);
  expect(isSignCode('z9')).toBe(false);
});

test('TC-APP-477 A sign that points the other way is its own picture turned around, and its frame stays', () => {
  for (const [sign, asOfficial] of [
    ['a1', 'left'],
    ['a2', 'left'],
    ['c25', 'left'],
    ['e16', 'right'],
  ] as const) {
    const other = asOfficial === 'left' ? 'right' : 'left';
    expect(faceOf(`${sign}-${asOfficial}`)).toBe(faces[sign]);
    const turned = faceOf(`${sign}-${other}`);
    expect(turned).not.toBe(faces[sign]);
    expect(turned).toContain('scale(-1 1)');
    expect(turned?.slice(0, turned.indexOf('>'))).toBe(
      faces[sign].slice(0, faces[sign].indexOf('>')),
    );
  }
});

test('TC-APP-477 No photograph says how steep a hill is, so its sign has no number', () => {
  for (const sign of ['a3', 'a4'] as const) {
    const parts = (face = '') => face.match(/<path /gu)?.length;
    expect(parts(faceOf(sign))).toBe(3);
    expect(parts(faces[sign])).toBeGreaterThan(3);
  }
});

test('TC-APP-477 The sign that tells of the end of a motorway has a plate that says how far away it is', () => {
  expect(pictureOfSign('e2', 239)).toBe('endsIn-200');
  expect(pictureOfSign('e2', 302)).toBe('endsIn-300');
  expect(pictureOf(pictureOfSign('e2', 239))).toContain('>200 m</text>');
  expect(pictureOf('motorwayEnds')).not.toContain('</text>');
});

test('TC-APP-477 A picture knows the code of its sign, and what is no sign has none', () => {
  for (const code of ['a19', 'a9', 'b1', 'b4', 'd3', 'e2']) {
    expect(codeOfPicture(pictureOfSign(code))).toBe(code);
  }
  expect(codeOfPicture('limit-60')).toBe('c31');
  expect(codeOfPicture('endsIn-200')).toBe('e2');
  expect(codeOfPicture('ringTwo')).toBe('d3');
  for (const picture of ['signals', 'left', 'leaves', 'joins'] as const) {
    expect(codeOfPicture(picture)).toBeUndefined();
  }
});
