import Calendar from 'lucide-react-native/icons/calendar';
import CloudDownload from 'lucide-react-native/icons/cloud-download';
import Package from 'lucide-react-native/icons/package';
import Plane from 'lucide-react-native/icons/plane';
import { useState } from 'react';

import { dayAndMonth } from '../dates';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { ChoiceSheet } from '../settings/ChoiceSheet';
import { Group } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';
import { useSyncNow } from '../sync/SyncProvider';
import { useToday } from '../today';
import { useUpdates, type UpdateAnswer } from '../updates/UpdatesProvider';

import { changes, useChanges } from './changes';
import { contents } from './contents';
import { DaySheets } from './DaySheets';
import { changed } from './testerLook';

/** What the update server answers. */
const answers: Record<UpdateAnswer, string> = {
  latest: 'Senaste versionen',
  newer: 'Ny version',
  offline: 'Ingen uppkoppling',
};

/** Ändra en sak: what the tester changes one at a time (SWR-APP-342 to SWR-APP-344, SWR-APP-349). What is not as in the real app stands in orange. */
export function ChangeGroup() {
  const { packages, packageId = '', choose } = useStudyPackages();
  const { daysAhead = 0, updates = 'latest', offline = false } = useChanges();
  const { ask } = useUpdates();
  const syncNow = useSyncNow();
  const today = useToday();
  const [open, setOpen] = useState<'day' | 'content' | 'updates'>();
  const close = () => {
    setOpen(undefined);
  };
  const day = dayAndMonth(today, 'sv');
  const toneOf = (isChanged: boolean) => (isChanged ? changed.line : undefined);
  return (
    <>
      <Group title="Ändra en sak" testID="tester-change">
        <SettingRow
          icon={Calendar}
          name="Dag"
          value={daysAhead === 0 ? `Idag, ${day}` : `${day}, inte idag`}
          tone={toneOf(daysAhead > 0)}
          onPress={() => {
            setOpen('day');
          }}
          testID="tester-day"
        />
        <SettingRow
          icon={Package}
          name="Innehåll"
          value={contents[packageId]?.name ?? packageId}
          onPress={() => {
            setOpen('content');
          }}
          testID="tester-content"
        />
        <SettingRow
          icon={CloudDownload}
          name="Uppdatering"
          value={answers[updates]}
          tone={toneOf(updates !== 'latest')}
          onPress={() => {
            setOpen('updates');
          }}
          testID="tester-updates"
        />
        <SettingRow
          icon={Plane}
          name="Utan uppkoppling"
          tone={toneOf(offline)}
          on={offline}
          onPress={() => {
            changes.set({ offline: !offline });
            // What waited goes to the server as soon as the connection is back.
            if (offline) void syncNow();
          }}
          testID="tester-offline"
        />
      </Group>
      <DaySheets open={open === 'day'} onClose={close} />
      <ChoiceSheet
        open={open === 'content'}
        onClose={close}
        title="Innehåll"
        line="Hela appen byter direkt."
        options={packages.map((id) => ({
          value: id,
          label: contents[id]?.name ?? id,
          ...(contents[id] === undefined ? {} : { detail: contents[id].detail }),
          testID: `package-${id}`,
        }))}
        chosen={packageId}
        onChoose={choose}
        testID="content-sheet"
      />
      <ChoiceSheet<UpdateAnswer>
        open={open === 'updates'}
        onClose={close}
        title="Uppdatering"
        line="Så svarar servern när appen letar."
        options={(['latest', 'newer', 'offline'] as const).map((answer) => ({
          value: answer,
          label: answers[answer],
          testID: `updates-${answer}`,
        }))}
        chosen={updates}
        onChoose={(answer) => {
          changes.set({ updates: answer === 'latest' ? undefined : answer });
          // The settings say at once whether there is another version.
          void ask();
        }}
        testID="updates-sheet"
      />
    </>
  );
}
