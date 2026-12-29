// Whether they have said yes to a recording of their drives (EP-024). The app
// asks once, before the first drive and before the phone's own question, and
// it records nothing without a yes. The answer stays on this phone.
import Storage from 'expo-sqlite/kv-store';

const key = 'driving.records';

export const mayRecord = (): boolean => Storage.getItemSync(key) === 'yes';

export function allowRecording(): void {
  Storage.setItemSync(key, 'yes');
}
