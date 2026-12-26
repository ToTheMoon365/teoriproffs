# @teoriproffs/simulator

The engine of the traffic simulator (ADR-013). It works out a scene from its description: the crossing or the roundabout, the ways through it, who drives first, and how everyone drives. In a roundabout the learner can drive too, with a teacher beside. The engine draws nothing, so the content build and the tests run the same code as the phone.

The code runs on Hermes, in the web view that draws the scene and on Node.js, so it uses only the built-ins of ES2022 and no Node.js or browser APIs. Its `tsconfig.json` enforces this.

All lengths are in metres, all angles in radians against the clock from the east, and all times in seconds. The middle of the place is 0, 0. The learner comes from the south.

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

`playOrder(task, order)` plays an order that the rules allow: each road user drives when those before it have left its way. `playMistake(task, duty)` lets the two of a mistake drive and ends just before they touch (SWR-APP-363). `showsWhy(task, duty)` says whether they come near each other at all, which the content build asks (SWR-CMS-072). The first two give a `Playback`, in which everyone's place is written down 30 times a second. `momentsAt(playback, seconds)` gives any moment of it, so the drive takes the same time on every phone, however many pictures it draws (SWR-APP-357). `momentsAtTheLine(task)` gives everyone where they wait before the drive, and whoever turns signals already there (SWR-APP-386).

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

## The place

`crossingOf(place)` gives the crossing, and `roundaboutOf(place)` the roundabout: how far a point is from the edge of the asphalt, the paint, the wear of the wheels, the pavement, the ways through it and where the signs stand. The picture and the rules use the same numbers, so what the learner sees is what the rules look at. `edgesOf(place)` gives the lines where the asphalt ends, for the kerbs and for the drawing that shows while the scene is built. In a roundabout they have the land on their left too, so the lines round the islands close.

To draw either of them, take it as a `Ground`: `road`, `paint`, `worn` and `pavement`, which needs the point too, because a roundabout has islands. Then `posts` has the signs of a roundabout, and `island`, `inner`, `outer` and `crossing` say where its rings and its crossings are.
