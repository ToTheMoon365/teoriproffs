import { useState } from 'react';

import { resetDevice } from '../dev/resetDevice';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { Marked } from '../home/Marked';
import { useStore } from '../store/StoreProvider';

import { resetSimulator } from './resetSimulator';
import { ConeDrawing } from './TesterDrawings';

const artSize = 56;

/** What goes away: everything on the phone, or only what the account has done in the simulator. */
export type Reset = 'app' | 'simulator';

const words = {
  app: { title: 'Nollställa appen?', line: 'Allt på telefonen raderas, för alla konton.' },
  simulator: {
    title: 'Nollställa simulatorn?',
    line: 'Det du har gjort i simulatorn raderas, och inget annat.',
  },
} as const;

/** The question before everything on the phone goes away, for every account (SWR-APP-347), or only what the simulator has of this one. */
export function ResetSheet({ what, onClose }: { what: Reset | undefined; onClose: () => void }) {
  const fit = useFit();
  const db = useStore();
  // While the sheet goes down it still says what it did.
  const [shown, setShown] = useState<Reset>('app');
  if (what !== undefined && what !== shown) setShown(what);
  return (
    <Sheet
      open={what !== undefined}
      onClose={onClose}
      {...words[shown]}
      art={
        <Marked size={artSize * fit}>
          <ConeDrawing size={artSize * fit} />
        </Marked>
      }
      action={{
        label: 'Nollställ',
        onPress: () => {
          if (shown === 'app') void resetDevice();
          else {
            resetSimulator(db);
            onClose();
          }
        },
        testID: 'confirm-reset',
      }}
      quiet={{ label: 'Avbryt', onPress: onClose, testID: 'cancel-reset' }}
      testID="reset-sheet"
    />
  );
}
