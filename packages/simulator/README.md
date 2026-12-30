# @teoriproffs/simulator

The engine of the traffic simulator (ADR-013). It works out a scene from its description: the crossing, the roundabout, the motorway or the country road, the ways through it, who drives first, and how everyone drives. In a roundabout and on the two roads the learner can drive too, with a teacher beside. The engine draws nothing, so the content build and the tests run the same code as the phone.

The code runs on Hermes, in the web view that draws the scene and on Node.js, so it uses only the built-ins of ES2022 and no Node.js or browser APIs. Its `tsconfig.json` enforces this.

All lengths are in metres, all angles in radians against the clock from the east, and all times in seconds. The middle of a crossing or a roundabout is 0, 0, and the learner comes from the south. A long road begins at 0, 0 and goes north.

## From the description to the rules

`new RightOfWay(scene)` takes a place and its road users. The rules look only at the signs, at the sides that two road users come from, and at whether their ways meet:

| What decides | Who yields | Rule | Provision |
|---|---|---|---|
| One of the two roads has the sign B2 | Who comes on that road | `stop` | 3 kap. 19 § |
| One of the two roads has the sign B1 | Who comes on that road | `giveWay` | 3 kap. 21 § |
| One comes from the right of the other | The other | `rightHand` | 3 kap. 18 § |
| They come towards each other, and one turns left over the way of the other | Who turns left | `leftTurn` | 3 kap. 24 § |
| One is in a roundabout, and the other waits at its line | Who waits | `roundabout` | 3 kap. 22 § |

| Member | Gives |
|---|---|
| `duties` | Everyone who has to yield: who, to whom and by which rule |
| `order` | An order that the rules allow, or nothing when they leave nobody to begin |
| `mistakeIn(order)` | The first in an order that drives before somebody it yields to. An order without a mistake is right, so all right orders count (SWR-APP-361). |
| `atOnce()` | Two that may drive at the same time (SWR-APP-368) |
| `reasonFor(id, order)` | Why someone has its place in the order, for the text of the explanation (SWR-APP-367) |
| `clues()` | What the learner has to go by before the answer in a crossing |
| `ringClues()` | The same in a roundabout: which road out the learner takes, and whether it is in the ring already |

The engine gives reasons and clues as data. The app writes the sentences, in the languages that it speaks.

`everyRoadWaits(signs)` says whether the signs make every road wait, as an all-way stop does. No provision says who begins there, so the content build refuses such a situation (SWR-CMS-079).

`variantsOf(scene)` gives the same situation with other vehicles and with the houses and the gardens turned, for a learner who got it wrong and meets it again (SWR-APP-397). Everyone keeps its road and its way, so the rules stay the same. A cyclist stays a cyclist, and a bus only drives straight on. The content build plays every variant too (SWR-CMS-080).

In a roundabout, a road user of a question is `inRing` or waits at the line of its road. Who is in the ring is just before the road out ahead of `from`, so its way meets that of whoever waits there.

## The drive of an order

`playOrder(task, order)` plays an order that the rules allow, at the pace of real traffic (D-221): whoever waits rolls while the one before is on its way out, and comes where their ways meet just after it. `through` says when the last one is well on its way, and the reasons can come (SWR-APP-455, SWR-APP-456). `playMistake(task, duty)` lets the two of a mistake drive and ends just before they touch (SWR-APP-363). `showsWhy(task, duty)` says whether they come near each other at all, which the content build asks (SWR-CMS-072). The first two give a `Playback`, in which everyone's place is written down 30 times a second. `momentsAt(playback, seconds)` gives any moment of it, so the drive takes the same time on every phone, however many pictures it draws (SWR-APP-357). `momentsAtTheLine(task)` gives everyone where they wait before the drive, and whoever turns signals already there (SWR-APP-386).

A driver slows down for the bends of its way and keeps room to those ahead of it, by the intelligent driver model of Treiber, Hennecke and Helbing.

## The learner drives

`new Drive(task, { seed, help })` lets the learner drive through a roundabout with a teacher beside. The task says which road out the teacher asks for, and what kind of traffic comes. The seed makes the traffic, so the same seed gives the same drive. `tried` has the seeds in which nobody waits longer than 15 seconds for room, and `seedOf` picks one of them by a number (SWR-APP-417, SWR-APP-418).

| Member | Does |
|---|---|
| `press(down)`, `tap(side)` | The pedal, and the two arrows of the turn signal |
| `step(seconds)` | Lets time pass, in steps of a sixtieth of a second. Give it the time since the last picture. |
| `line` | What the teacher says now, as data: what it says, how strongly, and which control it is about |
| `horns()`, `marks` | Who honks since the last time you asked, and who had to brake for the learner |
| `ended` | `out` when the car has driven out, or `stopped` when the teacher has braked |
| `judge()` | The remarks: on yielding, the signals, the flow and the road out |
| `now()`, `shotAt(seconds)` | Where everyone is now, or at any time before, for the moment that is shown again |
| `letDrive(manner)` | Hands the car to somebody who drives by the rules, or with one mistake. The list plays its rows this way (SWR-APP-436), and so do the tests. |

What it is made of:

| File | Has |
|---|---|
| `comers.ts` | Who comes, from where and when, for each kind of traffic |
| `ring-traffic.ts`, `yielding.ts` | How the others drive in the ring and yield at their lines |
| `own-car.ts` | The learner's car: the pedal, the signals, and the way that bends off with the signal to the right |
| `teacher.ts` | What the teacher sees and says, and what it remarks on afterwards |
| `stand-in.ts` | Who drives in the learner's place |

The teacher sees what a teacher would see. Over the line without hindering anybody is no fault, and another lap is none either. It is a fault when somebody has to brake harder than 2.7 m/s², or when the teacher has to brake (SWR-APP-423, SWR-APP-425).

## The learner drives on a motorway

`new RoadDrive(event, { seed, help })` lets the learner drive on the motorway. The event says what happens there: `on`, `onInRow`, `onByLorry` and `onShort` lead on to it, `off`, `offByLorry` and `offQueue` off it, `pass` and `passTwo` past lorries, `fastBehind` and `blindSpot` over to the left lane, and in `letIn` and `letInFull` somebody comes on the slip road. `seedOnRoad(event, number)` picks the traffic.

The drive has the same members as a drive in a roundabout, and these of its own:

| Member | Does |
|---|---|
| `press(down)`, `brake(down)` | The gas and the brake. The car rolls on when neither is held. |
| `tap(side)` | Shows where the car is going. After 1.2 seconds it comes over, when there is a lane and nobody is beside it. |
| `speed` | The speed of the car now and the highest that is allowed there, in km/h |
| `path` | The way that the car takes from here, for the line in front of it |
| `decides` | Whether the drive has come to where the list asks what to do. `roadChoicesIn(event)` has the three choices. |

Everyone on a long road has a place `s` metres along its line and `d` metres to the left of it. A car that keeps its lane goes along, and one that changes lanes goes aside. The drawing gets them as `at`, `aside` and `slant`, for `poseOf`.

| File in `road/` | Has |
|---|---|
| `line.ts`, `road.ts` | The line that a road follows, and what a road is made of: lanes, asphalt, paint, rails and signs |
| `motorway.ts` | The motorway, 3200 metres long. Each event has its own stretch of it, so the picture of it is built once. Its signs stand where TSFS 2019:74 has them (D-229). |
| `events.ts`, `casting.ts`, `motorway/cast.ts` | What happens, where the drive begins, and who else is there |
| `driver.ts`, `traffic.ts` | How anybody keeps a distance and changes lanes, and how the others mind the learner |
| `car.ts` | The learner's car: the pedals and the arrows |
| `teacher.ts`, `motorway/teacher.ts` | What the teacher sees and says on every road, and on a motorway, and what it remarks on afterwards |
| `stand-in.ts`, `motorway/stand-in.ts`, `choices.ts` | Who drives in the learner's place, and the choices of the list |
| `film.ts`, `script.ts`, `motorway/film.ts`, `country/film.ts` | The drive of an introduction, from its first step to its last, what its script says, and the scripts of each road |

Nobody is ever hit, whatever the learner does (SWR-APP-445). The teacher keeps the car in its lane when somebody could not brake in time, and brakes when the learner comes too near somebody or the end of a lane.

## The learner drives on a country road

`RoadDrive` takes the events of the country road too, and `longRoadOf(event)` says which road an event is on. `ahead` and `closeBehind` are about the distance, `bend` and `village` about the speed, `tractor`, `cyclist`, `slowCar`, `wholeLine`, `shortGap`, `passedFirst` and `turnsLeft` about the way past somebody, `overtaken` about somebody who drives past the learner, `barriers`, `queueAtRails`, `openRails`, `redLight` and `barriersRise` about a railway, and `deer` about animals. In `outOfVillage` the sign that ends the village is still ahead, in `walker` somebody walks towards the car on the shoulder, and in `queueBehind` the learner drives an A-tractor with a queue behind it. In `leftFree`, `leftClose`, `leftMeets`, `leftHidden` and `leftPassed` the learner turns left off the road, and in `leftQueue` they drive on, because they would stop everyone behind them.

One drives past somebody in the lane of those who come towards the car. They have a lane of their own there, `towards`, and count their `s` from the other end of the road. `shotAt(seconds)` also has `rails`, with the lights, the barriers and the train, `animals`, with where each deer is, and `onFoot`, with where somebody walks along the road. `notices` of the road are the signs that warn, with from where to where each of them holds.

In a left turn the arrow decides the way. While it is on, the car keeps near the middle of the road, and `path` goes round the corner. Whoever drives on turns the arrow off, and the car goes on along the road. On the way back to the right past somebody, `looks.inMirrors` says that the two mirrors are enough before the arrow, because the road has one lane in each direction (SWR-APP-539). At the corner the gas gives no more speed than one can turn with, and whoever comes too fast drives on past it.

| File in `road/` | Has |
|---|---|
| `country-road.ts`, `side-road.ts` | The country road, 3620 metres long, with its bends, its railways, its lay-by and its village, and the round corners of its side roads |
| `country/cast.ts`, `turning-off.ts` | Who comes in each event, and the way of whoever turns off |
| `passing.ts` | For how long one is in the lane of the others to get past somebody, who comes by then, and why nobody may drive past now |
| `passer.ts` | Somebody who drives past the learner: when they go out, and when they come back |
| `left-turn.ts` | How long it takes to turn left, who comes by then from ahead or from behind, and how somebody brakes who has to |
| `level-crossing.ts`, `deer.ts`, `on-foot.ts` | A railway with its lights, its barriers and its train, the deer that run over the road, and somebody who walks along it |
| `country/teacher.ts` | What the teacher looks for on every stretch of the road: the lane of the others, and a brake that is harder than it has to be |
| `country/following.ts`, `slowing.ts`, `overtaking.ts`, `overtaken.ts`, `rails.ts`, `animals.ts`, `walker.ts`, `aside.ts` | A teacher for each kind of place there, which knows what one has to do |
| `country/turning.ts` | The teacher of a left turn off the road |
| `country/stand-in.ts`, `turning-stand-in.ts`, `slow-stand-in.ts` | Who drives in the learner's place there, who turns left, and who drives past somebody on foot or aside with a queue behind |

What the teacher asks for stands there until it is done (SWR-APP-526): `hears(says)` of `country/teacher.ts` is true while the learner has not begun, and after that until the car is slow enough. `test/country-obeys.test.ts` drives as somebody who only listens.

The first deer runs when the car is 92 to 104 metres away (SWR-APP-540). No animal runs before a car that could not stop for it, and the teacher brakes when the learner does not. It stops the car before a railway that is closed, or that has no room behind it, and takes the car back before it meets somebody in their lane (SWR-APP-492 to SWR-APP-494).

## A recorded drive

`@teoriproffs/simulator/route` finds out what a practice drive held, from what a phone says once a second and the roads of the area (EP-024). It runs on the phone, because a route never leaves it. [tools/roads](../../tools/roads/README.md) makes the file of the roads.

| Call | Gives |
|---|---|
| `new Roads(pack)` | The roads of an area, ready to search |
| `followDrive(roads, fixes, felt, standing)` | Where the drive went, from the places of the phone, how it felt the car turn, and the signs that somebody has photographed |
| `judgeDrive(roads, followed, said)` | What the drive met and how it went. What the two in the car say goes before the map and the phone |

A drive has, among other things:

| Part | What it is |
|---|---|
| `ways` | The way that the car took. A phone is some metres wrong, so the nearest road is often not the right one. The engine takes the way that fits the whole drive the best (a hidden Markov model) |
| `changes` | Where the car changed lanes, on a road with a roadway for each way. It needs how the phone felt the car turn, or a receiver that knows its headings well, and there is nothing when the phone could not tell |
| `places` | What they met: roundabouts with the exit, crossroads with who gives way, crossings, rails, slip roads, fast roads with their end, and car parks. A roundabout with two lanes has the one that the car took, and a slip road the lane beside the road and where the car went over. Each says whether the phone saw it, or whether it is a guess |
| `signs` | The signs that it went past, each where it stands: by a photograph, or by the rules where one can be sure |
| `notices` | What to practise, the most dangerous first: so fast towards a crossroads with the right-hand rule that the car could not have stopped, faster than the limit of the map, a stop sign without a stop, and a hard brake |
| `asks` | What the map does not say and only the two in the car know |

A map can lack a sign. Trafikverket's own check of 2021 found that 15.5 percent of the give-way rules were missing in the national road database. So `sure` says whether the right-hand rule is likely there, the engine says what the map has and never that somebody broke a rule, and the app lets the two in the car say that it is wrong.

A phone does not know the other traffic, the arrow or the place in the lane.

## How one does it

`introductionTo(event)` names the introduction that shows how one does what a drive asks for, or nothing when there is none yet. `stepsOf(introduction)` has its steps in order, and `provisionsOfStep(introduction, step)` what each one rests on. `new RoadFilm(introduction)` takes a whole drive by the rules, in the same traffic and with the same teacher as the learner's own:

| Member | Gives |
|---|---|
| `steps` | Each step with where it begins and ends in the drive |
| `drive` | The drive, whose `shotAt(seconds)` is where everyone is |
| `course` | The way of the learner's car, for the line in front of it |
| `rooms` | The pieces of the road that it shows, such as a gap, a distance or the place to brake, and from when until when each is there |
| `youAt(seconds)` | Where the learner's car is: as in the drive, and at the right of its lane while somebody drives past it |

A test sees to it that the teacher has no remark on it (SWR-APP-468). A script says which drive it is, how long the looks take, and when each step begins: when something happens in the drive, and never at a time of its own. So a step is as long as it is on a real road, and the app's test says when its words need more time than that (SWR-APP-469).

## The place

`crossingOf(place)` gives the crossing, and `roundaboutOf(place)` the roundabout: how far a point is from the edge of the asphalt, the paint, the wear of the wheels, the pavement, the ways through it and where the signs stand. The picture and the rules use the same numbers, so what the learner sees is what the rules look at. `edgesOf(place)` gives the lines where the asphalt ends, for the kerbs and for the drawing that shows while the scene is built. In a roundabout they have the land on their left too, so the lines round the islands close.

`motorway()` and `countryRoad()` give the two roads in the same way: the lanes, the asphalt and the paint by `s` and `d`, and where the rails and the signs stand.

To draw a crossing or a roundabout, take it as a `Ground`: `road`, `paint`, `worn` and `pavement`, which needs the point too, because a roundabout has islands. Then `posts` has the signs of a roundabout, and `island`, `inner`, `outer` and `crossing` say where its rings and its crossings are.
