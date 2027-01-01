import { useIsFocused, useNavigation, useRoute, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

/** In ms: by then the other page has been drawn and has faded in, also where it has much to work out first. */
const covered = 1_600;

/**
 * A page that gives its place to another one (WP-258), as the phone while they
 * drive does to the page of the drive (S37, S55). The router takes a page away
 * before the next one has come, and the one below both shows for a moment. So
 * the other one fades in over this one, which goes only then.
 */
export function useGivesPlace(): (to: Href) => void {
  const router = useRouter();
  const navigation = useNavigation();
  const { key } = useRoute();
  const focused = useIsFocused();
  const [gives, setGives] = useState<'no' | 'opens' | 'under'>('no');
  if (gives === 'opens' && !focused) setGives('under');
  // Whoever goes back at once does not come back to this page either.
  const wait = focused ? 0 : covered;
  useEffect(() => {
    if (gives !== 'under') return undefined;
    const timer = setTimeout(() => {
      const state = navigation.getState();
      if (state === undefined) return;
      const routes = state.routes.filter((route) => route.key !== key);
      navigation.dispatch({
        type: 'RESET',
        payload: { ...state, routes, index: state.index - 1 },
      });
    }, wait);
    return () => {
      clearTimeout(timer);
    };
  }, [gives, wait, key, navigation]);
  return (to) => {
    router.push(to);
    setGives('opens');
  };
}
