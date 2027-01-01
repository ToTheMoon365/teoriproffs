import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable, type Feel } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Switch } from '../design/Switch';
import { colours } from '../design/tokens';

import { inGroup } from './Group';
import { settingsColours as look } from './settingsLook';

interface SettingRowProps {
  icon: LucideIcon;
  name: string;
  /** What holds now, at the end of the row, or under the name when they have no room beside each other. */
  value?: string | undefined;
  /** The colour of the icon and of the value when something about them is new or changed. */
  tone?: string | undefined;
  /** Whether what the row sets is on, for a row that is a switch itself and opens nothing (C65). */
  on?: boolean;
  /** Whether it does something at once, and opens no page, so that no arrow leads on from it. */
  acts?: boolean;
  /** The haptic of the press, unless the row gives that of its kind. */
  feel?: Feel;
  /** What a tap does. A row without it is pale and cannot be chosen. */
  onPress: (() => void) | undefined;
  testID: string;
}

/** A row of the settings (C64): the icon of its thing, its name, what holds now, and the way on or a switch. */
export function SettingRow({
  icon,
  name,
  value,
  tone,
  on,
  acts = false,
  feel,
  onPress,
  testID,
}: SettingRowProps) {
  const fit = useFit();
  const open = onPress !== undefined;
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityLabel={value === undefined ? name : `${name}, ${value}`}
      accessibilityState={on === undefined ? { disabled: !open } : { checked: on }}
      feel={feel}
      disabled={!open}
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 54 * fit,
          gap: inGroup.gap * fit,
          paddingStart: inGroup.side * fit,
          paddingEnd: 12 * fit,
        },
        !open && styles.closed,
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={5} end={5} top={2} bottom={2} onTint />
          <Icon
            icon={icon}
            colour={tone ?? look.ink}
            size={inGroup.icon}
            strokeWidth={1.8}
            testID={`${testID}-icon`}
          />
          <View style={[styles.words, { columnGap: 12 * fit, paddingVertical: 8 * fit }]}>
            <AppText style={styles.name}>{name}</AppText>
            {value === undefined ? null : (
              <AppText
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[styles.value, tone !== undefined && [styles.toned, { color: tone }]]}
              >
                {value}
              </AppText>
            )}
          </View>
          {on !== undefined ? (
            <Switch on={on} />
          ) : acts || !open ? null : (
            <Icon icon={ChevronRight} directional colour={look.line} size={18} strokeWidth={2.2} />
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  closed: { opacity: 0.45 },
  words: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: { flexShrink: 1, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  value: { flexShrink: 1, color: colours.mutedText, fontSize: 14.5, lineHeight: 20 },
  toned: { fontWeight: '600' },
});
