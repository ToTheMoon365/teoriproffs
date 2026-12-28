// What they can do with a drive (EP-024): give it a name, or take it away. A
// drive that is gone does not come back, so the sheet asks once more.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useFit } from '../../design/fit';
import { Sheet } from '../../design/Sheet';
import { TextField } from '../../design/TextField';
import type { Drive } from '../record/drives';

import { useDriveWords } from './driveName';

/** The longest name that a drive can have, which still has room on one line. */
const longest = 28;

export function EditSheet({
  open,
  drive,
  onClose,
  onName,
  onForget,
}: {
  open: boolean;
  drive: Drive;
  onClose: () => void;
  onName: (name: string) => void;
  onForget: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { timeOf } = useDriveWords();
  const [name, setName] = useState(drive.name ?? '');
  const [asks, setAsks] = useState(false);
  const closes = () => {
    onClose();
    setAsks(false);
    setName(drive.name ?? '');
  };
  if (asks) {
    return (
      <Sheet
        open={open}
        onClose={closes}
        title={t('driving.edit.sure')}
        line={t('driving.edit.gone')}
        action={{ label: t('driving.edit.removes'), onPress: onForget, testID: 'removes' }}
        quiet={{ label: t('driving.edit.keeps'), onPress: closes, testID: 'keeps' }}
        testID="edit-drive"
      />
    );
  }
  return (
    <Sheet
      open={open}
      onClose={closes}
      title={t('driving.edit.title')}
      action={{
        label: t('driving.edit.save'),
        onPress: () => {
          onName(name);
        },
        testID: 'save-name',
      }}
      quiet={{
        label: t('driving.edit.remove'),
        onPress: () => {
          setAsks(true);
        },
        testID: 'remove-drive',
      }}
      testID="edit-drive"
    >
      <View style={{ marginTop: 14 * fit, marginBottom: 6 * fit }}>
        <TextField
          label={t('driving.edit.name')}
          value={name}
          onChangeText={setName}
          placeholder={timeOf(drive.id)}
          maxLength={longest}
          returnKeyType="done"
          onSubmitEditing={() => {
            onName(name);
          }}
          testID="drive-name"
        />
      </View>
    </Sheet>
  );
}
