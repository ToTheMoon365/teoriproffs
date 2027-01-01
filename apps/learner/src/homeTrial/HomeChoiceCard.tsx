// The choice of Home in the settings of a development build (WP-257): today's,
// the mist or the planet, each with its picture, and for the new ones the day
// that they show. The choice holds at once.
import { Image, StyleSheet, View } from 'react-native';

import mist from '../../assets/homeTrial/choice-mist.webp';
import planet from '../../assets/homeTrial/choice-planet.webp';
import today from '../../assets/homeTrial/choice-today.webp';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';

import { homeChoice, useHomeChoice, type HomeId, type Stage } from './choice';

const homes: readonly { id: HomeId; name: string; picture: number }[] = [
  { id: 'today', name: 'Dagens', picture: today },
  { id: 'mist', name: 'Dimman', picture: mist },
  { id: 'planet', name: 'Planeten', picture: planet },
];

const stages: readonly { id: Stage; name: string }[] = [
  { id: 'own', name: 'Din nivå' },
  { id: 'first day', name: 'Dag ett' },
  { id: 'halfway', name: 'Halvvägs' },
  { id: 'ready', name: 'Provklar' },
];

export function HomeChoiceCard() {
  const fit = useFit();
  const { home, stage } = useHomeChoice();
  return (
    <WhiteCard title="Ditt Hem" padded testID="settings-home-choice">
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Ditt Hem"
        style={[styles.row, { gap: 10 * fit, paddingBottom: 6 * fit }]}
      >
        {homes.map(({ id, name, picture }) => {
          const on = home === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={name}
              onPress={() => {
                homeChoice.set({ home: id });
              }}
              style={({ pressed }) => [
                styles.home,
                { gap: 6 * fit, minHeight: 96 * fit },
                pressed && styles.pressed,
              ]}
              testID={`home-choice-${id}`}
            >
              <View style={[styles.frame, { borderRadius: 20 * fit }, on && styles.on]}>
                <Image
                  source={picture}
                  style={[styles.picture, { borderRadius: 15 * fit }]}
                  resizeMode="cover"
                />
              </View>
              <AppText style={[styles.name, on && styles.ink]}>{name}</AppText>
            </Pressable>
          );
        })}
      </View>
      {home === 'today' ? null : (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Vilken dag Hem visar"
          style={[
            styles.row,
            styles.track,
            { borderRadius: 16 * fit, padding: 4 * fit, marginTop: 6 * fit, marginBottom: 8 * fit },
          ]}
        >
          {stages.map(({ id, name }) => {
            const on = stage === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={name}
                onPress={() => {
                  homeChoice.set({ stage: id });
                }}
                style={[
                  styles.stage,
                  { minHeight: 44 * fit, borderRadius: 12 * fit },
                  on && styles.chosen,
                ]}
                testID={`home-stage-${id.replace(' ', '-')}`}
              >
                <AppText style={[styles.name, on && styles.ink]}>{name}</AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  home: {
    flex: 1,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  frame: {
    width: '100%',
    aspectRatio: 98 / 146,
    padding: 3,
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  on: {
    borderColor: colours.accent,
  },
  picture: {
    width: '100%',
    height: '100%',
  },
  name: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  ink: {
    color: colours.accent,
  },
  track: {
    backgroundColor: '#f1ece3',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chosen: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.16)',
  },
});
