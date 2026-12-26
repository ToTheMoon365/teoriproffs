// How the app hands the 3D world its properties, through the web view that Expo
// makes for a DOM component. Expo is patched here (pnpm-workspace.yaml), and
// this test fails when a new version of it has neither the patch nor the fix.
import { describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { WebView } from 'expo/dom/internal';
import type { Ref } from 'react';

interface Shown {
  onMessage: (event: { nativeEvent: { data: string } }) => void;
}

const mockWebView: { sent: string[]; shown?: Shown } = { sent: [] };

jest.mock('expo/build/dom/webview/ExpoDOMWebView', () => {
  const { useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  function StandIn({ ref, ...shown }: Shown & { ref: Ref<object> }): null {
    mockWebView.shown = shown;
    useImperativeHandle(ref, () => ({
      injectJavaScript: (script: string) => {
        mockWebView.sent.push(script);
        return Promise.resolve();
      },
    }));
    return null;
  }
  return { __esModule: true, default: StandIn };
});

const world = (view: string) => <WebView ref={null} filePath="World.tsx" view={view} />;

/** The page in the web view says that it listens. */
const listens = () =>
  act(() => {
    mockWebView.shown?.onMessage({ nativeEvent: { data: '{"type":"$$dom_ready","data":null}' } });
  });

describe('the web view of the 3D world', () => {
  it('sends nothing before the page listens, and then what holds now', async () => {
    const page = await render(world('above'));
    await page.rerender(world('behind'));
    expect(mockWebView.sent).toEqual([]);

    await listens();
    expect(mockWebView.sent).toEqual([expect.stringContaining('"view":"behind"')]);

    await page.rerender(world('seat'));
    expect(mockWebView.sent).toHaveLength(2);
    expect(mockWebView.sent[1]).toContain('"view":"seat"');
  });
});
