// The button at the foot of a drive with which the tester sends it to the
// computer at home, so that whoever builds the app can hold what the app says
// against where they drove. Only a development build has it.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { colours } from '../design/tokens';

import { sendDrive } from './toComputer';

const says = {
  waits: 'Bara till datorn hemma, på samma wifi. Bara i testversionen.',
  sends: 'Skickar körningen …',
  sent: 'Datorn har körningen.',
  failed: 'Datorn svarar inte. Är telefonen på samma wifi som datorn?',
} as const;

export function SendDrive({ drive }: { drive: number }) {
  const [now, setNow] = useState<keyof typeof says>('waits');
  return (
    <View style={styles.all} testID="send-drive">
      <Button
        label="Skicka till datorn"
        variant="secondary"
        disabled={now === 'sends'}
        onPress={() => {
          setNow('sends');
          void sendDrive(drive).then((has) => {
            setNow(has ? 'sent' : 'failed');
          });
        }}
        testID="sends-drive"
      />
      <AppText style={styles.line} accessibilityLiveRegion="polite">
        {says[now]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  all: {
    marginTop: 32,
    gap: 8,
  },
  line: {
    color: colours.mutedText,
    textAlign: 'center',
  },
});
