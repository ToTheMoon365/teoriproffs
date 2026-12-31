// A page that comes out of its sign on Home and goes back into it (WP-258). The
// card on Home does all the moving (growth.ts). The page lies still over it: it
// shows when the card is there, and on the way back it fades out into the
// colour of the card, which then goes into its sign. That holds for the arrow
// of the page and for the phone's Back alike.
//
// The navigator wraps every page that Home has opened (`pageLayout`), and the
// page itself knows nothing of it.
import { useNavigation, usePreventRemove } from 'expo-router';
import {
  createContext,
  startTransition,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
} from 'react';
import { Animated, StyleSheet } from 'react-native';

import { colours } from '../design/tokens';

import { times, type Opening } from './growth';
import {
  cardAtRest,
  covered,
  goBack,
  homeStaysUnder,
  openingOf,
  pageGone,
  pageStands,
  type Route,
} from './opening';

/** How the navigator shows a page that grows out of a sign, or undefined for every other page. */
export function pageOptions(route: Route) {
  if (openingOf(route) === undefined) return undefined;
  return { presentation: homeStaysUnder ? 'transparentModal' : 'card', animation: 'fade' } as const;
}

/** What the navigator puts round a page. */
export function pageLayout({ route, children }: { route: Route; children: ReactElement }) {
  const opening = openingOf(route);
  if (opening === undefined || !homeStaysUnder) return children;
  return (
    <GrownPage opening={opening} page={route.key}>
      {children}
    </GrownPage>
  );
}

/** Fades the page out and then closes it, or undefined on a page that did not come out of a sign. */
const Leave = createContext<((close: () => void) => void) | undefined>(undefined);

function GrownPage({
  opening,
  page,
  children,
}: {
  opening: Opening;
  /** The key of the page, by which its opening is known. */
  page: string | undefined;
  children: ReactElement;
}) {
  const [shown] = useState(() => new Animated.Value(0, { useNativeDriver: true }));
  // The phone takes a while to build the views of a page, and the card would
  // halt meanwhile. So React makes the page ready at once, and the phone gets
  // it when the card has all but come to rest.
  const [atRest, setAtRest] = useState<Promise<void>>();
  const leaving = useRef(false);

  useEffect(() => {
    pageStands(opening);
    startTransition(() => {
      setAtRest(cardAtRest());
    });
    return () => {
      pageGone(page);
    };
  }, [opening, page]);

  useEffect(() => {
    if (atRest === undefined) return undefined;
    return afterDrawing(() => {
      if (leaving.current) return;
      Animated.timing(shown, {
        toValue: 1,
        duration: times.page,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) covered.setValue(1);
      });
    });
  }, [atRest, shown]);

  const leave = useCallback(
    (close: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      goBack(shown, close);
    },
    [shown],
  );

  return (
    <Animated.View style={[styles.page, { opacity: shown }]} testID="grown-page">
      {atRest === undefined ? null : (
        <Leave value={leave}>
          {children}
          <Until moment={atRest} />
        </Leave>
      )}
    </Animated.View>
  );
}

/** Holds back what stands beside it until a moment has come. */
function Until({ moment }: { moment: Promise<void> }) {
  use(moment);
  return null;
}

/** Calls `then` once the new page is on the screen: Android puts it up after one frame and draws it in the next. */
function afterDrawing(then: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(then);
  });
  return () => {
    cancelAnimationFrame(frame);
  };
}

/** A page with its way back into its sign, which the navigator hears of only from within the page. */
export function withWayBack(Page: ComponentType): ComponentType {
  return function PageWithWayBack() {
    const leave = use(Leave);
    return (
      <>
        {leave === undefined ? null : <WayBack leave={leave} />}
        <Page />
      </>
    );
  };
}

/** The ways back that end in Home, one step from the page. */
const stepsBack: readonly string[] = ['GO_BACK', 'POP'];

function WayBack({ leave }: { leave: (close: () => void) => void }) {
  const navigation = useNavigation();
  const [stays, setStays] = useState(true);
  usePreventRemove(stays, ({ data, repeat }) => {
    const close = () => {
      setStays(false);
      repeat();
    };
    // A page further in may close them all, and a page may give its place to another.
    if (navigation.isFocused() && stepsBack.includes(data.action.type)) leave(close);
    else close();
  });
  return null;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
});
