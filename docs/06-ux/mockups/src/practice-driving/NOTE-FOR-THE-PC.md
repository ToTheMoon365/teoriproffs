# Note for the PC: the two sketches of Övningskörning as one

From the Mac's session, 2026-12-28. The PO asked for this note, so that the PC can see what the Mac did with both sketches.

## What the PO decided

On 2026-12-28 the PO compared the PC's sketch with the Mac's and chose: the PC's replay of the learner's own looks is the big thing of the door, and the Mac's order of the moments goes under it.

It holds on one condition: that the camera sees the looks in the mirrors. So the PC builds a camera test first. What it has to show stands in [the comment in #364](https://github.com/ToTheMoon365/teoriproffs/issues/364#issuecomment-8144865025).

Nothing else is decided. There are no numbers of requirements, decisions or screens for this yet, and no pull request.

## How to look at it

Check out `feat/WP-128-practice-driving-mac`, run `pnpm demo` and open Övningskörning on Home. Only a development build has it.

1. The door: the last replay and Din trafikblick at the top, then the road to the driving test.
2. Förbered körningen: the goal, the film and the steps, for Du som kör and for Du bredvid.
3. Vi är redo, then Kör: the dark phone.
4. Vi är framme: the learner answers, then the supervisor.
5. Se svängen: the replay. Close it, or drive the turn yourself and press Klar.
6. The end: both answers, what the phone saw, and what to talk about.

A dashed button at the foot of the door shows the page of a learner who has never driven.

## What comes from whom

| Part | From | What changed |
|---|---|---|
| The top of the door | PC | Nothing in the replay card, Din trafikblick or the words on privacy. The card En sak till nästa gång is gone. Its goal and its way to the simulator stand on the card of the next drive, and its words for the supervisor on the page before the drive |
| The road with six stages and 30 moments | Mac | It has the form of the simulator's road (S34) and uses its parts |
| The page of a stage | Mac | New |
| The page before a drive | Mac | New. The steps are those of the simulator's film |
| Innan ni rullar | PC | One line: the certificate is in the car (körkortsförordningen 4 kap. 9 §). The sign rests on 4 kap. 5 §, and the comment in the file now says so. 4 kap. 4 § is for driving schools |
| The dark phone | PC | It leads to the answers and no longer straight to the replay |
| The answers | Mac | New |
| The replay and the learner's own turn | PC | Nothing, except that it leads to the end when it follows a drive |
| The end of a drive | both | New |

## Why it works as it does

- **The learner answers before the replay.** After it they would only repeat what the phone said.
- **The supervisor answers without seeing the learner's answer.** Where the two differ, they have something to talk about.
- **The two of them decide, and never the phone.** A moment is done when both have said Själv after two drives. When they differ, the lower answer counts.
- **The phone asks: Stämmer det?** If the learner says that they looked, the red marks go away, and the door says that the phone missed two looks. A camera can miss a look when the head is still, and nobody should be told off for a look that they made.
- **Every step names its provision or says Råd** (D-230). A press on the provision opens its wording when the release on the device has it.
- **The words are körning and never körpass**, because a competing app is called Körpasset.

## What is made up or missing

- All numbers and both learners are made up. The state lives in `sketch.ts` and is gone when the app starts again.
- Only the right turn has a replay. Three of the 30 moments have steps: the first one in the car park, the turn and the roundabout.
- The log of the drives, the route and Får ni övningsköra? are still only in the first sketch (`index.html` in this folder).

## Open questions

1. **What if the camera does not see the mirrors?** Then the top of the door has to change. The road, the page before a drive and the answers work without a camera.
2. **What does the phone show after the first drives, when nobody turns yet?** An idea: in the first moment the learner looks in each mirror and over each shoulder while the car stands still. The phone then learns how this learner looks. The camera test can tell whether it needs that.
3. **Which provision does Titta först rest on?** The replay says 3 kap. 26 §, on the traffic behind in a turn. The simulator's film says 3 kap. 43 §, on moving sideways. The Mac used 26 § here and proposes both in the film (`turnRight.mirrors` in `packages/simulator/src/introductions.ts`).

## The files

All are in `apps/learner/src/driving/`, and the PC's own files keep their names.

| File | What it has |
|---|---|
| `stages.ts` | The six stages, the 30 moments, how a moment stands, and which exercise shows it |
| `passes.ts` | The three drives with steps, and the provision of each step |
| `sketch.ts` | What the two have done, and the switch between the two learners |
| `StagesRoad.tsx`, `DriveCard.tsx`, `StandSymbol.tsx`, `FilmButton.tsx` | The road and its parts |
| `BeforePage.tsx`, `AnswersPage.tsx`, `ResultPage.tsx`, `StagePage.tsx` | The new pages, on the frame in `DrivePage.tsx` |
| `driving.test.tsx` | The whole way through the app, for both learners |

## Who does what

- The PC's ten commits up to `e034cb71` are on this branch as copies with new hashes. Only one of the two branches can become the pull request, so bring later changes over one by one.
- The PC builds the camera test on its own branch, in `docs/06-ux/mockups/src/driving/`.
- The Mac works on `apps/learner/src/driving/` until it writes in #364 that the folder is free. Write there before you change `packages/simulator/src/looks.ts` or `replay.ts`, so that nobody does the same work twice.
