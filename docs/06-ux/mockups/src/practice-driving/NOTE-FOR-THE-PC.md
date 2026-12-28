# Note for the PC: the door Övningskörning is about the route

From the Mac's session, 2026-12-28. It takes the place of the note about the two sketches as one, which is in the history of this file.

## What the PO decided

The PO tried the joined sketch and found it messy. Those who practise privately are no teachers, and most of them have no plan. They drive a round: out of the car park, through the town, right and left, a car park again, perhaps a fast road, and home. Many things go wrong at once, and never one moment at a time.

So the door is about the route. The phone records the round, and the app finds out by itself what it held: the roundabouts, the crossroads with the right-hand rule, the signs, the lights, the car parks and the speeds. What went less well becomes something to practise, also in the simulator. This is the PO's own idea from EP-024 (#271).

The road with 30 moments, the page before a drive, the two answers and the end of a drive are gone. They are in the history of the branch, at `282892e8`.

## The camera test

One driver did the whole test on a chair. The counts are in [the comment in #364](https://github.com/ToTheMoon365/teoriproffs/issues/364#issuecomment-8146959306). Looks over the shoulder are seen, the mirrors are not certain, and the eyes alone do not work. So the replay of the looks is a part of the page and not what it rests on.

## How to look at it

Check out `feat/WP-128-practice-driving-mac`, run `pnpm demo` and open Övningskörning on Home. Only a development build has it.

1. The door: the round on a map, what they met, and what to practise. It is an example that nobody drove, on real streets of Gothenburg with the errors of a phone, and the phone works out the rest of it.
2. Press a kind, such as Rondell: its signs take the place of the numbers on the map. Press a sign: the place from above, with its rule.
3. Press a row under Öva på det här: what the phone measured, the rule with its provision, and the way to the simulator. The two in the car can say that the map is wrong.
4. Press Kör: what the law asks for before a drive, the dark phone, and then the round that draws itself.
5. Vart tittade ni? opens your replay, which has not changed.

## Why it works as it does

- **It never says that somebody broke a rule.** It says what the map has, because a map can lack a sign and the sign on the street rules over it.
- **The route stays on the phone.** A place with a speed can be data about an offence, and it shows where somebody lives. So the map comes to the phone, the phone works out the drive, and the app draws the map itself. No service for maps learns anything.
- **Every rule names its provision** (D-230), and a press opens the wording.
- **At most three things to practise**, the most dangerous first.

## What is still to come

- A real drive. The analysis finds 99 of 100 places on made-up drives, but no phone has been in a car yet.
- The data inventory, an ADR on where the analysis runs and which map it uses, the flowchart and the requirements, when the PO has agreed to the page.
- A place of the drive as an exercise. `placesOf` gives the roads of a crossroads as angles, and who gives way there.

## The files

| Where | What it has |
|---|---|
| `packages/simulator/src/route/` | The analysis, without a user interface |
| `tools/roads/` | The file of the roads, and the drive that nobody made |
| `apps/learner/src/driving/route/` | The page, its maps and its sheet |
| `apps/learner/src/driving/ReplayPage.tsx` and what it uses | Your replay, as it was |

## Who does what

- The Mac works on `apps/learner/src/driving/` until it writes in #364 that the folder is free. Write there before you change `packages/simulator/src/looks.ts` or `replay.ts`.
- The PC has the camera test, in `docs/06-ux/mockups/src/driving/`: the same test for a phone in its holder in a parked car, which says what to do between two looks.
