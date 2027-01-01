import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useFit } from '../design/fit';
import { useCalm, useWindowTurn } from '../design/windowTurn';
import { Popup, PopupText } from '../part/Popup';
import { AppDrawing } from '../settings/AppDrawing';
import { settingsColours as look } from '../settings/settingsLook';

import { useUpdates } from './UpdatesProvider';

/** The app's own picture in the popup, in dp at a fit of 1. */
const pictureSize = 84;

/**
 * The offer of a new version as a popup over Home (C25, WP-258), at each start
 * until the learner updates (SWR-APP-147). The app downloads the version only
 * when the learner presses Update now (SWR-APP-148), and the button then says
 * that it does. It comes by itself, so it waits for its turn.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const fit = useFit();
  const { state, update, later } = useUpdates();
  const open = useWindowTurn(state !== 'none');
  const takesTap = useCalm(open);
  // The popup keeps its words while it goes down.
  const [kept, setKept] = useState(state);
  if (state !== 'none' && state !== kept) setKept(state);
  const getting = kept === 'downloading';
  const notNow = () => {
    if (takesTap()) later();
  };
  return (
    <Popup
      open={open}
      onClose={notNow}
      look={look}
      thing={<AppDrawing size={pictureSize * fit} />}
      title={t(kept === 'failed' ? 'updates.notGot' : 'updates.isNewer')}
      action={{
        label: t(
          getting ? 'updates.gets' : kept === 'failed' ? 'updates.retry' : 'updates.updateNow',
        ),
        disabled: getting,
        onPress: () => {
          if (takesTap()) update();
        },
        testID: 'update-now',
      }}
      quiet={{ label: t('updates.later'), onPress: notNow, testID: 'update-later' }}
      testID="update-notice"
    >
      <PopupText testID="update-says">
        {t(kept === 'failed' ? 'updates.checkConnection' : 'updates.restarts')}
      </PopupText>
    </Popup>
  );
}
