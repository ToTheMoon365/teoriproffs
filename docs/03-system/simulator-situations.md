# The situations of the simulator, by place and exercise

The simulator is organised by place, and inside a place by exercise (D-218). A place is a kind of place in traffic, such as crossings. An exercise is one thing to practise there, such as a left turn. A situation is one scene of an exercise. The PO asked on 2026-12-26 for every kind of crossing and roundabout, with as many situations as possible, seen with the eyes of a senior traffic teacher.

This list has 19 exercises for crossings, 17 for roundabouts, 11 for the motorway and 15 for the country road, with 267 situations. The first 99 are written as content in `content/se-b-drafts`, with the same numbers as here: the 49 orders in the crossings of step 1, the 10 situations of the roundabouts with one lane and 5 drives with those who walk there, 13 drives on the motorway and 22 on the country road. The [rules of the simulator](simulator-rules.md) are the same traffic seen by rule. The lists of the other places, driving in town, and to park and turn round, wait in WP-173 (#358) until their turn. Overtaking is no place of its own, because it is a part of the country road and of the motorway (D-230).

## How it works

- **The exercises come in the order in which one learns them.** The basics come first, then the advanced, and the dangerous situations last, and so do the situations inside an exercise (D-230). The app shows them in the order of this list.
- **An exercise begins with its film** (D-222, D-233): an introduction of three to five steps in the same scene. Every exercise has one, in the crossings, in the roundabouts, on the motorway and on the country road (WP-191, #380, WP-192, #381, and WP-197, #388).
- **A real place comes last**, because everything before it meets there.
- **No exercise is about the light or the weather.** The learner chooses them, and the choice stays until the learner changes it. The same crossing in snow is the same situation. Only "Hinner du stanna?" has them as facts, because the way to a stop depends on them.
- **Each situation has something to learn.** The engine can put together more than 1,200 scenes of an ordinary crossing where the learner meets somebody. This list takes those that a teacher would choose, and the others give a missed situation new clothes when it comes back (SYS-187).
- **The wording of the law decides what is right.** The situations cite it, and the content build plays every order through the rules before a release (SWR-CMS-069).
- **The numbers stay.** A new situation gets the next number of its exercise.

The text of a rule follows the brochures of Transportstyrelsen, which the PO likes: one clear picture and one short sentence for each rule. Their pictures and their wording are never copied.

| Question | In the app |
|---|---|
| Order | "Vem kör först?" The learner gives the order in which everyone may drive |
| Drive | "Vad gör du?" The learner drives, with a teacher in the seat beside |
| Stop | "Hinner du stanna?" The learner says whether the car stops in time (WP-170, #355) |

## The steps

| Step | What the app learns | Work package |
|---|---|---|
| 1 | The page by place and exercise, and the crossings that the engine can already decide | WP-127 (#280) |
| 2 | A crossing with three roads, and a main road that turns or ends | WP-200 (#393), WP-201 (#394) |
| 3 | The learner drives: in roundabouts with one lane, which the app has (WP-103), then with two lanes (WP-184), with those who walk and cycle and in a real one (WP-185), and then in the crossings of step 1 (WP-186) | WP-103 (#254), WP-184 (#371), WP-185 (#372), WP-186 (#373) |
| 4 | Traffic signals, in crossings and in roundabouts | WP-202 (#395), WP-214 (#407) |
| 5 | Exits, and those who walk and cycle in the turns | WP-203 (#396), WP-204 (#397) |
| 6 | Several lanes, a queue, an all-way stop and the other shapes of crossings and roundabouts | WP-205 to WP-213 (#398 to #406) |
| 7 | Trams, emergency vehicles and officers | WP-234 to WP-236 (#427 to #429) |
| 8 | More real places | WP-240 (#433) |

The PO asked on 2026-12-27 for the fast roads too, before the steps 4 to 8: the motorway (WP-189, #377) and the country road (WP-190, #378). The app has both.

Everything else of this list has a work package of its own in the backlog, from WP-199 (#392) to WP-242 (#435), with the label `simulator` as the PO asked. Each card has its situations, their provisions and what the engine and the world have to learn. WP-199 comes first, because the engine has nearly all that its five situations on the country road need.

A drive of an exercise comes with step 3 or later, also when its orders come in step 1.

## Crossings: "Korsningar"

Every crossing asks the same things: what kind it is, where one is going, who drives first, and whether there is room behind it.

| Exercise | In the app | Situations | Rules | What the engine and the world have to learn | Step |
|---|---|---|---|---|---|
| No signs | Utan skyltar | 13 | 3 kap. 18 § | Nothing for 1 to 9. A queue for 10, an answer that says that nobody begins for 11, a hedge for 12 and new vehicles for 13 | 1 |
| Give way | Väjningsplikt | 12 | 3 kap. 21 § and 5 § | Nothing for 1 to 8 | 1 |
| Stop | Stopplikt | 9 | 3 kap. 19 § and 5 § | Nothing for 1 to 5. For the drives, a teacher who sees whether the wheels stand still | 1 |
| Main road | Huvudled | 11 | 3 kap. 21 § and 18 § | Nothing for 1 to 6. The plate that shows how the main road turns (T15) for 7 to 9, and the sign that ends it (B5) for 10 | 1 |
| Left turn | Vänstersväng | 14 | 3 kap. 18 §, 24 §, 25 § and 26 § | Nothing for 1 to 8. A one-way street for 12 | 1 |
| Right turn | Högersväng | 10 | 3 kap. 18 §, 24 §, 26 § and 61 § | Nothing for 1 to 5. Cycle tracks for 7 and 8 | 1 |
| Those who walk and cycle | Gående och cyklister | 8 | 3 kap. 61 §, 24 § and 26 § | Nothing: the engine has people who walk, the stripes and the cycle passage | 1 |
| T-crossing | T-korsning | 8 | 3 kap. 18 § and 21 § | A crossing with three roads, and an exit for 8 | 2 |
| Skewed crossing | Sned korsning | 3 | 3 kap. 18 § | Roads that meet at any angle, and five of them | 6 |
| Traffic signals | Trafiksignaler | 12 | 2 kap. 2 §, 3 kap. 19 § and 60 §, and VMF 3 kap. 5 § and 6 § | Signals with their phases, and people on foot | 4 |
| Several lanes | Flera körfält | 6 | 3 kap. 9 §, 10 § and 25 § | Roads with two lanes in each direction, arrows on the road and a lane for buses | 6 |
| Queue in the crossing | Kö i korsningen | 3 | 3 kap. 20 § and 62 § | A queue behind the crossing | 6 |
| All-way stop | Flervägsstopp | 4 | 3 kap. 19 § and 5 §, and VMF 2 kap. 6 § | The plates T13 and T14, and an engine that knows who stopped first | 6 |
| Exit | Utfart | 5 | 3 kap. 21 § second paragraph | An exit over a pavement, a petrol station and a gravel road | 5 |
| Divided road | Delad väg | 2 | 3 kap. 21 § and 20 § | A road with a strip in the middle | 6 |
| Tram | Spårvagn | 6 | 2 kap. 5 § and 7 §, and VMF 3 kap. 9 § | Rails and a tram | 7 |
| Emergency vehicle | Utryckning | 4 | 2 kap. 5 § | An ambulance with its lights and its sound | 7 |
| Officer and guard | Polis och vakt | 3 | 2 kap. 2 § and 3 § | An officer who gives signs | 7 |
| A real crossing | En riktig korsning | 1 | All of the above | A crossing from the open road data, which the PO chooses | 8 |
| All | | 134 | | | |

### No signs: "Utan skyltar"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes from the right | It drives first, and you wait | Order |
| 2 | One comes from the left | You drive first. To stop without a reason hinders those behind you (3 kap. 16 §) | Order |
| 3 | One comes from each side | The one from the right, you, and then the one from the left | Order |
| 4 | A cyclist comes from the right, and a bus from the left | The cyclist, because a bicycle is a vehicle too, then you, and then the bus. Size gives no right | Order |
| 5 | One comes from the right and turns left | It drives first, although it turns | Order |
| 6 | One comes from the right and turns right, into the road that you take, and one comes from the left | The one from the right, you, and then the one from the left | Order |
| 7 | You turn right, and one comes from each side | Your way and that of the one from the right never meet, so both may drive at once. The one from the left comes last | Order |
| 8 | A cyclist comes from the left, and one comes towards you | You have nobody on your right and drive first, then the cyclist, and then the one towards you | Order |
| 9 | One comes towards you and one from the right, all straight on | The one towards you has nobody on its right and drives first, then the one from the right, and you last | Order |
| 10 | Two come in a row from the right | Both drive before you | Order |
| 11 | One comes on every road | No rule says who begins. You look at each other, and one lets another go | Order |
| 12 | A hedge hides the road to the right | You drive so slowly that you can stop, and creep forward until you see | Drive |
| 13 | A tractor, a moped or a rider comes from the right | The same rule as for a car | Order |

### Give way: "Väjningsplikt"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes from the left on the main road | It drives first. Without the sign it would have waited for you | Order |
| 2 | One comes from each side | Both drive before you | Order |
| 3 | You turn right, and one comes from the left | It drives first | Order |
| 4 | You turn right, and one comes from each side | The one from the left drives before you. Your way and that of the one from the right never meet, so you do not have to wait for it | Order |
| 5 | You turn left, and one comes from each side | Both drive before you | Order |
| 6 | You turn left, one towards you has the sign too, and one comes on the main road | The one on the main road, the one towards you, and then you | Order |
| 7 | You drive straight on, one towards you has the sign too and turns left, and one comes on the main road | The one on the main road, you, and then the one towards you | Order |
| 8 | A cyclist comes from the left on the main road, and one from the right | Both drive before you | Order |
| 9 | Nobody comes | You slow down, look both ways and drive on without a halt | Drive |
| 10 | Cars come in a row with gaps | You drive when nobody has to brake for you. The speed decides, and not only the distance | Drive |
| 11 | One from the left shows that it will turn into your road | You wait until it has begun to turn, because a turn signal promises nothing | Drive |
| 12 | Parked cars hide the main road | You stop at the line, and creep forward until you see | Drive |

### Stop: "Stopplikt"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes from the left | It drives first | Order |
| 2 | One comes from each side | Both drive before you | Order |
| 3 | You turn right, and a cyclist comes from the left | The cyclist drives first | Order |
| 4 | You turn left, and one comes from each side | Both drive before you | Order |
| 5 | You turn left, one towards you has the sign too, and one comes on the main road | The one on the main road, the one towards you, and then you | Order |
| 6 | Nobody comes | The wheels stand still at the line, and then you drive | Drive |
| 7 | The car in front of you has stopped and drives on | You stop at the line too | Drive |
| 8 | The road has no line | You stop before you drive into the road that you cross | Drive |
| 9 | You see nothing from the line | You stop at the line, and once more where you see | Drive |

### Main road: "Huvudled"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes from the right and has the give-way sign | You drive first. Without signs it would have been the other way round | Order |
| 2 | One comes from each side, and both have the stop sign | You drive first | Order |
| 3 | A cyclist comes from the right and has the give-way sign | You drive first, because the sign holds for who cycles too | Order |
| 4 | You turn right, and one from the left has the sign | You drive first | Order |
| 5 | You turn left, one comes towards you on the main road, and one from the right has the stop sign | The one towards you, you, and then the one who has the sign | Order |
| 6 | One comes towards you on the main road and turns left, and one from the right has the sign | You, the one who turns, and then the one who has the sign | Order |
| 7 | The main road turns, and you follow it | Those on the two other roads wait for you | Order |
| 8 | The main road turns, and you leave it straight on. One comes from the right on it | It drives first, because you are both on the main road | Order |
| 9 | The main road turns, and your road does not belong to it | You wait for everyone on it | Order |
| 10 | The main road has ended, and one comes from the right in the next crossing | It drives first, because the right-hand rule is back | Order |
| 11 | One who should wait drives out in front of you | You see it in time and can brake. The sign does not brake for others | Drive |

### Left turn: "Vänstersväng"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes towards you, straight on | It drives first | Order |
| 2 | One comes towards you and turns right, into the same road as you | It drives first | Order |
| 3 | One comes from the left, from the road that you turn into | You drive first | Order |
| 4 | A cyclist comes towards you | The cyclist drives first, and is easy to miss | Order |
| 5 | One comes towards you and one from the right | The one towards you, the one from the right, and then you | Order |
| 6 | One comes towards you, and one from the left turns right | The one from the left, the one towards you, and then you | Order |
| 7 | One comes towards you, and a cyclist from the left turns right | The cyclist, the one towards you, and then you | Order |
| 8 | You are on a main road. One comes towards you and turns left too, and one from the right has the give-way sign | You and the one towards you pass in front of each other, so both may turn at once. The one with the sign comes last | Order |
| 9 | Cars come towards you in a row with a gap | You turn when nobody has to brake for you | Drive |
| 10 | A lorry towards you turns left too, and hides who comes behind it | You wait until you see | Drive |
| 11 | Somebody walks over the road that you turn into | You yield to who is on the crossing or about to walk out (3 kap. 61 §) | Drive |
| 12 | Your road is one-way | You place the car furthest to the left before the turn | Drive |
| 13 | The car behind you has begun to pass you on the left | You look in the mirror and over your shoulder before you turn, and let it pass | Drive |
| 14 | The whole turn, from the mirror to the new road | The turn signal in time, a place near the middle, and out on the right side of the new road | Drive |

### Right turn: "Högersväng"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes towards you and turns left, into the same road as you | You drive first | Order |
| 2 | One comes from the left, into the same road as you | You drive first | Order |
| 3 | One comes towards you, and one from the right turns left | Your way meets nobody's. The one towards you drives before the one from the right | Order |
| 4 | One comes towards you and turns left, and one comes from the right straight on | You, the one towards you, and then the one from the right | Order |
| 5 | A cyclist comes from the left, and one towards you turns left | You, the cyclist, and then the one towards you | Order |
| 6 | Somebody walks over the road that you turn into | You turn slowly and yield | Drive |
| 7 | Somebody cycles beside you, straight on, over a cycle passage | You look over your right shoulder and let the cyclist pass | Drive |
| 8 | The same place has the sign of a cycle crossing | You yield to the cyclist (3 kap. 61 a §) | Drive |
| 9 | A lorry in front of you swings out to the left before it turns right | You stay behind it, and not on its right side | Drive |
| 10 | The corner is tight | You turn slowly and close to the right, and do not come over on the wrong side | Drive |

### Those who walk and cycle: "Gående och cyklister"

Whoever drives over a pedestrian crossing without signals yields to who is on it or about to walk out. Whoever has turned lets those who cycle on a cycle passage pass (3 kap. 61 §).

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You turn right, and somebody walks over that road | They walk first, and you wait after the turn | Order |
| 2 | You drive straight on, and somebody walks over on the other side of the crossing | They walk first. You do not drive into the crossing before there is room behind it (3 kap. 62 §) | Order |
| 3 | You turn right, and somebody cycles over that road on a cycle passage | They cycle first, because you turn | Order |
| 4 | You turn left. A lorry comes towards you, and somebody walks over that road | The lorry and the one who walks are not in the way of each other, and you come last | Order |
| 5 | You turn right. A cyclist from the left takes the same road, and somebody walks over it | They walk first, then you, and then the cyclist | Order |
| 6 | You drive straight on. A taxi from the right turns into the road behind you, where somebody walks over | They walk first, then the taxi, and then you | Order |
| 7 | You have the give-way sign. A taxi on the main road turns into the road ahead of you, where somebody walks over | They walk first, then the taxi, and then you | Order |
| 8 | You turn right. Somebody cycles over that road from the other side, and somebody walks over it from yours | Both go before you | Order |

### T-crossing: "T-korsning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Your road goes straight on. One comes from the right on the road that ends, without signs | It drives first, although your road goes straight on | Order |
| 2 | The same place, and the road that ends has the give-way sign | You drive first | Order |
| 3 | Your road goes straight on. One comes from the left on the road that ends, without signs | You drive first | Order |
| 4 | You come on the road that ends and turn left. One comes from each side, without signs | The one from the right, you, and then the one from the left | Order |
| 5 | You come on the road that ends and turn right. One comes from the left, without signs | You drive first | Order |
| 6 | You come on the road that ends, with the give-way sign | You wait for both directions | Order |
| 7 | You turn left into the road that ends, and one comes towards you | It drives first | Order |
| 8 | One comes from the right out of an exit over the pavement, or from a farm track | You drive first, because an exit has to wait for the road | Order |

### Skewed crossing: "Sned korsning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Two roads join yours at a sharp angle, without signs | The one from your right drives first, however sharp the angle is | Order |
| 2 | Five roads meet without signs | You wait for everyone who comes from your right | Order |
| 3 | Two crossings lie close to each other | Each has its own rule, so you read the signs of both | Drive |

### Traffic signals: "Trafiksignaler"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You have green, and one from the side has red | You drive | Order |
| 2 | You have green and turn left, and one towards you has green too | It drives first | Order |
| 3 | You have a green arrow to the left, and one towards you has red | You drive first | Order |
| 4 | You have green, and a give-way sign under the signal | The light goes before the sign, so you drive | Order |
| 5 | The signal is dark or blinks yellow, and there are signs | The signs hold | Order |
| 6 | The signal is dark or blinks yellow, and there are no signs | The right-hand rule holds | Order |
| 7 | You have green and turn right, and somebody walks over on green | You drive slowly and yield | Drive |
| 8 | It turns yellow when you are far from the line | You stop | Drive |
| 9 | It turns yellow when you are too close to stop without danger | You drive on | Drive |
| 10 | Red and yellow show at the same time | You get ready, and wait for green | Drive |
| 11 | You have red and turn right | You wait. Only a green arrow of its own lets you drive | Drive |
| 12 | You get green, and somebody is still on the crossing | You let them get over | Drive |

### Several lanes: "Flera körfält"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You turn left from a road with two lanes | You are in the left lane in time | Drive |
| 2 | You turn right from a road with two lanes | You are in the right lane in time | Drive |
| 3 | You drive straight on, and both lanes may | You take the one that suits the traffic and the way ahead | Drive |
| 4 | You are in the wrong lane, beside a solid line | You go where the arrow of your lane points, and find your way back later | Drive |
| 5 | Two lanes turn left beside each other | You keep your own lane all through the turn | Drive |
| 6 | A lane for buses lies on your right, and you turn right | You cross it when it is free, and do not drive along in it | Drive |

### Queue in the crossing: "Kö i korsningen"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You have green, and the queue stands still behind the crossing | You wait before the crossing until there is room for you behind it | Drive |
| 2 | There is room for half of your car | You wait | Drive |
| 3 | The queue ends on the pedestrian crossing behind the crossing | You wait, so that you never stand on it | Drive |

### All-way stop: "Flervägsstopp"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You stopped first | You drive first, when nobody is in danger | Order |
| 2 | Another one stopped before you | It drives first | Order |
| 3 | You stop at the same time as another one | No rule says who begins. You look at each other, and one lets the other go | Order |
| 4 | Every road has the give-way sign instead | The same, but nobody has to stop when nobody else comes | Drive |

### Exit: "Utfart"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Out from a car park, over the pavement | You yield to those who walk, then to those who cycle, and then to the cars from both sides | Drive |
| 2 | Out from a petrol station, and one comes from the left | It drives first, because the right-hand rule does not hold for an exit | Order |
| 3 | Out from a farm track | You wait for everyone | Order |
| 4 | Out from a pedestrian zone or a cycle street | You wait for everyone | Order |
| 5 | You are on the road, and one comes out from a property on your right | You drive first | Order |

### Divided road: "Delad väg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You cross a road with a strip that has room for your car | You cross one half at a time, and wait in the middle | Drive |
| 2 | The strip has no room for your car | You wait until both halves are free | Drive |

### Tram: "Spårvagn"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A tram comes from the left, without signs | The tram drives first, although it comes from the left | Order |
| 2 | You turn left, and a tram comes towards you | The tram drives first | Order |
| 3 | The tram has the give-way sign | You drive first | Order |
| 4 | You turn left over the rails, and a tram comes from behind | You let the tram pass before you turn | Drive |
| 5 | The tram has a signal of its own | Its light does not hold for you, so you follow yours | Drive |
| 6 | The queue stands still behind the rails | You wait before the rails until there is room | Drive |

### Emergency vehicle: "Utryckning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A siren comes from the side, and you are on the main road | It drives first | Order |
| 2 | A siren comes from the side, and you have green | It drives first | Order |
| 3 | A siren comes from behind when you are on your way to the crossing | You make room where there is room, and do not brake in the middle of the crossing | Drive |
| 4 | A second one comes after the first | You look once more before you drive on | Drive |

### Officer and guard: "Polis och vakt"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | An officer holds an arm straight out towards you, and you have green | You stop, because the officer goes before the light | Drive |
| 2 | An officer waves you on, and you have red | You drive | Drive |
| 3 | A guard at a road work holds up the stop sign | You stop | Drive |

### A real crossing: "En riktig korsning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A crossing in Sweden as it is, with its lanes, signals and signs | You choose the way, and the teacher sees all of it | Drive |

## Roundabouts: "Rondeller"

A place is a roundabout only when it has the sign. Everyone drives round it against the clock, and who drives in yields to everyone who is in it.

| Exercise | In the app | Situations | Rules | What the engine and the world have to learn | Step |
|---|---|---|---|---|---|
| One lane | Ett körfält | 10 | 3 kap. 13 §, 22 § and 65 § | Nothing. The app has them | 3 |
| Two lanes | Två körfält | 6 | 3 kap. 22 §, 25 § and 43 § | A ring with two lanes, and a teacher who watches them | 3 |
| Change of lanes | Byt körfält | 4 | 3 kap. 43 § and 65 § | Exits with two lanes for 3 | 3 |
| Arrows on the road | Pilar i vägen | 3 | 3 kap. 9 § and 25 § | Arrows on the road and the sign that shows the lanes | 6 |
| Those who walk and cycle | Gående och cyklister | 9 | 3 kap. 61 §, 61 a § and 62 § | Nothing for 1 to 5, which the app has. Cycle tracks for 6 to 8, and a queue for 9 | 3 |
| Traffic signals | Trafiksignaler | 5 | 2 kap. 2 §, 3 kap. 19 § and 20 §, and VMF 3 kap. 6 § | Signals with their phases, on the roads in and in the ring | 4 |
| A tram through the ring | Spårvagn genom rondellen | 3 | 2 kap. 5 § and 7 § | Rails, a tram and signals | 7 |
| Mini roundabout | Minirondell | 3 | 3 kap. 13 § and 22 § | A small ring with a low middle | 6 |
| Many exits | Många avfarter | 4 | 3 kap. 13 § and 65 § | A ring with five roads or more | 6 |
| Long vehicles | Långa fordon | 2 | 3 kap. 2 § and 33 § | A lorry with a trailer that uses both lanes | 6 |
| Bicycle and motorcycle | Cyklist och motorcykel | 3 | 3 kap. 22 § and 33 § | A cyclist and a motorcycle in the ring | 6 |
| On a country road | Rondell på landsväg | 2 | 3 kap. 14 § and 22 § | A road with 80 km/h that leads to a ring | 6 |
| Two in a row | Två rondeller i rad | 2 | 3 kap. 20 § and 25 § | Two rings with a short road between them | 6 |
| A lane past the ring | Fri högersväng | 2 | 3 kap. 44 § and 21 § | A lane that leads past the ring | 6 |
| Emergency vehicle | Utryckning | 2 | 2 kap. 5 § | An ambulance with its lights and its sound | 7 |
| A round place without the sign | Rund plats utan skylt | 1 | 3 kap. 18 §, and förordning (2001:651) | A ring without its sign | 6 |
| A real roundabout | En riktig rondell | 2 | All of the above | Danska vägen in Gothenburg is in the playable page | 3 |
| All | | 63 | | | |

### One lane: "Ett körfält"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Out to the right, at the first exit | You show right before the exit. Nobody has to give a sign on the way in | Drive |
| 2 | Straight on | You show right when you have passed the exit before yours | Drive |
| 3 | Out to the left | You drive round to your exit, and show right before it | Drive |
| 4 | Back where you came from | You drive all the way round | Drive |
| 5 | One comes from the left in the ring | It drives first | Order |
| 6 | One drives in at the same time on the road towards you | Both may drive in at once | Order |
| 7 | You are in the ring, and one waits on the next road in | You drive first, and do not stop for it | Order |
| 8 | One in the ring turns out before it reaches you | You drive in when you see that it leaves | Drive |
| 9 | Nobody is in the ring | You drive in without a halt | Drive |
| 10 | Cars come in a row in the ring | You drive in when nobody has to brake for you | Drive |

### Two lanes: "Två körfält"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Out to the right, or straight on | The right lane suits | Drive |
| 2 | Out to the left, or back | The left lane suits | Drive |
| 3 | You drive in from the left lane | You yield to both lanes in the ring | Drive |
| 4 | One comes in each lane of the ring | Both drive before you | Order |
| 5 | One drives in beside you | Each keeps its own lane | Drive |
| 6 | One in the inner lane shows that it wants out in front of you | You ease off and let it over | Drive |

### Change of lanes: "Byt körfält"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You are in the inner lane, and your exit comes next | You show right, look, and move over before the exit | Drive |
| 2 | One is beside you in the outer lane | You drive one more round | Drive |
| 3 | The exit has two lanes, and you drive out from the inner one | You watch who is in the outer lane, because it may go on round | Drive |
| 4 | One shows that it wants into your lane | You ease off, so that it can | Drive |

### Arrows on the road: "Pilar i vägen"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The sign before the roundabout shows where each lane goes | You choose your lane in time | Drive |
| 2 | The right lane only leads out at the first exit | You take it only when that is your way | Drive |
| 3 | You are in the wrong lane, beside a solid line | You go where the arrow of your lane points, and turn back later | Drive |

### Those who walk and cycle: "Gående och cyklister"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Somebody walks over on your way in | You yield, and then you yield to the ring | Drive |
| 2 | Somebody walks over at the first exit | You show right already on the way in, and stop before the crossing at your exit | Drive |
| 3 | Somebody walks over on your way out, straight on | You yield. You see it before you leave the ring | Drive |
| 4 | Somebody walks over on your way out to the left, with much traffic | You wait for room, drive round, and yield before you are out | Drive |
| 5 | Somebody walks over both on your way in and on your way out | You yield twice, and to the ring between them | Drive |
| 6 | Somebody cycles over a cycle passage on your way out | You drive slowly and let them pass | Drive |
| 7 | Somebody cycles over a cycle passage on your way in | You slow down so that nobody is in danger | Drive |
| 8 | The passage has the sign of a cycle crossing | You yield to who cycles | Drive |
| 9 | A queue ends on the pedestrian crossing at your exit | You stop before it, and not on it | Drive |

### Traffic signals: "Trafiksignaler"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The signal on your way in is red, and the ring is empty | You stop at the line anyway | Drive |
| 2 | You have green, and one in the ring has red | You drive first, because the light goes before the give-way sign | Order |
| 3 | A signal in the ring turns red | You stop at the line in the ring | Drive |
| 4 | The signal is dark or blinks yellow | The give-way sign holds, so the one in the ring drives first | Order |
| 5 | You have green, and the ring is full | You wait until there is room | Drive |

### A tram through the ring: "Spårvagn genom rondellen"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A tram drives through the middle, and you are in the ring | The tram drives first, so you stop before the rails | Order |
| 2 | A red light blinks before the rails | You stop, although you are in the ring | Drive |
| 3 | The queue stands still behind the rails | You wait before the rails until there is room | Drive |

### Mini roundabout: "Minirondell"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You turn left | You drive round the middle, and never before it | Drive |
| 2 | One comes from the left | It drives first, as in a large one | Order |
| 3 | A bus has to drive over the middle | You give it room | Drive |

### Many exits: "Många avfarter"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The teacher asks for the fourth exit | You count the ways out, and not the ways in | Drive |
| 2 | The sign names the roads | You know your exit before you drive in | Drive |
| 3 | Two exits lie close to each other | You show right after the first one, so that nobody misreads you | Drive |
| 4 | You have missed your exit | You drive one more round | Drive |

### Long vehicles: "Långa fordon"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A lorry with a trailer needs both lanes | You stay behind it, and not beside it | Drive |
| 2 | The rear of a bus swings out | You keep away from its side | Drive |

### Bicycle and motorcycle: "Cyklist och motorcykel"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A cyclist comes from the left in the ring | The cyclist drives first | Order |
| 2 | A cyclist is in front of you in the ring | You stay behind, and do not pass before your exit | Drive |
| 3 | A motorcycle is beside you when you change lanes | You look over your shoulder before you move | Drive |

### On a country road: "Rondell på landsväg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You come in 80 km/h | You slow down long before the line | Drive |
| 2 | One comes fast from the left | You judge its speed, and not only how far away it is | Drive |

### Two in a row: "Två rondeller i rad"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The second one comes at once | You are already in the lane that suits the second one | Drive |
| 2 | The queue from the second reaches into the first | You do not stop so that you close the ring | Drive |

### A lane past the ring: "Fri högersväng"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A lane of its own leads past the ring to the right | You take it, and do not have to yield to the ring | Drive |
| 2 | The lane ends | You follow its sign, or take turns where the lanes run together | Drive |

### Emergency vehicle: "Utryckning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A siren comes when you are in the ring | You drive out and make room there, and do not stop in the ring | Drive |
| 2 | A siren comes when you are on your way in | You wait before the line | Drive |

### A round place without the sign: "Rund plats utan skylt"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You drive round a square that has no sign of a roundabout, and one comes in from the right | It drives first. Without the sign the right-hand rule holds | Order |

### A real roundabout: "En riktig rondell"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Danska vägen in Gothenburg | You take the exit that the teacher asks for | Drive |
| 2 | More real ones, such as one with signals and one with a tram | The PO chooses them | Drive |

## Motorway: "Motorväg"

The learner drives everything here, with a pedal for the gas and one for the brake (D-220). It is one long road with a slip road on to it, an exit and a second slip road with a short lane, and each situation has its own stretch of it. In the content a situation has one word for what happens there, such as `onInRow` (SWR-CMS-087).

| Exercise | In the app | Situations | Rules | What the engine and the world have to learn | When |
|---|---|---|---|---|---|
| On to the motorway | Köra på | 4 | 3 kap. 23 § and 43 § | Nothing. The app has them | Now |
| Off the motorway | Köra av | 4 | 3 kap. 23 § and 2 § | Nothing for 1 to 3, which the app has. A second exit for 4 | Now |
| Keep to the right | Håll till höger | 2 | 3 kap. 7 §, 16 § and 37 § | Nothing. The app has them | Now |
| Change of lanes | Byta körfält | 3 | 3 kap. 43 § and 65 § | Nothing for 1 and 2, which the app has. A motorway with three lanes for 3 | Now |
| Let others in | Släpp in | 2 | 3 kap. 43 § | Nothing. The app has them | Now |
| On and off in one lane | Växlingssträcka | 1 | 3 kap. 23 § and 43 § | A lane that is both a way on and a way off | Later |
| Motorway junction | Trafikplats | 1 | 3 kap. 7 § and 9 § | Signs over the road and lanes that part | Later |
| Queue on the motorway | Kö på motorväg | 2 | 3 kap. 2 § and 14 §, and 2 kap. 5 § | The stopping distance for 1 (WP-170), and an ambulance for 2 | Later |
| Signals over the lanes | Körfältssignaler | 2 | VMF 3 kap. 15 § | Signals over each lane | Later |
| Breakdown | Haveri | 1 | 3 kap. 57 § and 9 kap. 1 § | Steps that the learner takes outside the car | Later |
| A real junction | En riktig trafikplats | 1 | All of the above | A junction from the open road data, which the PO chooses | Later |
| All | | 23 | | | |

### On to the motorway: "Köra på"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The lane beside you is free | You have their speed before you move over | Drive |
| 2 | Cars come in a row with gaps | You choose a gap early, and fit your speed to it | Drive |
| 3 | A lorry is beside you | You decide early whether to go in front of it or behind it | Drive |
| 4 | The lane beside the motorway is short | You drive faster at once | Drive |

### Off the motorway: "Köra av"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Your exit comes | You are in the right lane in time, and brake first in the lane of the exit | Drive |
| 2 | A queue stands in the exit | You ease off early, and keep your distance | Drive |
| 3 | A slow lorry drives in front of you towards the exit | You stay behind it, because there is no time to pass it | Drive |
| 4 | You have passed your exit | You drive on to the next one | Drive |

### Keep to the right: "Håll till höger"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You have passed a lorry, and the right lane is free | You go back to the right | Drive |
| 2 | Two lorries drive after each other | You pass both before you go back, and do not stay beside them | Drive |

### Change of lanes: "Byta körfält"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes fast in the left lane | You wait until it has passed | Drive |
| 2 | One is where the mirror does not show it | You look over your shoulder, and wait | Drive |
| 3 | Two want the middle lane from each side | You see the other one, and wait | Drive |

### Let others in: "Släpp in"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes on the slip road beside you | You ease off, or move to the left lane when it is free | Drive |
| 2 | The same, and the left lane is full | You ease off, so that it fits in | Drive |

### On and off in one lane: "Växlingssträcka"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You drive on, and one drives off in the same lane | You see each other, and one goes in front of the other | Drive |

### Motorway junction: "Trafikplats"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The signs show where each lane goes | You are in your lane in time | Drive |

### Queue on the motorway: "Kö på motorväg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You see brake lights far ahead | You see whether the car stops in time | Stop |
| 2 | A siren comes from behind in the queue | You move aside with the others, so that there is a way | Drive |

### Signals over the lanes: "Körfältssignaler"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A red cross shines over your lane | You leave the lane before the cross | Drive |
| 2 | A yellow arrow shines over your lane | You move over to where it points | Drive |

### Breakdown: "Haveri"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Your car stops | You stand as far to the right as you can, get out on the safe side, warn and get help | Drive |

### A real junction: "En riktig trafikplats"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A junction in Sweden as it is | You take the way that the teacher asks for | Drive |

## Country road: "Landsväg"

The learner drives everything that the app has here, with the same two pedals as on the motorway (D-220, D-226). It is one long road with a sharp bend, a farm, two railways, a forest and a village, and each situation has its own stretch of it. In the content a situation has one word for what happens there, such as `openRails` (SWR-CMS-087).

| Exercise | In the app | Situations | Rules | What the engine and the world have to learn | When |
|---|---|---|---|---|---|
| Distance | Avstånd | 3 | 3 kap. 2 § and 16 § | Nothing for 1 and 2, which the app has. The stopping distance for 3 (WP-170) | Now |
| Bend and crest | Kurva | 3 | 3 kap. 14 § and 15 § | Nothing for 1, which the app has. The stopping distance for 2 and 3 (WP-170), with a crest and loose gravel | Now |
| Into a village | In i samhälle | 2 | 3 kap. 17 §, and VMF 2 kap. 8 § | Nothing for 1, which the app has. The way out of the village for 2 | Now |
| Railway crossing | Järnvägskorsning | 5 | 2 kap. 7 § | Nothing for 1 to 3, which the app has. A drive for 4 and 5, where the lights blink already when the learner comes | Now |
| Those who cycle and walk | Cyklister | 2 | 3 kap. 15 §, 33 § and 36 § | Nothing for 1, which the app has. Somebody who walks along the road for 2 | Now |
| Slow vehicles | Traktorer | 2 | 3 kap. 2 § and 36 to 38 §§ | Nothing for 1, which the app has. A slow car for the learner in 2 | Now |
| Overtaking | Omkörning | 6 | 3 kap. 11 §, 32 §, 33 § and 36 to 38 §§ | Nothing. The app has them | Now |
| Left turn from a country road | Vänstersväng | 6 | 3 kap. 15 §, 16 §, 24 §, 26 § and 65 § | Nothing. The app has them | Now |
| Animals on the road | Djur på vägen | 4 | 2 kap. 1 §, and 3 kap. 14 § and 15 § | Nothing for 1, which the app has. A moose and the stopping distance for 2 (WP-170), a rider for 3, and cattle for 4 | Now |
| Out on a larger road | Ut på större väg | 3 | 3 kap. 5 § and 21 § | A drive that begins on a side road | Launch |
| Meeting on a narrow road | Möte på smal väg | 2 | 3 kap. 15 § and 30 § | A narrow road with places to meet | Launch |
| High and low beam | Hel- och halvljus | 3 | 3 kap. 69 § and 70 § | A country road in darkness, whatever light the learner has chosen | Launch |
| Breakdown and accident | Haveri och olycka | 3 | 2 kap. 8 §, and 3 kap. 51 § and 57 § | Steps that the learner takes outside the car | Later |
| Road with 2+1 lanes | 2+1-väg | 2 | 3 kap. 7 § and 44 § | A road with a rail in the middle and lanes that end | Later |
| A real country road | En riktig landsväg | 1 | All of the above | A road from the open road data, which the PO chooses | Later |
| All | | 47 | | | |

### Distance: "Avstånd"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You drive behind a car in 80 km/h, and it slows down to turn off | You keep a distance of three seconds, and ease off as soon as it slows down | Drive |
| 2 | One drives close behind you | You keep a longer distance to the car in front, so that you can brake softly | Drive |
| 3 | The car in front of you brakes hard | You see whether the car stops in time | Stop |

### Bend and crest: "Kurva"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Signs warn of a sharp bend | You slow down before the bend, and not in it | Drive |
| 2 | A car stands still behind the crest | You see whether the car stops in time | Stop |
| 3 | The gravel is loose in the bend | You see how much longer the way is | Stop |

### Into a village: "In i samhälle"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The sign of the village and its speed come | You have the new speed at the sign, and not after it | Drive |
| 2 | You drive out from the village | You wait for the sign before you drive faster | Drive |

### Railway crossing: "Järnvägskorsning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The red lights blink, and the barriers go down | You stop at the line, and wait until the lights are out | Drive |
| 2 | There are neither lights nor barriers | You slow down so that you can stop, and look both ways | Drive |
| 3 | The queue stands still behind the rails | You wait before the rails until there is room | Drive |
| 4 | A red light blinks, and no train is seen | You stop | Drive |
| 5 | The barriers are on their way up when you come | You wait until they stand still and the lights are out | Drive |

### Those who cycle and walk: "Cyklister"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Somebody cycles in front of you, and one comes towards you | You wait behind the bicycle, and pass it when it is free | Drive |
| 2 | Somebody walks along the road | You slow down and give them room | Drive |

### Slow vehicles: "Traktorer"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A tractor is in front of you, and cars come towards you | You keep your distance, and drive past when it is free for long enough, or stay behind it until it turns off | Drive |
| 2 | You are the slow one, and a queue grows behind you | You make it easy to pass, and drive aside when you can | Drive |

### Overtaking: "Omkörning"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A slow car is in front of you on a long straight, and nobody comes | You see that the lane is free far enough and that nobody behind has begun, show it, pass, and go back to the right | Drive |
| 2 | A slow car is in front of you, and the line becomes whole before a bend | You wait until the line is broken again | Drive |
| 3 | Somebody behind you overtakes you | You keep to the right, and do not drive faster until they are past | Drive |
| 4 | A slow car is in front of you, and the gap between those who come is too short | You stay behind it until the lane is free for long enough | Drive |
| 5 | You want to pass, and somebody behind you has begun already | You let them pass first | Drive |
| 6 | The car in front of you turns left | You stay behind it, and never pass it on the left | Drive |

### Left turn from a country road: "Vänstersväng"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Nobody comes towards you | You look behind, show it early, slow down softly and turn | Drive |
| 2 | Somebody drives close behind you | You show it earlier still, and brake so softly that they have time | Drive |
| 3 | Others come towards you | You wait near the middle until all of them are past | Drive |
| 4 | A queue is behind you, and many come close after each other | You drive on, and turn farther on. That is advice, because 3 kap. 26 § only says that you may not hinder those behind without need | Drive |
| 5 | A lorry comes, and hides who drives behind it | You wait until you see the whole road behind it | Drive |
| 6 | Somebody behind you has begun to overtake | You let them past before you turn | Drive |

### Animals on the road: "Djur på vägen"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A deer runs over the road | You brake, and wait, because more may follow | Drive |
| 2 | A moose stands at the edge of the road | You see whether the car stops in time | Stop |
| 3 | Somebody rides along the road | You pass slowly, with a wide distance | Drive |
| 4 | Cattle walk on the road | You drive slowly, and stop when it is needed | Drive |

### Out on a larger road: "Ut på större väg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | You turn right, and one comes from the left in 80 km/h | You judge the gap by the speed | Drive |
| 2 | You turn left | You need a gap in both directions at the same time | Drive |
| 3 | A bend hides the road | You drive out only when you see far enough | Drive |

### Meeting on a narrow road: "Möte på smal väg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | The road has no room for two | You wait at the place to meet that is nearest to you | Drive |
| 2 | A wide lorry comes towards you | You slow down and keep to the right | Drive |

### High and low beam: "Hel- och halvljus"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | One comes towards you | You change to low beam in time, and back again after it | Drive |
| 2 | You catch up with a car | You change to low beam | Drive |
| 3 | Somebody walks without a reflector | You see whether the car stops in time | Stop |

### Breakdown and accident: "Haveri och olycka"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A car stands still behind a warning triangle | You slow down and pass it with room | Drive |
| 2 | Your own car stops | You make it safe, warn and get help, in the right order | Drive |
| 3 | You are the first to come to an accident | You stop, warn, raise the alarm and help, in the right order | Drive |

### Road with 2+1 lanes: "2+1-väg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | Two lanes become one | You take turns with those beside you | Drive |
| 2 | You want to pass before the lane ends | You pass only when there is time for it | Drive |

### A real country road: "En riktig landsväg"

| # | Situation | What is right | Question |
|---|---|---|---|
| 1 | A country road in Sweden as it is | You drive it from one end to the other | Drive |

## What the accidents say

The PO asked on 2026-12-27 to have these numbers here and in the app (D-231). They say which exercises matter most. The app shows them on the page of each place, from `content/se-b/package.yaml` (SWR-CMS-089). They are those of Trafikanalys, [Vägtrafikskador 2025](https://www.trafa.se/globalassets/statistik/vagtrafik/vagtrafikskador/2025/vagtrafikskador-2025.xlsx), table 2.3, and of the same table for the years before.

People who died in road traffic in 2025, by place and by kind of accident:

| Kind of accident | Crossings | Roundabouts | Roads with 80 km/h | Motorways |
|---|---|---|---|---|
| All | 32 | 1 | 44 | 9 |
| Head-on, "möte" | 0 | 0 | 20 | 0 |
| Single, "singel" | 2 | 1 | 13 | 2 |
| Crossing, "korsväg" | 9 | 0 | 4 | 0 |
| Turning, "avsväng" | 7 | 0 | 2 | 0 |
| Rear-end, "upphinnande" | 0 | 0 | 1 | 3 |
| Overtaking or change of lanes, "omkörning" | 0 | 0 | 0 | 0 |
| With somebody who walks | 6 | 0 | 1 | 3 |
| With somebody who cycles | 6 | 0 | 1 | 0 |
| With a moped | 1 | 0 | 0 | 0 |
| With an animal | 0 | 0 | 1 | 0 |
| Between motor vehicles in another way | 0 | 0 | 1 | 0 |
| Another kind | 1 | 0 | 0 | 1 |

People who died on roads with 80 km/h, year by year:

| Kind of accident | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|
| All | 42 | 40 | 45 | 47 | 44 |
| Head-on | 23 | 20 | 21 | 20 | 20 |
| Single | 6 | 6 | 17 | 9 | 13 |
| Crossing | 2 | 1 | 0 | 3 | 4 |
| Turning | 3 | 2 | 1 | 2 | 2 |
| Rear-end | 1 | 1 | 0 | 2 | 1 |
| Overtaking or change of lanes | 2 | 1 | 0 | 0 | 0 |
| With somebody who walks | 3 | 2 | 1 | 2 | 1 |
| With somebody who cycles | 0 | 1 | 0 | 2 | 1 |
| With a moped | 0 | 0 | 0 | 1 | 0 |
| With an animal | 2 | 1 | 3 | 1 | 1 |
| Between motor vehicles in another way | 0 | 0 | 2 | 1 | 1 |
| Another kind | 0 | 5 | 0 | 4 | 0 |

**The numbers do not say how a crash began.** Since 2003 the hardest crash decides the kind. Somebody who overtakes and meets another car dies in a head-on collision, not in one of overtaking. So the low numbers for overtaking do not mean that it is safe.

Trafikverket says more in [Normalvärden och förbättringsåtgärder trafiksäkerhet](https://bransch.trafikverket.se/contentassets/6172806b6959485d895374173243047f/2026/normalvarden-och-forbattringsatgarder-trafiksakerhet.pdf) (2026):

- A head-on collision while somebody overtakes or meets others is by far the most severe kind of accident (page 85).
- In the country, the left turn off the larger road is the most dangerous one in a crossing (page 70). About four of five of its accidents are with somebody behind, and those with somebody who comes the other way are about twice as severe (page 73).
- A roundabout is safer than an ordinary crossing (pages 74 to 76).

What it means for the exercises of the country road: the learner takes distance, bends and the way through a village first, and overtaking, the left turn and the animals last (D-230).

## What the law does not decide

Three things in this list have no rule that says who begins, so the app never says that one of them is right by the law:

- **Everyone at once in a crossing without signs.** Each one has somebody on the right. One has to let another go.
- **An all-way stop, or an all-way give way.** Every road has the same duty, and vägmärkesförordningen 2 kap. 6 § says no more. Nobody may drive so that another one is hindered (3 kap. 5 §), so who has stopped first and begun to drive is in the way of the others. When two come at the same time, they agree. The engine must not use the right-hand rule there.
- **Obstacles on both sides of a street.** Who has room lets the other one through.

The rules are in trafikförordningen (1998:1276) when nothing else is said. VMF is vägmärkesförordningen (2007:90). What makes a place a roundabout is in förordning (2001:651) om vägtrafikdefinitioner. For roundabouts, those who walk, those who cycle and parking, the list follows Transportstyrelsen's own brochures: [Att köra i cirkulationsplats](https://www.transportstyrelsen.se/globalassets/global/publikationer-och-rapporter/vag/trafikant/produkter/att-koera-i-cirkulationsplats-a5-webb.pdf), [Övergångsställen](https://www.transportstyrelsen.se/globalassets/global/publikationer-och-rapporter/vag/trafikant/produkter/oevergaengsstaellen-a5-webb.pdf) and [Cykelpassager och cykelöverfarter](https://www.transportstyrelsen.se/globalassets/global/publikationer-och-rapporter/vag/trafikant/cykelpassager-och-cykeloverfarter-2022-05-05.pdf).
