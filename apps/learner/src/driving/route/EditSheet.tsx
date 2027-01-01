// What they can do with a drive (EP-024): give it a name, or take it away. A
// drive that is gone does not come back, so the sheet asks once more.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useFit } from '../../design/fit';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { TextField } from '../../design/TextField';
import { partColours } from '../../home/parts';
import { PartThing } from '../../part/PartThing';
import { Popup, PopupText } from '../../part/Popup';
import type { Drive } from '../record/drives';

import { useDriveWords } from './driveName';

const look = partColours.drive;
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
  const { spanOf } = useDriveWords();
  const [name, setName] = useState(drive.name ?? '');
  const [asks, setAsks] = useState(false);
  const closes = () => {
    onClose();
    setAsks(false);
    setName(drive.name ?? '');
  };
  if (asks) {
    return (
      <Popup
        open={open}
        onClose={closes}
        look={look}
        thing={<PartThing thing="drive" />}
        title={t('driving.edit.sure')}
        action={{ label: t('driving.edit.keeps'), onPress: closes, testID: 'keeps' }}
        quiet={{ label: t('driving.edit.removes'), onPress: onForget, testID: 'removes' }}
        testID="edit-drive"
      >
        <PopupText>{t('driving.edit.gone')}</PopupText>
      </Popup>
    );
  }
  return (
    <Sheet
      open={open}
      onClose={closes}
      title={t('driving.edit.title')}
      ground={sheetGroundOf(look)}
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
          soft
          label={t('driving.edit.name')}
          value={name}
          onChangeText={setName}
          placeholder={spanOf(drive)}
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
