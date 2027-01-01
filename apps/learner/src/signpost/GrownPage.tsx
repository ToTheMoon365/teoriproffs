// A page that comes out of its sign on Home and goes back into it (WP-258). It
// lies in the card that Home grows for it (growth.ts), as wide as the card and
// cut off at its lower edge, and comes forward in it. On the way back it goes
// the same way, for the arrow of the page and for the phone's Back alike.
//
// While it is on its way, the phone moves one picture of the whole page. The
// page takes part only through its `Arrival`: where the thing of its sign
// lands, when it has come to rest, and what it puts in order before it leaves.
//
// The navigator wraps every page that Home has opened (`pageLayout`), and the
// page itself knows nothing more of it.
import { useNavigation, usePreventRemove } from 'expo-router';
import {
  createContext,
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
import { ArrivalContext, type Arrival } from '../part/arrival';
import { afterDrawing } from '../part/motion';

import { fly } from './FlightLayer';
import { always, cardStyles, grown, pageShown, stands, type Opening } from './growth';
import {
  covered,
  goBack,
  homeStaysUnder,
  madeAhead,
  onLanding,
  openingOf,
  opensNow,
  pageGone,
  pageStands,
  standsReady,
  type Route,
} from './opening';

/** What a page needs of the navigator: whether it is in view, and when it comes. */
interface Navigation {
  isFocused: () => boolean;
  addListener: (event: 'focus', then: () => void) => () => void;
}

/** How the navigator shows a page that grows out of a sign, or undefined for every other page. */
export function pageOptions(route: Route) {
  if (openingOf(route) === undefined) return undefined;
  return homeStaysUnder
    ? ({ presentation: 'transparentModal', animation: 'none' } as const)
    : ({ presentation: 'card', animation: 'fade' } as const);
}

/** What the navigator puts round a page. */
export function pageLayout({
  route,
  navigation,
  children,
}: {
  route: Route;
  navigation: unknown;
  children: ReactElement;
}) {
  const opening = openingOf(route);
  if (opening === undefined || !homeStaysUnder) return children;
  return (
    <GrownPage opening={opening} page={route.key ?? ''} navigation={navigation as Navigation}>
      {children}
    </GrownPage>
  );
}

/** Takes the page back into its sign and then closes it, or undefined on a page that did not come out of one. */
const Leave = createContext<((close: () => void) => void) | undefined>(undefined);

/** The way of one page: the page hears of it through `arrival`, and `rest` and `leave` tell of it. */
function newWay(opening: Opening) {
  const { tile } = opening;
  let rested = false;
  let order: ((done: () => void) => void) | undefined;
  let landings = 0;
  const resting = new Set<() => void>();
  const arrival: Arrival = {
    grown,
    stands: tile === undefined ? always : stands(tile.flies),
    lands: (landing) => {
      if (tile?.thing === undefined) return () => undefined;
      const stop = fly(opening, tile, landing);
      landings += 1;
      return () => {
        landings -= 1;
        stop();
      };
    },
    onRest: (then) => {
      resting.add(then);
      if (rested) then();
      return () => {
        resting.delete(then);
      };
    },
    onLeave: (leave) => {
      order = leave;
      return () => {
        if (order === leave) order = undefined;
      };
    },
  };
  return {
    arrival,
    /** Whether the page has said where the thing of its sign lands. */
    lands: () => landings > 0,
    rest: () => {
      if (rested) return;
      rested = true;
      for (const then of resting) then();
    },
    leave: (done: () => void) => {
      if (rested && order !== undefined) order(done);
      else done();
    },
  };
}

interface GrownPageProps {
  opening: Opening;
  /** The key of the page, by which its opening is known. */
  page: string;
  navigation: Navigation;
  children: ReactElement;
}

function GrownPage(props: GrownPageProps) {
  // Another page than Home may open a page that Home had made ahead. It is as every other page then.
  const [apart, setApart] = useState(false);
  if (apart) return <PageApart>{props.children}</PageApart>;
  return (
    <PageInCard
      {...props}
      onApart={() => {
        setApart(true);
      }}
    />
  );
}

/** In ms, how long a page takes to come over another one than Home. */
const apartTime = 200;

function PageApart({ children }: { children: ReactElement }) {
  const [shown] = useState(() => new Animated.Value(0, { useNativeDriver: true }));
  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: apartTime, useNativeDriver: true }).start();
  }, [shown]);
  return <Animated.View style={[styles.page, { opacity: shown }]}>{children}</Animated.View>;
}

function PageInCard({
  opening,
  page,
  navigation,
  children,
  onApart,
}: GrownPageProps & { onApart: () => void }) {
  const [ahead] = useState(() => madeAhead(page));
  const [way] = useState(() => newWay(opening));
  const [style] = useState(() => cardStyles(opening));
  /** Whether the page is on its way, and the phone moves one picture of it. */
  const [moves, setMoves] = useState(true);
  /** Whether a finger has opened the page, the thing of its sign has landed, its card fills the screen, and it is on its way back. */
  const now = useRef({ opened: !ahead, landed: false, rests: false, leaves: false });

  /** The page goes on by itself once the thing has landed, and is the whole screen once its card is there. */
  const settle = useCallback(() => {
    const { landed, rests, leaves } = now.current;
    if (!landed || leaves) return;
    way.rest();
    if (!rests) return;
    covered.setValue(1);
    setMoves(false);
  }, [way]);

  // The card grows once its page is on the screen. A page that was made ahead
  // waits behind its sign until a finger opens it.
  const whenApart = useRef(onApart);
  useEffect(() => {
    let stop: (() => void) | undefined;
    const stands = () => {
      stop = afterDrawing(() => {
        pageStands(opening);
      });
    };
    if (!ahead) {
      stands();
      return () => {
        stop?.();
      };
    }
    const free = standsReady(opening);
    const open = () => {
      if (now.current.opened) return;
      free();
      if (!opensNow(opening)) {
        whenApart.current();
        return;
      }
      now.current.opened = true;
      stands();
    };
    if (navigation.isFocused()) open();
    const forget = navigation.addListener('focus', open);
    return () => {
      free();
      forget();
      stop?.();
    };
  }, [ahead, opening, navigation]);

  useEffect(
    () =>
      onLanding({
        lands: () => {
          if (!now.current.opened) return;
          now.current.landed = true;
          settle();
        },
        rests: () => {
          if (!now.current.opened) return;
          now.current.landed = now.current.rests = true;
          settle();
        },
      }),
    [settle],
  );
  useEffect(() => {
    const { current } = now;
    return () => {
      pageGone(page, current.opened);
    };
  }, [page]);

  const leave = useCallback(
    (close: () => void) => {
      if (now.current.leaves) return;
      now.current.leaves = true;
      way.leave(() => {
        setMoves(true);
        afterDrawing(() => {
          goBack(opening, way.lands(), close);
        });
      });
    },
    [opening, way],
  );

  return (
    <Animated.View
      pointerEvents={moves ? 'none' : 'box-none'}
      style={[styles.frame, style.frame]}
      testID="grown-page"
    >
      <Animated.View pointerEvents="box-none" style={[styles.edge, style.edge]}>
        <Animated.View
          renderToHardwareTextureAndroid={moves}
          style={[styles.page, style.inside, { opacity: pageShown }]}
        >
          <Leave value={leave}>
            <ArrivalContext value={way.arrival}>{children}</ArrivalContext>
          </Leave>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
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
  frame: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  edge: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  page: { ...StyleSheet.absoluteFill, backgroundColor: colours.background },
});
