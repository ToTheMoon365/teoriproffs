import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/**
 * What a page shows of what is on the phone: read as the page opens, and again
 * each time it comes back into view, since the learner may have answered
 * something meanwhile. It is read in state and effects, because the React
 * Compiler may reuse a value computed while rendering.
 *
 * @param read Reads it. It stays the same function for as long as it reads the same thing.
 */
export function useFresh<Facts>(read: () => Facts): Facts {
  const navigation = useNavigation();
  const [facts, setFacts] = useState(read);
  // A page that opens in view has just read it.
  const justRead = useRef(navigation.isFocused());
  useFocusEffect(
    useCallback(() => {
      if (justRead.current) justRead.current = false;
      else setFacts(read());
    }, [read]),
  );
  return facts;
}
