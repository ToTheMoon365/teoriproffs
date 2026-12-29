# Proposal: practice drives that show where the learner looked

A proposal of 2026-12-28 for the part Övningskörning (EP-024 #271, WP-128 #281), with a sketch that one can try. The PO has not decided on it yet, so nothing here is a requirement. On 2026-12-29 the PO chose the way that they have driven as what the door is about (D-238), and its pages are S35, S37 and S55 to S57 of the [UX specification](ux-specification.md). What this page calls S38, and what it says of S35, is older than that. What is left to decide is whether a camera shall follow the learner's looks. It builds on D-149, which already puts recorded practice drives in the pilot.

## The idea

**What you do not look at is dark.** The phone in its holder sees where the learner looks during a practice drive. Afterwards the app plays a turn again in our own 3D world, and only the learner's looks light the road. The learner sees the dark place beside the car, and then drives the same turn once more.

## Goal and purpose

- **Goal:** the look comes by itself before the driving test, so that the learner passes at the first try.
- **Purpose:** every private practice drive counts. The supervisor watches the road and seldom sees where the learner looks. Today the examiner is often the first to notice, or somebody on a bicycle is.
- **How we know that it works:** the share of turns and changes of lane in which every look came before the indicator, from a learner's first drive to the tenth, and the results of the driving test that learners report in the app.

## What the learner does

| Step | Screen | What happens |
|---|---|---|
| Kör | S35, S37 | The learner starts the drive while the car stands still. The phone is dark and silent until they arrive, and nobody touches it. |
| Se | S35, S38 | The app picks the turn that teaches the most and plays it again. It names one thing to practise until the next drive, with a sentence for the supervisor to say. |
| Kör om | S38 | The learner drives the same turn in the scene and looks for themselves. What they miss stands lit in red. When they miss nothing, the day breaks. |

S35 keeps the cards for the next driving lesson that the PO approved on 2026-12-20. They stand under the latest drive.

## Why it sells the app

- One understands it in five seconds without words, so the replay is its own advertisement.
- We found no other Swedish app that plays the learner's looks again. SteerClear gives points during the drive and has an AI coach; a picture on its page says "Speglar kollade" (mirrors checked), but not how the app knows. Körpasset and Körkoll plan and follow up the drives.
- It keeps the learner after the theory test, because the practice drives go on for months. It belongs in Hela vägen, with the example open to everybody.
- One failed driving test costs SEK 1,800 to 2,200 with Trafikverket's car.
- It costs us nothing for each drive. Everything is worked out on the phone, without a server and without an AI model in the cloud.

## How the phone knows

| What we need to know | How | What stays |
|---|---|---|
| Where the learner looks | The front camera finds the face as points and turns them into an angle. The app finds straight ahead and the mirrors by itself from the most common angles. | The angle and the time. The picture is gone at once. |
| When the car turns or changes lane | The motion sensors and the position. | The turn and its time. |
| When the indicator came on | The microphone hears its rhythm. This would answer WP-123, which D-149 put aside. | The time. No sound is kept. |
| What the place looks like | Open map data, as in WP-114. | The place, as D-149 says. |
| The replay | The simulator that the app already has. | Nothing new. |

Microsoft Research has shown that a phone in the windscreen can do this. Its system was right in over 98 of 100 cases when it said that the driver looked in a side mirror, and it found over 85 of 100 such looks (SenSys 2019). It has been used in real driving tests in India since 2019.

The app needs a development build for this, because Expo Go has no camera that hands over its pictures. `react-native-vision-camera` (MIT) does. There are two ways to find the face in them:

| Way | For | Against |
|---|---|---|
| The model of MediaPipe's Face Landmarker (Apache 2.0) in a runtime of our own, `react-native-fast-tflite` (MIT). **The first choice.** | Nothing leaves the phone. | We work out the angle from the points ourselves. |
| Google's ML Kit, through `react-native-vision-camera-face-detector` (MIT) | It gives the angle at once. | It sends Google counts of its use, with an identifier of the installation. Its terms name no way to turn that off, and the app has no trackers. |

Every library goes through section 12 of the process handbook before anybody adds it. An iPhone lets an app use the camera only while the app is on the screen, which the dark page is.

## What the app may say

- The phone knows where the learner looked, and not who was there. The app puts the cyclist in the replay, and says so.
- When the app is not sure, it says nothing. A wrong accusation is worse than a mistake that it missed.
- The law says that a driver may turn only when it is possible without danger to others, and pays special attention to the traffic behind (trafikförordningen 3 kap. 26 §). After the turn the driver lets those pass who cycle on the cycle crossing (3 kap. 61 §). No provision names the mirrors or the blind spot: which look comes first is our advice (D-225), and the app says that it is advice (D-230).
- The supervisor counts as the driver (körkortsförordningen 4 kap. 7 §). The phone may be used only when it does not harm the driving, and never in the hand (trafikförordningen 4 kap. 10 e §). The app says both before a drive.
- The learner agrees before the first drive and can delete each drive (D-149). Nothing is filmed, and what the app knows of the looks stays on the phone.

## What we do not know yet

1. How well it sees in the dark, with the sun ahead and with sunglasses, in the cars that people practise in.
2. Where the phone can sit so that it sees the face and does not cover the road.
3. What the data protection rules ask of a camera in the car when the learner is 16 years old. The data inventory needs the answer before the first test with anybody else than us.
4. What an hour of the camera costs in battery and heat.

**The next step is the camera test** below, in a car that stands still. If it holds, a test on real drives follows, as a part of WP-114: a development build, three drives, and a count of the looks that the phone got right and wrong. The door gets its replay only if both hold.

## The camera test

The PO asked for it on 2026-12-28. It answers one question: does a phone in its holder see where a driver looks?

One sits in the driver's seat of a parked car with the engine off, and the phone is in its holder. A voice says a place, one looks there as when one drives, and then at the road again until the next word. The practice says so aloud. In the test it stands on the screen in quiet letters that never move, so that nothing draws the eyes to the phone. It takes about five minutes:

| Part | Looks | What it shows |
|---|---|---|
| Practice | 10 | The phone learns where the places are for this driver and this holder. |
| As one drives | 38: each of the three mirrors 6 times and each shoulder 10 times, mixed | How often the phone sees the right place. |
| Only the road | One minute | How often it believes in a look that never came. |

The address with `?whole` at its end gives the whole test of about ten minutes. It also asks for the road itself, asks for 36 looks with the eyes alone, and has two minutes of only the road. One driver has done it on a chair before a computer's camera, and #364 has the counts: the looks over a shoulder were found nearly every time, and the rear mirror is not decided. A chair has no rear mirror and no road, and a phone in a holder stands to the right of the road, so only a car can say more.

The phone works out each look in three ways: from the head alone, as the page "Kör om med ditt huvud" does, from the head with the eyes in it, and by one simple rule that only tells a shoulder from a mirror. By that rule somebody looks over a shoulder when the head is turned more than 50 degrees from the road, or when the face is gone for more than 0.9 seconds. Every picture is gone at once. What is left is numbers: how the head and the eyes were turned in each picture. They go to the computer that shows the page, and nowhere else.

To do it, the phone and the computer have to be on the same network:

```text
node docs/06-ux/mockups/src/driving/build.mjs <an empty folder> --face --phone 8443
```

1. Open the address that it prints in the phone's browser. The browser warns once, because the computer made the certificate of the page itself. A browser gives a page the camera only over https.
2. Press "Starta kameran" while the phone is on the network. After that the page needs no network until the end.
3. Go to the car and press "Börja testet". Afterwards the page sends its numbers when the phone is on the network again, to the folder `<an empty folder>-phone`.

`camera-test-sums.ts` holds the sums. It has no camera and no page in it, so that the same numbers can be worked out again in a better way without another test.

The proposed limit is 19 of 20 right at each place. At 9 of 10 about one turn in four would have one of its three looks wrong, which is too much for the words "Hit tittade du aldrig" about one single turn. Between them the app could speak of a habit over many drives. The PO decides when the numbers are there.

## What one can try today

- **In the app,** in the development build: the door Övningskörning on Home opens the page, what stands ready before a drive, the dark page and the replay with the learner's own turn. The numbers are made up, the camera is not on, and no release contains the pages.
- **With one's own head,** on a computer with a camera:

  ```text
  node docs/06-ux/mockups/src/driving/build.mjs <an empty folder> --face --serve 8091
  ```

  Then open http://localhost:8091 and press "Kör om med ditt huvud". The script fetches MediaPipe's Face Landmarker (Google, Apache 2.0) into that folder. It is not in the repository, and the app does not use it. That library too wants to send Google counts of its use. The page lets the browser stop every call out of the computer, and nothing is sent.

The engine is `packages/simulator/src/looks.ts` and `replay.ts`: what each look shows, which looks belong to which manoeuvre, and the turn with the cyclist. The scene is `apps/learner/src/simulator/world/replay*.ts` with the light in `gaze.ts`, and the pages are in `apps/learner/src/driving/`.

## Sources

Read in December 2026.

- Prices of the driving test: https://www.trafikverket.se/korkort/priser/
- What the examiner looks at: https://www.trafikverket.se/korkort/ta-korkort/personbil-och-latt-lastbil/sa-gar-korprovet-till/
- The most common faults in Great Britain, with observation at junctions first and the mirrors second: https://www.gov.uk/government/publications/top-10-reasons-for-failing-the-driving-test/top-10-reasons-for-failing-the-driving-test-in-great-britain
- Faults in Sweden in 2025: https://www.borskollen.se/nyheter/27/77-000-underkandes-for-samma-misstag-pa-uppkorningen-nu-pekar-experterna-ut-orsaken
- What ML Kit sends: https://developers.google.com/ml-kit/terms and https://developers.google.com/ml-kit/android-data-disclosure
- Microsoft Research, ALT: https://www.microsoft.com/en-us/research/wp-content/uploads/2019/10/ALT-SenSys2019.pdf and https://www.microsoft.com/en-us/research/project/hams/
- Trafikförordningen: https://www.riksdagen.se/sv/dokument-lagar/dokument/_sfs-1998-1276, with the wording of each provision in `content/se-b/provisions/`
- SteerClear, Körpasset and Körkoll: https://www.steerclear.io/se, https://apps.apple.com/se/app/k%C3%B6rpasset/id6814100094 and https://xn--krkoll-wxa.se/
