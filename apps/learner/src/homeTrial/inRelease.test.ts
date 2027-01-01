// A release has today's Home and no choice of another (WP-257). There __DEV__
// is false, and Metro leaves the new Homes, their pictures and Skia out.
import { expect, it, jest } from '@jest/globals';

it('loads neither the new Homes nor their choice in a release', () => {
  const loaded = jest.fn();
  const load = (name: string) => () => {
    loaded(name);
    return {};
  };
  const require = () => {
    jest.isolateModules(() => {
      jest.doMock('./HomeTrial', load('the new Homes'));
      jest.doMock('./HomeChoiceCard', load('their choice'));
      jest.requireActual('../screens/StartScreen');
      jest.requireActual('../screens/SettingsScreen');
    });
  };
  jest.replaceProperty(globalThis as unknown as { __DEV__: boolean }, '__DEV__', false);
  require();
  expect(loaded).not.toHaveBeenCalled();

  // A development build has both.
  jest.restoreAllMocks();
  require();
  expect(loaded.mock.calls.flat().sort()).toEqual(['the new Homes', 'their choice']);
});
