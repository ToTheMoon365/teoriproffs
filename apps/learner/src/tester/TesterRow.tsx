import { useRouter } from 'expo-router';
import TrafficCone from 'lucide-react-native/icons/traffic-cone';

import { Group } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';

import { useTester } from './tester';

/** The row at the end of the settings that leads to the page of a tester (S50), which only the tester has. */
export function TesterRow() {
  const router = useRouter();
  if (useTester() === undefined) return null;
  return (
    <Group testID="settings-tester">
      <SettingRow
        icon={TrafficCone}
        name="Test och utveckling"
        onPress={() => {
          router.push('/tester');
        }}
        testID="settings-tester-row"
      />
    </Group>
  );
}
