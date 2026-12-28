// The traffic situations of the test package: the nine crossings of the
// approved design (D-213), each in an exercise of a place, with the light and
// the weather that the simulator can draw, so that `pnpm world` has all of
// them. In the app the learner chooses both (D-218). After them come six in a
// roundabout: two questions, and a drive for each kind of traffic. Then come
// five on the motorway, one for each thing that the teacher asks for there, and
// five on a country road, one for each kind of place along it. The rules of the
// road decide what is right, so they cite Trafikförordningen and
// Vägmärkesförordningen with their official wording, and not the fictional
// statute.
import type { ContentFileInput } from '@teoriproffs/content-schema';

type Input = Extract<ContentFileInput, { kind: 'situation' }>;
type Situation = Extract<Input, { task: 'order' }>;
type Drive = Extract<Input, { task: 'drive' }>;
type RoadDrive = Extract<Input, { task: 'road' }>;
/** The fields that content.ts gives every situation. */
type Given =
  'kind' | 'id' | 'package' | 'version' | 'state' | 'knowledgePoint' | 'origin' | 'verifications';
type Scene = (Omit<Situation, Given> | Omit<Drive, Given> | Omit<RoadDrive, Given>) & {
  /** 1 when it is left out. A scene that has changed since a release needs the next one (SWR-CMS-033). */
  version?: number;
};
type RoadUser = Situation['roadUsers'][number];
type Road = RoadUser['from'];
type Sign = 'B1' | 'B2' | 'B4';

export const trafficStatute = { name: 'Trafikförordningen', number: '1998:1276' };
const signStatute = { name: 'Vägmärkesförordningen', number: '2007:90' };

const rightHand = '3 kap. 18 §';
const stop = '3 kap. 19 §';
const flow = '3 kap. 16 §';
const roundabout = '3 kap. 22 §';
const signals = '3 kap. 65 §';
const giveWay = '3 kap. 21 §';
const leftTurn = '3 kap. 24 §';
const distance = '3 kap. 2 §';
const onAndOff = '3 kap. 23 §';
const backRight = '3 kap. 37 §';
const changeLanes = '3 kap. 43 §';
const motorway = '9 kap. 1 §';
const rails = '2 kap. 7 §';
const farEnough = '3 kap. 14 §';
const slowEnough = '3 kap. 15 §';
const free = '3 kap. 36 §';
const wholeLine = '3 kap. 11 §';

/** The wording of the provisions of Trafikförordningen that the situations cite, by their section. */
export const trafficWordings: ReadonlyMap<string, string> = new Map([
  [
    wholeLine,
    `Ett fordon får inte med något hjul föras på ett spärrområde eller över en heldragen linje.

Om särskild försiktighet iakttas får dock undantag göras från detta om

1. det behövs för att fordonet skall kunna passera ett hinder på vägen,

2. utrymmet i en vägkorsning annars inte är tillräckligt för fordonet,

3. en heldragen linje behöver korsas för färd till eller från en fastighet eller motsvarande, eller

4. det i fordonets färdriktning löper en streckad linje omedelbart till höger om den heldragna linjen.

Trots vad som anges i första stycket får ett fordon föras över en heldragen kantlinje om det behövs för att fordonet skall kunna framföras på vägrenen enligt vad som anges i 12 § första stycket.`,
  ],
  [
    flow,
    'En förare får inte utan giltigt skäl köra med överdrivet låg hastighet, plötsligt bromsa eller på något annat sätt hindra andra förares körning.',
  ],
  [
    rightHand,
    'När två fordons kurser skär varandra har förare väjningsplikt mot det fordon som närmar sig från höger utom i de fall som avses i 21-23 §§.',
  ],
  [
    stop,
    `En förare som har stopplikt eller skall stanna på grund av trafiksignal skall stanna vid stopplinje. Om stopplinje saknas skall föraren stanna omedelbart före signalen eller innan föraren kör in på den korsande vägen, leden eller spårområdet.

Bestämmelserna i 5 § andra stycket gäller även förare som har stopplikt.`,
  ],
  [
    giveWay,
    `En förare som från en väg kör in på en annan väg som är huvudled, motorväg eller motortrafikled och där accelerationsfält saknas, har väjningsplikt mot fordon på den väg föraren kör in på. Väjningsplikten gäller dock inte där föraren kommer in på huvudleden, motorvägen eller motortrafikleden utan att byta körfält.

En förare har också väjningsplikt mot varje fordon vars kurs skär den egna kursen när föraren kommer in på en väg

1. från en parkeringsplats, en fastighet, en bensinstation eller från något annat liknande område i anslutning till vägen,

2. från en stig, en ägoväg eller någon annan liknande utfartsväg,

3. från en cykelbana, en gågata, ett gångfartsområde, en cykelgata eller från terräng, eller

4. efter att ha korsat en gång- eller cykelbana.

En förare har dessutom väjningsplikt mot fordon på en körbana när föraren kommer in på den från en vägren eller från en sådan cykelbana som är en del av vägen.

Väjningsplikten enligt första och andra styckena gäller inte cyklande och förare av moped klass II som ska korsa en körbana eller cykelbana på en cykelöverfart.`,
  ],
  [
    roundabout,
    'En förare som kör in i en cirkulationsplats har väjningsplikt mot varje fordon som befinner sig i cirkulationen.',
  ],
  [
    leftTurn,
    'En förare som skall svänga i en vägkorsning eller skall lämna eller korsa den körbana han eller hon färdas på skall förvissa sig om att det kan ske utan hinder för mötande trafik eller för trafikanterna på den körbana som föraren avser att köra in på.',
  ],
  [
    signals,
    `När en förare avser att starta från en vägkant eller att vända, svänga, byta körfält eller ändra fordonets placering i sidled på något annat inte oväsentligt sätt skall föraren ge tecken med körriktningsvisaren för att visa sin avsikt. Om fordonet inte har körriktningsvisare, skall föraren i stället visa sin avsikt genom att sträcka ut armen.

En förare som avser att stanna eller hastigt minska farten skall ge tecken med stopplyktan för att visa sin avsikt. Om fordonet inte har någon stopplykta skall föraren i stället visa sin avsikt genom att höja armen.

Tecken skall ges i god tid innan den avsedda manövern genomförs och vara väl synligt och otvetydigt. Teckengivningen skall upphöra så snart manövern är avslutad.`,
  ],
  [
    distance,
    'Avståndet till ett framförvarande fordon skall anpassas så att det inte finns risk för påkörning om det saktar in eller stannar. Avståndet skall också anpassas så att andra trafikanters omkörning underlättas.',
  ],
  [
    onAndOff,
    `En förare som färdas i ett accelerationsfält skall anpassa hastigheten till trafiken i det körfält som han eller hon avser att köra in i. Föraren skall lämna accelerationsfältet så snart det kan ske utan fara eller onödigt hinder.

En förare som avser att lämna vägen skall i god tid inta det körfält som är bäst lämpat för detta. Om det finns ett retardationsfält skall föraren snarast möjligt köra in i det.`,
  ],
  [
    backRight,
    `När en omkörning på väg sker till vänster skall den som kör om hålla till höger så snart det kan ske utan fara eller olägenhet. Detta gäller dock inte på sådan väg som avses i 7 § fjärde stycket.

Om körbanan har minst två körfält för färd i samma riktning, behöver den omkörande inte köra tillbaka till det högra körfältet, om han eller hon strax efter omkörningen avser att köra om ytterligare fordon eller svänga till vänster och om det inte uppstår någon påtaglig olägenhet för upphinnande trafik.`,
  ],
  [
    changeLanes,
    `En förare får starta från vägkanten, byta körfält eller på annat sätt ändra fordonets placering i sidled endast om det kan ske utan fara eller onödigt hinder för andra vägtrafikanter. Detsamma gäller när en förare stannar eller hastigt minskar farten.

En förare som uppmärksammar att någon annan förare avser att köra in i det körfält han eller hon färdas i skall anpassa hastigheten så att inkörningen underlättas.`,
  ],
  [
    motorway,
    `På en motorväg gäller följande.

1. Endast trafik med motorfordon eller motorfordon med tillkopplat fordon som är konstruerade för och får framföras med en hastighet av minst 40 kilometer i timmen får förekomma. Mopeder klass I får dock inte framföras på en motorväg.

2. Fordon får föras in på en motorväg endast vid vägens början eller på en påfartsväg och föras av motorvägen endast på en avfartsväg eller vid dess slut.

3. Fordon får inte föras på skiljeremsan eller på en tvärgående förbindelseväg mellan körbanorna.

4. Fordon får inte vändas eller backas.

5. Fordon får inte stannas eller parkeras annat än på platser som utmärkts med ett vägmärke som parkerings- eller rastplats. Bussar i linjetrafik får dock stannas vid särskilt anordnade hållplatser.

6. Fordon får inte föras med högre hastighet än 110 kilometer i timmen.

Transportstyrelsen får meddela föreskrifter om att fordon eller fordonståg även i andra fall än som anges i första stycket 1 får föras på motorväg. Föreskrifterna ska vara förenade med sådana villkor att trafiksäkerheten inte äventyras.

Trafikverket får meddela föreskrifter om att den högsta tillåtna hastigheten på en motorväg ska vara 120 kilometer i timmen.`,
  ],
  [
    rails,
    `En trafikant som har för avsikt att korsa en järnväg eller spårväg skall vara särskilt försiktig och vara uppmärksam på om något tåg eller någon spårvagn närmar sig. Förare av fordon skall anpassa hastigheten så att fordonet kan stannas före korsningen. Korsningen skall passeras utan onödigt dröjsmål.

En trafikant får inte färdas in i en korsning med järnväg eller spårväg

1. om ett tåg eller en spårvagn närmar sig,

2. när en ljussignal visar rött sken, en ljudsignal ljuder eller en bom fälls, är fälld eller reses, eller

3. om det finns risk för att trafikanten måste stanna i korsningen.

En trafikant som inte får färdas in i en korsning med järnväg eller spårväg skall stanna på betryggande avstånd från korsningen och före signaler eller bommar.`,
  ],
  [
    farEnough,
    'Ett fordons hastighet skall anpassas till vad trafiksäkerheten kräver. Hänsyn skall tas till väg-, terräng-, väderleks- och siktförhållandena, fordonets skick och belastning samt trafikförhållandena i övrigt. Hastigheten får aldrig vara högre än att föraren behåller kontrollen över fordonet och kan stanna det på den del av den framförvarande vägen eller terrängen som han eller hon kan överblicka och framför varje hinder som går att förutse.',
  ],
  [
    slowEnough,
    `Utöver andra fall som anges särskilt skall förare hålla en med hänsyn till omständigheterna tillräckligt låg hastighet

1. inom tättbebyggt område,

2. när sikten är nedsatt på grund av ljus- eller väderleksförhållandena,

3. vid övergångsställen eller andra platser där gående korsar vägen,

4. där korsande fordonstrafik kan förekomma,

5. i skarpa kurvor,

6. vid backkrön och andra ställen där sikten är skymd,

7. vid risk för bländning,

8. vid möte med andra fordon på smala vägar,

9. vid halt väglag,

10. när fordonet närmar sig en spårvagn, en buss eller en skolskjuts som stannats för passagerarnas på- eller avstigning,

11. när fordonet närmar sig barn som uppehåller sig på eller bredvid vägen,

12. när fordonet närmar sig kreatur på vägen,

13. där vägarbete pågår,

14. förbi en olycksplats, samt

15. vid smutsigt väglag där det finns risk för att någon annan trafikant utsätts för smutsstänk.`,
  ],
  [
    free,
    `Omkörning får ske endast om det körfält som skall användas vid omkörningen på en tillräckligt lång sträcka är fritt från mötande trafik eller annat hinder mot omkörning.

En förare får inte köra om, om det inte finns möjlighet att efter omkörningen föra fordonet tillbaka till högra delen av körbanan utan fara för övriga trafikanter. Detta gäller dock inte när omkörningen skall ske i ett körfält där mötande trafik inte får förekomma.`,
  ],
]);

const you = (to: Road): RoadUser => ({ id: 'you', kind: 'car', from: 'south', to });
const other = (kind: 'taxi' | 'bus' | 'truck' | 'bike', from: Road, to: Road): RoadUser => ({
  id: kind,
  kind,
  from,
  to,
});
/** The signs of a crossing in which the road of the learner and the road across it have one each. */
const signs = (own: Sign, across: Sign): Record<Road, Sign> => ({
  south: own,
  east: across,
  north: own,
  west: across,
});
/** The provision on the signs with a speed. Of its many signs only that one stands here. */
export const speedSign = {
  ...signStatute,
  section: '2 kap. 8 §',
  wording: `Förbudsmärken är följande.

[…]

C31 Hastighetsbegränsning
Märket anger förbud mot att föra fordon med högre hastighet än den som anges på märket.`,
};

const cites = (...sections: string[]): Scene['sources'] =>
  sections.map((section) => ({ ...trafficStatute, section }));

/** The ID of an exercise of a place in the test package, by their numbers. */
export const exerciseId = (place: number, exercise: number): string =>
  `test-exercise-${String(place)}-${String(exercise)}`;

/** A situation in a roundabout. Its sentence only says which one it is, because the app says the rest. */
const inRoundabout = (number: number) => ({
  exercise: exerciseId(3, 1),
  number,
  summary: {
    sv: `Testrondell ${String(number)}.`,
    en: `Test roundabout ${String(number)}.`,
    ar: `دوار الاختبار ${String(number)}.`,
    so: `Wareegga tijaabada ${String(number)}.`,
  },
  place: { kind: 'roundabout' as const, turned: number % 4 },
});
/** A drive through a roundabout, with the provisions that the teacher names. */
const drive = (number: number, to: Road, traffic: Drive['traffic']): Omit<Drive, Given> => ({
  task: 'drive',
  ...inRoundabout(number),
  to,
  traffic,
  sources: cites(flow, roundabout, signals),
});

/**
 * The nine crossings. Exercise 1 of place 1 has the right-hand rule, exercise 2
 * the give-way sign, exercise 3 the stop sign and exercise 4 the main road, and
 * exercise 1 of place 2 has a turn to the left.
 */
export const crossingScenes: readonly Scene[] = [
  {
    task: 'order',
    exercise: exerciseId(1, 1),
    number: 1,
    summary: {
      sv: 'Tre möts i en korsning utan skyltar.',
      en: 'Three meet at a junction without signs.',
      ar: 'ثلاثة يلتقون عند تقاطع بلا لافتات مرورية.',
      so: 'Saddex baa ku kulma isgoys aan lahayn calaamado waddo.',
    },
    place: { signs: {}, turned: 0 },
    roadUsers: [you('north'), other('taxi', 'east', 'west'), other('truck', 'west', 'east')],
    order: ['taxi', 'you', 'truck'],
    sources: cites(rightHand),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 1),
    number: 2,
    summary: {
      sv: 'En cyklist kommer från höger.',
      en: 'A cyclist is coming from the right.',
      ar: 'راكب دراجة قادم من اليمين.',
      so: 'Baaskiil-wade baa midigta ka imanaya.',
    },
    place: { signs: {}, turned: 1 },
    roadUsers: [you('north'), other('bike', 'east', 'west'), other('bus', 'west', 'east')],
    order: ['bike', 'you', 'bus'],
    sources: cites(rightHand),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 2),
    number: 1,
    summary: {
      sv: 'Din väg korsar en större väg.',
      en: 'Your road crosses a larger road.',
      ar: 'طريقك يقطع طريقًا أكبر.',
      so: 'Waddadaadu waxay gudubtaa waddo ka weyn.',
    },
    place: { signs: signs('B1', 'B4'), turned: 2 },
    weather: 'rain',
    roadUsers: [you('north'), other('bus', 'east', 'west'), other('truck', 'west', 'east')],
    order: ['bus', 'truck', 'you'],
    sources: cites(giveWay),
  },
  {
    task: 'order',
    exercise: exerciseId(2, 1),
    number: 1,
    summary: {
      sv: 'En mötande, och någon från vänster.',
      en: 'One oncoming, and one from the left.',
      ar: 'مركبة من المقابل وأخرى من اليسار.',
      so: 'Mid kaa soo horjeeda iyo mid bidixda ka imanaya.',
    },
    place: { signs: {}, turned: 3 },
    light: 'dusk',
    roadUsers: [you('west'), other('taxi', 'west', 'south'), other('bus', 'north', 'south')],
    order: ['taxi', 'bus', 'you'],
    sources: cites(rightHand, leftTurn),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 1),
    number: 3,
    summary: {
      sv: 'En cyklist från vänster, och en mötande.',
      en: 'A cyclist from the left, and one oncoming.',
      ar: 'راكب دراجة من اليسار ومركبة من المقابل.',
      so: 'Baaskiil-wade bidixda ka yimid iyo gaari kaa soo horjeeda.',
    },
    place: { signs: {}, turned: 1 },
    roadUsers: [you('north'), other('bike', 'west', 'east'), other('taxi', 'north', 'south')],
    order: ['you', 'bike', 'taxi'],
    sources: cites(rightHand),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 4),
    number: 1,
    summary: {
      sv: 'Tre möts vid en större väg.',
      en: 'Three meet at a larger road.',
      ar: 'ثلاثة يلتقون عند طريق أكبر.',
      so: 'Saddex baa ku kulma waddo weyn.',
    },
    place: { signs: signs('B4', 'B2'), turned: 0 },
    weather: 'snow',
    roadUsers: [you('west'), other('truck', 'north', 'south'), other('taxi', 'east', 'west')],
    order: ['truck', 'you', 'taxi'],
    sources: cites(stop, leftTurn),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 2),
    number: 2,
    summary: {
      sv: 'Du ska ut på en större väg.',
      en: 'You are going out onto a larger road.',
      ar: 'أنت خارج إلى طريق أكبر.',
      so: 'Waxaad u baxaysaa waddo ka weyn.',
    },
    place: { signs: signs('B1', 'B4'), turned: 3 },
    weather: 'fog',
    roadUsers: [you('west'), other('taxi', 'west', 'east'), other('truck', 'east', 'west')],
    order: ['taxi', 'truck', 'you'],
    sources: cites(giveWay),
  },
  {
    task: 'order',
    exercise: exerciseId(1, 3),
    number: 1,
    summary: {
      sv: 'En väg med en skylt som säger stopp.',
      en: 'A road with a sign that says stop.',
      ar: 'طريق عليه لافتة تقول قف.',
      so: 'Waddo leh calaamad oranaysa joogso.',
    },
    place: { signs: signs('B2', 'B4'), turned: 1 },
    light: 'night',
    roadUsers: [you('north'), other('bus', 'west', 'east'), other('taxi', 'east', 'west')],
    order: ['bus', 'taxi', 'you'],
    sources: cites(stop),
  },
  {
    task: 'order',
    exercise: exerciseId(2, 1),
    number: 2,
    summary: {
      sv: 'En mötande, och en cyklist från vänster.',
      en: 'One oncoming, and a cyclist from the left.',
      ar: 'مركبة من المقابل، وراكب دراجة من اليسار.',
      so: 'Mid kaa soo horjeeda iyo baaskiil-wade bidixda ka imanaya.',
    },
    place: { signs: {}, turned: 2 },
    roadUsers: [you('west'), other('bike', 'west', 'south'), other('truck', 'north', 'south')],
    order: ['bike', 'truck', 'you'],
    sources: cites(rightHand, leftTurn),
  },
];

/** The six scenes in a roundabout, in exercise 1 of place 3: two questions, and a drive for each kind of traffic. */
export const roundaboutScenes: readonly Scene[] = [
  drive(1, 'north', 'none'),
  {
    task: 'order',
    ...inRoundabout(2),
    roadUsers: [you('north'), { ...other('taxi', 'west', 'east'), inRing: true }],
    order: ['taxi', 'you'],
    sources: cites(roundabout),
  },
  {
    task: 'order',
    ...inRoundabout(3),
    roadUsers: [{ ...you('west'), inRing: true }, other('truck', 'east', 'south')],
    order: ['you', 'truck'],
    sources: cites(roundabout),
  },
  drive(4, 'west', 'leaving'),
  drive(5, 'north', 'row'),
  drive(6, 'east', 'busy'),
];

/** A drive along a road, in exercise 1 of a place. Its sentence only says which one it is. */
const along = (
  place: number,
  { kind, names }: { kind: RoadDrive['place']['kind']; names: Record<Language, string> },
  events: readonly RoadDrive['event'][],
  sourcesOf: (event: RoadDrive['event']) => Scene['sources'],
): readonly Scene[] =>
  events.map((event, index) => {
    const number = String(index + 1);
    const says = (language: Language): string => `${names[language]} ${number}.`;
    return {
      task: 'road',
      exercise: exerciseId(place, 1),
      number: index + 1,
      summary: { sv: says('sv'), en: says('en'), ar: says('ar'), so: says('so') },
      place: { kind },
      event,
      sources: sourcesOf(event),
    };
  });
type Language = 'sv' | 'en' | 'ar' | 'so';
const speeds: Scene['sources'][number] = {
  name: speedSign.name,
  number: speedSign.number,
  section: speedSign.section,
};

/** The five drives on the motorway, in exercise 1 of place 5: one for each thing that the teacher asks for. */
export const motorwayScenes = along(
  5,
  {
    kind: 'motorway',
    names: {
      sv: 'Testmotorväg',
      en: 'Test motorway',
      ar: 'طريق الاختبار السريع',
      so: 'Waddada weyn ee tijaabada',
    },
  },
  ['on', 'off', 'pass', 'fastBehind', 'letIn'],
  () => [...cites(distance, flow, onAndOff, backRight, changeLanes, signals, motorway), speeds],
);

/** What the drives on a country road have to do with besides the rest, each in its own place along it. */
const places: Partial<Record<RoadDrive['event'], Scene['sources']>> = {
  bend: cites(slowEnough),
  barriers: cites(rails),
  deer: cites(farEnough),
  village: [speeds],
};

/** The five drives on a country road, in exercise 1 of place 6, in the order in which their places come along it. */
export const countryScenes = along(
  6,
  {
    kind: 'countryRoad',
    names: {
      sv: 'Testlandsväg',
      en: 'Test country road',
      ar: 'طريق الاختبار الريفي',
      so: 'Waddada miyiga ee tijaabada',
    },
  },
  ['bend', 'tractor', 'barriers', 'deer', 'village'],
  (event) => [
    ...cites(distance, wholeLine, flow, free, backRight, changeLanes, signals),
    ...(places[event] ?? []),
  ],
).map((scene) => ({ ...scene, version: 2 }));
