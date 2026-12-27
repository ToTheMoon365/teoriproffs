// The drawings on the buttons over a scene (S36): the three views, the light
// and the weather, the voice, on or off, and the film of an introduction. They
// are the app's own, because the views have no icon that says what they are.
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../design/fit';

import type { View } from './view';

export function SceneIcon({
  of,
  colour,
}: {
  of: View | 'air' | 'voice' | 'mute' | 'film';
  colour: string;
}) {
  const fit = useFit();
  return (
    <Svg
      width={24 * fit}
      height={24 * fit}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colour}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {of === 'above' ? (
        <>
          <Path d="M3.5 7.5v-4h4M20.5 7.5v-4h-4M3.5 16.5v4h4M20.5 16.5v4h-4" />
          <Path d="M11.1 6.4h1.8a2.7 2.7 0 0 1 2.7 2.7v5.8a2.7 2.7 0 0 1-2.7 2.7h-1.8a2.7 2.7 0 0 1-2.7-2.7V9.1a2.7 2.7 0 0 1 2.7-2.7zM8.8 10.2h6.4M8.8 14.6h6.4" />
        </>
      ) : null}
      {of === 'behind' ? (
        <Path d="M4 11.8l2.2-5.6a2 2 0 0 1 1.9-1.3h7.8a2 2 0 0 1 1.9 1.3l2.2 5.6v5.4H4zM4.2 11.6h15.6M7 14.4h1.8M15.2 14.4H17M6 17.4v1.9M18 17.4v1.9" />
      ) : null}
      {of === 'seat' ? (
        <>
          <Circle cx={12} cy={12} r={8.6} />
          <Circle cx={12} cy={12} r={2.2} />
          <Path d="M3.7 10.6h6.2M14.1 10.6h6.2M12 14.2v6.2" />
        </>
      ) : null}
      {of === 'air' ? (
        <>
          <Path d="M9 3.2v1.4M3.6 8.6H5M5.1 4.7l1 1M12.9 4.7l-1 1M6.2 11.4a3.6 3.6 0 1 1 5.8-4" />
          <Path d="M8.4 19.4a3.4 3.4 0 0 1-.2-6.8 4.7 4.7 0 0 1 9-.6 3.7 3.7 0 0 1 .4 7.4z" />
        </>
      ) : null}
      {of === 'voice' ? (
        <Path d="M4.2 9.6v4.8h3.2l4.4 3.7V5.9L7.4 9.6zM15.2 9.3a3.9 3.9 0 0 1 0 5.4M17.7 6.9a7.3 7.3 0 0 1 0 10.2" />
      ) : null}
      {of === 'film' ? (
        <>
          <Path d="M6.6 5h10.8a3.1 3.1 0 0 1 3.1 3.1v7.8a3.1 3.1 0 0 1-3.1 3.1H6.6a3.1 3.1 0 0 1-3.1-3.1V8.1A3.1 3.1 0 0 1 6.6 5z" />
          <Path d="M10.3 9.2v5.6l4.7-2.8z" />
        </>
      ) : null}
      {of === 'mute' ? (
        <Path d="M4.2 9.6v4.8h3.2l4.4 3.7V5.9L7.4 9.6zM15.6 9.7l4.6 4.6M20.2 9.7l-4.6 4.6" />
      ) : null}
    </Svg>
  );
}
