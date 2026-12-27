import Square from 'lucide-react-native/icons/square';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable, type PressableProps } from '../design/Pressable';
import { overPictureShadow } from '../design/RoundTool';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import type { SceneSound } from './play';
import { SceneIcon } from './SceneIcon';
import { views, type View as SceneView } from './view';

/**
 * The sizes of the bar in dp: its width, a button in it, the room round and
 * between them, and the line. Half the gap belongs to each button, so that a
 * finger has 44 dp for each (SWR-APP-071).
 */
const sizes = { wide: 44, button: 36, room: 4, gap: 8, line: 1 };
/** How high the bar is, in dp at a fit of 1: five buttons and a line, with the gaps between them, and one more button when the situation has an introduction. */
export const barHeight = (introduces: boolean): number => {
  const count = introduces ? 6 : 5;
  return count * sizes.button + sizes.line + count * sizes.gap + 2 * sizes.room;
};
export const barWidth = sizes.wide;

/**
 * The buttons over a scene (S36): one for each view (SWR-APP-353), the light
 * and the weather (SWR-APP-376), the voice that reads the question
 * (SWR-APP-377), or the sound of a drive (SWR-APP-434), and the introduction to
 * what one does in the situation (SWR-APP-460).
 */
export function SceneButtons({
  view,
  onView,
  airOpen,
  onAir,
  speaking,
  onVoice,
  sound,
  onIntroduction,
}: {
  view: SceneView;
  onView: (view: SceneView) => void;
  airOpen: boolean;
  onAir: () => void;
  speaking: boolean;
  onVoice: () => void;
  /** The sound of a drive, while the learner drives. There is nothing to read then. */
  sound?: SceneSound | undefined;
  /** Shows how one does it, when the situation has an introduction. */
  onIntroduction?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const ink = colours.mutedText;
  return (
    <View
      style={[
        styles.bar,
        {
          width: sizes.wide * fit,
          borderRadius: (sizes.wide / 2) * fit,
          padding: sizes.room * fit,
          gap: sizes.gap * fit,
        },
      ]}
      testID="scene-buttons"
    >
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('simulator.views.label')}
        style={{ gap: sizes.gap * fit }}
      >
        {views.map((each) => {
          const chosen = each === view;
          return (
            <BarButton
              key={each}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              accessibilityLabel={t(`simulator.views.${each}`)}
              chosen={chosen}
              onPress={() => {
                onView(each);
              }}
              testID={`view-${each}`}
            >
              <SceneIcon of={each} colour={chosen ? partColours.sim.ink : ink} />
            </BarButton>
          );
        })}
      </View>
      <View style={[styles.line, { marginHorizontal: 6 * fit, height: sizes.line * fit }]} />
      <BarButton
        accessibilityRole="button"
        accessibilityLabel={t('simulator.air.title')}
        accessibilityState={{ expanded: airOpen }}
        chosen={airOpen}
        onPress={onAir}
        testID="air"
      >
        <SceneIcon of="air" colour={airOpen ? partColours.sim.ink : ink} />
      </BarButton>
      {sound === undefined ? (
        <BarButton
          accessibilityRole="button"
          accessibilityLabel={speaking ? t('readAloud.stop') : t('readAloud.read')}
          chosen={speaking}
          onPress={onVoice}
          testID="read-aloud"
        >
          {speaking ? (
            <Icon icon={Square} colour={partColours.sim.ink} size={18} />
          ) : (
            <SceneIcon of="voice" colour={ink} />
          )}
        </BarButton>
      ) : (
        <BarButton
          accessibilityRole="button"
          accessibilityLabel={t(
            sound.on ? 'simulator.driving.soundOff' : 'simulator.driving.soundOn',
          )}
          chosen={false}
          onPress={sound.toggle}
          testID="drive-sound"
        >
          <SceneIcon of={sound.on ? 'voice' : 'mute'} colour={ink} />
        </BarButton>
      )}
      {onIntroduction === undefined ? null : (
        <BarButton
          accessibilityRole="button"
          accessibilityLabel={t('simulator.introduction.open')}
          chosen={false}
          onPress={onIntroduction}
          testID="open-introduction"
        >
          <SceneIcon of="film" colour={ink} />
        </BarButton>
      )}
    </View>
  );
}

/** A button in the bar. A finger finds it also beside the bar. */
function BarButton({ chosen, ...props }: PressableProps & { chosen: boolean }) {
  const fit = useFit();
  const side = (6 + sizes.room) * fit;
  const half = (sizes.gap / 2) * fit;
  return (
    <Pressable
      hitSlop={{ left: side, right: side, top: half, bottom: half }}
      style={({ pressed }) => [
        styles.button,
        {
          width: sizes.button * fit,
          height: sizes.button * fit,
          borderRadius: (sizes.button / 2) * fit,
        },
        pressed && styles.pressed,
        chosen && styles.chosen,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    boxShadow: overPictureShadow,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  chosen: {
    backgroundColor: '#f8ded4',
  },
  line: {
    backgroundColor: colours.divider,
  },
});
