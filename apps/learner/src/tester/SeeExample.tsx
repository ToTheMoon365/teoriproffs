// The way to the example for a tester who has drives of their own: the page of
// the drives shows it only before the first one. What the app learns to show
// can be looked at there, before a drive has it. Only a development build has it.
import { useRouter } from 'expo-router';

import { partColours } from '../home/parts';
import { SoftRow } from '../part/SoftRow';

export function SeeExample() {
  const router = useRouter();
  return (
    <SoftRow
      look={partColours.drive}
      white
      title="Se exempelkörningen"
      onPress={() => {
        router.push('/driving/round');
      }}
      testID="see-example"
    />
  );
}
