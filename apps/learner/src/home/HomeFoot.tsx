import { StyleSheet } from 'react-native';

import { colours } from '../design/tokens';

/** The white sheet at the foot of Home, in dp at a fit of 1. */
export function footSheet(fit: number) {
  return [styles.sheet, { borderTopStartRadius: 28 * fit, borderTopEndRadius: 28 * fit }];
}

const styles = StyleSheet.create({
  sheet: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.surface,
    boxShadow: '0 -1px 2px rgba(30, 42, 59, 0.05), 0 -10px 30px rgba(30, 42, 59, 0.09)',
  },
});
