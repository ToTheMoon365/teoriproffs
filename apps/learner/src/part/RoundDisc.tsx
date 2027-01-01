import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** The round white disc on which the thing of a page with a ring stands (RingPage, WP-258), in the light colours of its part. */
export function RoundDisc({
  size,
  look: { tint, pill },
  children,
}: {
  size: number;
  look: { tint: string; pill: string };
  children: ReactNode;
}) {
  return (
    <View
      style={[
        styles.disc,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          experimental_backgroundImage: `linear-gradient(160deg, #ffffff, ${tint} 70%, ${pill})`,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 10px 22px rgba(30, 42, 59, 0.16)',
  },
});
