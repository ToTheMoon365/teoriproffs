// Which round the page shows (EP-024): every drive that the phone has
// recorded, the newest first, and the example that nobody drove. A drive can
// be deleted here, after one more question, because it does not come back.
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { Sheet } from '../../design/Sheet';
import { colours, fontSizes, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';
import type { Drive } from '../record/drives';

import { useDriveName } from './driveName';

const look = partColours.drive;

export function RoundsSheet({
  open,
  drives,
  shown,
  onClose,
  onShow,
  onForget,
}: {
  open: boolean;
  drives: readonly Drive[];
  /** The number of the drive that the page shows, or nothing for the example. */
  shown: number | undefined;
  onClose: () => void;
  onShow: (drive: number | undefined) => void;
  onForget: (drive: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const nameOf = useDriveName();
  const [asks, setAsks] = useState<number>();
  const closes = () => {
    setAsks(undefined);
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={closes}
      title={t('driving.rounds.title')}
      action={{ label: t('driving.close'), onPress: closes, testID: 'rounds-close' }}
      testID="rounds"
    >
      <View style={{ gap: 8 * fit, marginTop: 14 * fit, marginBottom: 6 * fit }}>
        {drives.map(({ id, lasted }) =>
          asks === id ? (
            <View key={id} style={[styles.row, { borderRadius: 18 * fit, padding: 12 * fit }]}>
              <AppText style={[styles.name, styles.grows]}>{t('driving.rounds.sure')}</AppText>
              <Choice
                label={t('driving.rounds.keeps')}
                onPress={() => {
                  setAsks(undefined);
                }}
                testID="keeps"
              />
              <Choice
                label={t('driving.rounds.removes')}
                onPress={() => {
                  setAsks(undefined);
                  onForget(id);
                }}
                grave
                testID="removes"
              />
            </View>
          ) : (
            <Round
              key={id}
              name={nameOf(id)}
              line={t('driving.rounds.lasted', { minutes: Math.max(1, Math.round(lasted / 60)) })}
              on={shown === id}
              onPress={() => {
                onShow(id);
              }}
              onRemove={() => {
                setAsks(id);
              }}
              testID={`round-${String(id)}`}
            />
          ),
        )}
        <Round
          name={t('driving.example')}
          line={t('driving.rounds.exampleLine')}
          on={shown === undefined}
          onPress={() => {
            onShow(undefined);
          }}
          testID="round-example"
        />
      </View>
    </Sheet>
  );
}

function Round({
  name,
  line,
  on,
  onPress,
  onRemove,
  testID,
}: {
  name: string;
  line: string;
  on: boolean;
  onPress: () => void;
  onRemove?: () => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={[styles.row, on && styles.on, { borderRadius: 18 * fit }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${name}, ${line}`}
        onPress={onPress}
        style={[
          styles.grows,
          {
            minHeight: minTouchSize * fit,
            paddingVertical: 11 * fit,
            paddingHorizontal: 16 * fit,
          },
        ]}
        testID={testID}
      >
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </Pressable>
      {onRemove === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('driving.rounds.remove', { round: name })}
          onPress={onRemove}
          style={[styles.bin, { width: 52 * fit, minHeight: minTouchSize * fit }]}
          testID={`${testID}-remove`}
        >
          <Icon icon={Trash2} colour={colours.mutedText} size={20} />
        </Pressable>
      )}
    </View>
  );
}

function Choice({
  label,
  onPress,
  grave = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  grave?: boolean;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { minHeight: minTouchSize * fit, borderRadius: 14 * fit, paddingHorizontal: 14 * fit },
        grave && styles.grave,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={[styles.name, grave ? styles.graveText : styles.quietText]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: colours.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  on: {
    borderColor: look.line,
    backgroundColor: look.tint,
  },
  grows: {
    flex: 1,
  },
  name: {
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  bin: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  choice: {
    justifyContent: 'center',
  },
  grave: {
    backgroundColor: colours.incorrectBackground,
  },
  graveText: {
    color: colours.incorrect,
  },
  quietText: {
    color: colours.accent,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
