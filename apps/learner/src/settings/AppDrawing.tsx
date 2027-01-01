import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { checkUpTo, laneUpTo, rightEdgeUpTo, roadUpTo } from '../design/logo';
import { colours, logoColours } from '../design/tokens';

/** The app's own picture, as on the phone's home screen, for its version (S24) and a receipt (C66). */
export function AppDrawing({ size }: { size: number }) {
  return (
    <View
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.27 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <G transform="translate(-4.24 10.71) scale(0.10026)">
          <Path d={checkUpTo(1, 1)} fill={logoColours.navy} />
          <Path d={roadUpTo(1)} fill={logoColours.green} />
          <Path d={laneUpTo(1, 0)} fill={logoColours.lines} />
          <Path d={rightEdgeUpTo(1)} fill={logoColours.navy} />
        </G>
        <Rect
          transform="translate(0.55 0.55)"
          width="46.9"
          height="46.9"
          rx="12.4"
          fill="none"
          stroke="#dfe5ee"
          strokeWidth={1.1}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: colours.surface, overflow: 'hidden' },
});
