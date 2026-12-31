// S18 Vägmärken (D-189, D-196, WP-258): the page of the road signs, behind its
// sign on Home. At the top stand the signs of the next round on their posts,
// and a finger draws them forward (SWR-APP-277). On the sheet under them lie
// the groups, each with its typical sign and how many of its signs the learner
// knows (SWR-APP-278), and AI-coachen when the learner has asked it about signs
// (SWR-APP-239). Öva skyltar at the foot starts the round and says what it is
// about, and the magnifier finds any sign (SWR-APP-279). The free version has
// the signs of the first group, with the way to the others (SWR-APP-267).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Search from 'lucide-react-native/icons/search';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { UnlockRow } from '../access/UnlockRow';
import { useOffer } from '../access/useAccess';
import { useCountWord } from '../book/stateWords';
import { readConversations } from '../coach/conversations';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { RoundTool } from '../design/RoundTool';
import { colours, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { PartPage } from '../part/PartPage';
import { SheetRow } from '../part/SheetRow';
import { Beginning, Standing } from '../part/Standing';
import { useFresh } from '../part/useFresh';
import { CoachDrawing } from '../practice/PracticeDrawings';
import { useStudyPackage } from '../practice/useStudyPackage';
import { canPractise, readSignFacts, signCardOf, type SignCard } from '../signs/signFacts';
import { SignGroups } from '../signs/SignGroups';
import { SignRow } from '../signs/SignRow';
import { SignSheet } from '../signs/SignSheet';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

const look = partColours.signs;

export function SignsScreen() {
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <Fit>
        <Signs />
      </Fit>
    </AccessGate>
  );
}

function Signs() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <SignsOfPackage key={revision} release={release} />;
}

/** What S18 reads from the device, again each time it comes into view. */
function readPage(db: Database, release: InstalledRelease, offer: Offer) {
  const facts = readSignFacts(db, release, offer);
  return {
    facts,
    card: facts.open.length === 0 ? undefined : signCardOf(facts, Date.now()),
    conversations: readConversations(db, release.package).filter((one) => one.aboutRoadSigns)
      .length,
  };
}

function SignsOfPackage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  const countWord = useCountWord();
  const { facts, card, conversations } = useFresh(
    useCallback(() => readPage(db, release, offer), [db, release, offer]),
  );
  /** The sign in the sheet. */
  const [shown, setShown] = useState<string>();
  const { all, open, groups, records } = facts;
  const free = groups.find((group) => group.open);

  function explain() {
    explainLock({ what: 'signs', target: { pathname: '/signs' } });
  }

  /** What the round is about: the signs to practise again, the group of most of its signs, or all that the learner knows. */
  function about({ kind, missed, group }: SignCard): string {
    if (kind === 'again') return `${t('signs.page.again')}: ${t('signs.count', { count: missed })}`;
    if (kind === 'done' || group === undefined) return t('signs.page.keep');
    return textIn(group.category.name, language).text;
  }

  return (
    <>
      <PartPage
        name={t('home.parts.signs')}
        title={t('signs.page.title')}
        look={look}
        tool={
          all.length === 0 ? undefined : (
            <RoundTool
              label={t('signs.search.open')}
              onPress={() => {
                router.push('/signs/search');
              }}
              testID="signs-search"
            >
              <Icon icon={Search} colour={colours.text} size={20} />
            </RoundTool>
          )
        }
        standing={
          card === undefined ? (
            <Beginning text={t('signs.none')} ink={look.ink} />
          ) : card.known === 0 ? (
            <Beginning
              text={t('signs.page.subtitle', {
                signs: t('signs.count', { count: all.length }),
                groups: t('signs.page.groupCount', {
                  count: groups.length,
                  word: countWord(groups.length),
                }),
              })}
              ink={look.ink}
            />
          ) : (
            <Standing
              done={card.known}
              total={card.total}
              of={t('signs.page.ofSigns', { count: card.total })}
              spoken={t('signs.page.knownSpoken', { known: card.known, total: card.total })}
              ink={look.ink}
              small
              testID="signs-standing"
            />
          )
        }
        stage={
          card === undefined ? undefined : (
            <SignRow
              // Another round begins from its first sign.
              key={card.next.map(({ id }) => id).join()}
              signs={card.next}
              records={records}
              shown={shown}
              onOpen={setShown}
            />
          )
        }
        foot={
          card === undefined || !canPractise(open)
            ? undefined
            : {
                label: t('signs.page.start'),
                detail: about(card),
                onPress: () => {
                  router.push('/signs/practice');
                },
                testID: 'signs-start',
              }
        }
        testID="signs"
      >
        <SignGroups
          groups={groups}
          unlock={
            free === undefined ? null : (
              <View style={{ marginBottom: (spacing.s + spacing.xs) * fit }}>
                <UnlockRow
                  title={t('signs.unlockAll', { number: all.length })}
                  line={t('signs.freeGroup', { group: textIn(free.category.name, language).text })}
                  look={look}
                  onPress={explain}
                  testID="signs-unlock"
                />
              </View>
            )
          }
          onOpen={({ category }) => {
            router.push({ pathname: '/signs/group', params: { id: category.id } });
          }}
          onLocked={explain}
        />
        {conversations === 0 ? null : (
          <SheetRow
            art={<CoachDrawing size={56 * fit} colours={look} />}
            name={{ text: t('coach.conversations.title'), language }}
            line={t('coach.conversations.roadSignCount', { count: conversations })}
            end={<Icon icon={ChevronRight} directional colour={colours.text} size={20} />}
            spoken={`${t('coach.conversations.title')}, ${t('coach.conversations.roadSignCount', { count: conversations })}`}
            parted
            onPress={() => {
              router.push({ pathname: '/coach/conversations', params: { part: 'signs' } });
            }}
            testID="coach-conversations-link"
          />
        )}
      </PartPage>
      <SignSheet
        signs={card?.next ?? []}
        shown={shown}
        onShow={setShown}
        onClose={() => {
          setShown(undefined);
        }}
        facts={facts}
        provisions={release.provisions}
      />
    </>
  );
}
