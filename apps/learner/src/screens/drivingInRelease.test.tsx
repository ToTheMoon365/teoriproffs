// The door Övningskörning in a release, which has none of its pages yet
// (SWR-APP-591). There __DEV__ is false, and Metro leaves the pages out.
import { expect, it, jest } from '@jest/globals';
import type { ReactElement } from 'react';

type Screens = typeof import('./DrivingScreen');
type Shown = ReactElement<Record<string, unknown>, (props: Record<string, unknown>) => Shown>;

it('TC-APP-453 leads from every page of the practice drives to the page of a part to come', () => {
  const loaded = jest.fn();
  jest.replaceProperty(globalThis as unknown as { __DEV__: boolean }, '__DEV__', false);
  let screens: Screens | undefined;
  jest.isolateModules(() => {
    jest.doMock('../driving/pages', () => {
      loaded();
      return {};
    });
    screens = jest.requireActual<Screens>('./DrivingScreen');
  });
  jest.restoreAllMocks();
  const pages = Object.values(screens ?? {}) as (() => Shown)[];
  expect(pages).toHaveLength(6);
  for (const Page of pages) {
    const page = Page();
    expect(page.type(page.props).props.href).toEqual({
      pathname: '/soon',
      params: { part: 'drive' },
    });
  }
  expect(loaded).not.toHaveBeenCalled();
});
