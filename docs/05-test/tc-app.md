---
id: TCS-001.APP
title: Test Cases - Learner App (APP)
type: specification
part of: TCS-001
status: approved
version: 1.128
date: 2026-12-30
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Learner App (APP)

Test cases for the learner app. Unit tests of the core run with Vitest, component tests with Jest and jest-expo, and system tests as Maestro flows on the Android emulator and the reference device. The [test plan](test-plan.md) describes the levels, the test package, the test learners and the environments.

This file has 458 test cases: 131 unit, 201 component, 12 integration, 101 system, 6 review, 7 analysis.

## 1. Practice

### TC-APP-001 Practice scope

Sign in as a test learner with access to the test package and switch to flight mode. Start practice with all test areas and answer 30 questions, then start practice with test area B. Expected: every question comes from the newest release of the test package on the device, no network request is made, and the second session shows only questions from area B.

```test
id: TC-APP-001
title: Practice scope
verifies: SWR-APP-001, SYS-001, SWR-APP-002
level: system
status: approved
```

### TC-APP-002 Question screen

Render the question screen for a question with an image and four options and for a question without an image and with two options. Expected: the text, the image when there is one and all options are shown, and selecting an option clears any other selection.

```test
id: TC-APP-002
title: Question screen
verifies: SWR-APP-003, SYS-002
level: component
status: passed
```

### TC-APP-003 Image zoom

Tap the image of a test question, pinch to zoom and pan. Expected: the image opens in full screen, zooms to at least three times its size, pans, and closes back to the question.

```test
id: TC-APP-003
title: Image zoom
verifies: SWR-APP-004, SYS-003
level: system
status: approved
```

### TC-APP-004 Feedback time

On the reference Android device, answer 100 practice questions in a Maestro flow while Flashlight measures the time from tap to feedback. Expected: the chosen option is marked correct or incorrect and the correct option highlighted within 300 ms at p95.

```test
id: TC-APP-004
title: Feedback time
verifies: SWR-APP-005, SYS-004
level: system
status: approved
```

### TC-APP-005 Saved questions

Save two questions from the question screen and one from the explanation screen, remove one of them, and start practice with saved questions. Expected: the session contains exactly the two questions still saved.

```test
id: TC-APP-005
title: Saved questions
verifies: SWR-APP-006, SYS-005, SWR-APP-007
level: system
status: approved
```

### TC-APP-006 Practise mistakes

Give the core a history in which Q1 and Q2 were last answered wrong, and Q3 was answered wrong and later right. Expected: a mistakes session contains Q1 and Q2 and not Q3.

```test
id: TC-APP-006
title: Practise mistakes
verifies: SWR-APP-008, SYS-006
level: unit
status: passed
```

### TC-APP-109 Practise mistakes on the device

On the device, answer two questions of the test package wrong and a third right, then start practice with the mistakes. Answer the first mistake wrong again, then answer every question right. Expected: the choice of mistakes shows two questions, the session shows only those two, the one answered wrong again comes back, and the session ends when both have been answered right.

```test
id: TC-APP-109
title: Practise mistakes on the device
verifies: SWR-APP-008, SYS-006
level: system
status: approved
```

## 2. Explanations and sources

### TC-APP-007 Explanation of the chosen option

Answer a test question with each of its options in turn, first in Swedish and then in Arabic. Expected: each time, the explanation of the chosen option is shown in the content language shown.

```test
id: TC-APP-007
title: Explanation of the chosen option
verifies: SWR-APP-009, SYS-007
level: system
status: approved
```

### TC-APP-008 Source references

Render the explanation of a question with two source references. Expected: its one link names the first reference and that there is one more, TalkBack reads both references in it with the name of the statute or regulation, its number and the section, for example "Trafikförordningen (1998:1276) 3 kap. 18 §", and a tap opens their wording.

```test
id: TC-APP-008
title: Source references
verifies: SWR-APP-010, SYS-010
level: component
status: passed
```

### TC-APP-009 Provision wording offline

In flight mode, tap a source reference under an explanation. Expected: the wording of the provision opens from the package data on the device.

```test
id: TC-APP-009
title: Provision wording offline
verifies: SWR-APP-011, SYS-011
level: system
status: approved
```

## 3. Exam simulation

### TC-APP-010 Exam assembly

Assemble 1,000 exams from the test package with fixed random seeds. Expected: every exam has exactly the number of questions per test area that the test format defines, only published questions, and never two questions with the same knowledge point.

```test
id: TC-APP-010
title: Exam assembly
verifies: SWR-APP-012, SYS-012, SWR-APP-023, SYS-019
level: unit
status: passed
```

### TC-APP-011 Scored questions and pass mark

Assemble 1,000 exams, and score answer sets with one correct scored answer fewer than the pass mark, exactly the pass mark and one more. Expected: every exam has exactly the defined number of scored questions, the scored questions vary between exams, the exam data that the screens get does not reveal them, and only the last two answer sets pass.

```test
id: TC-APP-011
title: Scored questions and pass mark
verifies: SWR-APP-013, SWR-APP-014
level: unit
status: passed
```

### TC-APP-012 No feedback during the exam

With sound and haptics on, answer every question of an exam simulation, half of them wrong. Expected: no screen, sound or vibration shows whether an answer is correct before submission.

```test
id: TC-APP-012
title: No feedback during the exam
verifies: SWR-APP-015, SYS-014
level: system
status: approved
```

### TC-APP-013 Remaining time

Render each exam screen with 9 minutes and 5 seconds left. Expected: every screen shows 9:05, and the time counts down every second.

```test
id: TC-APP-013
title: Remaining time
verifies: SWR-APP-016, SYS-015
level: component
status: passed
```

### TC-APP-014 Submission at the time limit

Start an exam with the normal time limit of the test format, answer three questions, close the app until the limit has passed and open it again. Start another exam, open the picture of a question and let the time run out. Expected: the first exam was submitted with the three answers, a popup says so, and Visa resultatet shows the result. The result of the second exam shows in place of the picture, and Klar leads back to where the exam began.

```test
id: TC-APP-014
title: Submission at the time limit
verifies: SWR-APP-017, SYS-015
level: system
status: approved
```

### TC-APP-015 Exam survives a restart

Answer five questions of an exam, force-stop the app, start it again and tap Fortsätt provet in the popup. Expected: the exam continues with the five answers and the correct remaining time.

```test
id: TC-APP-015
title: Exam survives a restart
verifies: SWR-APP-018
level: system
status: approved
```

### TC-APP-016 Exam navigation

In an exam, answer questions 1 to 5, open the overview, go to question 9 and answer it, then go back to question 2 and change its answer. Expected: the overview marks questions 1 to 5 and 9 as answered, and the changed answer counts at submission.

```test
id: TC-APP-016
title: Exam navigation
verifies: SWR-APP-019, SYS-016
level: system
status: approved
```

### TC-APP-017 Exam result and review

Submit an exam with known answers. Expected: the result shows pass or fail, the number of correct scored answers with the pass mark and the share correct per test area, and the review shows every question with the learner's answer, the correct answer and the explanation.

```test
id: TC-APP-017
title: Exam result and review
verifies: SWR-APP-020, SYS-017, SWR-APP-021
level: system
status: approved
```

### TC-APP-018 Extended time

Start an exam in the test package and choose the first extended time limit. Expected: the choice offers the normal and both extended limits of the test format, the exam is submitted when the chosen limit is reached, and the next exam starts from the same choice, but with the normal limit for another account on the phone.

```test
id: TC-APP-018
title: Extended time
verifies: SWR-APP-022, SYS-018
level: system
status: approved
```

The test package's exam has 12 questions from 3 test areas, of which 10 count, a pass mark of 8 and a time limit of 10 minutes, or 15 or 18.

### TC-APP-198 Latest exam on Prov

Open Prov in Swedish from Home for a learner without exams. Then submit an exam with 5 right answers of the 10 that count after 7 minutes, and one with 9 right after 6 minutes, and open Prov after each. Expected: before the first exam the card says Börja här, Ditt första prov and 0 av 10, and Så går det till has three steps in place of Dina prov. After the first exam it says Senaste provet, Underkänd in orange with a cross, 5 av 10 on an orange bar that marks 80 %, Godkänt är 8 rätt. and Du var klar på 7 av 10 minuter.; after the second, Godkänd in green with a check, 9 av 10 on a green bar, and 6 av 10 minuter.

```test
id: TC-APP-198
title: Latest exam on Prov
verifies: SWR-APP-241, SWR-APP-243, SYS-017
level: component
status: passed
```

### TC-APP-199 Dina prov

Open Prov in Swedish for a learner who has submitted six exams on different days, one of them passed. Tap Visa alla 6 prov, Visa färre and Visa alla 6 prov again, and then the oldest exam. Expected: Dina prov lists the three newest exams, the newest first, each with its day, its minutes and its score on a bar that marks the pass mark, and only the passed one has a check; Visa alla 6 prov shows the other three too, Visa färre folds them again, and the tap opens the result of the oldest exam. Back on Prov, the list is folded. With four exams, all four show and nothing folds.

```test
id: TC-APP-199
title: Dina prov
verifies: SWR-APP-242
level: component
status: passed
```

### TC-APP-200 The real test on Prov

Open Prov in Swedish without a planned test date, choose a day 9 days ahead, change it to tomorrow and take it away. Then open Prov with the planned test date today, and with it yesterday. Expected: Ditt riktiga prov first says Välj dagen när du har bokat, then the day with 9 dagar kvar on the leaf of a calendar, then the new day with 1 dag kvar, and then Välj dagen när du har bokat again, and Home follows each choice. On the day it says Idag, berätta sedan hur det gick, and the day after Berätta hur det gick, and then a tap opens the report of the official result.

```test
id: TC-APP-200
title: The real test on Prov
verifies: SWR-APP-244, SWR-APP-049, SYS-045
level: component
status: passed
```

### TC-APP-201 Practice of an exam's missed questions

Submit an exam with 3 wrong answers and 1 question without an answer, and tap the button of the result. Answer one of the questions, end the session and open Prov. Expected: the button says Öva på de 4 felen and starts a practice session of those 4 questions; afterwards the link on Prov says Öva på de 3 felen, and the step of Din plan 3 fel. Once every one has been answered, Prov has no link and the button of that exam's result is Klar.

```test
id: TC-APP-201
title: Practice of an exam's missed questions
verifies: SWR-APP-245, SWR-APP-169, SYS-006
level: component
status: passed
```

### TC-APP-202 One start for every exam

Start an exam in Swedish from Prov, from Övning for a learner whose every test area is at or over the pass mark, and from Börja on Home and on Din plan for a learner whose next step is an exam. Choose 15 minutes the first time. Expected: each opens the same sheet, Ett helt prov, with 12, varav 10 räknas, 8 rätt and the minutes, and with the two rules of the exam, and no exam starts before Starta provet. The first sheet has 10 minuter, a tap on it offers 10, 15 and 18, and every later sheet has 15 minuter. Inte nu closes the sheet over the same page.

```test
id: TC-APP-202
title: One start for every exam
verifies: SWR-APP-246, SWR-APP-022
level: component
status: passed
```

### TC-APP-203 Marked questions

In an exam, mark questions 1 and 3, take the mark on question 1 away, stop the app and start it again, and open the overview. Expected: each mark shows on its button and a short note says that it is in the overview; after the start, only question 3 is marked, in the overview and on the question, and TalkBack reads Fråga 3, inte besvarad, markerad. The marks change neither the answers nor the score.

```test
id: TC-APP-203
title: Marked questions
verifies: SWR-APP-247, SYS-016
level: component
status: passed
```

### TC-APP-204 Next step of the overview

In an exam, answer every question but 2 and 5, and open the overview. Tap the button, answer question 2, open the overview again and answer question 5. Expected: the button says Svara på de 2 som är kvar and opens question 2, with Lämna in provet over it; then it says Svara på den som är kvar; with every question answered, the button is Lämna in provet, and it asks for a confirmation that says Du har svarat på alla frågor. On a question without an answer the button says Hoppa över, and Nästa once it has one.

```test
id: TC-APP-204
title: Next step of the overview
verifies: SWR-APP-248, SYS-016
level: component
status: passed
```

### TC-APP-205 Exam ended without a result

Answer 3 questions of an exam, one of them wrong, tap the close button, and tap Fortsätt provet. Tap the close button again, and then Avsluta utan resultat. Expected: the sheet says Vill du avsluta provet?, that there is no result, that the answers count as practice and that the mistakes go to Dina fel; the exam goes on after Fortsätt provet with its answers and its time. After Avsluta utan resultat the app shows the page where the exam began, no exam is in progress, Prov has no exam in Dina prov, the store has the 3 answers as events of practice, Dina fel has the wrong one, and the study time of the exam counts as practice.

```test
id: TC-APP-205
title: Exam ended without a result
verifies: SWR-APP-249, SYS-006
level: component
status: passed
```

### TC-APP-206 Time that runs out

Let the time of an exam of 10 minutes go from the start to its last second, on a question and on the overview. Expected: the time stands in black on white until 3:00, turns red after that, is a deep red at 2:00 and gets a clearer red until 0:01, with no orange or brown on the way, and without animation, sound or haptic. The lines beside it are as long as the share of the time left, the time has a contrast of at least 4.5 to 1 on its ground all the way, and TalkBack reads the time left as before.

```test
id: TC-APP-206
title: Time that runs out
verifies: SWR-APP-250, SYS-015
level: component
status: passed
```

### TC-APP-207 The result in one word

Submit an exam with 5 right answers of the 10 that count, one with 8 and one with 7, in Swedish, and open Home after each. Expected: the results say Underkänd in orange with a cross, Godkänd in green with a check and 3 rätt bättre än förra provet., and Underkänd without a comparison; Prov's door on Home says Senaste provet: underkänd, then godkänd, then underkänd.

```test
id: TC-APP-207
title: The result in one word
verifies: SWR-APP-251, SWR-APP-252, SYS-017
level: component
status: passed
```

### TC-APP-208 Moments behind the mistakes

Submit an exam with 2 missed questions of one moment and 1 each of four others, of which the learner has understood one. Expected: Momenten bakom felen shows the moment with 2 fel first and two more in the plan's order, each with the symbol of its state, and Visa alla 5 moment shows the last two. A tap on a moment opens its lesson.

```test
id: TC-APP-208
title: Moments behind the mistakes
verifies: SWR-APP-253, SYS-209
level: component
status: passed
```

### TC-APP-209 Review of the missed questions or of all

Submit an exam with questions 2 and 7 wrong and question 9 without an answer. Open Fel svar and go through it, save a question, report an error, and then open Alla frågor and tap question 5. Expected: Fel svar shows question 2 as Fel svar 1 av 3 with the learner's answer, the right answer, the explanation, Fråga coachen and Rapportera fel, then questions 7 and 9, the last one as Inget svar. Alla frågor shows the overview, 2 fel, 1 utan svar, with each question as right, wrong or without an answer, which TalkBack reads, and the tap opens question 5. No question of the exam itself offers Rapportera fel or Spara.

```test
id: TC-APP-209
title: Review of the missed questions or of all
verifies: SWR-APP-254, SWR-APP-006, SWR-APP-053, SYS-017
level: component
status: passed
```

### TC-APP-210 Stretch up to the pass mark

Render a bar against the pass mark at 50 %, at 80 % and at 0 %, where the pass mark is 80 %. Expected: at 50 % a pale tone of orange runs from the share up to the mark, and at 80 % and 0 % there is none. Övning, the end of a session, Framsteg, Här står du, Prov and the result of an exam show it on their bars.

```test
id: TC-APP-210
title: Stretch up to the pass mark
verifies: SWR-APP-255, SYS-028
level: component
status: passed
```

### TC-APP-211 The test day on Din plan

Render Din plan in Swedish for a learner with a planned test date, for one without, and on the test day. Tap the day, and choose another one. Expected: the day stands on the leaf of a calendar beside the title for the first learner alone; the tap opens the calendar of the test date, and the new day shows in the title and on the leaf.

```test
id: TC-APP-211
title: The test day on Din plan
verifies: SWR-APP-256, SWR-APP-049
level: component
status: passed
```

### TC-APP-212 Haptics of an exam

Start an exam of the test package in Swedish, on an iPhone and on an Android phone. Choose the right option of the first question, the same option again and then a wrong one, go on with Nästa, go back with Föregående, and leave a question with Hoppa över. Tap every other button of the exam: the close button and the buttons of its sheet, the tools at the top, a question and the buttons of the overview, and the buttons of the sheet that submits it. Submit the exam, and tap every button at the top and at the bottom of its review. Leave another exam, and tap Senare and Fortsätt provet in its popup. Repeat with Vibrationer off. Expected: the right and the wrong option give the same haptic, and the same option again gives none. Every button gives another one, the same as Hoppa över, after a right and a wrong answer. Neither is the haptic of a right or of a wrong answer in practice. With Vibrationer off, nothing gives a haptic.

```test
id: TC-APP-212
title: Haptics of an exam
verifies: SWR-APP-257, SWR-APP-015
level: component
status: passed
```

### TC-APP-213 Between a question and the overview

Start an exam of the test package. Open the overview from the first question and go back, then go on to the last question and open the overview there. Hold the move at several points of its way, in Swedish, in Arabic and with reduced motion. Expected: Föregående is dimmed on the first question. Every question has one way to the overview: the round tool Översikt at the top, and on the last question, which has no such tool, the button Till översikten. The overview stands ready before the tap, one clock stands over both, and TalkBack and touches reach only the page that shows. The two pages move side by side and never over each other, at least one of them shows at every point, and the words at the top change where they stand. In Arabic the overview comes from the left, and with reduced motion the pages only fade.

```test
id: TC-APP-213
title: Between a question and the overview
verifies: SWR-APP-019, SYS-016
level: component
status: passed
```

### TC-APP-214 Question about an exam in progress

Begin an exam of the test package, answer 5 of its 12 questions, close the app and open it 3 minutes later. Tap Senare, open Din plan, and then Prov from Home. Send the app to the background for a minute with the exam open, and then without it, and open the phone's notifications over the app. Open the app without an exam in progress. Expected: a popup over Home says that the exam goes on, with 5 of 12 answers and its clock at 7:00, and TalkBack reads it. Fortsätt provet opens question 6. After Senare the exam is still in progress: Home and Din plan say Fortsätt provet, Din plan has the exam as its one step and not as done, and Prov opens question 6. The popup comes again after the background, but not over the exam, not after the notifications and not without an exam in progress.

```test
id: TC-APP-214
title: Question about an exam in progress
verifies: SWR-APP-258, SYS-016
level: component
status: passed
```

### TC-APP-215 Message that the time of an exam is over

Leave an exam with 5 of 12 answers and 2 minutes left with Senare, start practising and wait until the time has run out. Tap Visa resultatet and then Klar. Repeat on Home, and tap Stäng. Repeat with the app in the background when the time runs out, and with the popup of TC-APP-214 open. Expected: a popup says that the time is over, that the exam was submitted and that 5 of 12 questions were answered, with neither the clock nor whether the learner passed. Visa resultatet shows the result, and Klar leads back to the same question of the practice. After Stäng, Home shows the exam as the latest one, and Prov has it in Dina prov. The popup that was open changes its words in place, and takes no tap in its first half second. Nothing shows once the learner has opened the exam or its result.

```test
id: TC-APP-215
title: Message that the time of an exam is over
verifies: SWR-APP-259, SWR-APP-017, SYS-015
level: component
status: passed
```

### TC-APP-216 One window at a time

Let two windows that come by themselves be due at once, one of them about an exam, then one while the learner has a sheet open, and one that is no longer due before its turn. Start the app with a survey waiting and an exam in progress, and again when the time of the exam has run out. Expected: a window comes when no other has been open for half a second, the one about the exam first, and never two at once or over the learner's sheet. The one that is no longer due does not come. The survey does not come while the exam is in progress, and comes after the popup of the exam that is over.

```test
id: TC-APP-216
title: One window at a time
verifies: SWR-APP-260, SWR-APP-120
level: component
status: passed
```

### TC-APP-217 Haptics of buttons and choices

On an iPhone and on an Android phone, tap the buttons, icons, rows and links of Home, Din plan, Teorikunskap, Övning, Prov, the coach and Inställningar, also the close and back buttons and the area outside a sheet. Choose an answer in Övning and in a check, the same one again and then another, a language, a day in the calendar and a checkbox. Repeat with Vibrationer off. Expected: every button, icon, row and link gives the same soft thud, and every choice the same short click, as in an exam. The option that is chosen already and a button that waits give none. Svara in Övning and in a check gives only the haptic of the answer. With Vibrationer off, nothing gives a haptic.

```test
id: TC-APP-217
title: Haptics of buttons and choices
verifies: SWR-APP-261
level: component
status: passed
```

## 4. Adaptive practice and readiness

### TC-APP-019 Mastery estimate

Feed the core 10,000 random answer histories. Expected: every estimate stays between 0 and 1, depends only on the answer events of its own question, never falls after a correct answer and never rises after a wrong answer.

```test
id: TC-APP-019
title: Mastery estimate
verifies: SWR-APP-024, SYS-020
level: unit
status: passed
```

### TC-APP-020 Adaptive selection

Give the core a learner with new questions left, 5 missed questions, 5 due for repetition, 10 with a mastery below the threshold of 0.8 and 50 others, and practise. Then give it the same learner without new questions, and repeat with the threshold set to 0.6. Expected: with new questions left, the session begins with a new one, at least two of three are new, and the third is a missed one, or a due one when none is missed. Without them, the missed ones come first, then the due ones and then the weak ones, and other questions only when none of those are left. Of those answered before, the core takes one of those that the learner had longest ago.

```test
id: TC-APP-020
title: Adaptive selection
verifies: SWR-APP-025, SYS-021, SYS-228
level: unit
status: passed
```

### TC-APP-021 Repetition intervals

Answer one question correctly at the first try and again each time that it is due, then wrongly, and then correctly again. Practise on after the wrong answer in the same session, in a new session at once, and after a pause of an hour. Expected: the question is due after 7, 18 and 45 days, and after the mistake and a correct answer after 1, 3 and 8 days. After the wrong answer it is due again after 20 further questions, also when a new session has begun, and at once after the pause.

```test
id: TC-APP-021
title: Repetition intervals
verifies: SWR-APP-026, SYS-022, SWR-APP-027, SYS-023
level: unit
status: passed
```

### TC-APP-022 No immediate repeats

Run adaptive practice over scopes of 50, 20 and 12 questions, in one session and in several that begin right after each other. Expected: with 50 questions, no question repeats within 20 questions, also from one session to the next; with 20 and with 12, no question repeats before every other question of the scope has been shown.

```test
id: TC-APP-022
title: No immediate repeats
verifies: SWR-APP-028, SYS-023
level: unit
status: passed
```

### TC-APP-023 Guess marking

Mark a correct answer as a guess, and give the same answer without the mark in an identical history. Expected: the mark is stored in the answer event, and the estimate rises less with the mark than without it.

```test
id: TC-APP-023
title: Guess marking
verifies: SWR-APP-029, SYS-024, SWR-APP-030
level: unit
status: approved
```

### TC-APP-024 Readiness calibration in simulation

Simulate 1,000 learners with known true knowledge and a bank of 1,500 questions, run their practice and exam simulations by the rules of the core, and compare the core's readiness estimate with their true chance to pass an exam simulation assembled at that time: after 14 to 40 days, on the first day that the estimate shows, and with three questions about each rule when most of what a learner knows about a rule carries over. Repeat with a bank of 300 questions that has run out of new ones. Expected: the mean estimate is within 5 percentage points of the mean true chance, and with the large bank it is within 10 for each fifth of the learners by their estimate.

```test
id: TC-APP-024
title: Readiness calibration in simulation
verifies: SWR-APP-031, SYS-025
level: analysis
status: passed
```

### TC-APP-025 Readiness per test area

Open Framsteg with a likely score. Expected: each test area shows its expected share of right answers on its bar against the pass mark, the weakest first, on the same page as the overall estimate, and the shares are those that Övning shows.

```test
id: TC-APP-025
title: Readiness per test area
verifies: SWR-APP-032, SYS-025
level: component
status: passed
```

### TC-APP-026 Minimum data for readiness

Show Framsteg to a learner with 149 answers, to one with 150 answers but only 9 in one area, and to one with 150 answers and at least 10 in each area, some of them to the same questions. Expected: only the third learner sees the chance to pass. The others see how many more answers they need on a bar, and an area with fewer than 10 answers says how many it lacks.

```test
id: TC-APP-026
title: Minimum data for readiness
verifies: SWR-APP-033, SYS-026
level: component
status: passed
```

### TC-APP-027 Progress per test area

Show the progress of a learner with 20 answers from 40 days ago and more from 10 days ago, of one whose 20th answer was 5 days ago, and of one whose 20th answer is of today. Expected: for each area, the change is the expected share of today less the one from the answers given by the end of the day 30 days ago, then less the one from the end of the first day, and the third learner sees no change. The number of questions answered in each area matches the history.

```test
id: TC-APP-027
title: Progress per test area
verifies: SWR-APP-034, SYS-028
level: unit
status: passed
```

### TC-APP-237 Chance to pass in words

Write the chances 0.02, 0.05, 0.09, 0.14, 0.15, 0.36, 0.84, 0.89, 0.9, 0.95, 0.951 and 1 in words and on the ten parts. Expected: the first is less than one time of ten without a green part. Then come 1, 1, 1, 2, 4, 8 and 8 times with as many green parts, 9 times for 0.9 and 0.95, and more than 9 times for the last two, with nine green parts each. Never more than nine parts are green, and only from 0.9 does the row reach the mark of provklar.

```test
id: TC-APP-237
title: Chance to pass in words
verifies: SWR-APP-286, SYS-025
level: unit
status: passed
```

### TC-APP-238 Likely score over time

Give the core a history of 40 days with answers of practice and of two exam simulations, and ask for the likely score at the end of several days. Then ask for the days of the curve for a learner whose 20th answer is of today, yesterday, 5 days ago and 40 days ago. Expected: each score and each share is the one that the estimate gives from the answers until then, and the last one is the likely score of today. The days are one, two, six and ten, spread evenly from the first day to today.

```test
id: TC-APP-238
title: Likely score over time
verifies: SWR-APP-288, SYS-227
level: unit
status: passed
```

### TC-APP-239 Framsteg with a likely score

Open Framsteg from the head of Home as a learner with a likely score under the pass mark, as one over it, and as one who is provklar, each with a whole exam on the way, and as one on the first day. Expected: the page has the likely score, the range and the pass mark of Home, and how many right answers are left, how many it is over, or since when the learner is provklar, as Din plan says. The curve runs from the first day to today with the exam as a dot, says how much the score has changed and since when, and screen readers hear the same. On the first day it says that the curve grows with each day. The score stays in view in the slim bar when the page scrolls. On Android and on an iPhone, the page grows out of the head of Home and takes touches once it stands still, and the back button and the phone's Back take it back the same way, also from a scrolled page and with the new figures after a session. With reduced motion it opens and closes as any other page (D-200).

```test
id: TC-APP-239
title: Framsteg with a likely score
verifies: SWR-APP-287, SWR-APP-288, SWR-APP-286, SYS-214, SYS-227
level: component
status: passed
```

### TC-APP-240 Test area in its sheet

Tap a test area on Framsteg that has questions in Dina fel in four moments, and one that has none. Open the first moment, go back, and start the practice. Expected: the sheet has the share and the bar of the page, the change with its words, and how many of the area's questions have an answer. The first area shows the three moments with the most mistakes, the most first, each with its state and its number. The second says that no mistakes are left. A moment opens its lesson, back leads to the page with its sheet closed, and the button starts a session in the area.

```test
id: TC-APP-240
title: Test area in its sheet
verifies: SWR-APP-289, SWR-APP-290, SWR-APP-034, SYS-028
level: component
status: passed
```

### TC-APP-241 Button of Framsteg

Open Framsteg with a weakest test area, and with every area over the pass mark, press the button each time, and compare it with the button of Övning. Expected: the button names and starts the same practice or the same exam as on Övning. After a session, the learner comes back to Framsteg with the new figures.

```test
id: TC-APP-241
title: Button of Framsteg
verifies: SWR-APP-291, SWR-APP-213
level: component
status: passed
```

### TC-APP-242 Framsteg before the first picture

Open Framsteg with an account and access after no answer, after 6 and after 19. Expected: the page counts the answers out of 20, says that 20, 14 and 1 are left and that they take about 10, 7 and 1 minutes, and shows what comes after 20 answers, day by day and after 150. Each test area shows how many answers the learner has given in it, and no likely score, chance or curve shows. The button starts mixed questions.

```test
id: TC-APP-242
title: Framsteg before the first picture
verifies: SWR-APP-292, SWR-APP-175, SYS-214
level: component
status: passed
```

### TC-APP-243 Framsteg in the free version

Open Framsteg with an account of the free version before and after some of the free questions, press the lock, and press Se Hela vägen. Then open it with an account whose access has ended after 60 answers. Expected: the page says that Hela vägen shows how near the pass mark the learner is, and each test area shows how many of its free questions were right. The lock opens the popup, which says that the score needs more questions than the free ones, with the number of questions of both versions, and Se Hela vägen opens the offer. The learner whose access has ended sees the likely score, the curve and the test areas as before.

```test
id: TC-APP-243
title: Framsteg in the free version
verifies: SWR-APP-293, SWR-APP-262, SWR-APP-263
level: component
status: passed
```

### TC-APP-244 The real test and how the app counts, on Framsteg

Open Framsteg with a planned test date tomorrow, today and yesterday, and without one, and open Så räknar vi. Expected: only with the date of tomorrow is there no row about the real test. On the others the row opens the report of the official result. Så räknar vi says what the estimate rests on, that it is no promise, and why nine times of ten, with the pass mark of the package.

```test
id: TC-APP-244
title: The real test and how the app counts, on Framsteg
verifies: SWR-APP-294, SWR-APP-295, SWR-APP-286
level: component
status: passed
```

### TC-APP-245 Every answer counts

As a new learner, open Framsteg from the head of Home, answer 11 mixed questions, every third one wrong, go out, begin again and answer 5 more. The next day, answer 4 more, of which one or more came the day before. Repeat with an account of the free version that answers its free questions twice. Expected: Framsteg says 11, 16 and then 19 of 20 answers, and shows the likely score after the 20th. Home, Övning and Din plan say the same numbers. None of the 16 questions of the first day is the same. In the free version each question counts once, and no likely score shows.

```test
id: TC-APP-245
title: Every answer counts
verifies: SWR-APP-175, SWR-APP-033, SWR-APP-213, SWR-APP-292, SYS-026, SYS-214
level: component
status: passed
```

### TC-APP-246 The mix of questions

Practise 100 questions several times with fixed random seeds, a third of them wrong, from a package with several questions about each rule, and then from one with a test area much larger than the others. Give the learner a mistake from yesterday whose rule or test area has just come up. Assemble 100 exam simulations too. Expected: no two questions about the same rule are within 10 of each other, no test area comes twice in a row, and the areas come in proportion to their questions in the exam, whatever their number in the package. The mistake waits until its rule and its area have others in between. With only one rule left, its questions still come. In the exam simulations the test areas are spread in the same way, and two learners get different orders.

```test
id: TC-APP-246
title: The mix of questions
verifies: SWR-APP-296, SWR-APP-025, SYS-228
level: unit
status: passed
```

### TC-APP-247 Questions of a new exam simulation

Take whole exam simulations after each other from the test package, some with questions left without an answer, after some practice, until each test area has run out of new questions. Repeat with a test area whose questions are about fewer knowledge points than the exam has questions there. Ask the core for the likely score each time, and once more after a mistake has been put right, after a known rule went wrong, and for a rule without other questions. Expected: no question comes that the learner has met, in practice or in an exam simulation, with or without an answer, while the test area has others, and two about the same knowledge point come only when the new ones are about too few. After that, those met longest ago come, and no exam simulation shares a question with the one before it. The likely score rests on these questions: it rises when the mistake is put right and falls when the rule goes wrong, a right answer never lowers it, and it stays as it was for the rule without other questions.

```test
id: TC-APP-247
title: Questions of a new exam simulation
verifies: SWR-APP-297, SWR-APP-023, SWR-APP-031, SYS-012, SYS-019
level: component
status: passed
```

### TC-APP-248 Answer options in a new order

Answer the same question four times in practice, take the check of a moment twice, and take an exam simulation, practise its first question again, and open its review. Listen to a question with the read-aloud. Expected: each time the options stand in a new order with the correct one at another place than the time before, and they stand still while the feedback shows. Over all questions the correct option stands about as often at each place. The review shows the options as they stood in the exam, and the read-aloud reads them in the order of the screen.

```test
id: TC-APP-248
title: Answer options in a new order
verifies: SWR-APP-298, SYS-228
level: component
status: passed
```

### TC-APP-249 Steps and rounds after each other

Fill the steps of weak spots, warm-up, repetition and the first 20 questions of Din plan right after other practice, and after a pause of two hours. Take a round of road signs with two missed signs, and then the next one at once. Expected: the questions of the latest 20 come only when the others are too few, and after the pause they come as usual. The next round has no sign that the learner has just had right while there are others. It asks about the two missed ones after its other signs.

```test
id: TC-APP-249
title: Steps and rounds after each other
verifies: SWR-APP-299, SWR-APP-272, SYS-228
level: unit
status: passed
```

### TC-APP-250 Pages that show the study now

Open Home, Framsteg, Övning, Din plan, Prov, Teorikunskap and Vägmärken in turn with a few answers on the device. Go to another page, answer 40 questions, take an exam simulation, a check and a round of road signs, read a lesson and save a question, and come back. Repeat while the page shows, with the same study coming in from another device. Then leave the app in the background on Home and on Din plan over midnight. Expected: each time, the page says word for word what it says when the app starts anew on it, and it says something else than before.

```test
id: TC-APP-250
title: Pages that show the study now
verifies: SWR-APP-300, SYS-229
level: component
status: passed
```

## 5. AI coach

### TC-APP-028 Ask the coach

From a practice explanation and from an exam review in Arabic content, write a coach question, using the gateway's recorded model responses. Expected: 500 characters can be entered but not a 501st, and the request carries the question ID and the content language Arabic.

```test
id: TC-APP-028
title: Ask the coach
verifies: SWR-APP-035, SYS-029, SWR-APP-036, SYS-032
level: system
status: approved
```

### TC-APP-029 Streaming display

Feed the coach view a stream of five parts with 500 ms between them. Expected: the first part is shown when it arrives, and each further part is added to it.

```test
id: TC-APP-029
title: Streaming display
verifies: SWR-APP-037, SYS-036
level: component
status: passed
```

### TC-APP-030 Cited provisions

Get a recorded coach answer that cites two provisions. Expected: both provisions appear under the answer, and each opens its wording when tapped.

```test
id: TC-APP-030
title: Cited provisions
verifies: SWR-APP-038, SYS-030
level: system
status: approved
```

### TC-APP-031 AI notice and label

As a new learner, open the coach and ask two questions. Expected: the AI notice appears and must be acknowledged before the first question, it does not appear again, and both answers carry the AI label.

```test
id: TC-APP-031
title: AI notice and label
verifies: SWR-APP-039, SYS-035, SWR-APP-040
level: system
status: approved
```

### TC-APP-032 Coach questions left

With the daily limit set to 3, ask three coach questions. Expected: the count shows 2, 1 and 0, and after the third question the app says that the daily limit is reached.

```test
id: TC-APP-032
title: Coach questions left
verifies: SWR-APP-041, SYS-037
level: system
status: approved
```

### TC-APP-033 Coach unavailable

Make a coach question fail through flight mode, a gateway error, a reached cap and an AI timeout in turn. Expected: each time the app says that the coach is temporarily unavailable, and practice, exams and progress keep working.

```test
id: TC-APP-033
title: Coach unavailable
verifies: SWR-APP-042, SYS-040
level: system
status: approved
```

## 6. Study content

### TC-APP-034 Road sign library

Open the road signs of the test package, each of its groups, and each sign of the group. Expected: all signs of the package appear, grouped by category, each with its image, name and meaning in the content language shown.

```test
id: TC-APP-034
title: Road sign library
verifies: SWR-APP-043, SYS-041
level: system
status: approved
```

### TC-APP-035 Road sign practice

Take a round that asks for the name of a picture and one that asks for the picture of a name, and answer one question wrongly in each. Expected: every question offers four choices, and after a wrong choice the correct sign is shown with its name and meaning, beside the sign that the learner chose.

```test
id: TC-APP-035
title: Road sign practice
verifies: SWR-APP-044, SYS-042, SWR-APP-045, SWR-APP-046, SWR-APP-282
level: system
status: approved
```

### TC-APP-227 State of a road sign

Answer about a sign right from sign to name, right from name to sign, wrong, and twice in the same round, first wrong and then right. Expected: the sign goes from new to started and known, is missed after the wrong answer until a later round has it right, and only the first answer in a round counts. A group counts its signs in each state.

```test
id: TC-APP-227
title: State of a road sign
verifies: SWR-APP-270, SYS-042
level: unit
status: passed
```

### TC-APP-228 Repetition of a known road sign

Answer right both ways, and then right again each time the sign is due, before it is due, and after a mistake. Expected: the sign comes back after 1, 3, 8, 20 and 50 days, an early answer keeps the interval, and after a mistake the interval starts again at 1 day.

```test
id: TC-APP-228
title: Repetition of a known road sign
verifies: SWR-APP-271, SYS-042, SYS-022
level: unit
status: passed
```

### TC-APP-229 Signs of a round

Take the next round without answers, with missed signs, with six known signs that are due, with ten started signs, in a group of four signs, and when every sign is known. Expected: ten signs, or all of a small group, with the missed first, at most three that are due, and started and new signs in equal parts in the order of the package. Each sign comes from sign to name until it is right, and then from name to sign. A simulated learner without mistakes knows 31 signs after seven rounds.

```test
id: TC-APP-229
title: Signs of a round
verifies: SWR-APP-272, SWR-APP-273, SYS-042
level: unit
status: passed
```

### TC-APP-230 Choices and return of a road sign

Take 200 rounds with different random numbers, with signs that look alike, signs that the learner has mixed up and two signs with the same name, and answer one question wrong. Expected: each question has the right sign and three others, the mixed-up ones first and then those that look like it, never two with the same name, and the right one at every place. The missed sign comes back after three other signs, or last, with the same choices.

```test
id: TC-APP-230
title: Choices and return of a road sign
verifies: SWR-APP-274, SWR-APP-275, SYS-042
level: unit
status: passed
```

### TC-APP-231 Stored answers about road signs

Store answers about the signs of the test package, also when the clock goes back, about a sign that the package does not have, and in a store that an earlier version of the app made. Expected: each answer is an event with the sign, its version, the release, the direction, the chosen sign, the round and the time, in the order they were given. No event can change or go, none counts among the answers to the questions, and a sign outside the package is refused.

```test
id: TC-APP-231
title: Stored answers about road signs
verifies: SWR-APP-276, SYS-042
level: unit
status: passed
```

### TC-APP-232 Page of the road signs

Open Vägmärken from Home before the first answer, with one sign known, one on the way and one to practise again, and with every sign known. Expected: the card names the first group, then the number of signs to practise again with that sign first among the pictures, and then that the learner knows every sign, always with how many the learner knows. Each group shows its name, its typical sign and how many of its signs the learner knows, in the order of the package.

```test
id: TC-APP-232
title: Page of the road signs
verifies: SWR-APP-277, SWR-APP-278, SYS-041
level: system
status: passed
```

### TC-APP-233 Search of the road signs

Search for the beginning of a code, for a word that some names begin with and others hold, for a word of a meaning, for a translated name in Swedish and in the language shown, and for a word that no sign has. Expected: the hits come in the order of the requirement, each with its code, its group and its state, a hit opens the sheet of the sign, and the page says how many signs match, or that none does.

```test
id: TC-APP-233
title: Search of the road signs
verifies: SWR-APP-279, SYS-041
level: system
status: passed
```

### TC-APP-234 Group and sign

Open a group with signs in every state, the lesson from it, a sign, the signs after and before it with the buttons and with a swipe, a sign that the learner has mixed it up with, and the law. Expected: the card counts the signs in each state, and each picture has the symbol of its state. The sheet goes through the whole group and stops at the first and the last sign. The sign that the learner chose by mistake stands first among those that it is easily taken for, both signs stand side by side with their names and meanings, and Klar goes back to the sign.

```test
id: TC-APP-234
title: Group and sign
verifies: SWR-APP-280, SWR-APP-281, SWR-APP-282, SYS-041
level: system
status: passed
```

### TC-APP-235 Round of road signs and its end

Answer the first sign of a round wrong and all the others right, open the sign from the end, and start the next round. Then start the round of a group, close it without an answer, and close it after one. Expected: the missed sign comes back after three others with the words en gång till, and the end shows nine of ten right, the missed sign first with its new state, and how many signs the learner knows. A round without answers closes at once, and one with answers shows its end.

```test
id: TC-APP-235
title: Round of road signs and its end
verifies: SWR-APP-283, SWR-APP-275, SYS-042
level: system
status: passed
```

### TC-APP-236 Road signs on Home, in Din plan and after a check

Answer about a sign, come to know two and miss one, and look at Home each time. Open Din plan with a moment about signs and with one about none, and take the check of a moment about signs to its end. Expected: the door says how many signs are on the way, how many the learner knows, and how many the learner has to practise again. Din plan names the number of signs for the first moment and ten questions for the other. The end of the check leads to a round of the moment's signs, whose Klar leads to the book.

```test
id: TC-APP-236
title: Road signs on Home, in Din plan and after a check
verifies: SWR-APP-284, SWR-APP-285, SYS-042, SYS-216
level: system
status: passed
```

### TC-APP-036 The book and the way from a question

Without a network, open Boken in the test package and the lesson of one of its moments. Then answer a practice question whose knowledge point belongs to another moment, and tap the link under the explanation. Expected: the book lists the test areas in their order, each with its moments in the order of the book, and opens the lesson from the device. The link opens the lesson of the question's moment with one tap.

```test
id: TC-APP-036
title: The book and the way from a question
verifies: SWR-APP-047, SYS-043, SYS-205, SWR-APP-048, SYS-044
level: system
status: approved
```

### TC-APP-037 Planned test date

Set a planned test date, change it and remove it. Expected: each change is saved and shown at once.

```test
id: TC-APP-037
title: Planned test date
verifies: SWR-APP-049, SYS-045, SYS-052
level: component
status: approved
```

### TC-APP-038 Daily goal

Give the core a learner with 910 minutes left in the plan and a planned test date 40 days ahead. Then give it 800 minutes left; nothing left with the test 10 days ahead; 900 minutes left with the test 2 days ahead; 300 minutes left on the test day; the learner provklar with 910 minutes left and the test 40 days ahead; and no test date. Then let the minutes left change during a day, start a new day, and move the test date. Expected: the daily goal is 25 minutes, then 20, 10, 120, 120, 10 and 15. It holds while the minutes left change during the day, and it is recomputed at the first start of the new day and when the test date moves.

```test
id: TC-APP-038
title: Daily goal
verifies: SWR-APP-050, SYS-045
level: unit
status: passed
```

### TC-APP-039 Study reminders

Turn on reminders at 18:00 with a study plan, and start a session at 10:00 on one of the planned days. Expected: a local notification is scheduled at 18:00 on each planned day, and the one for the day with the session is cancelled.

```test
id: TC-APP-039
title: Study reminders
verifies: SWR-APP-051, SYS-046
level: system
status: approved
```

### TC-APP-040 Video media

Open a test question with a video and an explanation with a video block. Expected: both videos play, pause and open in full screen.

```test
id: TC-APP-040
title: Video media
verifies: SWR-APP-052, SYS-047
level: system
status: approved
```

## 7. Reports from learners

### TC-APP-041 Error report

In flight mode, report an error with the category "wrong answer" and a comment, then reconnect. Expected: the comment takes 500 characters but not a 501st, the report is kept on the device, and the API receives it at the next sync with the question ID, the content version and the content language shown.

```test
id: TC-APP-041
title: Error report
verifies: SWR-APP-053, SYS-048, SWR-APP-054
level: system
status: approved
```

### TC-APP-042 Resolution notice

Mark a learner's report as fixed in the admin and start the learner's app twice. Expected: a notice with the question and the outcome is shown at the first start only.

```test
id: TC-APP-042
title: Resolution notice
verifies: SWR-APP-055, SYS-050
level: system
status: approved
```

### TC-APP-043 Official result report

Set the planned test date to yesterday, start the app and report a failed first attempt for car B. Expected: the app asks for the result at the first start after the date, and the API receives the date, category, attempt number, result and the readiness estimate on the test date.

```test
id: TC-APP-043
title: Official result report
verifies: SWR-APP-056, SYS-051, SWR-APP-057, SYS-052
level: system
status: approved
```

## 8. Languages

### TC-APP-044 Interface language

Start the app on a device set to Somali, then on a device set to German, and change the language to Arabic in the settings. Expected: the app starts in Somali and in Swedish respectively, and shows every text in Arabic after the change.

```test
id: TC-APP-044
title: Interface language
verifies: SWR-APP-058, SYS-053
level: system
status: approved
```

### TC-APP-045 Missing translation fails the build

Remove one Somali text and one Arabic plural form from the translation files and run the build. Then put a new Swedish text on the list of those that wait for their translation, and last translate it without taking it off the list. Expected: the build fails and names both keys, it passes and names the text that waits, and it fails until the text is off the list.

```test
id: TC-APP-045
title: Missing translation fails the build
verifies: SWR-APP-059, SYS-053
level: unit
status: passed
```

### TC-APP-046 Right-to-left

Use Arabic as the interface language, then show Arabic content with English as the interface language. Expected: every screen is mirrored with direction-dependent icons flipped, and Arabic content is right-aligned in both cases.

```test
id: TC-APP-046
title: Right-to-left
verifies: SWR-APP-060, SYS-055, SWR-APP-061, SYS-056
level: system
status: approved
```

### TC-APP-047 Language switch per question

Choose Swedish as the interface language and Somali as the secondary language. Answer a question, switch it, and switch it back. Expected: the question, the options and the explanation change to Somali with one action and back to Swedish with the next, and the given answer stays selected.

```test
id: TC-APP-047
title: Language switch per question
verifies: SWR-APP-062, SYS-056
level: system
status: approved
```

### TC-APP-048 Two languages side by side

Choose Swedish as the interface language and English as the secondary language, and turn on both languages at once. Expected: the question and its options appear in both languages, English below Swedish.

```test
id: TC-APP-048
title: Two languages side by side
verifies: SWR-APP-063, SYS-057
level: system
status: approved
```

### TC-APP-111 Secondary language

With Swedish as the interface language, open a question with no secondary language chosen, then choose English as the secondary language, then Arabic. Expected: without a secondary language the question has no language switch; the settings offer English, Arabic and Somali but not Swedish; choosing Arabic replaces English; and the switch on the question offers Swedish and Arabic only.

```test
id: TC-APP-111
title: Secondary language
verifies: SWR-APP-145, SWR-APP-062
level: integration
status: passed
```

## 9. Read-aloud

### TC-APP-049 Read-aloud with device voices

On a device with Swedish and English voices but no Arabic voice, use read-aloud in Swedish, English and Arabic. Expected: the question, each option and the explanation are read in Swedish and English, and for Arabic the app explains how to install a voice instead of reading with another language's voice.

```test
id: TC-APP-049
title: Read-aloud with device voices
verifies: SWR-APP-064, SYS-059, SWR-APP-065
level: system
status: approved
```

### TC-APP-050 Somali audio and speed

Use read-aloud on a Somali question at speeds 0.75 and 1.5, and on a Swedish question at 1.25. Expected: the Somali audio files of the shown content version play, and both kinds of reading follow the chosen speed.

```test
id: TC-APP-050
title: Somali audio and speed
verifies: SWR-APP-066, SYS-059, SWR-APP-067, SYS-060
level: system
status: approved
```

### TC-APP-051 Somali audio offline

Download the Somali audio of the test package, then use read-aloud in flight mode. Expected: the size is shown before the download, and the audio plays without a connection.

```test
id: TC-APP-051
title: Somali audio offline
verifies: SWR-APP-068, SYS-061
level: system
status: approved
```

## 10. Accessibility

### TC-APP-052 Accessibility audit

Before each delivery, go through every screen with TalkBack and the automated accessibility checks, and from the launch also with VoiceOver, against the WCAG 2.2 A and AA criteria as applied by EN 301 549 clause 11. Expected: no open failure, and the result is recorded in the delivery's test report.

```test
id: TC-APP-052
title: Accessibility audit
verifies: SWR-APP-069, SYS-062
level: review
status: approved
```

### TC-APP-053 Accessible names and touch targets

Run the automated accessibility checks over every component in each of its states. Expected: every interactive element has an accessible name, role and state, and a touch target of at least 44 by 44 dp.

```test
id: TC-APP-053
title: Accessible names and touch targets
verifies: SWR-APP-070, SYS-062, SWR-APP-071
level: component
status: passed
```

### TC-APP-054 Image text alternatives

With TalkBack on, move through a question with image options and a question whose image is needed to answer. Expected: TalkBack reads the text alternative from the content for each image.

```test
id: TC-APP-054
title: Image text alternatives
verifies: SWR-APP-072, SYS-063
level: system
status: approved
```

### TC-APP-055 Text size 200%

Set the system text size to 200% and go through every screen. Expected: all text scales, and all content and functions stay reachable.

```test
id: TC-APP-055
title: Text size 200%
verifies: SWR-APP-073, SYS-064
level: system
status: approved
```

### TC-APP-056 Appearance setting

Switch the system between light and dark, then choose dark in the app and switch the system to light. Expected: the app follows the system until the learner chooses, and keeps the learner's choice afterwards.

```test
id: TC-APP-056
title: Appearance setting
verifies: SWR-APP-074, SYS-065
level: system
status: approved
```

### TC-APP-057 Contrast

Measure the contrast of every text and control boundary on every screen in both appearances. Expected: all values meet the WCAG 2.2 AA contrast ratios.

```test
id: TC-APP-057
title: Contrast
verifies: SWR-APP-075, SYS-065, SYS-062
level: review
status: approved
```

## 11. Offline use and sync

### TC-APP-058 Offline package

Install the test package, switch to flight mode, and use practice, an exam simulation, explanations, road signs, theory and progress. Expected: everything works without a connection.

```test
id: TC-APP-058
title: Offline package
verifies: SWR-APP-076, SYS-066
level: system
status: approved
```

### TC-APP-059 Answers as events

Answer a question and inspect the local store before the feedback appears. Expected: an event with an ID made on the device, the question ID, the content version, the answer and the time is already stored, and the store refuses any change to it.

```test
id: TC-APP-059
title: Answers as events
verifies: SWR-APP-077, SYS-067
level: unit
status: passed
```

### TC-APP-060 Event upload

Answer 50 questions offline, reconnect, and make the test backend drop the confirmation of the first upload. Expected: all events reach the API, an event is marked confirmed only after the API has confirmed it, and the repeated upload stores no event twice.

```test
id: TC-APP-060
title: Event upload
verifies: SWR-APP-078, SYS-067, SWR-API-006
level: integration
status: passed
```

### TC-APP-061 Offline access period

Check access with the last entitlement check 29 and 31 days ago, and with an access period that ended yesterday. Expected: the package is usable at 29 days, locked at 31 days, and locked after the end of the access period whatever the check.

```test
id: TC-APP-061
title: Offline access period
verifies: SWR-APP-079, SYS-068
level: unit
status: approved
```

### TC-APP-062 Package size

Install the car B package in each content language and measure its storage without audio. Expected: at most 150 MB per language.

```test
id: TC-APP-062
title: Package size
verifies: SWR-APP-080, SYS-069
level: analysis
status: approved
```

## 12. Accounts and sign-in

### TC-APP-063 Email sign-in

Enter the email address of an invited tester, then the code from the test mailbox. Expected: the tester is signed in, and a second use of the same code is refused.

```test
id: TC-APP-063
title: Email sign-in
verifies: SWR-APP-081, SYS-157, SYS-073, SWR-API-009
level: system
status: approved
```

### TC-APP-064 Terms before account creation

Start sign-up as a new tester and try to continue without accepting the terms, then accept them; later open the privacy notice from the settings. Expected: no account is created before the terms are accepted, and the current notice and terms open from the settings.

```test
id: TC-APP-064
title: Terms before account creation
verifies: SWR-APP-082, SYS-144, SWR-APP-083
level: system
status: approved
```

### TC-APP-119 S02 follows its design

On the reference Android device and on an iPhone, on a small and on a large phone, open the sign-in from the tour, once in each of the four interface languages. Expected: S02 matches its screenshots in `docs/06-ux/mockups/02-sign-in` and the UX specification, S02. The tour's wave stands still at its place with a round back button on it. Right under the wave stand the title with a small still picture of a sent letter beside it, the explanation, the email field with its label, the acceptance of the terms and the two links, a little lower on a tall phone. Skicka kod stands where Kom igång stood, and Prova gratis utan konto where the dots stood. The field offers the email keyboard and the phone's autofill of the address. Skicka kod is always enabled: with an invalid address or terms that are not accepted, a tap shows each error in words at its field, moves neither the picture nor the title, and sends nothing. While it sends, the button says Skickar kod and takes no second tap. Without a connection, or after too many codes, a line above the button says why, and the field keeps what the learner wrote. With the keyboard open, the content scrolls so that the field and the box show, and the button rides on the keyboard. From the tour, the content comes in with the tour's page motion while the wave and the button stand still and the button's label changes in two halves. With the system setting to remove animations, the content only fades. Nothing is cut and nothing scrolls at the normal text size, and at 200 % text size the screen keeps all its content and functions and scrolls. In Arabic the screen is mirrored. TalkBack reads each control with its name, role and state, and skips the picture.

```test
id: TC-APP-119
title: S02 follows its design
verifies: SWR-APP-081, SWR-APP-082
level: system
status: approved
```

### TC-APP-120 S03 follows its design

On the reference Android device and on an iPhone, on a small and on a large phone, ask for a code in S02, once in each of the four interface languages, with an invited tester's address or with the test server of a development build (D-137). Expected: S03 matches its screenshots in `docs/06-ux/mockups/02-sign-in` and the UX specification, S03. The wave, the round back button, the title line and the picture box stand exactly where S02 has them, and the picture is an open envelope whose letter shows the code as a row of six stars. Under the title stand the explanation with the address, six cells in two groups of three, a small timer that counts down the 10 minutes of the code, Logga in with room above it, and under it the advice to look in the spam folder with an icon. Ändra adress and the wait for a new code stand where the tour's dots stood. The field offers the number keyboard, the phone's autofill of the code and a pasted code, and the sixth digit signs in. With the number keyboard open, the title stays where it stood and the button stays clear of the keyboard. Logga in is always enabled: without six digits it says under the cells what is missing. A wrong code turns the cells red, shakes them once, says under the cells what happened and what to do, and lets a new code go out at once, and a tap on the cells empties them. A blocked code, and a code whose 10 minutes have passed, are said in words under the cells, and the button then sends a new code. Otherwise a new code can be sent 60 seconds after the last one, and the link counts down until then. Without a connection, a line under the cells says so. The right code turns the cells green one after another and shows Du är inloggad., and after one second the app shows the locked function that the learner came from, or Home. The right code and a wrong code each give one haptic. From S02, the content comes in with the tour's page motion while the wave and the back button stand still. With the system setting to remove animations, the shake and the movement are left out, and only the fades and the colours remain. Nothing is cut and nothing scrolls at the normal text size, and at 200 % text size the screen keeps all its content and functions and scrolls. In Arabic the screen is mirrored, while the cells read from left to right. TalkBack reads the field, the button and the links with their names, roles and states, and skips the cells and the picture.

```test
id: TC-APP-120
title: S03 follows its design
verifies: SWR-APP-081
level: system
status: approved
```

### TC-APP-121 S31 follows its design

On the reference Android device and on an iPhone, on a small and on a large phone, sign in in Swedish with an address that has no account (D-139). Expected: one second after Du är inloggad., S31 comes in whole, with no empty frames, and matches its screenshots in `docs/06-ux/mockups/03-new-learner` and the UX specification, S31. The welcome shows Kul att ha dig här. with the blank licence card on its hill, Börja, and Svara senare where the tour's dots stood, and has no back button. The five questions keep the wave, the title line and the picture box of the sign-in, and from question 2 on the round back button, and in the picture box the learner's card stands in a ring that fills by a fifth with each question, while the row at the bottom shows Hoppa över and Fråga 1 av 5 to Fråga 5 av 5. The name field opens the letter keyboard when its page has come in, and the button stays above the keyboard. The picture offers the initial and eight drawn pictures. The licence offers the six packages, with car B chosen and the others marked as coming and not selectable. The level offers three choices, none chosen. The test opens the app's own calendar in a sheet, the same on Android and on the iPhone, at the current month with today ringed, and the days before today cannot be chosen. A tap on a day chooses it, and Klar, where Fortsätt stands, closes the sheet. The test also offers the choice that the test is not booked yet. Each answer appears on the card at once, and the card shows the car of licence B inside its frame. The end greets the learner by the chosen name, names the licence and the days left to the test, or says to book the test when it is not booked, turns on the card's green check with one haptic, and Till hemskärmen opens Home, or the locked function that the learner signed in from. Back returns to the question before with its answer kept and stops at the first question, where the phone's Back does what Hoppa över does, and Fortsätt without an answer goes on. The first Svara senare or Hoppa över opens a sheet that says why S31 asks. Its Svara nu goes from the welcome to the first question and on a question stays there, and its link opens Home. After that, Hoppa över opens Home at once. The questions not answered keep their defaults: the initial, or a plain picture without a name, car B, from the basics and no test date. Closing the app during the questions and starting it again opens Home with the answers given so far, and S31 never shows again for the account. With the system setting to remove animations, the ring and the card change without movement, and only the fades remain. Nothing is cut and nothing scrolls at the normal text size, and at 200 % text size every page keeps its content and functions and scrolls. TalkBack reads every field, choice, button and day of the calendar with its name, role and state, reads the progress as Fråga 2 av 5, and Back closes an open sheet.

```test
id: TC-APP-121
title: S31 follows its design
verifies: SWR-APP-154, SWR-APP-155, SYS-177
level: system
status: approved
```

### TC-APP-122 Greeting by the chosen name

On a device without the learner's data, sign in with an account whose learner chose the name Amina, and then with an account that has no chosen name. Expected: the right code makes S03 say Välkommen tillbaka, Amina. for the first account and Du är inloggad. for the second, and neither gets S31.

```test
id: TC-APP-122
title: Greeting by the chosen name
verifies: SWR-APP-156
level: system
status: approved
```

### TC-APP-123 Change the answers in the settings

In the settings of a development build with a second content package, change the name, the picture, the licence package and the level, and set, change and remove the planned test date. Expected: each change shows at once wherever the app shows that answer, the planned test date can be removed, and a second device of the account shows the changes after its next sync.

```test
id: TC-APP-123
title: Change the answers in the settings
verifies: SWR-APP-157, SWR-APP-049
level: system
status: approved
```

### TC-APP-124 Start from the level

With three new accounts, answer the level with Jag har precis börjat, Jag har pluggat en del and Jag gör provet snart, and with a fourth, skip the questions. Expected: Home offers as the first step the plan's first moment, practice with questions from all test areas, and an exam simulation, and for the fourth account the plan's first moment.

```test
id: TC-APP-124
title: Start from the level
verifies: SWR-APP-158, SYS-179
level: system
status: passed
```

### TC-APP-065 Credentials in secure storage

Inspect the code and a device backup of the pilot build. Expected: session tokens are stored only through expo-secure-store and appear in no file of the local store, no log and no crash report.

```test
id: TC-APP-065
title: Credentials in secure storage
verifies: SWR-APP-084, SYS-150
level: review
status: approved
```

### TC-APP-066 Restore on a new device

Sign in on a fresh emulator as a test learner with 20,000 answer events, over a connection throttled to 10 Mbit/s. Expected: entitlements, settings and progress are shown within 60 seconds of sign-in.

```test
id: TC-APP-066
title: Restore on a new device
verifies: SWR-APP-085, SYS-074, SWR-API-066
level: system
status: approved
```

### TC-APP-067 Same data on two devices

Sign in on two emulators, answer questions and change a setting on the first. Put the second in the background and bring it back. Expected: the second shows the answers and the setting within 60 seconds while in the foreground, and starts a sync within 2 seconds of returning.

```test
id: TC-APP-067
title: Same data on two devices
verifies: SWR-APP-086, SYS-077, SWR-APP-087, SWR-API-065
level: system
status: approved
```

### TC-APP-068 Change of email address

Change the email address to a new test address and enter a wrong code, then the right code. Expected: the address changes only after the right code, and the old address receives a notice.

```test
id: TC-APP-068
title: Change of email address
verifies: SWR-APP-088, SYS-078, SWR-API-015
level: system
status: approved
```

### TC-APP-069 eID sign-in

Not run: SWR-APP-089 is deprecated, because no eID is needed (D-203). The test case stays for traceability. Sign in with eID against the local OIDC test server. Expected: the app opens the platform's authentication session, returns signed in, and stores only the API's session, with no eID broker token on the device.

```test
id: TC-APP-069
title: eID sign-in
verifies: SWR-APP-089, SYS-070, SYS-073, SWR-API-017
level: system
status: approved
```

### TC-APP-070 Signed-in devices

Sign in on two devices and sign out the second from the first while the second has unconfirmed answers. Expected: the list shows both devices with name, platform and last use, the second shows the sign-in screen, and its unconfirmed answers are uploaded when the same account signs in again.

```test
id: TC-APP-070
title: Signed-in devices
verifies: SWR-APP-090, SYS-075, SWR-APP-091, SYS-076, SWR-API-025
level: system
status: approved
```

### TC-APP-071 Guardian role

Sign in as a guardian linked to a test learner. Expected: the app shows only progress per test area, the readiness estimate, exam results and the study plan, and offers no study function.

```test
id: TC-APP-071
title: Guardian role
verifies: SWR-APP-092, SYS-083, SWR-API-032, SYS-081
level: system
status: approved
```

### TC-APP-072 Invite and revoke a guardian

Invite a guardian by email, then revoke the access while the guardian is signed in. Expected: the invitation is listed and emailed, and after the revocation the guardian's next request gets no learner data.

```test
id: TC-APP-072
title: Invite and revoke a guardian
verifies: SWR-APP-093, SYS-081, SWR-APP-094, SWR-API-030, SYS-082
level: system
status: approved
```

### TC-APP-073 Free tier without an account

Install the app and use it without signing in. Expected: the five free practice questions, the free exam simulation of ten questions in seven minutes, the first three moments, the first group of road signs and the first traffic situation of each place of the simulator are open, and progress is stored on the device. Everything else is shown as locked, the coach and Framsteg too. A press on a locked function opens a popup that says what opens it. For the coach and Framsteg, its Logga in opens the sign-in and shows that function after the sign-in. For the rest, Se Hela vägen opens the offer, whose way to the sign-in shows that function after the sign-in to an account with access.

```test
id: TC-APP-073
title: Free tier without an account
verifies: SWR-APP-095, SYS-080, SWR-APP-096, SYS-095, SWR-APP-152
level: system
status: passed
```

### TC-APP-074 Free progress kept

Answer the five free practice questions and take the free exam without an account, then sign in. Expected: the answers appear in the account once, also on a second device.

```test
id: TC-APP-074
title: Free progress kept
verifies: SWR-APP-097, SYS-096, SWR-API-063
level: system
status: passed
```

### TC-APP-118 Try without an account

Open the sign-in without an account, from the tour and from the popup of a lock. Expected: at the foot of the sign-in, where the tour's dots stood, a visible button offers to try for free without an account. Screen readers announce it as a button, and it leads to the free version, whose Home says once in a popup what is free.

```test
id: TC-APP-118
title: Try without an account
verifies: SWR-APP-153, SYS-080
level: system
status: passed
```

### TC-APP-218 Own study of each account

On one phone, practise without an account, sign in with a first account and then with a second. Let each answer questions and the first questions about itself, and go back and forth between them. Expected: the first account takes over what was done without an account. The second starts with an empty study and gets the first questions, and neither ever meets the other's answers, plan, name or picture. Each finds its study as it left it, also after a change of its address. After a sign-out, the study of the last account shows.

```test
id: TC-APP-218
title: Own study of each account
verifies: SWR-APP-268, SWR-APP-097
level: component
status: passed
```

### TC-APP-219 Every page to every kind of learner

In a development build without the API's address, open every page of the app without an account, with an account of the free version and with Hela vägen. Expected: each page shows what that learner may open, or the page or popup that says what opens it. Without an account, no more opens than the free tier. The test reads the pages from the folder of the routes, so a page that it does not know fails.

```test
id: TC-APP-219
title: Every page to every kind of learner
verifies: SWR-APP-100, SWR-APP-096, SWR-APP-095, SWR-APP-262
level: component
status: passed
```

### TC-APP-220 Lock explained

Press the locks of Home, Framsteg, Övning, Prov, Teorikunskap, Vägmärken and the coach, without an account and with the free version. Press Inte nu, and then the way on, and sign in with an account that has access and with one that has not. Expected: each press opens a popup over the page, which says what is locked and whether an account or Hela vägen opens it. Inte nu closes it, and the page stays. What an account opens leads to the sign-in and then to what the learner chose. What Hela vägen opens leads to the offer, with or without an account. After a sign-in from the offer, the learner comes to what they chose when the account has access, and otherwise back to the offer.

```test
id: TC-APP-220
title: Lock explained
verifies: SWR-APP-262, SWR-APP-152
level: component
status: passed
```

### TC-APP-221 What the free version holds

Start the app without an account, close the popup on Home and start it again. Then do the same with an account of the free version, and start it with Hela vägen. Expected: the popup comes once without an account and once for the account, with the free questions, the free exam, the free moments and the free road signs, and for the account the coach's questions of a day. It takes no tap in its first half second, and never comes with Hela vägen. Fortsätt closes it, and the other way leads to the sign-in, or for the account to Hela vägen.

```test
id: TC-APP-221
title: What the free version holds
verifies: SWR-APP-265, SWR-APP-260
level: component
status: passed
```

### TC-APP-222 Free version used up

In the free version, answer some of the free questions and start a new session, answer the last one and ask for more. Then submit the free exam and start another. Expected: a session asks each free question once and goes on with those that are left. After the last one, the button leads to the result, and a moment later a popup says that the free questions are used up, with Inte nu. The next session and the next free exam open the popup first, which lets the learner do the same ones again. A session of the learner's own mistakes starts without it.

```test
id: TC-APP-222
title: Free version used up
verifies: SWR-APP-264
level: component
status: passed
```

### TC-APP-223 Free version and Hela vägen in numbers

Open the popup of each lock with the test package. Open Övning before and after some of the free questions, the result of a free exam, and Framsteg. Expected: each popup shows what both versions hold, with the numbers of the release. Övning counts the free questions with an answer out of the free ones, the result of a free exam leads on to the whole exam, and Framsteg says that Hela vägen shows the chance to pass.

```test
id: TC-APP-223
title: Free version and Hela vägen in numbers
verifies: SWR-APP-263, SWR-APP-213, SWR-APP-033
level: component
status: passed
```

### TC-APP-224 Plan in the free version

In the free version, finish the free moments, the free questions and the free exam with a mistake, one after the other, and look at Home and Din plan each time. Expected: both lead to the mistakes first, and then to what is free and left to do, with its real numbers. When nothing is left, they show the next step of the plan with a lock and Ingår i Hela vägen, the button says Lås upp, and it opens the popup of the lock. The head of Home says that Hela vägen shows the likely score.

```test
id: TC-APP-224
title: Plan in the free version
verifies: SWR-APP-266, SWR-APP-175
level: component
status: passed
```

### TC-APP-225 Free road signs

Open the road signs, their library and their practice, without an account and with the free version, with the test package and with one whose first category has no signs. Expected: the first category that has signs is open, the others show a lock with the way to all of them, and a practice asks about the free signs only. With Hela vägen, every category is open.

```test
id: TC-APP-225
title: Free road signs
verifies: SWR-APP-267, SYS-226
level: component
status: passed
```

### TC-APP-226 Accounts of the test server

In a development build without the API's address, sign in with haidar@test.se, saif@test.se, test_tp@test.se and another address, with the code 123456. Sign out and in again, also after a restart of the app. Expected: the three open the whole package, and the other gets the free version. The first sign-in of an address asks the first questions, and later ones do not.

```test
id: TC-APP-226
title: Accounts of the test server
verifies: SWR-APP-269, SYS-095
level: component
status: passed
```

### TC-APP-075 School link

Accept a school's link as a learner, then remove it. Expected: the school sees the learner's progress only while the link is accepted.

```test
id: TC-APP-075
title: School link
verifies: SWR-APP-098, SWR-API-079, SYS-128, SYS-127
level: system
status: approved
```

### TC-APP-117 Welcome tour

On the reference Android device and on an iPhone, a small and a large screen, install the app anew and start it, once in each of the four interface languages. Expected: after the launch screen, the welcome tour shows page 1 of 4, with the crossroads below the raised blue wave, as drawn in `docs/06-ux/mockups`. Each picture fills the space between the wave and the title, larger on the larger screen and smaller on the smaller, and on a screen of the size of an iPhone 15 its texts read at least at the size of the drawings. The titles stand at the same height on pages 1 to 3, and on page 4 above Get started. Skip, the dots and Next stand in one row at the bottom of pages 1 to 3, and on page 4 the dots stand at the same place under Get started. Next and a swipe move to the next page, also from page 3 to page 4, and in Arabic the pages run from right to left. While the pages move, each page moves as one piece with its picture and its texts, beside the next page and never over it: the page that leaves fades out and shrinks a little, the page that comes fades in and grows, and halfway both show, so that the screen is never empty. The long dot follows the finger, and Skip and Next fade out where they stand while Get started fades in. With the system setting to remove animations, the pages only fade. Page 2 shows a practice question with the right answer in green and the law, page 3 the learner's question to the coach and the coach's answer, marked as made by AI, and page 4 the six packages, of which car is here now. A soft blue label names what each page shows: Körkortsteori above the crossroads, and at the right, between the wave and the page, Scenariofrågor on page 2, Skräddarsydd coach with the coach's picture on page 3 and Allt i en app on page 4. The labels of pages 2 to 4 fade out early in a swipe and never touch the wave. Skip on pages 1 to 3, and Get started on page 4, open the email sign-in in place: the page leaves as it does for the next page, while the wave stands still, and on page 4 Get started stays where it stands and becomes the button that sends the code. Back on the sign-in returns to the page, and Prova gratis utan konto on it shows the home screen. No page moves up or down and no text is cut at the normal text size, and at 200 % text size every page shows all its content, and scrolls where it is taller than the screen. TalkBack reads each picture as one image with its description, the page number and each button, and announces the new page. The next start shows the home screen. A development build offers Show the tour again in the settings, which shows the tour as at the first start without a new install, and a production build does not.

```test
id: TC-APP-117
title: Welcome tour
verifies: SWR-APP-151
level: system
status: approved
```

## 13. Purchases and access

### TC-APP-076 Pilot checkout

Not run in the pilot: the pilot takes no payments (D-145), so this test runs before the launch. SWR-APP-099 and SWR-WEB-003 are deprecated, because the app no longer opens the web checkout (D-204) and the pilot has no test payments. With a checkout token of the API, buy car B for 3 months in the web checkout with the Mollie test card. Expected: the web checkout accepts the token, and the entitlement reaches the app after payment.

```test
id: TC-APP-076
title: Pilot checkout
verifies: SWR-APP-099, SYS-088, SYS-160, SWR-WEB-002, SWR-WEB-003
level: system
status: approved
```

### TC-APP-115 Checkout from the app

Not run: SWR-APP-099 is deprecated, because the app no longer opens the web checkout (D-204), and TC-APP-255 tests what the app says instead. The test case stays for traceability. With a stand-in for the API and the browser, sign in, open Premium from the settings and choose Skaffa premium. Repeat from the popup of a lock, while the API takes no payments, without a connection, after the session has ended, and with an address from the API that is not https or has no token in its fragment. Expected: the screen shows the last day of the access, or that the account has the free version. The app asks the API for a checkout token with the session, and opens the address that the API returns in the browser, with the token in its fragment. Otherwise it opens nothing, and says that premium cannot be bought yet, that the learner must sign in again, or that the server cannot be reached.

```test
id: TC-APP-115
title: Checkout from the app
verifies: SWR-APP-099
level: integration
status: approved
```

### TC-APP-077 Access from entitlements only

Give the app's access check an invitation entitlement, a web purchase, a store purchase and an expired entitlement. Expected: access follows only validity, whatever the source.

```test
id: TC-APP-077
title: Access from entitlements only
verifies: SWR-APP-100, SYS-090, SYS-159
level: unit
status: passed
```

### TC-APP-078 In-app purchase

Buy a package in the Google Play test environment and in App Store sandbox with test accounts. Expected: the products are offered as a consumable and a non-renewing subscription, the purchase carries the account's purchase ID, the API verifies it before the entitlement, and the App Store transaction is finished only after the API's confirmation.

```test
id: TC-APP-078
title: In-app purchase
verifies: SWR-APP-101, SYS-089, SWR-APP-102, SWR-APP-103, SWR-API-045, SWR-API-046, SYS-090
level: system
status: approved
```

### TC-APP-079 Information and consent before an in-app purchase

Start an in-app purchase and try to continue without the consent. Expected: the access period, its last day, that it is never renewed, the price, the guarantee with the way to its conditions and the withdrawal information are shown before the payment sheet, the payment sheet does not open without the consent, and the API stores the consent with the purchase.

```test
id: TC-APP-079
title: Information and consent before an in-app purchase
verifies: SWR-APP-104, SYS-091, SWR-APP-105, SYS-092
level: system
status: approved
```

### TC-APP-080 No web checkout in store builds

Search the store build's code and texts for checkout links and web prices. Expected: none are found.

```test
id: TC-APP-080
title: No web checkout in store builds
verifies: SWR-APP-106
level: review
status: approved
```

### TC-APP-081 Access end notice

Give a learner an entitlement that ends in 8 days, then move the clock 1 day ahead. Expected: the settings show the last day, the popup on Home comes once from 7 days before the end, and a local notification is scheduled for that day when notifications are allowed.

```test
id: TC-APP-081
title: Access end notice
verifies: SWR-APP-107, SYS-086, SWR-APP-108, SWR-APP-109
level: system
status: approved
```

### TC-APP-082 Session events

Run three study sessions of known length on two days. Expected: start and end events with the package are stored and synced, and the API's engagement log shows the study time per day.

```test
id: TC-APP-082
title: Session events
verifies: SWR-APP-110, SWR-API-055, SYS-098
level: unit
status: approved
```

### TC-APP-083 Guarantee claim

Claim the guarantee inside and outside the claim period of the conditions. Expected: the claim with the test date reaches the API inside the period and is refused outside it.

```test
id: TC-APP-083
title: Guarantee claim
verifies: SWR-APP-111, SYS-100, SWR-API-058
level: system
status: approved
```

### TC-APP-251 Access period that fits and its last day

Ask the core for the access period with the test 0, 1, 21, 22, 77, 78 and 300 days ahead, on a day that has passed and without a test date, and for the last day of 1, 3 and 12 months from the middle of a month, from 31 January, 30 November and 31 August, and from 29 February. Expected: 1 month up to 21 days, 3 months up to 77 days, 12 months after that, and 3 months without a test date ahead. The last day is the same day of the later month, or the last day of a month that lacks it, as in the API.

```test
id: TC-APP-251
title: Access period that fits and its last day
verifies: SWR-APP-302, SWR-APP-303, SYS-230
level: unit
status: passed
```

### TC-APP-252 Access periods and the test date on the offer

Open the offer with the test in 9, 47 and 200 days, on a day that has passed, today and without a test date. Choose each access period, and set, change and remove the test date at the flag. Leave the page open over midnight. Expected: the three access periods stand with the prices 199, 349 and 599 kr, and the one that fits is chosen and marked. The offer says the last day of the chosen one and how many days after or before the test it ends, and the road ends before the flag when it is too short. A new test date changes what fits and is the plan's too. Without a test date the flag asks for it, and nothing is said about how far a period lasts. The day after, the last day has moved one day.

```test
id: TC-APP-252
title: Access periods and the test date on the offer
verifies: SWR-APP-301, SWR-APP-302, SWR-APP-304, SWR-APP-305, SYS-084, SYS-231
level: component
status: passed
```

### TC-APP-253 What access opens and the guarantee

Open the offer with the test package and with a package without road signs, and open the terms of the guarantee. Expected: each part stands with its number from the release and the coach with its questions of a day, the road signs only when the package has them, and nothing about the free version. The guarantee says 60 more days, and its sheet says in three steps when it holds and what the learner does.

```test
id: TC-APP-253
title: What access opens and the guarantee
verifies: SWR-APP-306, SWR-APP-307
level: component
status: passed
```

### TC-APP-254 From a lock through the offer to the sign-in and back

Without an account, press a lock of Övning and Se Hela vägen, choose 12 months and go on. Sign in with an account that has the free version. Repeat with an account that has access, from the offer's quiet way to the sign-in, and once more from the offer opened without a lock. Leave the sign-in without signing in. Expected: the sign-in comes only after the choice, and the offer then has 12 months chosen. With access, the learner comes to what the lock had stopped, or to the page that shows their access. Back from the sign-in leads to the offer as it was.

```test
id: TC-APP-254
title: From a lock through the offer to the sign-in and back
verifies: SWR-APP-308, SWR-APP-152
level: component
status: passed
```

### TC-APP-255 Purchase not open yet

Open the offer in a build with the API's address that can take no purchase, without an account, with the free version and with access, and press its button and Återställ köp. Expected: the page can be read as a whole and the access periods can be chosen. A row says that the purchase opens when Teoriproffs is launched, the button leads back to where the learner came from, and neither the page nor its button leads to a payment or to the web. With access, nothing offers more time.

```test
id: TC-APP-255
title: Purchase not open yet
verifies: SWR-APP-309
level: component
status: passed
```

### TC-APP-256 What the learner buys, and the consent

Choose an access period on the offer with an account, open the terms of the guarantee from the sheet and close them, and press the button of the sheet without the box, with it, and Inte nu. Expected: the sheet says the access period, its last day, that it never renews, the guarantee and the price with VAT. The box is not ticked beforehand. Without it, a row under the box says what is missing, and no purchase starts. With it, the purchase starts with the access period and the consent. Inte nu goes back to the offer, with the same access period chosen.

```test
id: TC-APP-256
title: What the learner buys, and the consent
verifies: SWR-APP-104, SWR-APP-105
level: component
status: passed
```

### TC-APP-257 Purchase that stops or waits

On the test server, let a purchase be cancelled, be declined, find no connection and wait for approval, and approve the one that waits. Start the app again while it waits. Expected: the first three come back to the sheet with one row that says what happened and that nothing has been charged, and the box stays ticked. The purchase that waits shows its access period and that someone has to approve it, before and after the restart, and what is free stays open. When it is approved, the road opens without a press.

```test
id: TC-APP-257
title: Purchase that stops or waits
verifies: SWR-APP-310, SWR-APP-311
level: component
status: passed
```

### TC-APP-258 Opened road

Pay for a purchase that began at a lock of Prov, and for one that began in the settings, with and without reduced motion, and press the button. Expected: the page says that the road is open and until when, and lists what the offer listed, each with a check. Without reduced motion, the barrier opens and it turns day in two seconds, and with it the finished page shows at once. The button goes on with the exam that the lock had stopped, or leads to Home. Back never leads to the offer or to a lock.

```test
id: TC-APP-258
title: Opened road
verifies: SWR-APP-312, SYS-232
level: component
status: passed
```

### TC-APP-259 Page of a learner with access, and more time

With access that ends 43 days after the test, 16 days before it and without a test date, open the settings and the page of the offer, and add 3 months. Expected: the settings say "Du har Hela vägen", the settings and the page say the last day, and the page how many days that is after or before the test. The page lists what is open and shows no access periods. After the choice to add time they show, counted from the last day of the access, and the purchase moves the last day to the one that the offer said.

```test
id: TC-APP-259
title: Page of a learner with access, and more time
verifies: SWR-APP-107, SWR-APP-313, SWR-APP-314, SYS-086, SYS-087
level: component
status: passed
```

### TC-APP-260 Purchase on the test server

In a development build without the API's address, make purchases of each access period with a new account, sign out and in again and start the app again. Make a purchase with an account that has access. Then start a build with the API's address. Expected: the test server says that no money is drawn and lets the learner choose the outcome. A paid purchase opens the package through the sync until the last day of its period, for that account only, also after a restart, and an extension starts from the last day that the account had. A build with the API's address has no test purchase.

```test
id: TC-APP-260
title: Purchase on the test server
verifies: SWR-APP-315, SYS-085
level: component
status: passed
```

### TC-APP-261 Seven days left

Open Home with access that ends in 8, 7, 1 and 0 days, close the popup and open Home again, on the same day and on the next. Extend the access, and open Home 7 days before the new last day. Expected: the popup comes from 7 days before the last day, once, with the days left, the last day, that nothing is renewed and that the progress stays. It offers more time only while a purchase can be made. After the extension it comes once more, 7 days before the new last day.

```test
id: TC-APP-261
title: Seven days left
verifies: SWR-APP-108, SYS-086
level: component
status: passed
```

### TC-APP-270 Purchases and receipts

With one account that has bought nothing, one with a purchase, one with two, one whose purchase waits, one with a refund and one with a purchase of the test server, open the settings and the purchases on a phone in another time zone. Expected: the first account has no row. The others see the price and the day of the latest purchase, that it waits or that it was refunded. The latest purchase stands open as a receipt with the package, the access period, the last day, the day and the time in Swedish time, the way of payment, the number, the price and the VAT, and a press on an earlier one opens that one. The refund says its day, and the test that no money was drawn.

```test
id: TC-APP-270
title: Purchases and receipts
verifies: SWR-APP-327, SWR-APP-328, SWR-APP-329, SYS-233
level: component
status: passed
```

### TC-APP-271 Receipt as a file

Press Ladda ner kvitto on a paid purchase, on a refunded one and on one that waits. Expected: the phone's own sheet gets a PDF with the day in its name. The file gives the seller, the email address of the buyer, the number, the day and the time, the package with its last day, the price without VAT, the VAT and the total, and the terms that the buyer agreed to. The refund says so in the file too. A purchase that waits has no file.

```test
id: TC-APP-271
title: Receipt as a file
verifies: SWR-APP-330, SWR-APP-331, SYS-233
level: component
status: passed
```

### TC-APP-272 Purchases without a connection

Sync an account with a purchase, start the app without a connection and open the receipt. Sign in with another account. Expected: the receipt opens without a connection, and the other account does not have it.

```test
id: TC-APP-272
title: Purchases without a connection
verifies: SWR-APP-332
level: component
status: passed
```

### TC-APP-273 The receipt of the store

Open the receipts of a purchase in the App Store, of one in Google Play and of one on the web. Expected: the first two lead to the purchases of their store, and the third leads nowhere.

```test
id: TC-APP-273
title: The receipt of the store
verifies: SWR-APP-333
level: component
status: passed
```

## 14. Content updates

### TC-APP-084 Pilot content through app updates

Publish an app update with a content release that withdraws one question and corrects another, start the pilot app, accept the update when the app offers it, and start the app again. Expected: after the update is applied, the withdrawn question no longer appears and the corrected text is shown.

```test
id: TC-APP-084
title: Pilot content through app updates
verifies: SWR-APP-112, SWR-CMS-034, SYS-110
level: system
status: approved
```

### TC-APP-085 Withdrawn questions

Install a release that no longer contains a question the learner has answered. Expected: the question is left out of practice, exams and readiness, and its answer events stay in the store.

```test
id: TC-APP-085
title: Withdrawn questions
verifies: SWR-APP-113, SYS-110
level: unit
status: passed
```

### TC-APP-086 Content release update

Publish a new release of the test package to the test storage and open the app, then interrupt the download once. Expected: the app asks for the latest release, downloads it in the background while study continues, and switches only after all files are verified.

```test
id: TC-APP-086
title: Content release update
verifies: SWR-APP-114, SYS-112, SWR-APP-115, SWR-API-060, SWR-API-061
level: system
status: approved
```

### TC-APP-087 Signature check

Offer the app a correctly signed release, one with a changed file, one with a wrong signature and one signed with another key. Expected: only the first is installed.

```test
id: TC-APP-087
title: Signature check
verifies: SWR-APP-116, SYS-105, SYS-112, SWR-CMS-044
level: unit
status: approved
```

### TC-APP-088 Exam format from the release

Change the test format in a release to 14 questions with a pass mark of 10 and install it. Expected: new exams follow the new format without any change to the app.

```test
id: TC-APP-088
title: Exam format from the release
verifies: SWR-APP-117, SYS-113
level: unit
status: passed
```

### TC-APP-089 Package catalogue

Add a second test package as data and a price, without app or API code changes. Expected: the package appears in the app's list and can be bought.

```test
id: TC-APP-089
title: Package catalogue
verifies: SWR-APP-118, SYS-115, SWR-API-053, SWR-CMS-039
level: system
status: approved
```

### TC-APP-090 Local formats

Render dates, numbers and prices with Swedish, English, Arabic and Somali as the interface language. Expected: each follows the conventions of the language and country.

```test
id: TC-APP-090
title: Local formats
verifies: SWR-APP-119, SYS-117, SWR-WEB-013
level: component
status: approved
```

## 15. Surveys and reasons for stopping

### TC-APP-091 In-app survey

Create a survey for one group of test learners and start the app of a learner in the group and of one outside it, twice each. Expected: only the learner in the group sees the survey, once, and can answer or dismiss it.

```test
id: TC-APP-091
title: In-app survey
verifies: SWR-APP-120, SYS-120, SWR-API-072, SWR-ADM-013
level: system
status: approved
```

### TC-APP-092 Reason after a break

Open the app after moving the clock 14 days past the last use, then after 13 days for another learner. Expected: only the first learner is asked for a reason, can skip it, and an answer reaches the API with the pseudonymous ID.

```test
id: TC-APP-092
title: Reason after a break
verifies: SWR-APP-121, SYS-121, SWR-API-074
level: system
status: approved
```

### TC-APP-093 Reason when deleting the account

Start deleting an account. Expected: the app asks for the reason with options and free text, and the learner can skip it.

```test
id: TC-APP-093
title: Reason when deleting the account
verifies: SWR-APP-122
level: system
status: approved
```

## 16. Privacy rights

### TC-APP-094 Download own data

Request the data export of a test learner with purchases, answers, coach conversations and a survey answer, and share the file. Expected: a JSON file with every item that the data inventory lists for accounts is saved through the share sheet.

```test
id: TC-APP-094
title: Download own data
verifies: SWR-APP-123, SYS-145, SWR-API-084
level: system
status: approved
```

### TC-APP-095 Correct own data

Change the email address, the interface language and a setting. Expected: each change is saved and shown on a second device.

```test
id: TC-APP-095
title: Correct own data
verifies: SWR-APP-124, SYS-146
level: system
status: approved
```

### TC-APP-096 Delete account

Delete a test account from the app. Expected: the confirmation states what is deleted and that it cannot be undone, all devices are signed out at once, and the account's personal data is erased or anonymised by the next daily job, except purchase records.

```test
id: TC-APP-096
title: Delete account
verifies: SWR-APP-125, SYS-147, SWR-API-085
level: system
status: approved
```

## 17. Performance and reliability

### TC-APP-097 Cold start

On the reference Android device, cold-start a release build 20 times in flight mode and 20 times online, and each time tap the top of the launch screen 2.5 seconds after the start, for example with `adb shell input tap`. Expected: in at least 19 of each 20 starts, the home screen shows with its content as soon as the launch screen is tapped, with no wait for the network.

```test
id: TC-APP-097
title: Cold start
verifies: SWR-APP-126, SYS-130, SWR-APP-127
level: system
status: approved
```

### TC-APP-116 Launch screen

On the reference Android device and an iPhone, record the screen during cold starts of a release build: in the light and the dark appearance, with reduced motion on, and with a tap on the launch screen. Step through the frames from the tap on the app icon to the first screen. Expected: from the first frame, the screen has the app's milk white background, also in the dark appearance of the phone. The launch screen takes over in the same colour, which fills the whole screen with no wave and never moves or changes. In the middle, the wing of the check is drawn from its tip down to the turn, and from there the road and its two edges run up towards the horizon in the same sweep. The lane lines stream towards the viewer and slow down into their places without a jump. Meanwhile a brush paints the name Teoriproffs below the check, letter by letter, and no dot or line shows outside a letter. A short line at the bottom says what the app is for in the interface language. Then the finished logo stands still for 2 seconds, and its edges are sharp. The launch screen has faded into the first screen, on the same background, at most 5.5 seconds after the app's first render. With reduced motion, the finished launch screen shows at once, stands still for 2 seconds and fades. A tap hands over at once. No frame is blank or jumps, screen readers skip the launch screen, and a prompt at the start opens only after it.

```test
id: TC-APP-116
title: Launch screen
verifies: SWR-APP-150
level: system
status: approved
```

### TC-APP-098 Next question time

On the reference Android device, run a Maestro flow of 100 questions with images while Flashlight measures the transitions. Expected: the next question is shown within 300 ms at p95, with no empty image placeholder.

```test
id: TC-APP-098
title: Next question time
verifies: SWR-APP-128, SYS-131, SWR-APP-129
level: system
status: approved
```

### TC-APP-099 Study without the backend

Block the API and the AI service at the network level and use practice, an exam, explanations and progress. Expected: everything works, and only the coach is shown as unavailable.

```test
id: TC-APP-099
title: Study without the backend
verifies: SWR-APP-130, SYS-137
level: system
status: approved
```

### TC-APP-100 Crash reports and crash-free rate

Start the app 10 times and force a crash in 2 of the sessions, one of them offline. Expected: the API receives the app sessions and both crash reports with app version, system version and stack trace and without personal data, and the weekly crash-free share for these sessions is 80%.

```test
id: TC-APP-100
title: Crash reports and crash-free rate
verifies: SWR-APP-131, SWR-APP-132, SYS-132, SWR-APP-133, SYS-153, SWR-API-075
level: integration
status: passed
```

### TC-APP-101 Crash-free sessions in the pilot

Each week of the pilot, read the crash-free share from the API with `pnpm admin crash-free`. Expected: at least 99.5% of the sessions end without a crash.

```test
id: TC-APP-101
title: Crash-free sessions in the pilot
verifies: SYS-132
level: analysis
status: approved
```

## 18. Platforms and distribution

### TC-APP-102 Supported versions

Install and run the smoke flow on emulators with Android 9 and the newest Android, and from the launch on iOS 16 and the newest iOS. Expected: the flow passes on all of them.

```test
id: TC-APP-102
title: Supported versions
verifies: SWR-APP-134, SYS-129
level: system
status: approved
```

### TC-APP-103 Pilot installation

Follow the Swedish installation guide, `docs/07-pilot/installation.md`, on a clean Android 9 phone: download the APK from the web pages, install it and sign in. Then publish an update, start the app, accept the update when the app offers it, and start the app again. Expected: a tester can install and sign in without help, the app offers the update and runs it after the tester accepts it, and the build's update address is the system's own update server.

```test
id: TC-APP-103
title: Pilot installation
verifies: SWR-APP-135, SWR-APP-136, SWR-APP-137, SWR-APP-147, SWR-APP-148, SYS-161, SYS-171
level: system
status: approved
```

### TC-APP-104 Pilot in Expo Go

Not run: SWR-APP-138 and SYS-168 are deprecated, because the pilot runs only on Android (D-110). The test case stays for traceability. Open the pilot project in Expo Go on an iPhone with a member account of the Expo organisation and run the smoke flow. Expected: the flow passes.

```test
id: TC-APP-104
title: Pilot in Expo Go
verifies: SWR-APP-138, SYS-168
level: system
status: approved
```

### TC-APP-110 Forged update

Publish an update signed with a key other than the business owner's, start the app, accept the update if the app offers it, and start the app again. Expected: the app does not apply the update and keeps running the update it had.

```test
id: TC-APP-110
title: Forged update
verifies: SWR-APP-143, SYS-172
level: system
status: approved
```

### TC-APP-112 Update choice

Open the settings on a new installation, choose automatic updates, and start the app again. Expected: the settings first show asking before each update as chosen, and after the new start automatic updates stay chosen.

```test
id: TC-APP-112
title: Update choice
verifies: SWR-APP-146
level: integration
status: passed
```

### TC-APP-113 Update on acceptance

With a stand-in for the update server that has a new version, start the app, choose Not now, start it again and choose Update now. Repeat with a return to the APK's own code, and with a download that fails. Expected: the start screen offers the version at each start, nothing is downloaded before Update now, and after Update now the app downloads the version and restarts. After a failed download, the app keeps its version, says that the download failed and lets the learner try again.

```test
id: TC-APP-113
title: Update on acceptance
verifies: SWR-APP-147, SWR-APP-148
level: integration
status: passed
```

### TC-APP-114 Automatic updates

Choose automatic updates, and start the app with a stand-in for the update server that has a new version. Expected: the app downloads the version without offering it and does not restart.

```test
id: TC-APP-114
title: Automatic updates
verifies: SWR-APP-149
level: integration
status: passed
```

## 19. Security

### TC-APP-105 HTTPS only

Inspect the app configuration and try an http address for the API. Expected: cleartext traffic is disabled and only HTTPS with TLS 1.2 or later is used.

```test
id: TC-APP-105
title: HTTPS only
verifies: SWR-APP-139
level: review
status: approved
```

### TC-APP-106 Deny list of trackers

Add a package from the deny list as a transitive dependency on a test branch. Expected: CI fails and names the package.

```test
id: TC-APP-106
title: Deny list of trackers
verifies: SWR-APP-140, SYS-154
level: unit
status: passed
```

### TC-APP-107 App security review

Before the launch and each major release, review the app against OWASP MASVS with the MAS-L1 profile, including a MobSF scan of the release build. Expected: no open high finding, and all findings with their resolution are recorded in the repository.

```test
id: TC-APP-107
title: App security review
verifies: SWR-APP-141, SYS-151
level: review
status: approved
```

### TC-APP-108 Open-source notices

Build the app for each platform of the release, open the open-source notices from the settings, and compare the list with the packages that `pnpm check:licences` finds and with the native libraries of that build. Expected: every package and native library appears with its name, version and licence text, and the list names nothing that the app does not contain.

```test
id: TC-APP-108
title: Open-source notices
verifies: SWR-APP-142, SYS-169
level: system
status: approved
```

## 20. Moments, checks and the plan

### TC-APP-125 A lesson

On the reference Android device in Swedish, open the lesson of a moment of the test package at the normal text size and at 200 %, and with TalkBack. Expected: the lesson shows its headings, its text, its points and rows, its pictures and its road signs, and with each paragraph its source references, and a cited provision opens its wording. At 200 % every part keeps its content and the page scrolls. TalkBack reads the text, the text alternative of each picture and each source, and moves from heading to heading.

```test
id: TC-APP-125
title: A lesson
verifies: SWR-APP-159, SYS-043, SYS-215
level: system
status: approved
```

### TC-APP-465 The parts of a lesson

Open the lesson of a moment of the test package that has every part. Expected: its headings are headings to a screen reader, and its points stand one by one. Each row says its name and its value. Under the picture stands each number with what it stands for. The paragraph that is advice says "Råd", and one with a provision does not. Each road sign shows its name and its meaning, and a tap opens it in Vägmärken. "Kom ihåg" closes the lesson.

```test
id: TC-APP-465
title: The parts of a lesson
verifies: SWR-APP-159, SWR-APP-610, SWR-APP-611, SWR-APP-612
level: integration
status: passed
```

### TC-APP-466 The pictures of a check

Take a check whose first question has a picture of the book, whose second has a picture of the package and whose third has none. Then show a lesson with a picture that the app does not have. Expected: the picture of each question stands before its text and has its text alternative, and the third question has none. In place of the picture that the app does not have stands its text alternative.

```test
id: TC-APP-466
title: The pictures of a check
verifies: SWR-APP-613, SWR-APP-614
level: integration
status: passed
```

### TC-APP-126 A lesson read aloud

In a lesson in Swedish, tap the read-aloud control at two read-aloud speeds, then show the lesson in a content language that the device has no voice for. Expected: the lesson's text is read in Swedish at the chosen speed, and for the language without a voice the app says how to install one instead of reading with a voice for another language.

```test
id: TC-APP-126
title: A lesson read aloud
verifies: SWR-APP-160, SYS-202
level: system
status: approved
```

### TC-APP-127 A check and its end

Take the check of a moment with four questions and answer three right and one wrong, then take it again and answer every question right. Expected: after each answer the app shows whether it was right, with the explanation of the right answer. The first check ends with the state partly understood and offers to read the lesson and to take the check again. The second ends with the state understood. After each check the app offers practice with the questions of the moment's knowledge points.

```test
id: TC-APP-127
title: A check and its end
verifies: SWR-APP-161, SWR-APP-177, SWR-APP-176, SYS-208, SYS-216
level: system
status: approved
```

### TC-APP-128 State from the check

Give the core checks of three, four and five questions with every number of right answers, a moment without a check, and a moment with two checks. Expected: with three questions, 3 right is understood, 2 partly understood, and 0 or 1 not understood. With four, 4 is understood, 2 or 3 partly understood, and 0 or 1 not understood. With five, 5 is understood, 3 or 4 partly understood, and 0 to 2 not understood. A moment without a check is not done, and only the latest of two checks counts.

```test
id: TC-APP-128
title: State from the check
verifies: SWR-APP-163, SYS-209
level: unit
status: passed
```

### TC-APP-129 State shown

Render the book and Din plan with a moment in each of the four states, in colour and in greyscale, and read them with TalkBack. Expected: understood is a full symbol in green, partly understood a half in orange, not understood a quarter in red and not done an empty one in grey, so the four differ in greyscale too. A row shows no word of its state, and TalkBack reads each moment's name with the word of its state.

```test
id: TC-APP-129
title: State shown
verifies: SWR-APP-164, SYS-209
level: component
status: approved
```

### TC-APP-130 Start of a moment and a check without the lesson

With a learner who gave the level Jag har pluggat en del, tap Börja on the moment of now, answer its check with one right of four, and open the moment again from Din plan. Do the same with a learner who gave Jag har precis börjat. Then start the check of another moment from its row in Boken and from its row in Din plan. Expected: Börja opens the check first for the first learner, and the moment opens its lesson after the check that showed a gap. For the second learner, the moment opens its lesson both times. A row starts the moment's check without its lesson.

```test
id: TC-APP-130
title: Start of a moment and a check without the lesson
verifies: SWR-APP-162, SWR-APP-168, SYS-210
level: system
status: approved
```

### TC-APP-131 Din plan's road

Render Din plan in Swedish for the test package of 9 moments in 3 test areas and a learner without a test date who has done the checks of the first three moments of the plan, the first two understood and the third partly understood. Then tap the moment after the moment of now. Expected: the road says that 2 of 9 moments are understood and counts the partly understood one with its flag. It shows the plan's fourth moment as the moment of now with its test area and its minutes, the next four moments with their test areas, "och 1 moment till", and the test without a date. The moment opens its sheet (SWR-APP-206).

```test
id: TC-APP-131
title: Din plan's road
verifies: SWR-APP-165, SWR-APP-206, SYS-207
level: component
status: passed
```

### TC-APP-132 Order of the plan and moment of now

Give the core a plan of six moments, two in each of the test areas A, B and C, in the order A1, B1, C1, A2, B2, C2. Then give it: a learner with 10 answers; a learner with 20 answers whose expected share of correct answers is lowest in C and highest in A, with A1 done; the same learner after a new day in which B becomes the lowest; and a learner who has done every moment, with B1 partly understood and C2 not understood, and then with every moment understood and the lowest mean mastery in A2. Expected: the first learner's moment of now is A1. The second's order of the moments not done is C1, C2, B1, B2, A2, so the moment of now is C1, and the order stays the same day when the estimates change. After the new day, B1 and B2 come first. The learner who has done every moment gets B1, and then A2.

```test
id: TC-APP-132
title: Order of the plan and moment of now
verifies: SWR-APP-166, SWR-APP-167, SYS-207
level: unit
status: passed
```

### TC-APP-133 Next step

Give the core a learner who has taken the first step, with a planned test date and these states in turn: the test day is today; the last session was 15 days ago; the learner is provklar; the test is 10 days away and the latest exam simulation has six wrong answers in two moments not done, which are not practised; the same 40 days away; the test 10 days away after that practice; the same after the checks of the two moments; the test is 40 days away and the likely score is at the pass mark; the test is 40 days away and every moment has been checked; the test is 40 days away, the likely score is below the pass mark and a moment is not done; and an exam simulation in progress. Then give it, 40 days away and before the first step of the day, a moment not understood by a check of the day before, a moment partly understood and 12 weak questions; the same with that check done today; the same with 9 weak questions; and the first case after a step of the day. Also give it a readiness estimate of 0.92 with 149 answers, and of 0.92 with 150 answers and 10 in each test area. Expected: the next step is, in turn, the warm-up, the warm-up, 10 questions with those due for repetition first, the practice of the six wrong answers, the same practice, the checks of the two moments as one step, an exam simulation, an exam simulation, an exam simulation, and the moment of now, and with the exam in progress the core proposes no step. Before the first step of the day, it is the moment not understood with its lesson, then 10 of the weak questions, the oldest mistake first, then the moment of now, and after a step of the day the moment of now. Only the second readiness estimate makes the learner provklar. Last, leave a question of a third moment without an answer in that exam simulation. Expected: the practice has it as a seventh question, and the third moment is among those behind the mistakes.

```test
id: TC-APP-133
title: Next step
verifies: SWR-APP-169, SWR-APP-171, SYS-211, SYS-220
level: unit
status: passed
```

### TC-APP-134 Reason for the next step

Render Home's next step in Swedish for each case of SWR-APP-169 and for each reason of the moment of now: the first moment of the plan, the plan's order before the 20th answer, the weakest test area, and the order of the test areas, and for provklar with and without a planned test date. Expected: each shows its own reason as the UX specification gives it, the weakest test area names the area, such as Testområde 1 är ditt svagaste område., the first moment of a day that a check showed not understood says Kontrollen visade en lucka. Läs igen., and provklar without a test date says that it is time to book the test. Home's Börja starts the same step as Din plan's.

```test
id: TC-APP-134
title: Reason for the next step
verifies: SWR-APP-170, SYS-212
level: component
status: passed
```

### TC-APP-135 Forecast of provklar

Not run: SWR-APP-172 and SYS-213 are deprecated, because the plan never forecasts (D-167). The test case stays for traceability. Give the core a pass mark of 52 and these histories of the lower end of the likely score's range in turn: two days of study; 14 days in which it rose from 38 to 45; 14 days in which it stood at 45; and a learner whose lower end is 53. Expected: there is no forecast after two days of study. With the rise of 7 in 14 days, the forecast is 14 days ahead, when the end reaches 52. With no rise there is no forecast, and the learner at 53 is forecast as provklar today.

```test
id: TC-APP-135
title: Forecast of provklar
verifies: SWR-APP-172, SYS-213
level: unit
status: approved
```

### TC-APP-136 Study time

Give the core a lesson shown for 5 minutes with a touch every minute, then a practice session left without a touch for 10 minutes, then 5 minutes with the app in the background, then a check of 2 minutes. Expected: the study time is 10 minutes: 5 for the lesson, 3 for the practice, none in the background and 2 for the check.

```test
id: TC-APP-136
title: Study time
verifies: SWR-APP-173, SYS-045
level: unit
status: passed
```

### TC-APP-137 Likely score and its range

Simulate 1,000 learners with known true knowledge after 20, 60 and 150 answers. For each, estimate the likely score with its range and the readiness estimate, then let the learner take a simulated exam simulation. Expected: at each number of answers, the simulated score falls within the range for 75 % to 85 % of the learners, the mean likely score is within 2 points of the mean simulated score, the mean width of the range shrinks as the answers grow, and the readiness estimate equals the share of the estimated scores at or above the pass mark.

```test
id: TC-APP-137
title: Likely score and its range
verifies: SWR-APP-174, SYS-214
level: analysis
status: passed
```

### TC-APP-138 Likely score shown

Render the likely score for a learner with 19 answers and for one with 20 answers. Expected: the first learner sees that one more answer is needed and no score, and the second sees the likely score with its range.

```test
id: TC-APP-138
title: Likely score shown
verifies: SWR-APP-175, SYS-214
level: component
status: passed
```

### TC-APP-139 Check answers as events, outside the estimates

Without a connection, answer the check of a moment on one device, then connect, and sign in with the same account on a second device. Expected: each answer is stored as an immutable event marked as a check answer before its feedback shows, and it is uploaded when the connection comes. The second device shows the moment's state after its sync. The mastery estimates, the readiness estimate, the likely score and the progress per test area are the same before and after the check.

```test
id: TC-APP-139
title: Check answers as events, outside the estimates
verifies: SWR-APP-178, SWR-APP-179, SYS-208, SYS-209
level: integration
status: approved
```

### TC-APP-140 Warm-up and the test day

Give a learner 200 answers of which 120 have a right latest answer and 30 of those are due for repetition. Set the planned test date to today, then to 30 days ahead and set the device's clock 15 days past the last session. Expected: on the test day, Home's next step is a warm-up of 10 questions whose latest answer was right, all of them due for repetition, with no question the learner has not answered, and with what to bring to the test. After the break, the app first asks for the reason (S23) and then proposes the same kind of warm-up, without what to bring.

```test
id: TC-APP-140
title: Warm-up and the test day
verifies: SWR-APP-180, SWR-APP-181, SYS-218
level: system
status: approved
```

### TC-APP-141 First result

As a new learner who gave the level Jag har pluggat en del, answer the 20 questions of the first step, then answer 20 more. Expected: after the 20th answer, the app shows Här står du once: the likely score with its range against the pass mark, the expected share of correct answers of each test area, the rules answered unevenly and the daily goal, and its button leads to Home with the plan's next step. The rules answered unevenly show as their number. It does not show again after the 40th answer.

```test
id: TC-APP-141
title: First result
verifies: SWR-APP-182, SYS-217
level: system
status: passed
```

### TC-APP-142 Free moments

Without signing in, open Teorikunskap and Din plan with the car B package, open the lesson and the check of each of the first three moments of the plan, and tap a fourth moment. Then sign in with an account that has car B. Expected: the first three moments open their lessons and checks, and every other moment shows a lock. A tap on it opens a popup that says that Hela vägen opens every moment. Its Se Hela vägen opens the offer, and after the sign-in from there the fourth moment opens. Practice and the exam still offer only their free questions.

```test
id: TC-APP-142
title: Free moments
verifies: SWR-APP-183, SYS-219, SWR-APP-096
level: system
status: approved
```

### TC-APP-143 The meaning of a state

Open Boken with four moments, one in each state, the latest check of the partly understood and the not understood moments with wrong answers, and tap the state symbol of each, in Swedish, English and Arabic and with TalkBack. Expected: a dialog opens in the middle of the screen with the state's symbol and word in a head of the state's colour, the moment's name, the result of the latest check and the meaning of the state. Partly and not understood list the questions answered wrong in the latest check, without their right answers, and offer "Läs lektionen" and "Gör om kontrollen". Understood offers "Klar", which closes the dialog, and "Gör om kontrollen", and not done offers "Läs lektionen" and "Gör kontrollen". "Läs lektionen" opens the lesson, the links start the check, and the cross, a tap outside the dialog and back close it. The symbol's touch target is at least 48 dp, TalkBack reads the state's word and that a tap explains it, and in Arabic the dialog runs right to left.

```test
id: TC-APP-143
title: The meaning of a state
verifies: SWR-APP-184
level: component
status: passed
```

### TC-APP-144 Check at the end of a lesson

Open a lesson that is longer than the screen and one that fits on it, at 100 % and 200 % text size, and with TalkBack. Expected: in the long lesson, "Gör kontrollen" is not enabled, its button fills as the learner scrolls, and the hint says that the check opens at the end. Scrolling to the end enables the button, which then starts the check, and scrolling up again leaves it enabled. In the short lesson the button is enabled at once. TalkBack reads the closed button as dimmed with the hint, and the row of the moment in Boken starts the check without the lesson.

```test
id: TC-APP-144
title: Check at the end of a lesson
verifies: SWR-APP-185
level: component
status: passed
```

### TC-APP-145 Sources of a paragraph

Open a lesson whose paragraphs cite one section of a source, two sections of the same source, two sources, and a source with a short name. Expected: each source is named once under its paragraph, by its short name where it has one, with its sections after it, and each section opens the wording of its provision with the full name. Each section has a touch target of at least 48 dp, and TalkBack reads the source's name with the section.

```test
id: TC-APP-145
title: Sources of a paragraph
verifies: SWR-APP-186
level: component
status: passed
```

### TC-APP-197 Moments understood in Teorikunskap

Open Teorikunskap before any check, then after a check that makes one moment understood, and then when every moment of the package is understood. Expected: the card on top shows 0 av 9 with an empty bar, then 1 av 9 with a bar of one ninth, and then 9 av 9 with a full bar and the figure in green. TalkBack reads the moments understood out of all with the card.

```test
id: TC-APP-197
title: Moments understood in Teorikunskap
verifies: SWR-APP-240
level: component
status: passed
```

## 21. Today's session and the plan follower

### TC-APP-146 Plan simulation

Simulate 1,000 learners for each of the three levels of S31, whose chance of answering a knowledge point right rises with each lesson, check and answer at a speed that differs between learners, starting at 30 to 50 % right for "just begun", 50 to 75 % for "studied some" and 65 to 85 % for "test soon", each with a planned test date from 10 to 90 days ahead. The bank has 60 moments in five test areas, with 3 knowledge points of 4 questions each. Each learner takes the steps of today's session in order on every day, as the plan plans it again after each step. Expected: of the learners whose test date is 21 days or more ahead, at least 90 % at each level are provklar on the planned test day. The report gives the share for the test dates 10 to 20, 21 to 41 and 42 to 90 days ahead, the daily goals, and the learners' true chance to pass, without a target for the test dates less than 21 days ahead.

```test
id: TC-APP-146
title: Plan simulation
verifies: SYS-224, SWR-APP-187, SWR-APP-189, SWR-APP-050, SWR-APP-169
level: analysis
status: passed
```

### TC-APP-147 Forecast accuracy

Not run: SYS-225 and SWR-APP-172 are deprecated, because the plan never forecasts (D-167). In the simulation, the forecast held for only a quarter to a third of the learners. The test case stays for traceability. In the simulation of TC-APP-146, record for each learner who becomes provklar the forecast of provklar made 14 days before that day. Expected: for at least 80 % of them at each level, the forecast is within 7 days of the day on which the learner became provklar.

```test
id: TC-APP-147
title: Forecast accuracy
verifies: SYS-225, SWR-APP-172
level: analysis
status: approved
```

### TC-APP-148 Today's session for three learners

Give the core the default minutes of SWR-APP-188 and these learners in turn. Noah, who has just begun and has no test date, at his first start, with a daily goal of 15 minutes, and after he has done his first step in 13 minutes. Elin, who has studied some, with her test 35 days ahead and a daily goal of 30 minutes, after the 20 questions of her first step, which took 10 minutes and showed Trafiksäkerhet as her weakest test area. Amina, whose test is 10 days ahead and whose daily goal is 35 minutes, on the day after her first exam simulation, which had 21 wrong answers in 6 moments not done, and Amina on her test day. Elin on a day on which the next step is an exam simulation. Elin once she has studied 30 minutes in a day. Then let Elin do the first step of her session. Expected: Noah's session is the plan's first moment, Grundregler och polisens anvisningar, with its lesson, its check and 10 questions, 13 minutes, because a second moment would take the session to 26 minutes, more than 5 over the goal. After his step, the core plans no step for him, for the same reason, and today's session is done. Elin's session is the first three moments of Trafiksäkerhet in the plan's order, each started with its check, 7 minutes each, which with her 10 minutes make 31. Amina's session is the practice of the 21 wrong answers, 10.5 minutes, and then the checks of the 6 moments as one step, 12 minutes, without an exam simulation, which would take it to 72.5 minutes. On her test day, Amina's session is the warm-up alone, 10 questions, 5 minutes. On the day of the exam simulation, Elin's session is the exam alone, 50 minutes. Once she has studied 30 minutes, the core plans no step. After her first step, the core plans the session again from the next step.

```test
id: TC-APP-148
title: Today's session for three learners
verifies: SWR-APP-187, SWR-APP-188, SWR-APP-169, SYS-045
level: unit
status: passed
```

### TC-APP-149 Minutes left and the daily goal

Give the core these learners, with the default minutes of SWR-APP-188, in turn: Elin, who has studied some, with 60 moments not done and her test 35 days ahead; Elin 20 days before her test, with 40 moments not done and 10 partly understood; Amina, with her test 10 days ahead, and Amina with 10 moments partly understood and 30 weak questions; Noah, who has just begun, with 60 moments not done and his test 90 days ahead; and Noah without a test date. Expected: Elin's plan has 420 minutes left for her moments, 7 each, and 490 for her 14 days of exam training, 910 in all, so her daily goal is 910 divided by 35, 26, rounded up to 30. Twenty days before her test, the plan has 280 minutes for the moments not done, 130 for the moments partly understood, 13 each with their lessons, and 490, 900 in all, and her daily goal is 45. Amina's plan has 350 minutes for her 10 days of exam training, and her daily goal is 35. With the gaps and the weak questions, it has 350, 130 and 15, 495 in all, since the exam training leaves out the moments not done. Noah's plan has 780 minutes for his moments, 13 each with their lessons, and 490, 1,270 in all, and his daily goal is 1,270 divided by 90, 14.1, rounded up to 15. Without a test date, his daily goal is 15.

```test
id: TC-APP-149
title: Minutes left and the daily goal
verifies: SWR-APP-050, SWR-APP-189, SYS-045
level: unit
status: passed
```

### TC-APP-150 Phase

Give the core in turn a learner on the planned test day; one with 19 answers of the package; one who is provklar with the test 30 days ahead; one with the test 14 days ahead; one with the test 30 days ahead and the likely score at the pass mark; one with the test 30 days ahead and every moment checked; one with the test 30 days ahead and the likely score below it; and one without a test date who is provklar. Expected: the test day, getting started, keeping in form, exam training, exam training, exam training, the moments, and keeping in form.

```test
id: TC-APP-150
title: Phase
verifies: SWR-APP-191, SYS-207
level: unit
status: passed
```

### TC-APP-151 Today's session and the phase shown

Render Din plan in Swedish, with TalkBack, for Elin with the session of TC-APP-148: before she starts it, after she has done its first step in 7 minutes, with its check understood, and after she has studied 30 minutes that day. Render it also for Noah after his first step, for Amina with the session of TC-APP-148, and for Amina on her test day. Expected: Din plan shows the phase Momenten, what she does in it and its place among the five phases, and the session's steps with their names, what they hold and their minutes. After the first step, it shows that step as done and understood and 17 of her 30 minutes, and Börja starts the second step. After 30 minutes, it says that today's session is done and offers the next step, and so it does for Noah after his first step. Amina's session says that a whole exam comes the next day, 50 minutes. On her test day, Din plan shows the warm-up without the daily goal. TalkBack reads each step with its minutes and whether it is done.

```test
id: TC-APP-151
title: Today's session and the phase shown
verifies: SWR-APP-190, SWR-APP-192
level: component
status: approved
```

### TC-APP-152 Plan status

Give the core a learner with these days of study in turn: no study today or on the 3 days before, after earlier study; study 3 days ago; study today alone; no study at all; and a day with 0 minutes 10 days ago and nothing else. Expected: paused, then none for the other four.

```test
id: TC-APP-152
title: Plan status
verifies: SWR-APP-193, SYS-220
level: unit
status: passed
```

### TC-APP-153 Head of Din plan

Render Din plan in Swedish and Arabic, with TalkBack, for a learner on the test day, a learner who is provklar, a learner with a planned test date, a learner without one, and the first case of TC-APP-152. Expected: the title is the wish of good luck, that the learner is provklar with the day since when under it, the test date and that the learner has no test date, as the UX specification gives them, each on one line. The paused learner sees Paus in grey with a dot under the title, with at most two short sentences that state the last day of study and the minutes of today's session, and Börja starts today's session. No case shows a forecast of when the learner will be provklar, any of Före, I fas, Efter or Hinner inte, or a suggestion to move the test.

```test
id: TC-APP-153
title: Head of Din plan
verifies: SWR-APP-194, SYS-220
level: component
status: approved
```

### TC-APP-154 Suggest moving the test

Not run: SWR-APP-195 and SYS-221 are deprecated, because the plan never advises the learner against taking the test (D-167). The test case stays for traceability. Give the app a learner with a planned test date 20 days ahead whose status becomes out of reach, with a forecast 45 days ahead. Close the suggestion, open Din plan again and start the next day. Then use the status's action, move the date 50 days ahead, and let the status become out of reach for the new date. Expected: the suggestion comes once, with the forecast and the minutes a day that the date needs, and not again for the same date. The status's action opens the change of the test date. For the new date, the suggestion comes once again.

```test
id: TC-APP-154
title: Suggest moving the test
verifies: SWR-APP-195, SYS-221
level: component
status: approved
```

### TC-APP-155 Suggest a test date

Give the app, in turn: a learner without a test date who is provklar; one without a test date who is not provklar; and one with a test date who is provklar. Accept the suggestion. Expected: Din plan suggests booking the test to the first learner alone, without a date of its own, and accepting opens the setting of the test date.

```test
id: TC-APP-155
title: Suggest a test date
verifies: SWR-APP-196, SYS-222
level: component
status: passed
```

### TC-APP-156 Study time by part

Give the core in one day, with a touch at least every minute: a lesson of 6 minutes that Din plan started, a check of 2 minutes, a practice session of 5 minutes, a warm-up of 4 minutes, the practice of mistakes of 3 minutes, a road sign practice of 4 minutes, an exam simulation of 41 minutes and its review of 5 minutes, and a traffic situation of 1 minute. Expected: Teorikunskap 8 minutes, Övning 12, Vägmärken 4, Prov 46 and Simulator 1, and none for Din plan. The study time of the day is 71 minutes.

```test
id: TC-APP-156
title: Study time by part
verifies: SWR-APP-197, SWR-APP-173, SYS-223
level: unit
status: passed
```

### TC-APP-157 Din vecka

Render Din vecka in Swedish, at 200 % text size and with TalkBack, for a learner with the study time of TC-APP-156 today, 20 minutes of Teorikunskap two days ago, no study on the other days and a daily goal of 30 minutes. Then step back week by week and forward again. Expected: seven bars, today last. Today's bar has a part in the colour of each of Teorikunskap, Övning, Vägmärken, Prov and Simulator, the goal is a line across the bars at 30 minutes, and the 7 days make 1 h 31 min. Under the bars each part stands in words, such as Teorikunskap 28 min. TalkBack reads each bar as its day, its study time and its study time in each part. Stepping back stops at the 7 days that hold the first day of study, and stepping forward at the last 7 days.

```test
id: TC-APP-157
title: Din vecka
verifies: SWR-APP-198, SWR-APP-199, SWR-APP-200, SYS-223
level: component
status: approved
```

### TC-APP-158 Reminders

On a phone on which the app may not notify yet, let a new learner begin to study at 19:08 and finish today's session for the first time. Say yes to the offer, and allow notifications in the operating system's dialog. Then turn the reminders off and on again in the settings, set the time to 07:30, turn off the app's notifications in the operating system, and open the settings again. Repeat with a learner who says no to the offer. Expected: the offer comes once, with 19:15, and the operating system asks only after the yes. A reminder is scheduled at 19:15 each day and moves to 07:30. The settings say that the operating system does not let the app notify, and a tap opens the app's notification settings. The learner who says no gets no question from the operating system and no reminder, and is not asked again.

```test
id: TC-APP-158
title: Reminders
verifies: SWR-APP-201, SWR-APP-202, SWR-APP-051, SYS-046
level: system
status: approved
```

### TC-APP-159 Colours of meaning

Render in Swedish and with TalkBack: the feedback of a wrong and of a right answer; Teorikunskap with a moment in each state; Din plan for Amina with the session of TC-APP-148, for Elin after the first step of her session, and paused as in TC-APP-152; Dina fel on Din plan with 14 questions; Övning's choice (S06) with 14 wrong answers in Dina fel; and Home with two moments to read again. Expected: the wrong answer, the 21 wrong answers of Amina's first step, the moment not understood, Dina fel on Din plan and Dina fel in Övning show in red; the moment partly understood, the checks of the moments behind Amina's wrong answers and the moments to read again on Teorikunskap's door in orange; the right answer, the moment understood and Elin's step done in green; and the moment not done and Paus in grey. Each has a dot, or for a moment the symbol of its state, beside its words, and its words have a contrast of at least 4.5 to 1 on their ground. TalkBack reads the words, so the colour is never the only sign.

```test
id: TC-APP-159
title: Colours of meaning
verifies: SWR-APP-203, SYS-062
level: component
status: passed
```

### TC-APP-160 Weak questions

Give the core a package of six questions and these answers: the first answered wrong three days ago, the second wrong yesterday, the third wrong twice and then right twice, which gives a mastery estimate of 0.79, the fourth wrong twice and then right, 0.58, the fifth right twice, 0.91, the last time four days ago, so that its repetition is due, and the sixth not answered. Then let the learner answer the first question right, and then right again. Expected: the weak questions are the first, the second, the fourth and the third, in that order. The fifth is not weak, because only its repetition is due, and the sixth is not, because it has no answer. After the first right answer, the first question is weak with a mastery estimate of 0.66, after the fourth and before the third, and after the second right answer it is not weak, with 0.83.

```test
id: TC-APP-160
title: Weak questions
verifies: SWR-APP-204, SYS-220
level: unit
status: passed
```

### TC-APP-161 Steps done today folded

Render Din plan in Swedish, at 200 % text size and with TalkBack, for a learner who has done one check today, which gave Förstått. Then let the learner do two more checks, which give Förstått and Delvis, and an exam simulation, open Din plan, tap the row of the steps done, tap it again, open it once more, leave Din plan and come back. Repeat with a learner whose steps done today are an exam simulation and Övning. Expected: with one step done, the step stands as a row of its own with Förstått. With four steps done, one row says Gjort idag · 4 steg with the flags 2 förstådda and 1 delvis, and the steps done are hidden. A tap shows the four steps, each with its flag or Klart, and TalkBack says that the row is open; a second tap hides them. Back on Din plan, the row is closed. The second learner's row says Gjort idag · 2 steg, without flags.

```test
id: TC-APP-161
title: Steps done today folded
verifies: SWR-APP-205
level: component
status: approved
```

### TC-APP-162 Sheet of a step

Render Din plan in Swedish, at 200 % text size and with TalkBack, for a learner whose session holds two steps, the questions from all test areas as the step of now and then a moment. Tap the moment, tap Inte nu, tap the moment again and tap Börja. Expected: TalkBack reads each step as a button with its name, what it holds and its minutes. The sheet shows the drawing of Teorikunskap, the moment's name, its state Inte gjort, its minutes and its reason, which ends with the check and the 10 questions, with Börja and Inte nu and a note that names the step of now. Inte nu closes it, and nothing starts. Börja starts the moment's check, not the step of now.

```test
id: TC-APP-162
title: Sheet of a step
verifies: SWR-APP-206
level: component
status: approved
```

### TC-APP-163 Reasons of the steps

Give the plan's rules a moment not done while the plan ranks by test area and before it does, a moment partly understood, a moment not understood, the practice of the mistakes of an exam taken today and of one taken yesterday, the checks of their moments, an exam simulation, the questions from all test areas, the warm-up on the test day and after a pause, the repetition and the weak questions. Expected: the moment not done gets its test area as the weakest once the plan ranks by test area, and the plan's order before; the moments partly and not understood get what their checks showed; the mistakes and the checks get today or yesterday; and each other step gets the reason of its kind.

```test
id: TC-APP-163
title: Reasons of the steps
verifies: SWR-APP-207
level: unit
status: passed
```

### TC-APP-164 Facts of a step

Render Din plan in Swedish for a learner whose session is an exam simulation of a package whose exam has 12 questions, 10 of them scored, 10 minutes and a pass mark of 8, and tap it. Then render it for a learner whose session is the practice of 5 mistakes of yesterday's exam, 3 in one test area and 2 in another, tap it and tap the link to the questions. Expected: the exam's sheet shows 12 frågor, 10 of them counted, 10 minutes and 8 right to pass. The sheet of the mistakes shows the area with 3 fel over the area with 2 fel, and the link Se de 5 frågorna opens the review of that exam with those 5 questions only.

```test
id: TC-APP-164
title: Facts of a step
verifies: SWR-APP-208
level: component
status: passed
```

### TC-APP-165 Steps done today opened

Render Din plan in Swedish for a learner who has done the check of a moment today, which gave Delvis with one question of three wrong, and has submitted an exam simulation and done a practice today. Tap the moment, and tap the exam and the practice. Expected: the moment opens the dialog of its state as in Boken, with Delvis förstått and 2 av 3 rätt, and its button opens the lesson. The exam opens its review, and the practice opens nothing.

```test
id: TC-APP-165
title: Steps done today opened
verifies: SWR-APP-209
level: component
status: passed
```

### TC-APP-166 Pages of the plan

Render Din plan in Swedish for the test package and a learner who has answered 10 questions in practice, 2 of them wrongly, and has saved none. Tap Dina fel. Then render it for a learner who has answered 20 questions and saved 1, and tap each page. Expected: Alla moment says 9 i 3 områden, Framsteg Efter 10 frågor till, Dina fel 2 frågor in red, and Sparade frågor Inga än, which does not open. Dina fel opens the practice of the 2 questions. After 20 answers Framsteg gives the likely score out of 10, and Alla moment opens Teorikunskap, Framsteg the progress and Sparade frågor the practice of the saved question.

```test
id: TC-APP-166
title: Pages of the plan
verifies: SWR-APP-210
level: component
status: passed
```

### TC-APP-167 Today's minutes on Home

Render Home in Swedish for a learner with a daily goal of 15 minutes who has studied 7 minutes today, then 16 minutes, and then on the planned test day. Expected: Din plan's door says Idag 7 av 15 min, then Klart för idag · 16 min, while the foot's label says Mer idag? over the next step, and on the test day Provet idag, with what to bring under the warm-up.

```test
id: TC-APP-167
title: Today's minutes on Home
verifies: SWR-APP-211, SWR-APP-181
level: system
status: passed
```

### TC-APP-168 Test areas against the pass mark

Render in Swedish and with TalkBack Framsteg (S16) for a learner whose expected share of right answers is under the pass mark's share in one test area and over it in another, and the result of an exam simulation with 2 of 4 right answers in Testområde 1 and 4 of 4 in Testområde 2, with the pass mark 8 of 10. Expected: the bar of the area under the pass mark is orange and that of the area over it green, each bar marks the pass mark at 80 %, and TalkBack reads each area's share and the pass mark in words.

```test
id: TC-APP-168
title: Test areas against the pass mark
verifies: SWR-APP-212, SYS-028
level: component
status: passed
```

### TC-APP-169 Card on top of Övning

Render Övning (S43) in Swedish for a learner without answers, for one with 12 answers, for one with 40 answers whose expected share is lowest in Trafikregler, and for one whose expected share is at or over 80 % in every test area. Expected: the card says Börja här, Blandade frågor and 0 av 20, then 12 av 20, and Öva blandade frågor starts a session of every test area; then Öva härnäst and Trafikregler with its share, and Öva Trafikregler starts a session of Trafikregler; then Redo för ett helt prov? with 5 av 5, and the page's button Starta ett helt prov opens the start of an exam.

```test
id: TC-APP-169
title: Card on top of Övning
verifies: SWR-APP-213, SYS-021
level: component
status: passed
```

### TC-APP-170 Test areas on Övning

Render Övning in Swedish for a learner with 12 answers and for one with 40 answers. Expected: with 12 answers, Dina områden lists the five test areas in the package's order with their questions; with 40, it lists them by their expected share, the lowest first, each on a bar that is orange under 80 % and green at or over it, with the pass mark marked and said in words. A tap on an area starts a session of it.

```test
id: TC-APP-170
title: Test areas on Övning
verifies: SWR-APP-214, SYS-028
level: component
status: passed
```

### TC-APP-171 Tally of a session

Answer three questions of a practice session in Swedish, the second one wrong. Expected: no tally shows before the first answer, and then 1 av 1 rätt, 1 av 2 rätt and 2 av 3 rätt, each when Svara is tapped.

```test
id: TC-APP-171
title: Tally of a session
verifies: SWR-APP-215
level: component
status: passed
```

### TC-APP-172 One language button

Render a question of practice, of an exam and of its review in Swedish for a learner without a secondary language, and for one with Arabic as the secondary language, with a question that has an Arabic text and one that has not. Expected: without a secondary language no language button shows, and Spara, Markera and Lyssna stand where they stand with it. With Arabic, the question with an Arabic text has the button AR, which shows it in Arabic and then says SV, and the answer given stays. The question without one keeps the button AR, and a tap says that the question is not yet translated while it stays in Swedish. The next question no longer says so.

```test
id: TC-APP-172
title: One language button
verifies: SWR-APP-216, SWR-APP-062, SYS-056
level: component
status: passed
```

### TC-APP-173 End of a practice session

Answer four questions of Trafikregler in Swedish, the second and the fourth wrong, and close the session; then start a session and close it before the first answer. Do the first again from Home and from Framsteg. Expected: the end says Passet är klart and 4 frågor i Trafikregler with the minutes, 2 av 4 rätt, four segments that are green, red, green and red, and that the two mistakes are now in Dina fel, and Klar goes back to where the session began: Övning, Home or Framsteg. The session without answers goes back to Övning without the end.

```test
id: TC-APP-173
title: End of a practice session
verifies: SWR-APP-217, SYS-001
level: component
status: passed
```

### TC-APP-174 Gain of a session

Close a session of Trafikregler for a learner who had answered 40 questions before it, a session of every test area for the same learner, a session for a learner who had answered 10 questions before it, and a session of questions about rules that the exam asks nothing more about. Expected: the first end shows Trafikregler's expected share before and after the session, with the change in percentage points, on a bar that marks 80 %; the second shows the share of all test areas together; the third shows no share; and the fourth says the share once, such as Fortsatt 72 % rätt.

```test
id: TC-APP-174
title: Gain of a session
verifies: SWR-APP-218, SYS-020
level: component
status: passed
```

### TC-APP-175 Dina fel and Din plan at the end of a session

Close a session with two new mistakes for a learner who had three questions in Dina fel and has studied 7 of 15 minutes today. Expected: the end shows Dina fel with 5 frågor, 2 nya, and Din plan with today's minutes against 15. A tap on Dina fel starts a session of the mistakes, and a tap on Din plan opens Din plan.

```test
id: TC-APP-175
title: Dina fel and Din plan at the end of a session
verifies: SWR-APP-219, SYS-220
level: component
status: passed
```

### TC-APP-176 No mistakes left

Answer a session of Dina fel with two mistakes in Swedish, one of them wrong at the first try. Expected: after the last right answer, the end says Inga fel kvar and Bra jobbat! Du har svarat rätt på alla dina fel., with 2 av 3 rätt, and Dina fel shows in grey that it has no mistakes.

```test
id: TC-APP-176
title: No mistakes left
verifies: SWR-APP-220, SYS-006
level: component
status: passed
```

### TC-APP-177 Sheets over the answer

Answer a practice question wrong in Swedish, open its source and close the sheet, then open Rapportera fel and cancel it. Expected: the wording of the provision opens as a sheet over the session with its section and the date it was fetched, and closes to the same question with its answer and explanation; the report opens as a sheet with the kinds of error, and closes to the same answer.

```test
id: TC-APP-177
title: Sheets over the answer
verifies: SWR-APP-221, SYS-011
level: component
status: passed
```

### TC-APP-178 Coach's question and scope

Open Fråga coachen from the answer of a practice question in Swedish. Expected: the coach says under its title that it answers only about the question and the theory for the licence, shows the question with its right answer, and its field asks Vad undrar du om frågan?.

```test
id: TC-APP-178
title: Coach's question and scope
verifies: SWR-APP-222, SYS-029
level: component
status: passed
```

### TC-APP-179 Zoom buttons

Open a question image in full screen in Swedish, tap the button that zooms in until it is dimmed, and then the button that zooms out once. Expected: the size between the buttons says 100 %, then 200 %, 300 % and 400 %, where the button that zooms in is dimmed, and then 300 %; at 100 % the button that zooms out is dimmed, and TalkBack reads each button's name and the size.

```test
id: TC-APP-179
title: Zoom buttons
verifies: SWR-APP-223, SYS-003
level: component
status: passed
```

### TC-APP-180 Place of a missing picture

Practise Testområde 2 in Swedish, whose first question has a picture and whose next question has none. Expected: the first question shows its picture; the next shows in the picture's place the drawing with the sign of its test area, and TalkBack skips the drawing.

```test
id: TC-APP-180
title: Place of a missing picture
verifies: SWR-APP-224
level: component
status: passed
```

### TC-APP-181 Title of a practice session

Start a session of mixed questions, and then a session of Testområde 2, in Swedish. Expected: the first says Blandade frågor beside the close button, with the test area of its question as a tag; the second says Testområde 2, with no tag.

```test
id: TC-APP-181
title: Title of a practice session
verifies: SWR-APP-225
level: component
status: passed
```

### TC-APP-182 Legal basis in one link

Answer a question in practice, in Swedish, that cites three sections of Testförordningen, and tap its legal basis. Expected: one link says Testförordningen 2 kap. 1 § och 2 till, and TalkBack reads all three references in full; the sheet says Lagstöd, with the wording of each section under its own heading.

```test
id: TC-APP-182
title: Legal basis in one link
verifies: SWR-APP-010, SWR-APP-011
level: component
status: passed
```

### TC-APP-183 Haptic of an answer

Answer one question of a practice session right and the next wrong, in Swedish. Expected: Svara gives the haptic of a success for the right answer and the softer haptic of a warning for the wrong answer, once each.

```test
id: TC-APP-183
title: Haptic of an answer
verifies: SWR-APP-226
level: component
status: passed
```

### TC-APP-184 Setting of haptics

Choose Av under Vibrationer in Inställningar, start the app again and practise: save a question and answer it. Expected: Vibrationer says På until the choice and Av after it, also after the start, and neither Spara nor Svara gives a haptic.

```test
id: TC-APP-184
title: Setting of haptics
verifies: SWR-APP-227
level: component
status: passed
```

### TC-APP-185 Test coach

In a development build without the API's address, open the coach from a practice answer without an account, and then with one, accept the AI notice and send "Varför?". Expected: without an account, a popup says that the coach needs one. With one, the coach opens, its bubble says that the coach is answering, and after 1.5 seconds the answer arrives word by word under the label Förhandsvisning, without the label Svar skapat av AI, and says that the AI coach is not set up yet. In a release build without the API's address, the coach says that it opens when the pilot's server runs.

```test
id: TC-APP-185
title: Test coach
verifies: SWR-APP-228, SWR-APP-262
level: component
status: passed
```

### TC-APP-186 Test coach's questions of the day

In a development build without the API's address, open the coach with an account of the free version, ask three questions, leave and open it again, and then open it on the next day. Repeat the first step with Hela vägen. Expected: the count shows 3 frågor kvar idag at the opening, then 2, 1 and 0 after the answers; at 0 the field takes no text, also after the coach opens again that day; the next day the count shows 3 again. With Hela vägen it starts at 20.

```test
id: TC-APP-186
title: Test coach's questions of the day
verifies: SWR-APP-229
level: component
status: passed
```

### TC-APP-187 Coach typing indicator

Send a coach question whose answer starts after a wait, first with reduced motion off and then with it on. Expected: until the first part arrives, the coach's bubble shows three dots that rise in turn, which the screen reader reads as Coachen svarar …, and the text takes their place when it arrives; with reduced motion the dots stand still.

```test
id: TC-APP-187
title: Coach typing indicator
verifies: SWR-APP-230
level: component
status: passed
```

### TC-APP-188 Popup when the coach questions are used up

In a development build without the API's address, ask the test coach's three questions of the day with the free version, and then its twenty with Hela vägen. Expected: after the last answer has arrived, a popup says that the questions of the day are used up and that new ones come tomorrow, and in the free version that Hela vägen gives more at once, with the way to it. It closes with one tap, and the field stays closed.

```test
id: TC-APP-188
title: Popup when the coach questions are used up
verifies: SWR-APP-231, SWR-APP-264
level: component
status: passed
```

### TC-APP-189 Coach haptics

Send a coach question and wait for its whole answer, first with Vibrationer on and then with it off. Expected: Skicka gives the haptic of a button and the end of the answer a success haptic, and with Vibrationer off neither gives one.

```test
id: TC-APP-189
title: Coach haptics
verifies: SWR-APP-232
level: component
status: passed
```

### TC-APP-190 Coach history

Ask the coach two questions about a practice question, leave the coach, and open it for the same question again that day and the next day. Expected: the earlier questions and answers show with their labels and cited provisions, under Idag that day and under Igår the next day, and opening the coach does not change the count of questions left.

```test
id: TC-APP-190
title: Coach history
verifies: SWR-APP-233
level: component
status: passed
```

### TC-APP-191 Notification of a coach answer

Send the first coach question and allow notifications; send another and put the app in the background before its answer has arrived; send a third and keep the app in the foreground. Expected: the app asks for leave to notify at the first question, a notification says Coachen har svarat with neither the question nor the answer when the second answer arrives, and the third gives no notification.

```test
id: TC-APP-191
title: Notification of a coach answer
verifies: SWR-APP-234
level: component
status: passed
```

### TC-APP-192 Coach conversations

Ask the coach about one practice question yesterday and about another today, and open AI-coachen from Övning. Expected: today's conversation shows first under Idag and the other under Igår, each with its practice question and the learner's latest question, and a tap on a conversation opens the coach for its question with its questions and answers.

```test
id: TC-APP-192
title: Coach conversations
verifies: SWR-APP-235
level: component
status: passed
```

### TC-APP-193 Search in the coach conversations

With three conversations, search for a word of one answer, then for a word of another practice question written in capitals, then for a word in none. Expected: each search shows only the conversation that holds the word, and the last one says that no conversation holds it.

```test
id: TC-APP-193
title: Search in the coach conversations
verifies: SWR-APP-236
level: component
status: passed
```

### TC-APP-194 Choices of the coach conversations

Have conversations about a question whose picture is a road sign and about questions of two test areas, and open AI-coachen from Övning. Expected: the choices are Alla, Vägmärken and the two test areas in the package's order, Alla is chosen, and each other choice shows only its conversations.

```test
id: TC-APP-194
title: Choices of the coach conversations
verifies: SWR-APP-237
level: component
status: passed
```

### TC-APP-195 Coach conversations about road signs

Give the rule a question whose picture is a road sign of the package, one with a road sign as the picture of an option, one that cites the provision of a road sign, and one that does none of these. Expected: the first three are about road signs and the fourth is not.

```test
id: TC-APP-195
title: Coach conversations about road signs
verifies: SWR-APP-238
level: unit
status: passed
```

### TC-APP-196 Ways to the coach conversations

Without coach conversations, open Övning, Prov and the road sign library; then ask the coach about a question with a road sign, and open them again. Expected: without conversations, Övning shows AI-coachen grey and the other two show no way to it; afterwards all three show it with the number of conversations, and the library opens the page with Vägmärken chosen.

```test
id: TC-APP-196
title: Ways to the coach conversations
verifies: SWR-APP-239
level: component
status: passed
```

## 22. Settings

### TC-APP-262 Settings with what holds now

Open the settings of a signed-in learner with a name, a picture, a level, a booked test and access. Without a connection, change the name, the picture, the level, the test day, both languages, the speed and the vibrations, and close each sheet with Klar, with Back or outside it. Take the test day away. Expected: every row says what holds. Each change shows on its row and in the rest of the app at once, whichever way the sheet closes, and still holds after a restart.

```test
id: TC-APP-262
title: Settings with what holds now
verifies: SWR-APP-316, SWR-APP-317, SWR-APP-157, SWR-APP-049, SYS-234
level: component
status: passed
```

### TC-APP-263 Settings without an account

Open the settings with nobody signed in, sign in from there and sign out again. Expected: the head offers the sign-in, and there is neither Ditt plugg nor Konto. After the sign-in the learner is back in the settings, with the card, the answers and the account.

```test
id: TC-APP-263
title: Settings without an account
verifies: SWR-APP-318
level: component
status: passed
```

### TC-APP-264 Whole exam for "test soon"

As a learner who has answered questions and checks, change the level to "test soon", then submit an exam simulation. Do the same on the planned test day, and with the weak spots of an earlier exam left. Expected: the next step is a whole exam as soon as the level has changed, also before the mistakes of the earlier exam and when the day's minutes have reached the goal, and stays so until an exam simulation is submitted. Then the plan goes on by its order. On the test day the warm-up stays.

```test
id: TC-APP-264
title: Whole exam for "test soon"
verifies: SWR-APP-319, SWR-APP-169, SWR-APP-187
level: component
status: passed
```

### TC-APP-265 The tour again

Press Se touren igen in the settings, signed in and without an account, and leave the tour from its first page, from its last page and with Back. Expected: the tour of the first start shows, and every way out of it leads back to the settings, with the study unchanged.

```test
id: TC-APP-265
title: The tour again
verifies: SWR-APP-320
level: component
status: passed
```

### TC-APP-266 Version of the app

Open the version in the settings with a stand-in for the update server that has nothing new, has another version, or does not answer, with automatic updates off and on. Expected: the sheet shows the version and the day of the latest update, says that it looks, and then that the app has the latest version, that there is another one or that there is no connection, with everything in the same places. With another version, the row says so with a mark, and the update downloads and restarts the app from the sheet, in both choices.

```test
id: TC-APP-266
title: Version of the app
verifies: SWR-APP-321, SWR-APP-322
level: component
status: passed
```

### TC-APP-267 Sign-out

With every answer sent, and with 12 answers waiting, press Logga ut, answer Avbryt, and then Logga ut again. Expected: the card says Allt är sparat, or that 12 answers wait. The question says that everything stays with the account, and in the second case that 12 answers are sent at the next sign-in. After Avbryt the learner is still signed in. After the sign-out the settings stay open without the account.

```test
id: TC-APP-267
title: Sign-out
verifies: SWR-APP-323, SWR-APP-324
level: component
status: passed
```

### TC-APP-268 Speed that is heard

Choose each speed in the settings, in Swedish and in English, and close the sheet while a sentence is read. Expected: each choice reads the sentence of the interface language at that speed, a new choice stops the one before, and closing the sheet stops the reading.

```test
id: TC-APP-268
title: Speed that is heard
verifies: SWR-APP-325, SWR-APP-067
level: component
status: passed
```

### TC-APP-269 Own address

As a signed-in learner, enter the own address as the new one, also with capital letters. Expected: the app says that it is the learner's address already, and no code is asked for.

```test
id: TC-APP-269
title: Own address
verifies: SWR-APP-326
level: component
status: passed
```

### TC-APP-284 Free version or Hela vägen

Open the settings without an account, with an account in the free version, with access that ends in 90 days and in 6, while a purchase waits for approval, and after the access has ended. Press the first row in each. Expected: the row says "Du har gratisversionen" without access and "Du har Hela vägen" with it. Under it stands what Hela vägen has, the last day with the days left in the last week, that the purchase waits, or the day when the access ended. The row leads to the page of Hela vägen.

```test
id: TC-APP-284
title: Free version or Hela vägen
verifies: SWR-APP-348, SWR-APP-107
level: component
status: passed
```

## 23. Settings of a tester

### TC-APP-274 Who has the settings of a tester

In a development build without the API's address, open the settings with haidar@test.se, with saif@test.se, with a new account and without an account. Change the address of haidar@test.se too, and then start a build with the API's address. Expected: only haidar@test.se has the row Test och utveckling, also at its new address, where the page and its jumps work as before. A build with the API's address has the row for nobody.

```test
id: TC-APP-274
title: Who has the settings of a tester
verifies: SWR-APP-334, SYS-235
level: component
status: passed
```

### TC-APP-275 Nothing for testers in a release

Run pnpm check:licences, which exports the release bundles of both platforms. Expected: neither bundle has the page of a tester, the jumps, the moved day, the test server or the test package.

```test
id: TC-APP-275
title: Nothing for testers in a release
verifies: SWR-APP-335
level: integration
status: passed
```

### TC-APP-276 Free or bought

With answers from a bought account, press Gratis, look at Home, a locked moment and Prov, and press Köpt. Then choose 7 dagar kvar and Har tagit slut. Expected: the whole app is that of a free learner at once, without a word about access that has ended, and then that of one who has bought, with the same answers and purchases. With 7 days left the popup of the last days comes on Home, and after the end the app says that the access has ended.

```test
id: TC-APP-276
title: Free or bought
verifies: SWR-APP-336, SWR-APP-337
level: component
status: passed
```

### TC-APP-277 Made-up purchase

Make up a purchase of each access period, and one of each end. Expected: the receipt opens at once with the day, the time and the mark of its end: Test, Väntar or Återbetalt. Betalt opens the package until the last day of the period. A purchase that waits is approved after 20 seconds, and a refunded one ends its access.

```test
id: TC-APP-277
title: Made-up purchase
verifies: SWR-APP-338
level: component
status: passed
```

### TC-APP-278 Jump to a moment

With another test account's answers on the device, jump to each of the six moments, answer Avbryt first, and walk through Home, Din plan, Teorikunskap, Prov and Framsteg at each. Expected: the question lists what the app will hold, and Avbryt changes nothing. After each jump the pages say what the question said, with the likely score of the core from the answers themselves. The other account's answers are untouched.

```test
id: TC-APP-278
title: Jump to a moment
verifies: SWR-APP-339, SWR-APP-340, SWR-APP-341
level: component
status: passed
```

### TC-APP-279 Day of the app

Move the day to tomorrow, to a week later and to the planned test day, and start the app again. Expected: the plan, today's session, the days to the test, the repetitions, the access and the receipts go by the new day everywhere and after the restart. A day before the one that holds cannot be chosen.

```test
id: TC-APP-279
title: Day of the app
verifies: SWR-APP-342
level: component
status: passed
```

### TC-APP-280 Content and update server

Choose the drafts of car B and then the test package, and each answer of the update server. Expected: the whole app shows the chosen package at once. The version in the settings answers as chosen, and an update starts the app again without another version.

```test
id: TC-APP-280
title: Content and update server
verifies: SWR-APP-343, SWR-APP-344
level: component
status: passed
```

### TC-APP-281 Facts of the build

Open the facts with answers that wait, without a connection, and share them. Expected: the version, the content with its day, the number of answers to its questions and what waits are right, and the shared text has the same facts and no answer.

```test
id: TC-APP-281
title: Facts of the build
verifies: SWR-APP-345
level: component
status: passed
```

### TC-APP-282 Tag on Home

Change the access, jump to a moment and move the day, one at a time, and look at Home. Reset each change. Expected: the tag says "Test: gratis", "Test: dag 14" and "Test: 5 februari", a press on it leads to the settings of a tester, and without a change there is no tag.

```test
id: TC-APP-282
title: Tag on Home
verifies: SWR-APP-346
level: component
status: passed
```

### TC-APP-283 Reset

With the answers of two accounts, press Nollställ appen, answer Avbryt, and then Nollställ. Expected: Avbryt changes nothing. After the reset the app starts with the welcome tour, and neither account has anything on the device.

```test
id: TC-APP-283
title: Reset
verifies: SWR-APP-347
level: component
status: passed
```

### TC-APP-285 App without a connection

As the tester, turn the connection off. Answer questions, open the settings, the version, the purchase and the sign-out, start the app again, and turn the connection on. Expected: the answers count on the phone at once, and the settings and the question before the sign-out say how many wait. The version and the purchase say that there is no connection. The app is still without one after the restart, and Home's tag says so. When the connection is back, the answers are sent without a press and the settings say that everything is saved.

```test
id: TC-APP-285
title: App without a connection
verifies: SWR-APP-349, SWR-APP-324, SWR-APP-346
level: component
status: passed
```

## 24. Simulator

### TC-APP-286 Right-of-way rules

Give the rule engine the nine crossings of the design: the right-hand rule, give way, stop, the main road and a left turn. Expected: it gives the order that a table of the provisions gives for each, it allows an order exactly when nobody in it drives before someone that they yield to, and it names the two that may drive at the same time.

```test
id: TC-APP-286
title: Right-of-way rules
verifies: SWR-APP-361, SYS-181, SYS-237
level: unit
status: passed
```

### TC-APP-287 Playback of an order

Play every order of the road users of the nine crossings. Expected: in an order that the rules allow, everyone leaves the crossing and nobody touches anybody. In every other order, the playback stops with the two road users of the mistake between 0.5 m and 1.2 m apart, also when a slow truck turns in front of a car on its way to the same road.

```test
id: TC-APP-287
title: Playback of an order
verifies: SWR-APP-362, SWR-APP-363, SWR-APP-366, SYS-184, SYS-185
level: unit
status: passed
```

### TC-APP-288 Pace by the clock

Play the same order with 20, 60 and 120 pictures in a second, and with a pause of half a second between two pictures. Expected: after 3 seconds every road user is at the same place, within 5 cm, each time.

```test
id: TC-APP-288
title: Pace by the clock
verifies: SWR-APP-357, SYS-272
level: unit
status: passed
```

### TC-APP-289 Order by taps

Open the sample situation. Tap the three road users one after the other, tap one of them again and then once more, and tap Kör. Expected: each tap gives the next number, the second tap takes the number back and the numbers after it move up, Kör is dimmed until all three have a number, and the haptics are those of a choice (SWR-APP-261).

```test
id: TC-APP-289
title: Order by taps
verifies: SWR-APP-358, SWR-APP-360
level: component
status: passed
```

### TC-APP-290 Wrong order

Give a wrong order in the sample situation and tap Kör. Tap Se rätt ordning when the reason stands. Expected: the scene gets the two road users of the mistake to play, the page says Inte riktigt with who had to wait, for whom and why, and with the provision, and the scene marks the place, the way and the line. Then the right order plays, and one reason for each road user stands under Rätt ordning.

```test
id: TC-APP-290
title: Wrong order
verifies: SWR-APP-362, SWR-APP-364, SWR-APP-365, SWR-APP-366, SWR-APP-367
level: component
status: passed
```

### TC-APP-291 Right order

Give the right order in the sample situation, and in one in which two may drive at the same time, in both orders. Tap the provision, go back, and tap Se igen. Expected: the page says Rätt with one reason for each road user, the second situation says which two may drive at the same time after both orders, the provision opens its wording, and the scene plays the right order again.

```test
id: TC-APP-291
title: Right order
verifies: SWR-APP-361, SWR-APP-366, SWR-APP-367, SWR-APP-368, SWR-APP-369, SYS-186
level: component
status: passed
```

### TC-APP-292 Views of a situation

Open the sample situation for the first time, choose the driver's seat, close it and open it again. Expected: it starts from above, the button of the chosen view is marked and says so to a screen reader, and the second time it starts from the seat.

```test
id: TC-APP-292
title: Views of a situation
verifies: SWR-APP-352, SWR-APP-353, SWR-APP-354
level: component
status: passed
```

### TC-APP-293 Situation in a list

Open the sample situation with a screen reader on, and then with reduced motion. Give a wrong order in the list, and then the right one. Expected: the list names each road user with where it comes from, the sign of that road and where it goes, a press gives and takes its number, the picture is one image whose text is the situation in one sentence, what the sheet says after the answer is announced, and with reduced motion the scene gets still pictures only. Nothing moves, so there is no button to see it again.

```test
id: TC-APP-293
title: Situation in a list
verifies: SWR-APP-370, SWR-APP-371, SWR-APP-384, SYS-193, SYS-194
level: component
status: passed
```

### TC-APP-294 Situation without its picture

Open the sample situation on a device that cannot draw it, and then on one whose web view never answers, where the learner spends a minute in another app on the way. Expected: the page shows the list at once, or after 20 seconds in the app, without an error, and the learner can answer it to the end. The buttons of the views, the light and the weather and the one to see it again are not there. The button that reads aloud is.

```test
id: TC-APP-294
title: Situation without its picture
verifies: SWR-APP-372, SWR-APP-382, SWR-APP-383, SWR-APP-384
level: component
status: passed
```

### TC-APP-295 Light, weather and sound

Open the sheet Ljus och väder, choose darkness and snow, and close it. Then tap the speaker. Expected: the scene changes behind the sheet, everyone waits until it is closed, and the question is read aloud with the line on what to go by.

```test
id: TC-APP-295
title: Light, weather and sound
verifies: SWR-APP-376, SWR-APP-377
level: component
status: passed
```

### TC-APP-296 Situation on the phone

Install the production build on the reference device, switch to flight mode and open the sample situation. Go through a mistake and a right order from above, from behind and from the seat, turn the head with a finger, and tap the names at the edge. Look from all three views at a situation in which a car and a cyclist turn. In the middle of an answer, leave the app for others that need much memory, and come back. Expected: the lines of the roads come first and then the scene, with the road users, the signs, the light and the weather of the description. From the seat, everyone can get a number, the view turns to who drives first and follows the finger, and no request is made. The turn signals of the car blink from the question until the turn is done, and are easy to see in each view, and the cyclist holds out the arm until the bicycle rolls. After the other apps the scene stands there with the answer as it was, or is built again.

```test
id: TC-APP-296
title: Situation on the phone
verifies: SWR-APP-350, SWR-APP-351, SWR-APP-355, SWR-APP-356, SWR-APP-359, SWR-APP-364, SWR-APP-375, SWR-APP-381, SWR-APP-387, SYS-180, SYS-236, SYS-243, SYS-244, SYS-254, SYS-255, SYS-256, SYS-275, SYS-276
level: system
status: approved
```

### TC-APP-297 Frame time of the simulator

Measure the time of every picture on the reference Android device while the sample situation plays a wrong and a right order in each view, 10 times. Do the same on a low-cost phone. Expected: at least 95 % of the pictures take at most 17 ms on the reference device, and a phone that draws fewer than 48 pictures in a second gets fewer points within a second.

```test
id: TC-APP-297
title: Frame time of the simulator
verifies: SWR-APP-373, SWR-APP-374, SYS-195
level: analysis
status: approved
```

### TC-APP-298 Door of the simulator

Press the door Simulator on Home with a content release that has a situation, and with one that has none. Expected: the first opens the page of the simulator, and the second the page Under utveckling.

```test
id: TC-APP-298
title: Door of the simulator
verifies: SWR-APP-378
level: component
status: passed
```

### TC-APP-299 Signs of the road users

Open a situation on a crossing with signs, give two of the road users their number, and answer it to the end. Then open one on a crossing without signs. Expected: each road user has the sign of the road that it comes from, and the place of its number beside it is empty until the number comes, from every view, at the edge of the picture and in the list. While they drive, the numbers go with them without the signs, and the signs come back with the reasons. On the crossing without signs nobody has a sign, and the place of the number stands alone.

```test
id: TC-APP-299
title: Signs of the road users
verifies: SWR-APP-379
level: component
status: passed
```

### TC-APP-300 Pace of the simulator

Open the facts of the build on a device that has shown no traffic situation, and then after a situation that was played to its end. Expected: the first time nothing says how the simulator runs. Then the pictures in a second with their sharpness, the time within which 95 % of them came and the time to the first scene stand among the facts, and the shared text has them too.

```test
id: TC-APP-300
title: Pace of the simulator
verifies: SWR-APP-380
level: component
status: passed
```

### TC-APP-301 Scene that the phone takes back

Open a situation, give two numbers, and take the scene from the web view. Do it again after more than 30 seconds, while everyone drives, once while the learner is in another app, and then twice within 30 seconds. Expected: each time the app builds the scene again with the numbers and the drive as they were, but not before the learner is back in the app. After the second loss within 30 seconds the learner goes on in the list with the same numbers, without the buttons that change the scene, and an answer that was playing comes at once. Then take the scene in the middle of a drive with a teacher. Expected: a drive with the same task begins, with nothing of what was tapped before.

```test
id: TC-APP-301
title: Scene that the phone takes back
verifies: SWR-APP-381, SWR-APP-382, SWR-APP-383, SWR-APP-440
level: component
status: passed
```

### TC-APP-302 Next situation

Not run: SWR-APP-385 is deprecated, because a round chooses its situations by what the learner knows (D-218), and TC-APP-308 tests that choice. The test case stays for traceability. Answer the eighth situation of the test package and tap Nästa. Leave Simulator without an answer to the ninth, and open it again. Expected: Nästa leads to the ninth situation without any numbers, and Simulator opens with the ninth again, because the eighth was answered last.

```test
id: TC-APP-302
title: Next situation
verifies: SWR-APP-385
level: component
status: approved
```

### TC-APP-303 Turn signals

Look at everyone at the line in each of the nine crossings. Then let a car drive to the left, to the right and straight on. Expected: whoever turns has the signal of that side at the line, and the others have none. Everyone stands where the drive begins. The signal goes off once, when the turn is done.

```test
id: TC-APP-303
title: Turn signals
verifies: SWR-APP-386
level: unit
status: passed
```

### TC-APP-305 Page of the simulator

Open the simulator of the test package before the first answer, with two situations solved and one missed, and with all of them solved. Tap Börja. Expected: the card says Börja här, then Öva igen with the missed situation, and then that every one is solved. The card also names its exercise. Each place has its name and how many are solved, and one line names the two places to come. The round begins with the situation of the card, looking as its picture does. Every situation of car B has a picture that was made from the scene it has now, and no picture is left over. Each of them is a round world of the same size, with nothing round it (D-224).

```test
id: TC-APP-305
title: Page of the simulator
verifies: SWR-APP-389, SWR-APP-390, SWR-APP-403, SYS-277, SYS-278
level: component
status: passed
```

### TC-APP-306 Page of a place

Open the first place with two of its seven situations solved and one missed, tap an exercise, close the round without an answer, and tap the button of the place. Then open the second place with one of its two solved, and a place that the package does not have. Expected: the page shows how many are solved, to practise again and new, in the singular for one, and its four exercises are on the way, to practise again, solved and new, each with its own count. The exercise starts a round of its two situations and the button one of five. The unknown place says that the package has no situations yet.

```test
id: TC-APP-306
title: Page of a place
verifies: SWR-APP-391, SWR-APP-393, SYS-277, SYS-278
level: component
status: passed
```

### TC-APP-307 States of situations and exercises

Give the core answers in rounds: right, wrong, and right again in the same round after a mistake, then right answers on the day when the situation is due and before it. Expected: a situation is new, then solved or missed by the first answer in the latest round. It is due after 1, 3, 8, 20 and 50 days, and an early answer changes nothing. An exercise is missed with one missed situation, solved with all of them solved, new before the first answer, and otherwise started.

```test
id: TC-APP-307
title: States of situations and exercises
verifies: SWR-APP-392, SWR-APP-393, SWR-APP-404, SYS-278
level: unit
status: passed
```

### TC-APP-308 Round of situations

Choose rounds of the test package and of made-up places: without answers, with missed situations of different ages, with solved ones that are due, with everything solved, and round after round in one sitting. Then play a round from the page of the simulator. Expected: the round has five situations or all of the few there are. The missed ones come first, the one missed longest ago before the others, then a new one, then at most two solved ones that are due, and then new ones, the first of each exercise before the second of any, also with more exercises than a round has room for. Those met in this sitting come last, and those solved in it only when nothing else is left. The same answers always give the same round.

```test
id: TC-APP-308
title: Round of situations
verifies: SWR-APP-394, SWR-APP-395, SYS-239
level: unit
status: passed
```

### TC-APP-309 Missed situation in the same round

Answer the first situation of a round of five wrong and the next ones right. Then miss the only one in a round of one. Expected: the missed one comes back after two others with the words En gång till, and does not count as one more of the five. The round of one asks it again until it is right, and only then leads to the result.

```test
id: TC-APP-309
title: Missed situation in the same round
verifies: SWR-APP-396, SYS-240
level: component
status: passed
```

### TC-APP-310 Variants of a situation

Make every variant of the nine crossings of the design, of a crossing with a cyclist and of one in which a car turns. Expected: everyone comes from the same road and goes the same way, and yields to the same roads by the same rules. Every variant has other vehicles than the situation and than each other, none twice, and the houses on other sides. A cyclist stays a cyclist, and a bus never turns. A crossing with a cyclist alone has one variant, in which only the houses differ. In a round, a missed situation comes back as another scene.

```test
id: TC-APP-310
title: Variants of a situation
verifies: SWR-APP-397, SYS-187
level: unit
status: passed
```

### TC-APP-311 Situation answers on the device

Give a wrong order in a situation and tap Kör, then watch the right order. Then change and delete the stored answer in the store itself, and open a store that an earlier version of the app made. Expected: the answer is stored before anyone drives, with the order that the learner gave, whether it is right, the version of the situation, the release, the round and the time, and only the first try counts. The store refuses the change and the deletion, and the earlier store gets the new table and keeps what it has.

```test
id: TC-APP-311
title: Situation answers on the device
verifies: SWR-APP-398, SYS-278
level: integration
status: passed
```

### TC-APP-312 End of a round of situations

Play a round of two with one mistake, a round of five without any, and one that the learner closes after one answer with the button and with the phone's Back. Expected: the end comes over the last scene and says how many were right at the first try, how many are solved now of all and how many more than before, and the exercises of the round, those with a mistake first. Klar leads back to where the round began. The link starts the next five when there are more, and otherwise says Öva igen.

```test
id: TC-APP-312
title: End of a round of situations
verifies: SWR-APP-399, SYS-278
level: component
status: passed
```

### TC-APP-313 Light and weather that stay

Open a round, choose night and rain, answer, and go on. Close the app and start a round of another place. Expected: the first scene is in daylight and dry weather, and every scene after the choice is by night in rain, also after the restart.

```test
id: TC-APP-313
title: Light and weather that stay
verifies: SWR-APP-400, SYS-276
level: component
status: passed
```

### TC-APP-314 Free version of the simulator

Open the simulator as a learner without access, tap Lås upp, an exercise that is locked and one that has a free situation. Then solve the free ones, and open a round of a locked exercise by its address. Expected: the first situation of each place is open, and the page says how many are free and how many there are in all. The locked exercise and Lås upp lead to the popup of the lock, the free one plays alone in its round, the card then shows a locked situation, and the address leads to the page of the lock.

```test
id: TC-APP-314
title: Free version of the simulator
verifies: SWR-APP-401, SYS-203
level: component
status: passed
```

### TC-APP-315 Door of the simulator with progress

Look at Home with two situations solved, then with one missed besides. Expected: the door of the simulator says that two of all situations are solved, and then also that one is to be practised again, without a restart of the app.

```test
id: TC-APP-315
title: Door of the simulator with progress
verifies: SWR-APP-402, SYS-278
level: component
status: passed
```

### TC-APP-316 Right of way in a roundabout

Give the rule engine a roundabout with somebody in it from the left of the learner, one with somebody who waits on the road towards the learner and a bus in the roundabout, and one in which the learner is in the roundabout and somebody waits on the next road. Then play every order. Expected: whoever waits yields to who is in the roundabout and whose way meets theirs, by 3 kap. 22 §, and the two that may drive at once are named. Nobody touches anybody in an order that is right, and each mistake ends just before the two would touch.

```test
id: TC-APP-316
title: Right of way in a roundabout
verifies: SWR-APP-405, SWR-APP-439
level: unit
status: passed
```

### TC-APP-317 Question in a roundabout

Open the right-of-way situations of "Ett körfält" with the picture and with the list, and give a wrong and a right order. Expected: the page says by which road the learner drives out and, where it is so, that the learner is in the roundabout already. The reasons name the roundabout and 3 kap. 22 §, and the list says who waits and who is in the roundabout.

```test
id: TC-APP-317
title: Question in a roundabout
verifies: SWR-APP-405, SWR-APP-406
level: component
status: passed
```

### TC-APP-318 Drive by the book

Let a driver who follows the rules take the traffic of every drive that the app can choose, to every road out, with each amount of help. Expected: every drive ends out by the road that the teacher asked for, with every remark good, and the driver never waits longer than 15 seconds for room. In a drive with a row or with much traffic the driver waits for somebody, and in the two other kinds for nobody. The time to the end is under a minute.

```test
id: TC-APP-318
title: Drive by the book
verifies: SWR-APP-407, SWR-APP-412, SWR-APP-415, SWR-APP-417, SYS-257, SYS-258, SYS-263
level: unit
status: passed
```

### TC-APP-319 Mistakes that the teacher sees

Let a driver take the traffic of the drives and drive in without looking, stop in the roundabout for 9 seconds, wait at the line although there is room, stop 2 metres over the line, forget the turn signal for a lap, show it late, and drive out by another road. Expected: the teacher remarks on that mistake, with its moment and who it touched, and on no other. Whoever drives in without looking hears "Stopp!" or who had to brake, and nobody touches anybody. Over the line without hindering anybody is no remark. Whoever stands in the roundabout hears it within 3 seconds, the horn follows when somebody stands behind, and whoever forgets the signal drives another lap.

```test
id: TC-APP-319
title: Mistakes that the teacher sees
verifies: SWR-APP-414, SWR-APP-420, SWR-APP-423, SWR-APP-425, SWR-APP-426, SWR-APP-427, SWR-APP-430, SYS-185, SYS-266, SYS-267, SYS-268
level: unit
status: passed
```

### TC-APP-320 The learner's car

Drive with the pedal and the arrows alone in an empty roundabout. Expected: the car pulls away while the pedal is held and brakes when it is not. Without a signal it goes round and round, and with the signal to the right it drives out by the next road. An arrow turns its signal on, and off again with a second tap. The signal to the left goes out in the roundabout, and the one to the right behind it.

```test
id: TC-APP-320
title: The learner's car
verifies: SWR-APP-409, SWR-APP-410, SWR-APP-411, SWR-APP-412, SYS-262
level: unit
status: passed
```

### TC-APP-321 Others in the roundabout

Let the learner drive by the rules, stop in the roundabout for 6 and for 14 seconds, and drive in without looking, in 48 drives, and look at every vehicle in every tenth of a second. Expected: no two of them ever touch, whoever waits at a line drives on when there is room, and everyone shows to the right before the road where they drive out, and not before the road ahead of it.

```test
id: TC-APP-321
title: Others in the roundabout
verifies: SWR-APP-416, SWR-APP-439, SYS-185
level: unit
status: passed
```

### TC-APP-322 Same drive at every pace

Take the same drive with 60, 24 and 7 pictures a second and with uneven ones. Expected: everyone is in the same place at the same time in all of them, and the teacher says the same.

```test
id: TC-APP-322
title: Same drive at every pace
verifies: SWR-APP-357, SYS-272
level: unit
status: passed
```

### TC-APP-323 Help that fades

Give the core drives in a row: none, one without remarks, two without remarks, then one with a fault, and one with a reminder. Expected: the most help at first, then one step less, the least, one step more, and the same.

```test
id: TC-APP-323
title: Help that fades
verifies: SWR-APP-432, SYS-269
level: unit
status: passed
```

### TC-APP-324 Drive in the app

Open a drive. Look at it before the start, hold and let go of the pedal, tap both arrows, and let the scene say each line of the teacher. Expected: the teacher asks for the road out with its drawing, and nothing moves until the pedal is held. The scene gets each press and each tap, and the arrow that shows has its colour. Each line stands in its colour, with a ring round the control that it is about, and names the vehicle by its colour or its kind.

```test
id: TC-APP-324
title: Drive in the app
verifies: SWR-APP-407, SWR-APP-408, SWR-APP-409, SWR-APP-410, SWR-APP-419, SWR-APP-421, SWR-APP-422, SWR-APP-424, SYS-273
level: component
status: passed
```

### TC-APP-325 Result of a drive

End drives without a remark, with a reminder, with a fault, with the brake of the teacher and out by another road. Expected: each has its heading, one sentence with its provision for what was not good, the name of what was, and the wording of the provision with a tap. The drive is stored with its remarks, and only one with a fault is wrong and comes back in the round.

```test
id: TC-APP-325
title: Result of a drive
verifies: SWR-APP-398, SWR-APP-428, SWR-APP-429, SWR-APP-430, SYS-186
level: component
status: passed
```

### TC-APP-326 Moment again

Tap the remark of a drive, then Se igen and Tillbaka. Expected: the scene plays the seconds round the moment from above, more slowly and with a mark on the road user of the remark, and the result comes back as it was.

```test
id: TC-APP-326
title: Moment again
verifies: SWR-APP-431, SYS-270
level: component
status: passed
```

### TC-APP-327 Sound of a drive

Drive with a device that has a voice for the language and with one that has none. Turn the sound off, close the app and drive again. Expected: each new line is read aloud once, a newer one takes the place of the one that is read, and nothing is read without a voice. With the sound off the voice, the horns and the ticking are silent, also after the restart.

```test
id: TC-APP-327
title: Sound of a drive
verifies: SWR-APP-433, SWR-APP-434, SYS-271
level: component
status: passed
```

### TC-APP-328 List of a drive

Open the drives of "Ett körfält" with a screen reader, with reduced motion and on a device that cannot draw the scene, and choose each row. Expected: one sentence says who comes, and three rows say what a driver could do. Each choice leads to what the teacher saw of it: the right one to no remark, and the others to the remark that belongs to them.

```test
id: TC-APP-328
title: List of a drive
verifies: SWR-APP-435, SWR-APP-436, SYS-182, SYS-193, SYS-194
level: component
status: passed
```

### TC-APP-329 New traffic for each drive

Drive the same situation 13 times, in rounds and with Kör igen. Expected: no two drives in a row have the same traffic or the same houses and gardens, and the first 12 all have different traffic.

```test
id: TC-APP-329
title: New traffic for each drive
verifies: SWR-APP-418, SYS-259
level: component
status: passed
```

### TC-APP-330 Drive on a phone

Take the seven drives of "Ett körfält" on the reference devices in each of the three views, by the rules and with each mistake of TC-APP-319. Expected: the blue way lies ahead of the car and bends with the signal. The view from above follows the car to the end, the view from the seat looks to the left at the line, and the vehicle that had to brake has a mark. The pedal answers at once, and the horn and the ticking are heard.

```test
id: TC-APP-330
title: Drive on a phone
verifies: SWR-APP-413, SWR-APP-424, SWR-APP-427, SWR-APP-434, SWR-APP-437, SWR-APP-438, SYS-236, SYS-255, SYS-262
level: system
status: approved
```

### TC-APP-331 Motorway by the book

Let a driver who follows the rules take the traffic of every drive on the motorway that the app can choose, with each amount of help. Expected: the teacher has no remark and holds nobody, everyone has asphalt under them all the way, and the drive ends where the teacher asked for in under a minute and a half. Where the learner has to decide, everything that the list says is true: the row of cars, the truck or the queue is there, and whoever comes from behind does.

```test
id: TC-APP-331
title: Motorway by the book
verifies: SWR-APP-444, SWR-APP-446, SYS-279
level: unit
status: passed
```

### TC-APP-332 Mistakes on the motorway

Let a driver take the same traffic with each of the choices of the list. Then come over close before a faster one with the gas held. Expected: exactly one of the three leads to no remark, and each other one to a remark on what was wrong with it, with its moment and who it is about. Whoever comes over less than a second before a faster one hears about it, also when nobody had to brake hard. Nobody touches anybody. Every remark that breaks a rule has its provision.

```test
id: TC-APP-332
title: Mistakes on the motorway
verifies: SWR-APP-444, SWR-APP-446, SWR-APP-447, SYS-268
level: unit
status: passed
```

### TC-APP-333 Nobody is hit on the motorway

Let a learner who presses and taps without a thought drive every situation of the motorway 25 times, with other traffic each time. Expected: no two vehicles ever touch, and every drive ends.

```test
id: TC-APP-333
title: Nobody is hit on the motorway
verifies: SWR-APP-445, SYS-185
level: unit
status: passed
```

### TC-APP-334 Pedals and arrows on a road

Drive with the gas, the brake and the arrows alone, with nobody else on the road and with somebody beside the car. Expected: the car speeds up with the gas and holds the limit, rolls on softly without a pedal, and brakes harder the longer the brake is held. An arrow shows for 1.2 seconds, the car comes over in about three and the arrow goes out. The same arrow once more keeps the car in its lane, or takes it back when it has only just begun. While somebody is beside the car it waits with its arrow on.

```test
id: TC-APP-334
title: Pedals and arrows on a road
verifies: SWR-APP-441, SWR-APP-442, SYS-262, SYS-265
level: unit
status: passed
```

### TC-APP-335 Motorway

Take the measures of the motorway from the engine and of the strips that the app draws of it. Expected: its lanes, the lane of its slip roads and of its exit and its lines are as TSFS 2010:171 and vägmärkesförordningen say, with 110 km/h on it and 60 in the exit. One can change lanes only where both lanes are. The strips cover the asphalt and nothing else, without a gap and without two over each other.

```test
id: TC-APP-335
title: Motorway
verifies: SWR-APP-453
level: unit
status: passed
```

### TC-APP-336 What the teacher says on the motorway

Drive each situation of the motorway by the rules and with mistakes, with each amount of help, and listen. Expected: the teacher asks for one thing first, says each word earlier the more help the learner needs, praises a good gap, the way back to the right and room for others, and says at once who had to brake. Beside a truck it asks for more gas, and not for the way back. It keeps the car in its lane when somebody could not brake in time, and stops it where the lane ends.

```test
id: TC-APP-336
title: What the teacher says on the motorway
verifies: SWR-APP-443, SWR-APP-444, SWR-APP-445, SYS-268, SYS-269
level: unit
status: passed
```

### TC-APP-337 Drive on a motorway in the app

Open each drive on the motorway of the test package. Look at it before the start, hold and let go of both pedals, tap an arrow and tap it again, and let the scene say each line of the teacher. Expected: the teacher asks for one thing with its drawing and reads it aloud, and nothing moves until the gas is held. Without a pedal the car rolls on, and with the brake it slows down. One tap takes the car over to the motorway, and a second tap keeps it where it is. Each line stands in its colour, with a ring round the gas, the brake or the arrow that it is about.

```test
id: TC-APP-337
title: Drive on a motorway in the app
verifies: SWR-APP-441, SWR-APP-442, SWR-APP-443, SYS-279
level: component
status: passed
```

### TC-APP-338 Result of a drive on a motorway

End each drive on the motorway by the rules, and one with a mistake. Tap its remark and then its provision. Expected: a drive by the rules has the heading Bra kört and says what went well. The other has one sentence with its provision, plays the moment again from above, opens the wording, and is stored with its remark.

```test
id: TC-APP-338
title: Result of a drive on a motorway
verifies: SWR-APP-447, SYS-186, SYS-270
level: component
status: passed
```

### TC-APP-339 List of a drive on a motorway

Open each drive on the motorway with reduced motion, and one on a device that cannot draw the scene, and choose each row. Expected: one sentence says what is there, and three rows what a driver could do. One of them leads to Bra kört, and the two others to a remark with its provision.

```test
id: TC-APP-339
title: List of a drive on a motorway
verifies: SWR-APP-446, SYS-182, SYS-193
level: component
status: passed
```

### TC-APP-340 View from above along a road

Work out the view from above in the app and in the world for places along the whole motorway, on two phones and on a tablet. Expected: the two agree, the road goes up in the picture wherever it leads, and the car, both lanes and 45 metres ahead are in it, over the controls. On a slip road the car is as far into the picture as on the motorway.

```test
id: TC-APP-340
title: View from above along a road
verifies: SWR-APP-449
level: unit
status: passed
```

### TC-APP-341 Speed and its limit in the scene

Drive on the motorway with the gas and with the brake in each view, and take the exit. Expected: the speed is that of the car, and the limit is 110 and in the exit 60. From the driver's seat neither stands over the scene, because the instrument of the car shows them.

```test
id: TC-APP-341
title: Speed and its limit in the scene
verifies: SWR-APP-448, SYS-280
level: unit
status: passed
```

### TC-APP-342 Those behind, and a look over the shoulder

Drive with traffic from behind in both lanes, and tap an arrow from the driver's seat. Expected: the nearest one in each lane within 120 metres is told of, with how far away it is, and nobody else. From the seat nobody is, because the mirrors show them. The eyes go to the side mirror and then back over the shoulder, past the pillar of the door, for at most 3 seconds. The arrow comes on after that, and the eyes are on the road again when the car comes over, also on a slip road. In the list the arrow comes on at once.

```test
id: TC-APP-342
title: Those behind, and a look over the shoulder
verifies: SWR-APP-450, SWR-APP-451, SWR-APP-452, SYS-281
level: unit
status: passed
```

### TC-APP-343 Motorway on a phone

On the reference devices, drive on to the motorway, past a truck and off it from each view, by day and by night, in rain, in snow and in fog. Expected: the lines between the lanes are seen in every weather. The speed stands beside its sign and turns red over the limit, and whoever comes from behind has a label with its colour and its distance that goes away as the vehicle comes into the picture. From the seat the mirror hangs over the road and goes away as the head turns. The pictures come evenly, and the voice, the horn and the ticking are heard.

```test
id: TC-APP-343
title: Motorway on a phone
verifies: SWR-APP-448, SWR-APP-450, SWR-APP-451, SWR-APP-454, SYS-195, SYS-281
level: system
status: approved
```

### TC-APP-344 Pace of an order

Play every right order of the nine crossings, of the roundabouts and of the traffic situations of car B. Then play one in the scene, and ask for it again before the last road user has left. Expected: the first one sets off within half a second. Whoever waits for others sets off before the last of them is 2 m past the place where their ways meet, comes there after them, and nobody touches anybody. After at most 9 seconds the app says why the order is right, while the last one still drives out. Then everyone stands at the line again. The second time it plays from the start.

```test
id: TC-APP-344
title: Pace of an order
verifies: SWR-APP-455, SWR-APP-456, SYS-184
level: unit
status: passed
```

### TC-APP-345 Lines where the scene comes

Draw the lines of a crossing, of a roundabout and of a motorway for two phones and a tablet, and open a situation on a phone whose window is lower than its screen, as on Android with its bars. Expected: the lines have the size of the screen that the scene fills. Every line goes out of the picture where the road does, also under the sheet and the pedals, or comes back to its start round an island, and the longest are drawn first.

```test
id: TC-APP-345
title: Lines where the scene comes
verifies: SWR-APP-375
level: component
status: passed
```

### TC-APP-346 When an introduction comes

Open a drive on to the motorway for the first time, leave it in the middle of its introduction, and open it again. Go past the introduction, open the drive once more, and press "Visa hur man gör" before the drive and after it. Do the same with a drive off the motorway, and open a right-of-way situation too. Expected: the introduction comes both of the first times, before the pedals, and no more by itself after the learner has gone past it. The button opens it again, and the drive after it begins from its start. The drive off the motorway has its own introduction, which comes once. The right-of-way situation has neither an introduction nor the button.

```test
id: TC-APP-346
title: When an introduction comes
verifies: SWR-APP-457, SWR-APP-460, SWR-APP-464, SYS-282, SYS-283, SYS-284
level: component
status: passed
```

### TC-APP-347 Steps of an introduction

Let the introduction "Köra på" go on by itself, and open the provision of a step. Expected: its five steps come one after the other, each with its title, its sentence and its provision, in the view that is set for it, and the line of steps has one more full part each time. The part of the step that goes on fills evenly for as long as the step lasts, also when a value that the app sets comes to the screen a moment later, as on a phone. While the wording of the provision is open, the film stands still. After the last step the whole line is full.

```test
id: TC-APP-347
title: Steps of an introduction
verifies: SWR-APP-458, SWR-APP-459, SWR-APP-462, SYS-241
level: component
status: passed
```

### TC-APP-348 From step to step, and the end

Go through the steps with the arrows and with a finger, also before the first one. Then let the film come to its end, press "Se igen", and at the next end "Prova själv". Expected: the arrows and a swipe go one step back or on, and a short swipe goes nowhere. "Se igen" begins with the first step. After "Prova själv" the learner has the pedals, at the start of the drive.

```test
id: TC-APP-348
title: From step to step, and the end
verifies: SWR-APP-463, SWR-APP-470, SYS-242
level: component
status: passed
```

### TC-APP-349 Time and view in the hands of the learner

Tap the scene of an introduction twice, stop it and go to another step, open the light and the weather, and choose a view. Expected: the film stops at the first tap and goes on from there at the second. It goes on when the learner goes to another step, and stands still behind the sheet. The chosen view stays in the steps after it and in the drive. When the learner has chosen none, the drive has the view that it had before.

```test
id: TC-APP-349
title: Time and view in the hands of the learner
verifies: SWR-APP-461, SWR-APP-462
level: component
status: passed
```

### TC-APP-350 Introduction read aloud

Let an introduction begin with the sound on, go to the next step, stop the time, turn the sound off and go on. Expected: the title and the sentence of each step are said once. The voice stops when the time does, and says nothing with the sound off.

```test
id: TC-APP-350
title: Introduction read aloud
verifies: SWR-APP-466
level: component
status: passed
```

### TC-APP-351 Introduction without motion

Open an introduction with reduced motion, and on a phone that cannot draw the scene. Expected: each step stands until the learner goes on, as a still picture in its view with its words, or with the words alone on the phone without a scene. Nothing goes on by itself, and nothing is said. After "Prova själv" the learner has the list of the drive.

```test
id: TC-APP-351
title: Introduction without motion
verifies: SWR-APP-467, SYS-194
level: component
status: passed
```

### TC-APP-352 Introduction driven by the rules

Take the whole film of each introduction without a picture. Expected: the drive comes to its end, the teacher has no remark and nobody uses the horn. The steps follow each other without a gap, and each rests on a provision. On a motorway and in a roundabout every release with such a drive has it. In the film of the way on to a motorway the gap is free before the car and behind it all the way. The car comes slowly on to the slip road and speeds up before the arrow, the arrow shows for more than 5 seconds before the car comes over, and it comes over only in the last step, at the speed of the others.

```test
id: TC-APP-352
title: Introduction driven by the rules
verifies: SWR-APP-458, SWR-APP-468, SWR-APP-472
level: unit
status: passed
```

### TC-APP-353 Time of a step

Work out how long each step of an introduction lasts at every speed of the voice. Then let the film go with such times, and with none. Expected: each step lasts at least 3.4 seconds and as long as its words take to say, and longer when the voice speaks more slowly. No step goes faster than somebody drives it, and none is slower than nine tenths of that. The drive never goes back, and its pace never jumps. While the time is stopped it stands still.

```test
id: TC-APP-353
title: Time of a step
verifies: SWR-APP-469
level: unit
status: passed
```

### TC-APP-354 Three looks before the change of lanes

Let the film come to the step "Titta först", and follow where the head turns in it and in the other steps. Expected: the eyes are on the mirror, then on the side mirror, then further back over the shoulder, each for more than 1.2 seconds, and on the road again before the car comes over. The arrow comes on after the looks (TC-APP-365). The head turns in no other step. The first step names the gap and shows more of the road than the others do.

```test
id: TC-APP-354
title: Three looks before the change of lanes
verifies: SWR-APP-465
level: unit
status: passed
```

### TC-APP-355 Lines between two scenes

Go from an introduction to the drive in the same place. Let the web view answer before the lines are drawn, and once more for the scene that was there before. Expected: the drive and its pedals come when the lines have been drawn and the web view has said that the drive stands there, and not before.

```test
id: TC-APP-355
title: Lines between two scenes
verifies: SWR-APP-375
level: component
status: passed
```

### TC-APP-356 Introduction on a phone

On the reference devices, see the introduction "Köra på" to its end, by day and by night in snow. Expected: the pictures come evenly, also when the view changes between two steps. The green ground of the gap is seen in every view and in the mirrors. The mirror, the side mirror and the blind spot come one after the other, and the voice says each step to its end.

```test
id: TC-APP-356
title: Introduction on a phone
verifies: SWR-APP-462, SWR-APP-465, SWR-APP-466, SWR-APP-469, SYS-195, SYS-241
level: system
status: approved
```

### TC-APP-357 One soft take

Let the whole film of each introduction go in the views of its steps, with 60 pictures in a second, and follow how the camera turns from one picture to the next. Expected: it turns by at most 90 degrees a second, and changes that by at most 190 degrees a second in each second, or by at most 300 in a roundabout. The two pictures on each side of the body of the car do not count, because one melts into the other there.

```test
id: TC-APP-357
title: One soft take
verifies: SWR-APP-471
level: unit
status: passed
```

### TC-APP-358 What each introduction shows

Look up the introduction to each kind of drive on a motorway and in a roundabout, and take their films without a picture. Expected: every kind of drive has one, with three to five steps that each have a title and one short sentence or two. The film begins where the app draws the lines of the place, and names what each step is about. What the first step on a long road is about stands in the picture of a phone. A marked gap has nobody in it but who comes into it.

- The way off: the board 500 metres before the exit has its name in the first step. The car keeps its speed on the motorway, turns the head to the right, brakes in the lane of the exit, and has the speed of the sign when it comes to it.
- Past a slow lorry: the car comes back to the right only when all of the lorry is behind it.
- A change of lanes: the fast car from behind goes by first.
- Letting someone in: the car slows down, the other one comes over, and the distance grows again.
- The roundabout: the car waits for those in the ring, and shows to the right after the exit before its own.

```test
id: TC-APP-358
title: What each introduction shows
verifies: SWR-APP-472, SWR-APP-473
level: unit
status: passed
```

### TC-APP-359 Exercises on the page of the simulator

Open the page of the simulator with one of three situations solved in the first exercise, one of two missed in the second, and the only one solved in the third. Tap the first exercise. Expected: the places and their exercises stand in the package's order, and the exercise of the missed situation has the card. Each of the others has its name, its state, how many are solved and a dot for each of its situations: one for a solved one, one for a missed one and a ring for a new one. A round of the three situations of the first exercise begins.

```test
id: TC-APP-359
title: Exercises on the page of the simulator
verifies: SWR-APP-474
level: component
status: passed
```

### TC-APP-360 The learner's car on its road

Lay a road through worlds to the left and to the right, and drive along it. Open the page of the simulator before the first answer, solve two situations, and come back to it. Open it again with reduced motion. Expected: the road only goes down, comes to each row and leaves it straight, and the car follows it without a jump, seen from the side that goes the way of the road. The car stands before the exercise of the next situation, first and after the answers, and a screen reader does not meet it. With reduced motion the page opens where the car is, and nothing moves.

```test
id: TC-APP-360
title: The learner's car on its road
verifies: SWR-APP-475
level: component
status: passed
```

### TC-APP-361 Introduction from the page of the simulator

Open the page of the simulator when the learner has seen the introduction to a drive in a roundabout. Tap its button at that exercise, and go past the introduction. Expected: an exercise without an introduction has no button. The introduction plays from its first step, and then the first drive of the exercise begins.

```test
id: TC-APP-361
title: Introduction from the page of the simulator
verifies: SWR-APP-476
level: component
status: passed
```

### TC-APP-362 Introduction to a crossing by the rules

Take the film of each introduction to a crossing without a picture. Expected: the steps follow each other without a gap, and each rests on a provision. Everyone drives in their turn by the rules, nobody who drives first has to brake, and all have room round them. The car shows its turn in time and stands at its line in the step that says so: at a stop sign it stands still with the nose at the line, and it never waits on a main road where the others wait for it. Before a right turn it stays behind who cycles.

```test
id: TC-APP-362
title: Introduction to a crossing by the rules
verifies: SWR-APP-468, SWR-APP-477
level: unit
status: passed
```

### TC-APP-363 What the scene shows at a crossing

Let the film of each introduction to a crossing go in its views. Expected: the way before the car ends at the line until the crossing is free. The names say which sign the learner has or that a pedestrian crossing comes, who drives first, who waits, and who cycles. From the seat the eyes go to the side from which the others come, and follow them.

```test
id: TC-APP-363
title: What the scene shows at a crossing
verifies: SWR-APP-473, SWR-APP-478
level: unit
status: passed
```

### TC-APP-364 Introduction before the first order

Open the first situation of an exercise in a crossing as a new learner. Expected: the introduction comes first, with the wording of every provision that it names behind a tap. Then the app asks for the order.

```test
id: TC-APP-364
title: Introduction before the first order
verifies: SWR-APP-457, SWR-APP-472, SYS-282
level: component
status: passed
```

### TC-APP-365 Looks before the arrow in every introduction

Follow the eyes and the turn signal through every introduction. Expected: before each arrow the eyes have been at the mirror and at the side mirror of that side, and at the blind spot where somebody can be beside the car: not on the way out of a roundabout with one lane, and not on the way back past somebody on a country road. The arrow comes on when the looks are over.

```test
id: TC-APP-365
title: Looks before the arrow in every introduction
verifies: SWR-APP-465, SWR-APP-480, SWR-APP-512, SYS-285
level: unit
status: passed
```

### TC-APP-366 Even picture with uneven time

Let a drive go while the pictures come at uneven times, as on a phone, from the seat and from behind. Take one drive in which the eyes follow somebody who walks over the road. Expected: the picture turns as softly as when they come evenly.

```test
id: TC-APP-366
title: Even picture with uneven time
verifies: SWR-APP-479
level: unit
status: passed
```

### TC-APP-367 Another way in the ring

Drive round in a roundabout past the exit, so that the car takes another way than the one that was shown. Expected: the car and the picture go on without a break.

```test
id: TC-APP-367
title: Another way in the ring
verifies: SWR-APP-479
level: unit
status: passed
```

### TC-APP-368 Look between the tap and the arrow

Tap an arrow in a drive along a road, with every kind of help, and once more before the look is over. Expected: the look comes between the tap and the arrow, and the car comes over after that. A second tap ends it without an arrow. The teacher asks for the arrow so early that there is time to look, and a good driver gets no remark. In the list there is no look to wait for.

```test
id: TC-APP-368
title: Look between the tap and the arrow
verifies: SWR-APP-452, SWR-APP-481, SYS-285
level: unit
status: passed
```

### TC-APP-369 Slow end before a touch

Play a wrong order in the scene with 60 pictures in a second, and once more with 25. Expected: everyone drives at the pace of the clock until 0.7 seconds before two almost touch. From there each picture moves them on by less than the one before, until they stand at the last place of the playback, 0.7 seconds later than the clock alone would bring them there. Both paces end at the same place. A right order plays at the pace of the clock to its end.

```test
id: TC-APP-369
title: Slow end before a touch
verifies: SWR-APP-482, SWR-APP-363
level: unit
status: passed
```

### TC-APP-370 Country road by the book

Let a driver who follows the rules take the traffic of every drive on the country road that the app can choose, with each amount of help. Expected: the teacher has no remark and holds nobody, nobody touches anybody, everyone has asphalt under them all the way, and the drive ends past what it was about, in the right lane, in under 40 seconds. A driver who looks round before each arrow, as the learner does and as a film shows it, drives past the tractor and the cyclist in all of that traffic too. Where the learner has to decide, everything that the list says is true: the car ahead shows that it turns off, somebody is close behind, the tractor or the cyclist is there and somebody comes towards the car, the lights blink, the queue stands behind the rails, a deer runs, the sign that ends the village is still ahead, the barriers go up, somebody walks on the shoulder, or a queue is behind the car.

```test
id: TC-APP-370
title: Country road by the book
verifies: SWR-APP-491, SWR-APP-495, SWR-APP-498, SWR-APP-505, SYS-279, SWR-APP-522, SWR-APP-523, SWR-APP-524, SWR-APP-525
level: unit
status: passed
```

### TC-APP-371 Mistakes on the country road

Let a driver take the same traffic with each of the choices of the list. Expected: exactly one of the three leads to no remark, and each other one to a remark on what was wrong with it, with its moment and who it is about: too near, a hard brake for what one saw in time, too fast into the bend or past the sign of the village, out in front of who comes towards the car, over the railway while the lights blink or the barriers go up, before a train or without room, on before the next deer, faster before the sign that ends the village, close and fast past somebody who walks, on past the lay-by with a queue behind, and to a stop on the road before them. Nobody touches anybody. Every remark that breaks a rule has its provision.

```test
id: TC-APP-371
title: Mistakes on the country road
verifies: SWR-APP-495, SWR-APP-496, SYS-268, SWR-APP-522, SWR-APP-523, SWR-APP-524, SWR-APP-525
level: unit
status: passed
```

### TC-APP-372 Nobody is hit on the country road

Let a learner who presses and taps without a thought drive every situation of the country road 25 times, with other traffic each time. Expected: no two vehicles ever touch, no animal and no train is ever hit, and every drive ends.

```test
id: TC-APP-372
title: Nobody is hit on the country road
verifies: SWR-APP-492, SWR-APP-493, SWR-APP-494, SYS-185
level: unit
status: passed
```

### TC-APP-373 Country road

Take the measures of the country road from the engine and of the strips that the app draws of it. Expected: one lane in each direction, with asphalt under everyone also at the edge and in the corners of the side roads. The line in the middle is broken as TSFS 2010:171 says, has longer pieces before it is whole, and is whole by the sharp bend, at the railways and in the village. The road has 80 km/h, and the village 50 from its sign on. The signs that warn of the bend, the railways and the animals stand at least 150 metres before them, with three boards that count down to each railway, and the bend is as round as the speed that its sign advises.

```test
id: TC-APP-373
title: Country road
verifies: SWR-APP-497
level: unit
status: passed
```

### TC-APP-374 What the teacher says on the country road

Drive each situation with the gas held, with each amount of help, and by the rules. Then stand before the red lights, stop long before the line, stand where the way is free, and brake for the sign of the village in time and too late. Expected: the teacher first asks for one thing, and says what is left to do earlier the more help it gives. It brakes before the bend, at the red lights and for a deer when the learner does not, and lets the car drive on when the way is free. Whoever stands far from the line is asked to roll on to it, and whoever waits hears when it is free. A thumb that holds the brake in time brakes softly and has no remark, and one that comes late has one. Nobody hears a remark on what the teacher's own brake did.

```test
id: TC-APP-374
title: What the teacher says on the country road
verifies: SWR-APP-490, SWR-APP-491, SWR-APP-493, SWR-APP-494, SWR-APP-501, SYS-267, SYS-268, SYS-269, SWR-APP-522, SWR-APP-523, SWR-APP-524, SWR-APP-525
level: unit
status: passed
```

### TC-APP-375 Railway on the country road

Let the learner's car come to the railway with barriers and to the one without lights, with a train and without. Expected: nothing happens until the car is near. The lights blink before the barriers fall and until they are up again, and the train drives by while they are down. Where they blink already when the car comes, with barriers or without, they go on until the train is gone and the barriers are up. Without lights the way is closed from when the train is near until it has gone. A railway without a train in the drive never closes, and its line comes before its signal.

```test
id: TC-APP-375
title: Railway on the country road
verifies: SWR-APP-493, SWR-APP-497, SWR-APP-523
level: unit
status: passed
```

### TC-APP-376 Deer by the road

Let the learner's car come to two deer at several speeds, with and without a brake. Expected: they stand by the road until the car is near. Then one runs, and the other one after it. None runs before a car that is too fast or too near to stop, and the road is free again when both are over.

```test
id: TC-APP-376
title: Deer by the road
verifies: SWR-APP-494
level: unit
status: passed
```

### TC-APP-377 Past somebody in the lane of the others

Drive up behind the tractor and behind the cyclist, and tap the left arrow while somebody comes towards the car, just before the last of them has gone by, and when it is free. Then stay out there, and stay behind. Tap it by the sharp bend too. Expected: the teacher holds the car in its lane and says who comes. An arrow that shows just before the last one has gone by stays on, and the car comes out after them. By the bend the teacher says that the line is whole. Whoever forgets to go back is taken back before the car meets anybody, and whoever stays behind hears when it is free. To stay behind until the tractor turns off is right too.

Then let learners do only what the teacher says, in all the traffic and with each amount of help: one who taps the arrow at once, an ordinary one, one who needs 1.6 seconds for it and another 0.9 for the gas, and one who holds the gas from the tap on. Expected: every one of them drives past and is back in time, without a remark on it, a brake or a touch, and nobody has to wait behind for more than 6 seconds until the teacher says that it is free.

```test
id: TC-APP-377
title: Past somebody in the lane of the others
verifies: SWR-APP-491, SWR-APP-492, SWR-APP-505, SWR-APP-506, SYS-265
level: unit
status: passed
```

### TC-APP-378 Drive on a country road in the app

Open each drive on the country road of the test package, and let the scene say lines of the teacher. Expected: the teacher asks for one thing with its drawing and reads it aloud, over the pedals Gas and Broms. Each line stands in its colour, with a ring round the gas, the brake or the arrow that it asks for, and with none when there is nothing to press. The scene hears how high the controls reach before it is there, so that the speed never lies under them, and the speed stays in its place until the sheet with the result comes.

```test
id: TC-APP-378
title: Drive on a country road in the app
verifies: SWR-APP-490, SWR-APP-491, SYS-279
level: component
status: passed
```

### TC-APP-379 Result of a drive on a country road

End each drive on the country road by the rules, and one in which the learner does not stop before the railway. Tap its remark and then its provision. Expected: a drive by the rules has the heading Bra kört and says what went well. The other has the heading Inte riktigt and one sentence with its provision, plays the moment again, opens the wording, and is stored with its remark.

```test
id: TC-APP-379
title: Result of a drive on a country road
verifies: SWR-APP-496, SYS-186, SYS-270
level: component
status: passed
```

### TC-APP-380 List of a drive on a country road

Open each drive on the country road with reduced motion, and choose each row. Expected: one sentence says what is there, and three rows what a driver could do. One of them leads to Bra kört, and the two others to a remark with its provision.

```test
id: TC-APP-380
title: List of a drive on a country road
verifies: SWR-APP-495, SYS-182, SYS-193
level: component
status: passed
```

### TC-APP-381 What the scene shows of what comes ahead

Drive the bend, the tractor, the deer, both railways and the village in the scene, in each view, and work out the view from above at several speeds on two phones and on a tablet. Expected: the signs that warn stand beside the speed until what they warn of is past, and the red lights while they blink. From above, the nearest one ahead in each lane has a label with its distance until one sees it under the labels, so that nobody comes behind the label of the next one, and so have a deer that runs, also in the picture when it is far away, and a train. From behind the car only the train has one, and from the seat nobody. From the seat the head turns to the left and then to the right before the rails without lights when the car is slow enough, and not when it is too fast. At 80 km/h the camera leans forward and 100 metres of road ahead are in the picture, with the car in the same place, on the motorway too, and the forest goes on beside all of it without a gap.

```test
id: TC-APP-381
title: What the scene shows of what comes ahead
verifies: SWR-APP-497, SWR-APP-499, SWR-APP-500, SWR-APP-502, SWR-APP-503, SWR-APP-504, SYS-290
level: unit
status: passed
```

### TC-APP-382 Country road on a phone

On the reference devices, drive through the sharp bend, past the tractor, over both railways, through the forest with the deer and into the village from each view, by day and by night, in rain, in snow and in fog. Expected: one sees in time who comes towards the car, the deer and the train, and the signs beside the speed can be read. The lines and the edges of the road are seen in every weather. The pictures come evenly, also in the forest and in the village, and the voice, the horn and the ticking are heard.

```test
id: TC-APP-382
title: Country road on a phone
verifies: SWR-APP-497, SWR-APP-500, SWR-APP-502, SWR-APP-503, SYS-195, SYS-290
level: system
status: approved
```

### TC-APP-383 Pedestrian crossings and their signs

Build a crossing in which one can walk over some of the roads, and one in which one cannot. Expected: the stripes lie over the whole road, behind the line where cars wait. The sign stands on both sides of the road, for who drives in and for who drives out, and nothing is there where the place has no crossing.

```test
id: TC-APP-383
title: Pedestrian crossings and their signs
verifies: SWR-APP-483
level: unit
status: passed
```

### TC-APP-384 Those who walk in the films

Take the films with people who walk without a picture. Expected: they look to the left and to the right, and step out when they should. Whoever can no longer stop goes by first, and then they walk on. They are in the way from just before the kerb until past the half of the road, nobody comes nearer to them than 0.6 metres, and the car of the learner stands still until they have passed. In the introduction to those who walk they come from both sides, and the car stops before the crossing already when somebody is about to walk out. They walk as fast as people do.

```test
id: TC-APP-384
title: Those who walk in the films
verifies: SWR-APP-484, SYS-286
level: unit
status: passed
```

### TC-APP-385 Order with those who walk and cycle

Work out who drives first in situations with people who walk or cycle over a road, also with other vehicles, and play every order. Expected: whoever drives over the crossing lets them pass, by trafikförordningen 3 kap. 61 §. An order that is right plays without a touch, and one that is wrong stops where two almost meet. They begin on the pavement and end on the other side. Those who cycle have a place of their own beside the stripes, and no long vehicle waits on the stripes.

```test
id: TC-APP-385
title: Order with those who walk and cycle
verifies: SWR-APP-485, SYS-286
level: unit
status: passed
```

### TC-APP-386 Words of those who go over the road

Read what the app says of a situation with somebody who walks or cycles over a road, before and after the order. Expected: the question is who is first, and the clue says that somebody is going over the road. A mistake says who has to yield, and the reasons name the pedestrian crossing or the cycle passage.

```test
id: TC-APP-386
title: Words of those who go over the road
verifies: SWR-APP-485
level: unit
status: passed
```

### TC-APP-387 Steps of those who walk

Follow the feet and the knees of somebody through two steps. Expected: the heel lands first, and the spot that a foot stands on stays where it is until the toes leave. In the air the foot goes clear of the ground without a jerk. The leg is never longer than it is, the knee is bent most while the foot is in the air, and each arm swings with the leg of the other side. Whoever stands has both feet flat.

```test
id: TC-APP-387
title: Steps of those who walk
verifies: SWR-APP-486
level: unit
status: passed
```

### TC-APP-388 Bones of somebody

Turn a bone of a body round its joint and move the joint. Expected: what hangs from the joint turns with it, as the shaders read it, and each person has bones of their own.

```test
id: TC-APP-388
title: Bones of somebody
verifies: SWR-APP-486
level: unit
status: passed
```

### TC-APP-389 Those who walk in a drive

Let somebody drive by the rules through the roundabout to every road out, while people walk over the road on the way in, on the way out, or both, with much traffic and with none. Then take a learner who lets go of the pedal 1.1 seconds after they come. Expected: the drive ends without a remark, the teacher says that it was right, and nobody comes nearer to those who walk than 0.8 metres. The learner who needs a second stops in time too.

```test
id: TC-APP-389
title: Those who walk in a drive
verifies: SWR-APP-487, SWR-APP-488, SYS-286
level: unit
status: passed
```

### TC-APP-390 Word about those who walk

Take a learner who sees nobody by themselves, and lets go of the pedal 0.4 seconds after the word of the teacher. Then take the same drive with each amount of help. Expected: the learner stops in time, and the result says that the teacher reminded them, as a help and no fault. The word comes sooner with more help. Whoever has let go of the pedal by themselves does not hear it. In the app it says "Släpp fram gående" with a ring round the pedal, and then "Bra, du släppte fram gående".

```test
id: TC-APP-390
title: Word about those who walk
verifies: SWR-APP-488, SWR-APP-420, SYS-268
level: component
status: passed
```

### TC-APP-391 Remark on those who walk

Let somebody drive on before those who walk over the road. Expected: the teacher brakes before the two touch, or remarks afterwards that one has to let them pass. The remark is a fault, it names trafikförordningen 3 kap. 61 §, it is about somebody who walks over the road, and it is the only one.

```test
id: TC-APP-391
title: Remark on those who walk
verifies: SWR-APP-489, SWR-APP-425, SWR-APP-428, SYS-186
level: component
status: passed
```

### TC-APP-392 People on the pavements

Take drives of each kind of traffic in which nobody walks over the road. Expected: two people walk along the pavements all the time, never nearer to a car than 1.5 metres, and the teacher says nothing about them. They are the same in the same drive, and others in the next.

```test
id: TC-APP-392
title: People on the pavements
verifies: SWR-APP-507
level: unit
status: passed
```

### TC-APP-393 List about those who walk

Open a drive in which somebody walks over the road with reduced motion, and choose each row. Do the same without a picture in drives to every road out. Expected: the drive stops before the crossing, one sentence says that somebody is about to walk over the road, and three rows say what a driver could do: let them pass, drive on before them, or use the horn. The first leads to no remark, and the two others to the one about those who walk.

```test
id: TC-APP-393
title: List about those who walk
verifies: SWR-APP-435, SYS-182
level: component
status: passed
```

### TC-APP-394 Eyes on those who walk

Take drives from the driver's seat in which somebody walks over the road, and one that the teacher ends with its brake. Expected: the head follows them from one side to the other while the car stands, and turns back to the road when they have gone past the car. The mark of the teacher stands over the one that it braked for.

```test
id: TC-APP-394
title: Eyes on those who walk
verifies: SWR-APP-508, SWR-APP-425
level: unit
status: passed
```

### TC-APP-395 Introduction to every exercise

Take every exercise of the preview of car B, and look up the introduction to its first situation. Then look up the one to everything that can happen on a country road. Expected: each of them has one.

```test
id: TC-APP-395
title: Introduction to every exercise
verifies: SWR-APP-472
level: unit
status: passed
```

### TC-APP-396 What the introductions to a country road show

Take the films of the country road in which nobody drives past anybody, without a picture. Expected: each shows in time what comes, slows down for it, and drives on.

- The distance: three seconds to the one ahead, and a soft brake when they turn off.
- The bend: the car has the speed of the sign where the bend begins, does not brake in it, and speeds up out of it.
- The village: the car has at most 50 km/h from the sign on.
- The railway with barriers: the car stands before the line from the red lights until they are dark and the barriers are up, and the train goes by.
- The railway without barriers: the looks are over before the line, and the car does not stop on the rails.
- The deer: the car brakes at once, stays in its lane, waits for the next one and drives on slowly.

```test
id: TC-APP-396
title: What the introductions to a country road show
verifies: SWR-APP-509
level: unit
status: passed
```

### TC-APP-397 Past somebody in an introduction

Take the films in which the car drives past a tractor, somebody who cycles and a slow car, and the one in which somebody drives past the car, without a picture. Expected: the car waits behind them while somebody comes, and nobody is nearer than 250 metres in the other lane while the car is there. It is never faster than the limit, and shows that it comes back when they are more than 20 metres behind it. The car that is driven past keeps its speed and the right of its lane until the other one is past, and is three seconds behind it at the end.

```test
id: TC-APP-397
title: Past somebody in an introduction
verifies: SWR-APP-510, SWR-APP-511
level: unit
status: passed
```

### TC-APP-398 Names and eyes on a country road

Let the films of the country road go in their views. Expected: the names say the sign that a film begins with, the distance, the place to brake, the deer, who turns off, who drives slowly and who drives past. The eyes go through the sharp bend to the left, along the left edge of the village and then the right one, and to the left and the right before the railways, and are on the road again when the step ends.

```test
id: TC-APP-398
title: Names and eyes on a country road
verifies: SWR-APP-473, SWR-APP-513
level: unit
status: passed
```

### TC-APP-399 People in the village

Follow the people in the village for five minutes, on the way in and on the way out, and let its film go. Expected: they walk beside the road, never on it and never through each other, and go as far as their feet take them. They turn the head to a car that is near. When the eyes go along the left edge and the right edge of the road in the film, somebody walks there. No other film has them.

```test
id: TC-APP-399
title: People in the village
verifies: SWR-APP-514
level: unit
status: passed
```

### TC-APP-400 Signs of the motorway

Take the signs of the motorway from the engine. Expected: they come in the order of a real road, first the start of the motorway on the slip road and last the start after the second one. The board before the exit stands 1 000 and 500 metres before it, the sign with its name where it begins, and the one that tells of the motorway at least 200 metres before the slip road joins. The speed and the start of the motorway come again within 100 metres after the slip road. Each sign stands as far from the asphalt and as high over it as TSFS 2019:74 says, none stands on the asphalt, and from the driver's seat none hides another one.

```test
id: TC-APP-400
title: Signs of the motorway
verifies: SWR-APP-515
level: unit
status: passed
```

### TC-APP-401 Pictures of the signs beside the roads

Compare the pictures of the signs beside the country road and the motorway with those of the content, and lay the boards out again. Expected: each one is the picture of the content, or the board that comes out of its pieces.

```test
id: TC-APP-401
title: Pictures of the signs beside the roads
verifies: SWR-APP-516
level: unit
status: passed
```

### TC-APP-402 Introduction to those who walk at a roundabout

Take the film before the exercise with those who walk at a roundabout, without a picture and in the scene. Expected: from above both crossings have their names. The car stops before the one on the way in for two who come from the right, and before the one on the way out for one who comes from the left, and never stands on them. Before it drives in the head turns to the left and then to the mirrors, and after its arrow it follows who walks at the way out. The introduction comes before the drives in which somebody walks over the road, and the one about the roundabout itself before the others.

```test
id: TC-APP-402
title: Introduction to those who walk at a roundabout
verifies: SWR-APP-517
level: unit
status: passed
```

### TC-APP-403 What the introductions to a left turn show

Take the two films of the left turn off a country road, without a picture. Expected:

- With three who come towards: the arrow comes on more than 130 metres before the corner, after the looks. The car brakes softly, stands near the middle of the road and before the corner for more than four seconds, and goes only when all three are past and the eyes are back on the road. It ends on the right half of the side road, with the arrow off.
- With a queue behind: the car never shows an arrow and keeps its speed past the side road, with the next car less than 22 metres behind it. Between two of those who come towards there is never time for a turn.

```test
id: TC-APP-403
title: What the introductions to a left turn show
verifies: SWR-APP-518
level: unit
status: passed
```

### TC-APP-404 The left turn of an introduction in the scene

Let the two films of the left turn go in their views. Expected: the names say where one brakes, who drives first until they are past, the side mirror, and the queue behind. Whoever drives first is not told of at the edge of the picture too. The front wheels are straight while the car waits, and turn round the corner. From above the picture goes with the car to the side road.

```test
id: TC-APP-404
title: The left turn of an introduction in the scene
verifies: SWR-APP-473, SWR-APP-518, SWR-APP-519
level: unit
status: passed
```

### TC-APP-405 Pictures of the signs of a town

Lay the boards of the town out again from the pictures of the signs in the content, and compare the pictures at the crossings and in the roundabout with them. Expected: each one is the picture of the content, or the board that comes out of its pieces.

```test
id: TC-APP-405
title: Pictures of the signs of a town
verifies: SWR-APP-516
level: unit
status: passed
```

### TC-APP-406 Direction signs of a roundabout

Take the signs of the roundabout from the engine. Expected: each of its four roads has one direction sign with a name of its own. It stands on the refuge with its whole board, points out along the road and faces who comes round the ring, and no other sign hides it from there.

```test
id: TC-APP-406
title: Direction signs of a roundabout
verifies: SWR-APP-520
level: unit
status: passed
```

### TC-APP-407 Names of the streets at a crossing

Take the names of the streets at a crossing from the engine. Expected: both stand on one post at a corner, each along its own street, with the same names on the back. The post stands behind the pavement, over the heads, and more than 0.6 metres from the way of everyone who walks or cycles round the corner.

```test
id: TC-APP-407
title: Names of the streets at a crossing
verifies: SWR-APP-521
level: unit
status: passed
```

### TC-APP-408 Only what the teacher says

Drive fifteen situations on the country road as a learner who does only what the teacher says, 0.6 seconds after it is said, who looks round before each turn signal as in the app, and who drives on with the gas when nothing is said. Take the way out of the village, the red lights, the barriers that go up, somebody who walks and a queue behind with each amount of help, and two more railways, three of the overtakings and five of the left turns with the most help. Expected: no remark at the end, nobody touches anybody, and the drive comes to its end.

```test
id: TC-APP-408
title: Only what the teacher says
verifies: SWR-APP-526, SWR-APP-527
level: unit
status: passed
```

### TC-APP-409 Sign of a slow vehicle

Hang the sign on the back of a car. Expected: it is just behind the car and not inside it, in its middle, upright and turned to those behind. Its point is up, and its lower edge is more than 0.6 and less than 1.8 metres above the road.

```test
id: TC-APP-409
title: Sign of a slow vehicle
verifies: SWR-APP-529
level: unit
status: passed
```

### TC-APP-410 Somebody who walks ahead, and the lights of a railway

Drive past somebody who walks along the road in the view from above, and wait in the driver’s seat at the railway that has lights and no barriers. Expected: the one who walks has a label from more than 190 metres away until the car is past, also in the picture while they are more than 38 metres ahead. The eyes look to both sides on the way to the rails, and at the line to the lights on the right until they go out.

```test
id: TC-APP-410
title: Somebody who walks ahead, and the lights of a railway
verifies: SWR-APP-500, SWR-APP-504, SWR-APP-528
level: unit
status: passed
```

### TC-APP-420 In reality

Open the page of a place with accident statistics, press the row "I verkligheten", close its sheet, open it again and press its button. Then open a place whose statistics have a source of their own and no kinds of accidents, and a place without statistics. Expected: the row and the title of the sheet say how many died, where and in which year. The sheet says each kind with how many of all who died it is about and what one practises against it, and nothing to practise where there is nothing. It names every source. Closed, the page of the place stands there again, and the button starts a round of the place. A place without statistics has no row.

```test
id: TC-APP-420
title: In reality
verifies: SWR-APP-530, SYS-291
level: component
status: passed
```

### TC-APP-421 Overtaking on a country road

Drive behind somebody slow before a whole line, with somebody behind who has begun to overtake, and behind somebody who turns left, with much help and with little. Tap the left arrow just before the line is whole, from the seat and from outside. Let somebody overtake the learner while no pedal is held, while the gas is held, and while the learner drives as fast as they do. Expected: whoever wants much help hears what to wait for, and whoever wants little does not. The car never leaves its lane where nobody may overtake, and the teacher says why. Whoever rolls on while the other car is beside hears that they may drive faster again when it is past, and has no remark. Whoever holds the gas has exactly one, on that. Whoever overtakes the learner shows it first, never drives over a whole line and is never in the way of those who come towards them, and nobody touches anybody.

```test
id: TC-APP-421
title: Overtaking on a country road
verifies: SWR-APP-532, SWR-APP-533, SWR-APP-534, SWR-APP-535, SYS-292
level: unit
status: passed
```

### TC-APP-422 Arrow and blind spot from outside

Tap an arrow from above and from behind the car, with nobody beside it and with somebody in the blind spot. Expected: the arrow comes on at once, and the eyes stay on the road. The name of the blind spot is over the one who is there while the arrow points to that side, and over nobody when it is empty. Somebody ahead of the driver's shoulder, far behind the car, two lanes away or on their way towards it is not in the blind spot.

```test
id: TC-APP-422
title: Arrow and blind spot from outside
verifies: SWR-APP-481, SWR-APP-531, SYS-285
level: unit
status: passed
```

### TC-APP-423 Exercise begins with its introduction

Tap an exercise that has an introduction, on the page of the simulator and on the page of its place, when the learner has seen the introduction and solved the first drive. Tap the card of the next situation and the button under it when that situation has one. Tap an exercise without an introduction. Expected: the introduction plays from its first step each time. When the learner goes past it, the next drive of the exercise that has an introduction begins. Without an introduction the situation begins at once.

```test
id: TC-APP-423
title: Exercise begins with its introduction
verifies: SWR-APP-536, SYS-282
level: component
status: passed
```

### TC-APP-424 Left turn off a country road

Drive each of the six situations of the left turn by the rules, with many kinds of traffic and with each amount of help. Then turn in front of somebody who comes, stand still with a queue behind, come too fast, show it too late, and begin while somebody drives past. Look at the scene and at the controls while it goes. Expected: whoever drives by the rules has no remark and hinders nobody. Each mistake has its own remark with its provision. The teacher stops the car near the middle of the road before somebody who comes, and nobody is hit. After the turn, and past the side road, the teacher says to follow the road. In every view the picture goes with the car to the side road, and never turns faster than one can follow. The arrow has a ring only when the learner is to tap it.

```test
id: TC-APP-424
title: Left turn off a country road
verifies: SWR-APP-537, SWR-APP-538, SYS-293
level: unit
status: passed
```

### TC-APP-425 Way back past somebody on a country road

Tap the right arrow from the seat after an overtaking on a country road, and in a change of lanes on the motorway. Expected: on the country road the eyes go to the mirror and to the side mirror, which takes 1.3 seconds, the name of the blind spot does not come, and then the arrow is on. On the motorway they go over the shoulder too.

```test
id: TC-APP-425
title: Way back past somebody on a country road
verifies: SWR-APP-539, SYS-285
level: unit
status: passed
```

### TC-APP-426 Grade of a risk

Work out the grade for 0, 1, 9, 10, 43, 99, 100, 236 and 5,000 people who died in five years, and for each exercise of car B. Expected: 1 up to 9, 2 from 10 to 99 and 3 from 100. For car B it is 3 for "Kurva" and "Omkörning", 1 for both exercises of the roundabouts, and 2 for all the others.

```test
id: TC-APP-426
title: Grade of a risk
verifies: SWR-APP-541
level: unit
status: passed
```

### TC-APP-427 Sign of the risk

Open the page of the simulator and the page of a place whose exercises have the three grades. Open "I verkligheten" there. Expected: every world has the sign with the word "Risk", also a locked one and the one on the card of the next situation. A screen reader hears the grade with the name of the exercise, such as "risk 2 av 3". The sheet says what one, two and three triangles stand for, and that the scale is our own.

```test
id: TC-APP-427
title: Sign of the risk
verifies: SWR-APP-541, SWR-APP-542, SYS-294
level: component
status: passed
```

### TC-APP-428 Deer that one sees in time

Drive towards the deer on the country road eight times, with other traffic each time. Work out how large the deer are for an eye on the road, behind the car and high above it. Expected: the first deer begins to run when the front of the car is 90 to 105 metres away. The mother is 1.8 times as large as a real one from the seat, more than 2.3 times from high above, and larger the higher one looks from. The young one is smaller.

```test
id: TC-APP-428
title: Deer that one sees in time
verifies: SWR-APP-540
level: unit
status: passed
```

## 25. Practice drives

The tests of the pages run with the example of a drive, which nobody drove, and with stand-ins for the map and for the phone's place.

### TC-APP-429 Door before the first drive

Open S35 on a phone without a drive, and press the example. Expected: S35 has the heading "Er första körning", the steering wheel "Starta körning" and the example, which says that nobody drove it, and it names who made the map. The page of the example says it too, and has nothing to name or to delete.

```test
id: TC-APP-429
title: Door before the first drive
verifies: SWR-APP-570, SWR-APP-590, SYS-316
level: component
status: passed
```

### TC-APP-430 The drives

Record five drives in two months, press "Visa alla", and open one of them. Take back something to practise and go back to the list. Then leave S37 during a drive. Expected: the last drive stands on its round map with the places that it met around it. The three before it stand under it, and after the press all of them month by month, the newest first, each with its day, its times, how far and how long it was, and how many things there are to practise. That number follows what they took back. The drive that goes on is not in the list, and the steering wheel leads back to it.

```test
id: TC-APP-430
title: The drives
verifies: SWR-APP-569, SWR-APP-550, SWR-APP-590, SYS-299
level: component
status: passed
```

### TC-APP-431 A drive to the computer

In a development build, press "Skicka till datorn" on the page of a drive, with a computer that answers and with one that does not. Expected: nothing is sent before the press. The drive goes to the computer that the app itself came from, and the page says whether that computer has it.

```test
id: TC-APP-431
title: A drive to the computer
verifies: SWR-APP-592
level: component
status: passed
```

### TC-APP-432 Name and deletion

Give a drive a name, then press to delete it, change your mind, and delete it. Expected: the name stands over the day on the page and in the list. The app asks before it deletes. Afterwards no table on the phone has a row of that drive, and the other drives are as before.

```test
id: TC-APP-432
title: Name and deletion
verifies: SWR-APP-571, SWR-APP-572, SYS-300
level: component
status: passed
```

### TC-APP-433 Page of a drive

Open the page of the example. Expected: from its top it has the map with who made it, when they started and arrived, how far and how long it was, what to practise with the most dangerous first, each kind of place with how many times went well out of how many or how many times they met it, the road signs with how many times or for how far, the minutes in a built-up area, on country roads and in car parks, and that the phone does not see the mirrors, the turn signals and the place on the road. It says that two stops at traffic lights do not count. The way that the small car has driven lets a press through to what lies behind it. On a map with a motorway the slip roads stand beside it as a kind of their own, by the name of what the drive had: both, or only the way on.

```test
id: TC-APP-433
title: Page of a drive
verifies: SWR-APP-573, SWR-APP-574, SWR-APP-575, SWR-APP-576, SWR-APP-565, SWR-APP-590, SWR-APP-617, SYS-301, SYS-303, SYS-304, SYS-308, SYS-313, SYS-314
level: component
status: passed
```

### TC-APP-434 A kind of place, and a place

Open a roundabout from the page of the example, let its film go, press a step and the film, choose another type of roundabout, and open one of the places. Do the same for traffic lights and for a car park. Expected: the page has a film and three to five steps, each with its provision, and "Råd" on a step without one. The film goes by itself, goes on from the step that they press, rests at a press on it and begins again after the last step. The sheet of a place says what the phone measured there and names the rule, and only a press on its row opens the street in Google Maps.

```test
id: TC-APP-434
title: A kind of place, and a place
verifies: SWR-APP-584, SWR-APP-587, SYS-309
level: component
status: passed
```

### TC-APP-435 Films of the kinds of places

Go through the film of each kind of place, ten times a second. Expected: it has a moment for each of its steps, of which there are three to five with short words. The driver looks in the mirrors before the turn signal comes on, and nobody touches anybody else.

```test
id: TC-APP-435
title: Films of the kinds of places
verifies: SWR-APP-584, SWR-APP-585, SYS-309
level: unit
status: passed
```

### TC-APP-436 From a place to what one learns

Press Teori, Film and Öva on the page of a kind of place, a road sign there, and a road sign on the page of a drive. Compare the steps and the signs of every kind of place with the content of car B. Expected: each press leads to the lesson, to the exercise in the simulator, or to the sheet of the sign in Vägmärken. Every provision and every sign that the pages name is in the content.

```test
id: TC-APP-436
title: From a place to what one learns
verifies: SWR-APP-586, SWR-APP-575, SYS-309, SYS-310
level: component
status: passed
```

### TC-APP-437 The last word

Say that a speed over the limit was not right, why they braked, and whether a sign stood at a crossroads without one on the map. Then open another drive through the same crossroads. Expected: what was not right is gone from the list, from the map and from the share of the time, on that drive only. Each reason to brake has its own rule. The app speaks of the right-hand rule only after they have said that no sign stood there, and does not ask again, on any drive. The same holds for the question whether they had a lane of their own, and the sheet of the place has the rule for both cases before the answer and their own after it.

```test
id: TC-APP-437
title: The last word
verifies: SWR-APP-566, SWR-APP-567, SWR-APP-568, SWR-APP-616, SYS-306, SYS-307, SYS-322
level: component
status: passed
```

### TC-APP-438 Outside the maps

Open a drive in an area that the app has no map of, and a drive that has been deleted. Expected: the first has its way, its times and how far it was, says that the map is missing, and judges nothing. The second leads to the list.

```test
id: TC-APP-438
title: Outside the maps
verifies: SWR-APP-583
level: component
status: passed
```

### TC-APP-439 The map in full screen

Press the map of a drive, use the buttons over it, move it away from the car, press a place and a sign on it, and press the way back. Then let the map say nothing for 20 seconds, and at last let the phone fail to draw it. Expected: the map opens in full screen and leans in 3D. The buttons come nearer, go farther away and show the whole drive, and one of them finds the car again. A press on a place opens its sheet. The way back closes the map before the page. The app begins with the silent map again, and the new one does what the page asks. Without the map the page has the simple one with the signs of what there is to practise.

```test
id: TC-APP-439
title: The map in full screen
verifies: SWR-APP-578, SWR-APP-581, SWR-APP-609
level: component
status: passed
```

### TC-APP-440 Speed beside the limit

Draw a finger over the speed of a drive, slowly and fast, past its end too. Expected: the car on the map follows the finger evenly and stands where the finger lets go, without the ground rushing by. The words say the speed, the street and the limit.

```test
id: TC-APP-440
title: Speed beside the limit
verifies: SWR-APP-577, SYS-311
level: component
status: passed
```

### TC-APP-441 The drive once more

Press "Se rundan" before the map is drawn and after, stop it with a finger, go to the next place and the one before, and choose the roundabouts alone. Measure the film of a drive of 19 minutes. Expected: the button is there from the start. Pressed too early it shows that it waits, a second press takes it back, and the film starts when the map is drawn. The car drives the way again in less than three minutes, calmly past each place and quickly in between, never backwards and without a jerk, and begins again from the start when it is home. With one kind chosen, the map and the film have only that kind.

```test
id: TC-APP-441
title: The drive once more
verifies: SWR-APP-579, SWR-APP-580, SWR-APP-608, SYS-311
level: component
status: passed
```

### TC-APP-442 What could have happened

Watch the film of a street that was too fast and of a crossroads with the right-hand rule, and drive both again, with the brake in time and too late. Expected: the film has the streets, the houses and the trees of the place, and a road user from the right only after they have said that no sign stands there. It says that this road user is made up. The car comes as fast as it did, and stands still when they brake. The words afterwards say how fast it came, and whether it stopped in time.

```test
id: TC-APP-442
title: What could have happened
verifies: SWR-APP-588, SWR-APP-589, SWR-APP-590, SYS-312
level: component
status: passed
```

### TC-APP-443 Yes to the recording

Press "Starta körning" for the first time, answer "Inte nu", press again, answer "Ja, spela in", end the drive, and press once more. Expected: the sheet says what is recorded, with how the car turns, that the drive stays on the phone, and that they can delete it. Before the yes the phone is not asked for its place. After it one press starts a drive, and the sheet does not come again.

```test
id: TC-APP-443
title: Yes to the recording
verifies: SWR-APP-543, SWR-APP-544, SYS-296
level: component
status: passed
```

### TC-APP-444 Recording of a drive

Start a drive with an old place, then a place that is 60 metres wrong, and then the places of the example, once a second. End it with "Vi är framme". Expected: the drive begins with the first good place. What has to be ready stands there until the car rolls. The phone keeps every place, the page of the drive opens, and the app has sent nothing.

```test
id: TC-APP-444
title: Recording of a drive
verifies: SWR-APP-545, SWR-APP-546, SWR-APP-547, SYS-295, SYS-298
level: component
status: passed
```

### TC-APP-445 Dark page on the way

Let a drive go on without a touch, touch the page, and press the phone's own way back. Expected: the page is lit for 6 seconds, then dark, and lit again after the touch. It has one button, and the screen stays on. The way back leaves the drive as it is.

```test
id: TC-APP-445
title: Dark page on the way
verifies: SWR-APP-548, SWR-APP-549, SYS-297
level: component
status: passed
```

### TC-APP-446 Too short a drive

End a drive after some 100 metres, twice, and one on which the phone lay still for 15 minutes. Expected: each time a popup says that no drive was registered and how far they have to go, and the list has none of them.

```test
id: TC-APP-446
title: Too short a drive
verifies: SWR-APP-551
level: component
status: passed
```

### TC-APP-447 Phone without its place

Start a drive when the app may not have the place, when it has it only roughly, and when the phone has turned it off. Give the app its place in the settings of the phone, and come back. Expected: the page says which of the three it is and what to do, and looks for the place again by itself or at a press. A phone with only its satellites on has its place, and the page looks for it at once.

```test
id: TC-APP-447
title: Phone without its place
verifies: SWR-APP-552
level: component
status: passed
```

### TC-APP-448 Way of a drive

Follow drives over small towns with a phone that stands nearer to another street, waits at a light, loses the car, is away for a while, or gives no speed for a second and then leaps to where the car is. Expected: the way is the one that the car took, it stands still while the car waits, and it has a gap where the phone knew nothing. The missing speed lies between the one before and the one after.

```test
id: TC-APP-448
title: Way of a drive
verifies: SWR-APP-553, SWR-APP-637
level: unit
status: passed
```

### TC-APP-449 Places on the way

Drive through crossroads with each kind of sign, with lights, without a sign and of different size, through roundabouts, over crossings and rails, past a hump and a bus stop, and into a car park. Expected: each place is there once, with who gives way, the exit and the turn, and for how long the car stood before the lights. Where a greater road meets a smaller one without a sign, where a main road only begins and where it has a gap on the map, the app does not say who gives way.

```test
id: TC-APP-449
title: Places on the way
verifies: SWR-APP-554, SWR-APP-555, SWR-APP-556, SWR-APP-557, SYS-301
level: unit
status: passed
```

### TC-APP-450 Careful judging

Drive over the limit for 14 and for 15 seconds, near a new limit and beside a faster road, past a stop sign, towards crossroads and roundabouts at different speeds, on to a motorway that is free and one with a queue, behind a slow car and before a red light, and brake hard and calmly. Expected: the app names exactly what the requirements name, and nothing that a red light, a queue or an error of the phone explains.

```test
id: TC-APP-450
title: Careful judging
verifies: SWR-APP-558, SWR-APP-560, SWR-APP-561, SWR-APP-562, SWR-APP-563, SWR-APP-564, SWR-APP-565, SYS-303, SYS-304, SYS-305
level: unit
status: passed
```

### TC-APP-451 Town, country road and motorway

Drive through a town, along a country road with a village, on a motorway and about in a car park. Expected: each minute belongs to one of them, by the built-up areas of the register where the map has them, and a car park is one visit.

```test
id: TC-APP-451
title: Town, country road and motorway
verifies: SWR-APP-559, SYS-313
level: unit
status: passed
```

### TC-APP-452 Share of the places that are right

Drive made-up rounds over the real streets of the example with a phone that is 5 metres wrong, past more than 150 places, and compare the places that the app finds with those that were on the way. Expected: more than 97 of 100 are there with the right rule, exit and turn, and fewer than 3 for every 100 were not there.

```test
id: TC-APP-452
title: Share of the places that are right
verifies: SYS-302, SWR-APP-553, SWR-APP-558
level: integration
status: passed
```

### TC-APP-453 Nothing of the door in a release

Run pnpm check:licences, which exports the release bundles of both platforms, and open each page of the door as a release has it. Expected: neither bundle has the pages, and every address of the door leads to S42.

```test
id: TC-APP-453
title: Nothing of the door in a release
verifies: SWR-APP-591
level: integration
status: passed
```

### TC-APP-454 What the phone keeps of a drive

Open a drive twice, change the rules of the judging, the day of the map and an answer about a sign, and keep the maps of 22 drives. Expected: the second time the phone has what it found and the picture of the map at once. After each change it reads the drive again. The 20 newest drives have their large pictures.

```test
id: TC-APP-454
title: What the phone keeps of a drive
verifies: SWR-APP-582, SWR-APP-593
level: component
status: passed
```

### TC-APP-455 A real drive

Drive a round of an hour in the pilot region with the phone in its holder and in flight mode, and let somebody call on another round. Hold each sign, crossroads and roundabout of the drive against its street afterwards, and each thing to practise against what those in the car remember. Expected: the drive is on the phone from the first good place to the last. At least 97 of 100 places are right. The phone makes no sound and asks for nothing on the way. The battery that the hour took, and what the call did to the drive, are written down.

```test
id: TC-APP-455
title: A real drive
verifies: SYS-295, SYS-297, SYS-298, SYS-302, SYS-305, SYS-315, SYS-317, SWR-APP-546, SWR-APP-548
level: system
status: approved
```

### TC-APP-456 Changes of lanes

Drive along a motorway drawn by hand with a phone whose error walks and shakes, over to the left lane and back. Do it again with places that come two seconds late, with a phone that lay loosely or felt nothing, with poor directions with and without what the phone felt, with places that go 45 metres astray for 15 seconds, with places that wander as far as a lane is wide, past a place where a lane begins, without a change, and on a road with one lane for each way. Hold what a phone felt against a road and against directions that are some degrees wrong, one of them or both. Expected: the engine finds both changes, with their side, their lanes, their time and their speed, also when the places come late or go astray, the directions are poor or the phone felt nothing. It finds none where there was none, and none near the new lane. When the phone felt nothing and the directions are poor, or the places wander, it says that it cannot tell. It knows how the car turned over four minutes to within 6 degrees where the road or the directions agree with the phone, and does not believe a phone in a hand. Nobody is judged for a change.

```test
id: TC-APP-456
title: Changes of lanes
verifies: SWR-APP-597, SWR-APP-598, SWR-APP-599, SYS-318, SYS-320
level: unit
status: passed
```

### TC-APP-457 Share of the changes that are right

Drive 40 made-up drives of eight kilometres on a motorway, with more than 100 changes of lanes in all, each with a phone of its own that is some metres wrong from the start, whose error walks, whose gyroscope is not at zero and whose places come up to 1.8 seconds late. Expected: the engine finds at least 9 of 10 changes, and at most 1 of 20 that it tells of was none.

```test
id: TC-APP-457
title: Share of the changes that are right
verifies: SYS-319, SWR-APP-599
level: unit
status: passed
```

### TC-APP-458 How the phone feels the turns

Turn a phone that leans in its holder, on Android and on iPhone, with very small turns for a long time. Take it in the hand and put it back. Expected: the turns go to the same side on both phones and come five times a second by the clock of the places. The rounding loses nothing. The app stores nothing while somebody has the phone, and nothing before a place has told what time it is.

```test
id: TC-APP-458
title: How the phone feels the turns
verifies: SWR-APP-594, SWR-APP-596, SYS-295
level: unit
status: passed
```

### TC-APP-459 Turn signals of the car

Let the car of the film turn at crossroads, drive straight on, follow a street that bends, leave a roundabout at the first and at a later road, join and leave a motorway, and change lanes twice in a row. Stop the film during a signal. Expected: the car signals to the side of each turn, slip road, way out and change of lanes in good time before it and until it is over, and only when the crossroads before it is behind the car. It signals nowhere else, blinks as it drives, and keeps its lamps lit while the film stands still.

```test
id: TC-APP-459
title: Turn signals of the car
verifies: SWR-APP-607, SYS-321
level: unit
status: passed
```

### TC-APP-460 Lanes in the film

Follow the car of the film through an overtaking, on the map and in the scene, and give a long drive nine pieces of road with changes. Expected: the car keeps to its lane until it goes over, and the way on the map is the same. The film comes down until one sees the lanes, the road lies still in the picture meanwhile, and the film goes up again. It does so on the six pieces with the most changes, on all of them when Filbyte is chosen, and on none for another kind.

```test
id: TC-APP-460
title: Lanes in the film
verifies: SWR-APP-605, SWR-APP-606
level: unit
status: passed
```

### TC-APP-461 Filbyte on the pages

Open Filbyte from a drive, press one of its changes, and press "Se filbytet på kartan". Then open a drive whose phone felt nothing and whose directions are poor. Expected: the page has the steps of a change of lanes with their provisions, and says how many there were. Each change says to which side and how fast, and never whether it went well. The sheet says that the phone does not see whether they signalled. The map opens in full screen with Filbyte chosen, and the car drives there from a little before the change. The other drive says that the app could not see the changes, and what helps.

```test
id: TC-APP-461
title: Filbyte on the pages
verifies: SWR-APP-600, SWR-APP-601, SWR-APP-602, SWR-APP-603, SWR-APP-604, SYS-308, SYS-318, SYS-320
level: component
status: passed
```

### TC-APP-462 Changes of an own drive

Record a drive with a phone that feels how the car turns, end it, and delete it. Expected: the app finds the two changes of lanes of the drive where they were. Afterwards the phone has nothing of how the car turned.

```test
id: TC-APP-462
title: Changes of an own drive
verifies: SWR-APP-594, SWR-APP-599, SWR-APP-572, SYS-318
level: component
status: passed
```

### TC-APP-463 Yes to more than before

Press "Starta körning" on a phone that has a yes from before the app recorded how the car turns. Expected: the sheet asks again, and says that the app records how the car turns.

```test
id: TC-APP-463
title: Yes to more than before
verifies: SWR-APP-595, SYS-296
level: component
status: passed
```

### TC-APP-464 Changes of lanes in a real car

Drive on a road with at least two lanes for each way with the phone in its holder, and let the supervisor count the changes of lanes, to the left and to the right. Expected: the drive tells of at least 9 of 10, to the right side, and of none that the supervisor did not count.

```test
id: TC-APP-464
title: Changes of lanes in a real car
verifies: SYS-318, SYS-319, SWR-APP-594
level: system
status: approved
```

### TC-APP-467 On to a main road beside the others

Drive in on a main road from a slip road, with a sign and without one, with a lane more after it and with as many lanes as before, outside a town and in one, and on to it from a street that keeps its name. Expected: they gave way where the map has the sign. They had a lane of their own only where the road gets one more outside a town. Everywhere else the app asks once, and the answer says which of the two it was. The app never judges how they came in, and it does not take those who drive on the main road for the ones who come in.

```test
id: TC-APP-467
title: On to a main road beside the others
verifies: SWR-APP-615, SYS-305, SYS-322
level: unit
status: passed
```

### TC-APP-469 Lane in a roundabout

Drive through a roundabout with two lanes that is drawn by hand, in each lane, straight on, to the left, to the right and back, with a phone that felt how the car turned and with one that did not, with and without a change of lanes before it, and after a wait before it. Do it again with a phone whose places wander, with one that knows no headings, and with the answer of those in the car. Drive through one with one lane, and one of which the map says nothing. Expected: the engine knows the lane, the one that the car came from and where it went over to that one. With a poor phone it gives the lane that most people take, as a guess. The answer of those in the car goes before the phone. Where there is one lane, or the map does not say, it tells of no lane.

```test
id: TC-APP-469
title: Lane in a roundabout
verifies: SWR-APP-618, SWR-APP-619, SYS-323
level: unit
status: passed
```

### TC-APP-470 Share of the lanes in a roundabout that are right

Drive 200 made-up drives through that roundabout, whose drivers choose their lane as most people do, but not always, and do not hold the middle of it, each with a phone of its own that is some metres wrong and whose speeds and headings come late. Expected: at least 9 of 10 of the lanes that the phone saw are right, and it sees more than 7 of 10. At most 1 of 20 changes of lanes that it tells of before the roundabout was none.

```test
id: TC-APP-470
title: Share of the lanes in a roundabout that are right
verifies: SYS-324, SWR-APP-618, SWR-APP-619
level: unit
status: passed
```

### TC-APP-468 Roundabout on the map

Look at the roundabouts of the example from near by, with one lane, with two, with two on only a part of the way around, and with one that the map has as a point. Let the film go through them, and give a drive 13 roundabouts, two of them with two lanes. Expected: each has its form, its lanes, its island and the roads that meet it, and its sign stands on the island. The car drives in the middle of its lane, from the one that it came in. The film comes down until the roundabout fills the picture, and it lies still while the car goes around it. Of the 13 it comes down to ten, with both of those that have two lanes. The one that is only a point has nothing to come down to.

```test
id: TC-APP-468
title: Roundabout on the map
verifies: SWR-APP-620, SWR-APP-621, SYS-311, SYS-323
level: unit
status: passed
```

### TC-APP-471 Roundabout from above, and their word for the lane

Open a roundabout with two lanes from the page of the example, press the other lane, press "Se rondellen på kartan", and open the same roundabout on another drive. Do it with a lane that the phone saw, one that the map knows, and a guess. Expected: the card and the sheet show the roundabout from above with its lanes and the way of the car. A guess has a broken line, and the sheet says who says the lane. The press puts it right there, on the map and in the list, on that drive only, and the last word counts. The map opens with the roundabouts chosen, and the car drives there from well before it.

```test
id: TC-APP-471
title: Roundabout from above, and their word for the lane
verifies: SWR-APP-622, SWR-APP-623, SWR-APP-624, SYS-307, SYS-323
level: component
status: passed
```

### TC-APP-472 Roundabouts and slip roads in a real car

Drive through at least 20 roundabouts with two lanes, and on to and off a motorway at least five times each, with the phone in its holder. Let the supervisor write down after each which lane it was and about where the car went over. Expected: at least 9 of 10 of the lanes that the app says the phone saw are right, and each place where it says that the car went over lies in the half of the lane where it was.

```test
id: TC-APP-472
title: Roundabouts and slip roads in a real car
verifies: SYS-323, SYS-324, SYS-325, SWR-APP-628
level: system
status: approved
```

### TC-APP-473 How many lanes a roundabout has

Drive through a roundabout of which the map does not say how many lanes it has, with a street with two lanes and without one. Open its sheet, press the other answer, and open another drive through it from the other side. Let the car of the film drive where nobody knows its lane: beside a lane that soon ends, before a turn, and where the road gets a lane more. Expected: the app guesses two lanes with such a street and else one, and says that it guesses. Their answer changes the roundabout, its film and the page about its type on every drive there. The car keeps its lane, is in the one for its turn in good time, and signals each time that it goes over.

```test
id: TC-APP-473
title: How many lanes a roundabout has
verifies: SWR-APP-625, SWR-APP-627, SYS-307, SYS-323
level: component
status: passed
```

### TC-APP-474 Where the car goes over at a slip road

Join and leave a motorway drawn by hand with a phone that felt how the car turned, with one that felt nothing and with one whose places wander, with the lane on the map and without it, in a lane that goes on with the road, and where the motorway begins with the slip road. Expected: the engine gives the lane and where the car went over, also where the map lacks the lane. With a poor phone it gives where a calm driver goes over, as a guess, and only in a lane of the map. Nobody goes over where the lane goes on or where the motorway begins. The turn signal is on until the car is over.

```test
id: TC-APP-474
title: Where the car goes over at a slip road
verifies: SWR-APP-628, SYS-325
level: unit
status: passed
```

### TC-APP-475 Slip road on the map

Let the film go on to a motorway and off it. Expected: the map has the lanes of the road, the lane beside it and the broken line between them, and none of it lies over another piece that one sees from near by. The film comes down for more than a second and a half, with the road still in the picture. The car goes from the lane into the right one of the road, or the other way, without a leap and with its signal to the right side.

```test
id: TC-APP-475
title: Slip road on the map
verifies: SWR-APP-621, SWR-APP-629, SYS-321, SYS-325
level: unit
status: passed
```

### TC-APP-476 End of a motorway

Drive from a motorway straight on along the road, on to one that is built like it, up to a roundabout and a crossroads, and where the two roadways become one road. Drive also off it by a slip road, and on where a road for motor vehicles goes on from it. Expected: the first four have the end of the motorway as a place, where its sign stands. The others have none.

```test
id: TC-APP-476
title: End of a motorway
verifies: SWR-APP-630, SYS-301
level: unit
status: passed
```

### TC-APP-477 Signs along the way

Drive past signs that somebody has photographed: on both sides of the road, beside the next road, on two photographs, just inside a roundabout, at another way out of it, and one of another limit than the map has. Drive also past places without a photograph: after a roundabout, after a crossroads and where a limit changes. Put a limit, a main road and a warning beside each other, and two signs for the end of one motorway. Then press a sign and the logo on the map. Expected: the learner has the signs that are for them, each once and where it stands. Without a photograph a sign stands 40 metres after the roundabout or the crossroads, never before it or in it, and a limit after a crossroads has none. Signs beside each other share a post, at most three, in the order of real ones. The end of the motorway has its first sign only. The sign opens in Vägmärken, and its picture is the official one. The logo is there only with such signs, and leads to Mapillary.

```test
id: TC-APP-477
title: Signs along the way
verifies: SWR-APP-575, SWR-APP-631, SWR-APP-632, SWR-APP-633, SWR-APP-634, SWR-APP-635, SYS-314
level: component
status: passed
```

### TC-APP-478 Outer lane that leads out

Drive through a roundabout whose outer lane leads out at the first road, past that road and out at it, with and without a word of those in the car. Expected: whoever drives past is in the inner lane, and the map says it. Of whoever leaves there it says nothing. Their word goes before the map.

```test
id: TC-APP-478
title: Outer lane that leads out
verifies: SWR-APP-626, SYS-323
level: unit
status: passed
```

### TC-APP-479 Small maps of the drives

Open S35 with three drives, let the map of the last one come, then the small ones, and open the page again. Do it with drives outside the maps and on a phone that cannot draw a map, and keep the maps of 60 drives. Expected: the phone draws one map at a time, first the large one, then the small ones with the newest first. The second time all of them are there at once and nothing is drawn. A drive without a map has its way alone, and the page names who made the map as soon as one is there. All 60 have their small map, and the large ones are still there.

```test
id: TC-APP-479
title: Small maps of the drives
verifies: SWR-APP-636, SWR-APP-582, SYS-299
level: component
status: passed
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | TC-APP-106 passed: the automated tests in `tools/deps/trackers.test.ts` run the tracker check on a tree with a listed package as a transitive dependency, and the check fails and names the package and its path (WP-001). |
| 1.2 | 2026-12-08 | Change request for D-107: TC-APP-108 verifies the open-source notices. |
| 1.3 | 2026-12-09 | TC-APP-010, TC-APP-011 and TC-APP-088 passed: the automated tests in `packages/core/test/exam.test.ts` assemble 1,000 exams from the test package with fixed seeds, score answer sets around the pass mark, and assemble exams from a changed format of 14 questions with a pass mark of 10 (WP-004). |
| 1.4 | 2026-12-09 | TC-APP-006 and TC-APP-019 to TC-APP-022 passed: the automated tests in `packages/core/test/practice.test.ts` find the mistakes in a history, check 10,000 random answer histories, select from 5 due, 10 weak and 50 other questions at the thresholds 0.8 and 0.6, follow one question through three correct answers and two wrong ones, and run 300 questions over scopes of 50 and 12 (WP-005). |
| 1.5 | 2026-12-09 | TC-APP-045 passed: the automated test in `tools/i18n/texts.test.ts` removes one Somali text and one Arabic plural form, and the check and its command fail and name both keys (WP-009). |
| 1.6 | 2026-12-09 | TC-APP-022 also runs a scope of exactly 20 questions, the edge of the changed SWR-APP-028. |
| 1.7 | 2026-12-09 | TC-APP-059 passed: the automated test in `packages/local-store/test/store.test.ts` records an answer, finds the event with every field in the store when the feedback can first use it, and has the store refuse to change or delete the event (WP-006). SWR-APP-077 stays approved until the question screen records each answer through the store (WP-007). |
| 1.8 | 2026-12-10 | Change request for ADR-010: TC-APP-084 and TC-APP-103 publish the update with the system's own update server instead of EAS Update, and TC-APP-103 downloads the APK from the web pages and checks the build's update address. |
| 1.9 | 2026-12-10 | TC-APP-024 passed: the automated test in `packages/core/test/readiness-simulation.test.ts` simulates 1,000 learners who practise with the rules of adaptive practice and take an exam simulation every week, and the mean readiness estimate is 0.3 points from their true pass rate. A second test there keeps each fifth of the learners, ranked by estimate, within 10 points. TC-APP-027 passed: the automated test in `packages/core/test/progress.test.ts` gives answers from 40 and 10 days ago in four areas and matches the hand-calculated counts, shares and changes (WP-018). |
| 1.10 | 2026-12-10 | Change request for D-110: TC-APP-104 is not run, because SWR-APP-138 and SYS-168 are deprecated. |
| 1.11 | 2026-12-10 | TC-APP-008 passed: the automated test in `apps/learner/src/practice/Feedback.test.tsx` renders the explanation of a question with two source references and finds both with the name, the number and the section (WP-007). TC-APP-109 adds a system test of the session of mistakes, as WP-005 planned. |
| 1.12 | 2026-12-10 | Change request for D-113: TC-APP-110 checks that the app refuses a forged update, and TC-APP-103 also verifies SYS-171. |
| 1.13 | 2026-12-11 | TC-APP-013 passed: the automated test in `apps/learner/src/screens/exam.test.tsx` shows 9:05 on the question, the overview and the confirmation of the submission of an exam with 9 minutes and 5 seconds left, and the time counts down every second (WP-008). The same file runs the procedures of TC-APP-012 and TC-APP-014 to TC-APP-018 through the app's router and local store, and the system tests on the emulator follow (WP-038). |
| 1.14 | 2026-12-11 | TC-APP-025 and TC-APP-026 passed: the component tests in `apps/learner/src/progress/progress.test.tsx` render the readiness view from the core's estimates for made-up learners (WP-047). |
| 1.15 | 2026-12-12 | TC-APP-002 passed: the component tests in `apps/learner/src/practice/QuestionCard.test.tsx` draw the image of a question with four options from its SVG text, show a question without an image and with two options, and keep one option selected (WP-007). `apps/learner/src/screens/image.test.tsx` runs the procedure of TC-APP-003 through the router with the zoom buttons; the pinch and the pan on a device follow with WP-038. |
| 1.16 | 2026-12-12 | `apps/learner/src/screens/signs.test.tsx` runs the procedures of TC-APP-034 and TC-APP-035 through the app's router and local store with the test package (WP-014). The system tests on the emulator follow (WP-038). |
| 1.17 | 2026-12-12 | `apps/learner/src/screens/saved.test.tsx` runs the procedure of TC-APP-005 through the app's router and local store with the test package (WP-037). The system test on the emulator follows (WP-038). |
| 1.18 | 2026-12-12 | Change request for D-117: TC-APP-111 checks the choice of one secondary language, and TC-APP-047 and TC-APP-048 use the secondary language. |
| 1.19 | 2026-12-12 | TC-APP-111 passed: `apps/learner/src/screens/secondary.test.tsx` chooses no secondary language, then English and Arabic, through the router, and checks the switch on a question (WP-032). The same file runs the procedure of TC-APP-047; the system test on the emulator follows (WP-038). |
| 1.20 | 2026-12-12 | `apps/learner/src/screens/readAloud.test.tsx` runs the procedure of TC-APP-049 through the router, with Swedish and English voices but no Arabic one, and the speed of TC-APP-050 for a Swedish question (WP-032). The system tests on the emulator follow (WP-038) |
| 1.21 | 2026-12-12 | `apps/learner/src/screens/signIn.test.tsx` runs the procedure of TC-APP-063 through the router with a fake API, and shows that the session goes only to secure storage (TC-APP-065). The system test against the pilot's server follows (WP-038, D-116) |
| 1.22 | 2026-12-13 | TC-APP-060 passed: `apps/learner/src/screens/sync.test.tsx` answers 50 questions offline, loses the confirmation of the first upload and checks that every answer is confirmed once, and `packages/local-store/test/sync.test.ts` runs the same against the API on PGlite. TC-APP-085 passed in `apps/learner/src/progress/withdrawn.test.ts` (WP-026). The same file in `screens` runs the procedures of TC-APP-066, TC-APP-067 and TC-ADM-007 with a fake API, whose system tests follow. |
| 1.23 | 2026-12-13 | `apps/learner/src/screens/coach.test.tsx` runs the procedures of TC-APP-028 to TC-APP-033 through the router, with a stand-in for the coach route that streams the gateway's events. TC-APP-029 passes. TC-APP-028 and TC-APP-030 to TC-APP-033 stay approved until they run against the gateway with recorded model responses (WP-038). |
| 1.24 | 2026-12-13 | `apps/learner/src/screens/changeEmail.test.tsx` runs the procedure of TC-APP-068 through the router with a fake API, and `services/api/test/accounts.test.ts` runs it against the API on PGlite (WP-027). The system test, in which the old address receives the notice by real email, follows (WP-038, D-116). |
| 1.25 | 2026-12-13 | TC-APP-053 passed: `apps/learner/src/screens/accessibility.test.tsx` runs the checks of `apps/learner/src/test/accessibility.ts` over every route of the app as it opens, and over the states of the practice, exam, road sign, report, sign-in, change of address and coach flows (WP-033). The same checks run the part of TC-APP-055 that needs no layout: every text follows the system text size up to 200 %, and lies in a scroll view or a short fixed bar. TC-APP-055 measures the real layout on the emulator (WP-038), and TC-APP-052 and TC-APP-054 need TalkBack. |
| 1.26 | 2026-12-13 | TC-APP-100 passed: `packages/local-store/test/telemetry.test.ts` starts 10 app sessions through the local store and the sync against the API on PGlite, with a crash in 2 of them and one of those queued offline. The API gets both reports with the app version, the system version and the stack trace and without the email address, sign-in code, token and quoted text that the error held, and the week's crash-free share is 80%. `apps/learner/src/telemetry/telemetry.test.tsx` covers the app's part: the session at start and after 30 minutes in the background, and the reports from the global error handler and from unhandled promise rejections (WP-034). TC-APP-101 reads the share with `pnpm admin crash-free`. |
| 1.27 | 2026-12-13 | TC-APP-077 passed: `apps/learner/src/access/access.test.ts` gives the access check the entitlements of an invitation, a web purchase and a store purchase, and one that expired, as the sync returns them, without their source. Access follows only their validity, until the end of the last day. `apps/learner/src/screens/access.test.tsx` runs the access through the app's router: signed out, after a sign-in, without an entitlement, offline after the last day and with the store of another account. |
| 1.28 | 2026-12-13 | `apps/learner/src/screens/prompts.test.tsx` runs the procedures of TC-APP-091 and TC-APP-092 through the router with a fake API and a simulated clock, and `packages/local-store/test/surveys.test.ts` sends a survey reply and a reason after a break through the sync to the API on PGlite, which stores them under the analytics ID. The system test cases stay approved until they run on emulators against the pilot's server. |
| 1.29 | 2026-12-13 | `apps/learner/src/screens/sync.test.tsx` runs the procedures of TC-APP-041 and TC-APP-043 through the router with a fake API and a simulated clock: a report and a result made offline reach the API at the first sync after the connection returns, and a report whose response was lost goes again with the same ID. `packages/local-store/test/sync.test.ts` sends both through the sync to the API on PGlite, which stores each once, and `apps/learner/src/progress/progress.test.tsx` checks that the readiness estimate counts only the answers until the end of the test date. The system test cases stay approved until they run on emulators against the pilot's server. |
| 1.30 | 2026-12-13 | `apps/learner/src/screens/legal.test.tsx` runs the procedure of TC-APP-064 through the router with a fake API: the app asks for no code, and the API creates no account, until the terms are accepted, and the privacy notice and the terms open from the sign-in screen and from the settings with their version and date. The system test case stays approved until it runs on emulators against the pilot's server. |
| 1.31 | 2026-12-13 | TC-APP-103 names the installation guide that it follows, `docs/07-pilot/installation.md` (SWR-APP-137). |
| 1.32 | 2026-12-13 | Change request for D-125: the app downloads an update only with the learner's consent, so TC-APP-084, TC-APP-103 and TC-APP-110 accept the update when the app offers it, and TC-APP-103 also verifies SWR-APP-147 and SWR-APP-148 on the APK. New TC-APP-112 to TC-APP-114 pass: `apps/learner/src/updates/updates.test.tsx` runs them through the app's layout and router, with a stand-in for expo-updates and the update server. |
| 1.33 | 2026-12-13 | WP-030: TC-APP-115 is new and passed. `apps/learner/src/screens/purchase.test.tsx` runs it through the app's layout and router, with a fake API and a stand-in for the browser. TC-APP-076 stays the system test of the whole checkout with Mollie's test card, which runs once the web checkout exists. |
| 1.34 | 2026-12-14 | WP-013: `apps/learner/src/screens/open-source.test.tsx` runs the list part of TC-APP-108 through the app's layout and router: every npm package and every native library of the Android build has a row with its version and licence, and a native library shows its licence text with the notices of its NOTICE files. `tools/deps/native.test.ts` checks how the licences and texts are found. TC-APP-108 stays approved until it compares the list with the first APK (D-124). |
| 1.35 | 2026-12-14 | WP-053: TC-APP-116 is new. `apps/learner/src/launch/LaunchCover.test.tsx` runs its parts without a device: the mark and the wordmark, the timing of the motion with the letters of the wordmark one by one and the 2 seconds in which the finished screen stands still, reduced motion, the line at the bottom in the interface language, the tap, the hiding from screen readers, the place of the card close below the wave with room for the line at the bottom on small, large and wide screens, and the background that app.json gives the native splash screen. `apps/learner/src/screens/prompts.test.tsx` checks that a prompt at the start opens only after the launch screen. TC-APP-116 stays approved until the frames of a start are checked on the first APK (D-124). Change request for D-132: TC-APP-097 taps the launch screen 2.5 seconds after the start, to check that the home screen has rendered below it. The count of test cases in the introduction now includes TC-APP-109 to TC-APP-116. |
| 1.36 | 2026-12-16 | WP-055: TC-APP-117 is new. `apps/learner/src/welcome/WelcomeTour.test.tsx` runs its parts through the app's layout and router: the pages with Next and a swipe, Skip and Get started to the sign-in with the home screen below it, the home screen after the tour and for a learner who is signed in, Show the tour again in the settings of a development build and its absence from a production build, the size of the pictures in the space that the tallest texts leave, between their least and largest size, the room that page 4 leaves for Get started, the fading and shrinking of the pages as they move, without shrinking when the system reduces motion, that only the page on the screen takes touches, the dots between Skip and Next or under them, the scrolling of a page only when its content is taller than the screen, the order from right to left in Arabic, the texts of the four languages and the accessibility of every page. TC-APP-117 stays approved until the PO has checked the tour on a phone. The count of test cases in the introduction now includes TC-APP-117. |
| 1.37 | 2026-12-16 | Change request for D-134: TC-APP-073 checks the free tier of five practice questions and a free exam of ten questions in seven minutes, the locked coach, and that a locked function opens the sign-in (SWR-APP-152). TC-APP-074 uses the free tier's own questions. TC-APP-118 is new: the sign-in offers to try without an account (SWR-APP-153). |
| 1.38 | 2026-12-17 | TC-APP-074 passed: a Vitest test in packages/local-store/test/free-tier.test.ts that carries its ID runs a phone and a tablet against the API's sync (WP-087). TC-APP-073 no longer verifies SWR-API-062: in the pilot the app takes the free tier from the release that it carries (SWR-APP-112) and does not ask the API for it, and TC-API-060 verifies that requirement. |
| 1.39 | 2026-12-17 | TC-APP-073 and TC-APP-118 passed (WP-088). Tests that carry their IDs run them through the app's layout, router and local store: in `apps/learner/src/screens/access.test.tsx` the free practice and the free exam without an account, the answers kept on the device, the progress, the road signs, the whole practice, the whole exam and the coach locked, and the sign-in from each lock with the chosen function after it, and the sign-in from a lock with the button to try for free, which leads back to the free tier; in `apps/learner/src/welcome/WelcomeTour.test.tsx` the same button on the sign-in after the tour. |
| 1.40 | 2026-12-17 | Change request for D-135: TC-APP-117 checks that Skip and Get started open the sign-in in place, that Back on the sign-in returns to the tour and that Prova gratis utan konto shows the home screen, instead of the home screen below the sign-in. |
| 1.41 | 2026-12-17 | WP-057: TC-APP-119 checks the first step of the sign-in, S02, against its design. TC-APP-118 no longer expects a line on what is free under the button that offers the free tier, because the design of the sign-in (#229) leaves that line to the home screen of the free tier. TC-APP-117 also expects the labels of the four pages, which the PO set on the phone, and its automated test checks the place of the labels of pages 2 to 4 and how they fade in a swipe. |
| 1.42 | 2026-12-18 | WP-058: TC-APP-120 checks the second step of the sign-in, S03, against its design as the PO settled it on the phone (D-138). |
| 1.43 | 2026-12-18 | Change request for D-140: TC-APP-121 checks the new learner's first questions, S31, against their design, TC-APP-122 the greeting by the chosen name, TC-APP-123 the change of the answers in the settings, and TC-APP-124 where practice starts from the level. |
| 1.44 | 2026-12-18 | D-141: TC-APP-121 expects the app's own calendar instead of the phone's date picker, the sheet that says why S31 asks at the first skip, no back button on the first question, the car on the card, and S31 to come in whole after S03. |
| 1.45 | 2026-12-20 | WP-101, D-143: TC-APP-119 and TC-APP-120 compare the sign-in with its screenshots in `docs/06-ux/mockups/02-sign-in`, and TC-APP-121 compares S31 with its screenshots in `docs/06-ux/mockups/03-new-learner`, in place of the drawings, which leave the mockups. What the test expects is unchanged. |
| 1.46 | 2026-12-20 | Change request for D-145: TC-APP-076 is not run in the pilot, because the pilot takes no payments. It runs before the launch. |
| 1.47 | 2026-12-20 | Change request for the plan (D-151 to D-155): section 20 adds TC-APP-125 to TC-APP-141 for the lesson and its read-aloud, the check and the state of a moment, Din plan's road, its order and the moment of now, the next step with its reason and provklar, the forecast, the study time, the likely score, the answers of the checks, the warm-up and the first result. TC-APP-036 opens the book and the lesson of a question's moment, TC-APP-038 checks the daily goal in minutes, and TC-APP-124 starts a beginner with the plan's first moment. The introduction counts every test case. |
| 1.48 | 2026-12-21 | Change request for D-156 and D-157: TC-APP-129 checks that a row shows the state as a symbol only. TC-APP-142 verifies the free moments, and TC-APP-143 the symbols explained at the end of Boken. |
| 1.49 | 2026-12-21 | WP-132: TC-APP-128 and TC-APP-143 pass in the automated tests of the core, the store and Boken. The introduction counts TC-APP-142 and TC-APP-143. |
| 1.50 | 2026-12-21 | Change request for D-159 and D-160: TC-APP-143 tests the dialog that a tap on a state symbol opens, instead of the states explained at the end of Boken, and goes back to approved. TC-APP-144 tests that the check opens at the end of a lesson, and TC-APP-145 the sources of a paragraph. |
| 1.51 | 2026-12-21 | WP-132: TC-APP-143, TC-APP-144 and TC-APP-145 pass in the automated tests of Boken and its source line, and on the emulator at 100 % and 200 % text size. |
| 1.52 | 2026-12-21 | WP-060: TC-APP-124, TC-APP-137 and TC-APP-138 pass in the automated tests of the core and of Home. |
| 1.53 | 2026-12-21 | Change request for the plan follower (D-165). Section 21 adds TC-APP-146 to TC-APP-158: the simulation of the plan and of its forecast, today's session and the daily goal for Noah, Elin and Amina, the phases, the plan's status, the suggestions, Din vecka and the reminders. TC-APP-038 expects the daily goal from the work left in the plan when the forecast is removed, and TC-APP-133 expects the checks of the moments behind an exam's mistakes after their practice. |
| 1.54 | 2026-12-21 | Change request for the design of S32 (D-166): TC-APP-148 adds Noah after his first step, when no step fits and today's session is done, and Amina on her test day, with the warm-up alone. TC-APP-151 adds the state of a step done, Noah after his first step, the exam simulation of Amina's next day and the test day. TC-APP-153 checks each status in its colour, with at most two short sentences that leave out the forecast. TC-APP-158 offers the reminders the first time that today's session is done. TC-APP-159 verifies the colours of meaning in the whole app (SWR-APP-203). |
| 1.55 | 2026-12-21 | Change request for D-167: the plan follows the learner's data and never forecasts. TC-APP-135, TC-APP-147 and TC-APP-154 are not run, because SWR-APP-172, SYS-225 and SWR-APP-195 are deprecated, and they stay for traceability. TC-APP-038 sets the daily goal from the minutes left alone. TC-APP-133 puts the mistakes of an exam simulation first also 40 days before the test, and starts a day with a moment not understood or 10 weak questions. TC-APP-146 sets its target for the learners whose test is 21 days or more ahead. TC-APP-149 counts the gaps and the weak questions in the exam training, TC-APP-150 adds every moment checked, TC-APP-152 keeps only the pause, TC-APP-153 tests the head of Din plan without a forecast, TC-APP-155 suggests booking once the learner is provklar, and TC-APP-159 drops the colours of the statuses that went. TC-APP-160 tests the weak questions. |
| 1.56 | 2026-12-21 | WP-140: TC-APP-038, TC-APP-132, TC-APP-133, TC-APP-136, TC-APP-148 to TC-APP-150, TC-APP-152, TC-APP-156 and TC-APP-160 pass in the automated tests of the core, the store and the app. TC-APP-146 passes in the analysis of 1,000 learners at each level, which `pnpm simulate:plan` runs: of the learners whose test is 21 days or more ahead, 95.1 % who had just begun, 98.6 % who had studied some and 97.8 % whose test was soon are provklar on the test day. The tests run its first 100 learners at each level against the same target. TC-APP-160 gives answers that give its mastery estimates of 0.79, 0.58 and 0.91, because the answers of 1.55 could not give 0.7, 0.6 and 0.9, and the expected order stays the same. |
| 1.57 | 2026-12-21 | D-168: TC-APP-153 expects the title Provklar with the day since when under it, and each title on one line. |
| 1.58 | 2026-12-22 | D-169: TC-APP-161 for the steps done today, folded into one row from the second. |
| 1.59 | 2026-12-22 | D-170: TC-APP-162 to TC-APP-165 for a tap on a step of today's session: the sheet of a step, the reasons, the facts of an exam and of an exam's mistakes, and the steps done today opened. |
| 1.60 | 2026-12-22 | Change request for the road and the pages of Din plan (D-166): TC-APP-131 tests the road as the approved design of S32 draws it, on the test package, and a tap on a moment of it, and TC-APP-166 tests the pages of the plan (SWR-APP-210). The PO approved the change in chat for WP-125. |
| 1.61 | 2026-12-22 | WP-125: TC-APP-131, TC-APP-155 and TC-APP-163 to TC-APP-166 pass in the automated tests of the app. |
| 1.62 | 2026-12-22 | Change request for Home's next step and today's minutes (D-172): TC-APP-134 tests the reasons of the plan of D-167 on Home, TC-APP-141 the number of rules answered unevenly, and TC-APP-167 is new. |
| 1.63 | 2026-12-22 | TC-APP-134, TC-APP-141 and TC-APP-167 passed: the automated tests in `apps/learner/src/screens/StartScreen.test.tsx` render Home in Swedish with the reasons of the plan, today's minutes, the test day and Här står du, and `packages/core/test/progress.test.ts` counts the rules answered unevenly (WP-136). TC-APP-140 waits for the reason after a break (S23). |
| 1.64 | 2026-12-22 | D-173: TC-APP-159 no longer asks for 200 % text size, which the PO waived, names Din plan's tile Mina fel as the app does, and adds Mina fel in Övning and the moments to read again on Teorikunskap's door on Home. The new TC-APP-168 tests the test areas against the pass mark (SWR-APP-212). TC-APP-159 and TC-APP-168 passed: `apps/learner/src/plan/Flag.test.tsx` and the tests named after them in the tests of Home, Din plan, Övning, Framsteg and the exam render each flag and bar and check its colours and the words that TalkBack reads (WP-141). |
| 1.65 | 2026-12-22 | D-175: TC-APP-169 to TC-APP-179 test Övning (S43), the session's tally and language button, the end of a session (S44), the sheets over the answer, the coach's scope and the zoom buttons (SWR-APP-213 to SWR-APP-223, WP-137). |
| 1.66 | 2026-12-22 | D-176: TC-APP-180 and TC-APP-181 test the place of a missing picture and the title of a practice session (SWR-APP-224, SWR-APP-225), and TC-APP-182 the legal basis in one link (SWR-APP-010, SWR-APP-011), with the rules before the course plan. TC-APP-183 and TC-APP-184 test the haptic of an answer and the setting of haptics (SWR-APP-226, SWR-APP-227, WP-137). |
| 1.67 | 2026-12-22 | TC-APP-169 to TC-APP-184 passed: the tests named after them in `apps/learner/src/screens/practice.test.tsx`, `secondary.test.tsx`, `report.test.tsx`, `coach.test.tsx`, `image.test.tsx` and `haptics.test.tsx`, and in `apps/learner/src/practice/sessionEnd.test.ts` and `legalBasis.test.ts` (WP-137). |
| 1.68 | 2026-12-22 | D-177: TC-APP-185 to TC-APP-188 test the test coach of a development build, its questions of the day, the typing dots and the sheet when the free questions of the day are used up (WP-149). |
| 1.69 | 2026-12-22 | D-179: TC-APP-189 to TC-APP-191 test the haptics of the coach, its history on the device and the notification of an answer that arrives in the background (WP-149). |
| 1.70 | 2026-12-22 | D-180: TC-APP-192 to TC-APP-196 test the page of the coach conversations, its search and choices, the rule for a conversation about road signs and the ways to the page (WP-151). |
| 1.71 | 2026-12-22 | TC-APP-185 to TC-APP-196 passed: the tests named after them in `apps/learner/src/screens/coach.test.tsx` and `coachConversations.test.tsx`, and in `apps/learner/src/coach/conversations.test.ts` (WP-149, WP-151). |
| 1.72 | 2026-12-22 | D-183: TC-APP-197 tests the moments understood in the card on top of Teorikunskap (SWR-APP-240, WP-152). |
| 1.73 | 2026-12-22 | TC-APP-197 passed: the test named after it in `apps/learner/src/screens/book.test.tsx` (WP-152). |
| 1.74 | 2026-12-23 | D-184 and D-185: TC-APP-198 to TC-APP-211 test Prov (S33), one start for every exam, the mark on a question, the overview, the end of an exam without a result, the last five minutes, the result, the review, the stretch up to the pass mark and the test day on Din plan (SWR-APP-241 to SWR-APP-256, WP-126). TC-APP-133 and TC-APP-201 expect a question without an answer among the mistakes in the plan too. TC-APP-018 also expects the chosen time in the next exam, and TC-APP-196 the way to the coach conversations from Prov. TC-APP-008 expects one link that names the first source reference and reads them all, as the PO approved it in D-176. TC-APP-169 names the buttons Öva blandade frågor, Öva Trafikregler and Starta ett helt prov. TC-APP-159, TC-APP-166, TC-APP-173, TC-APP-175 and TC-APP-176 say Dina fel in place of Mina fel, and TC-APP-186, TC-APP-190 and TC-APP-192 idag and igår in one word. |
| 1.75 | 2026-12-23 | TC-APP-198 to TC-APP-211 passed: the tests named after them in `examPage.test.tsx`, `exam.test.tsx`, `examResult.test.tsx`, `StartScreen.test.tsx`, `practice.test.tsx` and `plan.test.tsx` in `apps/learner/src/screens/`, in `apps/learner/src/exam/exams.test.ts`, `apps/learner/src/practice/PartQuestion.test.tsx`, `apps/learner/src/practice/PracticeFeedback.test.tsx` and `apps/learner/src/design/PassBar.test.tsx`, and in `packages/local-store/test/exams.test.ts` (WP-126). |
| 1.76 | 2026-12-23 | D-186: TC-APP-212 tests the haptics of an exam (SWR-APP-257). It passed: the tests named after it in `apps/learner/src/screens/haptics.test.tsx` (WP-126). |
| 1.77 | 2026-12-23 | D-187: TC-APP-206, before called The last five minutes, follows the colours of the time left from the start of an exam to its end, TC-APP-212 also tests the haptic of Nästa and Föregående, TC-APP-172 tests the language button in an exam and in its review as in practice, and TC-APP-213 tests the ways between a question and the overview (SWR-APP-250, SWR-APP-257, SWR-APP-216, SWR-APP-019). They passed: the tests named after them in `exam.test.tsx`, `haptics.test.tsx` and `secondary.test.tsx` in `apps/learner/src/screens/`, and in `timeLook.test.ts` and `levels.test.tsx` in `apps/learner/src/exam/` (WP-126). |
| 1.78 | 2026-12-23 | D-188: TC-APP-214 to TC-APP-216 test the popups of an exam that the learner left and the turns of the windows (SWR-APP-258 to SWR-APP-260, SWR-APP-120). TC-APP-212 presses every button of an exam and of its review (SWR-APP-257), and TC-APP-014 and TC-APP-015 go through the popup, TC-APP-014 also with a picture open. TC-APP-212 and TC-APP-214 to TC-APP-216 passed: the tests named after them in `haptics.test.tsx`, `examPrompt.test.tsx` and `prompts.test.tsx` in `apps/learner/src/screens/`, and in `apps/learner/src/design/windowTurn.test.tsx` (WP-126). |
| 1.79 | 2026-12-23 | D-190: TC-APP-217 tests the haptic of every button and of every choice (SWR-APP-261), TC-APP-189 gives Skicka the haptic of a button (SWR-APP-232), and TC-APP-212 no longer names the light tick of practice. They passed: the tests named after them in `haptics.test.tsx` and `coach.test.tsx` in `apps/learner/src/screens/`, and in `apps/learner/src/design/Pressable.test.tsx` (WP-155). |
| 1.80 | 2026-12-23 | D-191 to D-194: TC-APP-218 to TC-APP-226 test each account's own study, every page to the three kinds of learner, the popups of the locks, of the free version and of what is used up, the numbers of both versions, the plan and the road signs of the free version, and the accounts of the test server (SWR-APP-262 to SWR-APP-269, SYS-226). TC-APP-115, TC-APP-118, TC-APP-142, TC-APP-185, TC-APP-186 and TC-APP-188 go through the popups, and TC-APP-206 follows the clock from black to red. The tests named after them passed, in `freeVersion.test.tsx`, `everyPage.test.tsx`, `access.test.tsx`, `purchase.test.tsx`, `coach.test.tsx` and `book.test.tsx` in `apps/learner/src/screens/`, in `apps/learner/src/store/stores.test.ts`, `apps/learner/src/account/testServer.test.ts`, `apps/learner/src/exam/timeLook.test.ts` and `apps/learner/src/plan/planView.test.ts`, and in `packages/core/test/signs.test.ts`. The system tests TC-APP-073 and TC-APP-142 wait for a run on a phone (WP-156). |
| 1.81 | 2026-12-23 | WP-075, D-189: TC-APP-227 to TC-APP-231 test the state and the repetition of a road sign, the signs, the directions and the choices of a round, and the stored answers (SWR-APP-270 to SWR-APP-276). They passed: the tests named after them in `packages/core/test/sign-rounds.test.ts` and `packages/local-store/test/signs.test.ts`. |
| 1.82 | 2026-12-23 | WP-074, WP-075, D-196: TC-APP-232 to TC-APP-236 test the page of the road signs, the search, a group and a sign, the end of a round, and the road signs on Home, in Din plan and after a check (SWR-APP-277 to SWR-APP-285). TC-APP-034 and TC-APP-035 follow the new pages. The new ones passed in the automated tests of the app, apart from TC-APP-234, whose swipe through the signs needs a phone. |
| 1.83 | 2026-12-23 | TC-APP-073 and TC-APP-234 passed: the tests named after them passed, and the PO approved the free version without an account and the pages of the road signs, with the swipe through the signs, after the test on the phone (WP-074, WP-156). |
| 1.84 | 2026-12-24 | D-198: TC-APP-116 expects the logo of Teoriproffs on one colour, with the check, the road and the painted name. `apps/learner/src/launch/LaunchCover.test.tsx`, `launchMotion.test.ts` and `apps/learner/src/design/logo.test.ts` run its parts without a device. The state of a learner who would pass the test is named provklar in the test cases and in the Swedish texts (WP-158, WP-159). |
| 1.85 | 2026-12-24 | WP-073, D-199, D-200: TC-APP-237 to TC-APP-244 test the chance to pass in words, the likely score over time, Framsteg with a likely score, before the first picture and in the free version, a test area in its sheet, what the button starts, the report of the real test and how the app counts (SWR-APP-286 to SWR-APP-295). TC-APP-025 to TC-APP-027 follow the new page and the one figure of each test area, and TC-APP-220 presses the lock on Framsteg too. They are drafts until the page is built. |
| 1.86 | 2026-12-24 | WP-073: TC-APP-239 also tests how the page grows out of the head of Home and goes back into it (D-200). TC-APP-173 ends a session that began on Home and one that began on Framsteg too, because Klar goes back to where the session began (D-175). It passed: the tests named after it in `apps/learner/src/screens/practice.test.tsx`, and the one of the button of Framsteg in `progress.test.tsx`. |
| 1.87 | 2026-12-24 | WP-073, WP-162, D-201, D-202: TC-APP-245 to TC-APP-250 test that every answer counts, the mix of questions, the questions of a new exam simulation, the order of the answer options, steps and rounds after each other, and pages that show the study now (SWR-APP-296 to SWR-APP-300). TC-APP-020 to TC-APP-022 and TC-APP-024 follow the changed SWR-APP-025 to SWR-APP-028 and SWR-APP-031. TC-APP-026, TC-APP-027, TC-APP-174, TC-APP-238 and TC-APP-242 count answers, and TC-APP-174 also ends a session that leaves the share as it was. Their automated tests pass, and they stay drafts until the PO has tested them on the phone. TC-APP-146 passes again in the analysis of 1,000 learners at each level with the new mix: of the learners whose test is 21 days or more ahead, 91.0 % who had just begun, 94.4 % who had studied some and 96.9 % whose test was soon are provklar on the test day. That is a little less than in 1.56, because the estimate no longer counts the practised questions that the learner knows by heart. TC-APP-024 tests each fifth of the learners only with the large bank: with 300 questions that have run out, the mean holds, but the learners with the lowest estimates get up to 19 percentage points too little. |
| 1.88 | 2026-12-24 | WP-162, D-202: TC-APP-247 also takes exam simulations from a test area with few knowledge points, and expects no question from the exam before. The preview of car B, which has 304 questions about 151 knowledge points, had shown that two in a row shared about 9 of 70 questions. TC-APP-024 and TC-APP-146 pass again after the change. In TC-APP-146, 92.5 % of the learners who had just begun, 96.8 % of those who had studied some and 97.5 % of those whose test was soon are provklar on the test day, of 1,000 at each level and with the test 21 days or more ahead. Its automated test runs 100 learners at each level, which vary by chance between 87 and 97 %, so it lets a sample be two standard errors under the target, and the analysis of 1,000 keeps the target of 90 %. In place of what 1.87 says about 300 questions that have run out: the mean estimate is 3 to 4 percentage points too low there, and up to 16 for the learners with the lowest estimates. |
| 1.89 | 2026-12-24 | TC-APP-020 to TC-APP-022, TC-APP-024 to TC-APP-027, TC-APP-174 and TC-APP-237 to TC-APP-250 passed: their automated tests pass locally and in the pipeline, and the PO approved Framsteg and the mix in chat (WP-073, WP-162). |
| 1.90 | 2026-12-24 | WP-080, D-203, D-204: TC-APP-251 to TC-APP-261 test the offer, the way through the sign-in, what the learner buys, a purchase that stops or waits, the opened road, more time, the test server's purchase and the last seven days (SWR-APP-301 to SWR-APP-315, SWR-APP-104, SWR-APP-105, SWR-APP-107, SWR-APP-108). TC-APP-073, TC-APP-220 and TC-APP-223 follow the changed SWR-APP-152, SWR-APP-262 and SWR-APP-263. TC-APP-115 is not run, because SWR-APP-099 is deprecated, and TC-APP-076 tests the web checkout without the app. Hela vägen replaces premium in the others. |
| 1.91 | 2026-12-25 | Change request for D-203: TC-APP-069 is not run, because SWR-APP-089 is deprecated (WP-080). |
| 1.92 | 2026-12-25 | TC-APP-073, TC-APP-220, TC-APP-223 and TC-APP-251 to TC-APP-261 are passed (WP-080). |
| 1.93 | 2026-12-25 | Change request for the settings (D-206, D-207): section 22 with TC-APP-262 to TC-APP-269 tests the settings of a learner, TC-APP-270 to TC-APP-273 the purchases and their receipts, and section 23 with TC-APP-274 to TC-APP-283 the settings of a tester (SWR-APP-316 to SWR-APP-347). |
| 1.94 | 2026-12-25 | Change request for D-208: TC-APP-284 tests what the first row of the settings says, and TC-APP-285 the app of a tester without a connection. TC-APP-259 has the new name of the row (SWR-APP-348, SWR-APP-349). |
| 1.95 | 2026-12-25 | TC-APP-262 to TC-APP-285 are passed: their automated tests pass, and the whole way was walked in the emulator in Swedish at 393 × 852 dp. TC-APP-264 also has a day whose goal is reached, TC-APP-274 also changes the address of the tester, TC-APP-277 names the mark of each end, and TC-APP-281 shares the facts. The tests of the test server, which 1.80 names, lie in `apps/learner/src/tester/testServer.test.ts` now. Other screens and text sizes are tested with WP-165 (WP-076 to WP-079, WP-166, WP-167). |
| 1.96 | 2026-12-26 | WP-102: section 24 with TC-APP-286 to TC-APP-298 tests the first kind of traffic situation: the rules, the playback, the order that the learner gives, the reasons, the views, the list, the light and the weather, the scene on a phone and its frame time (SWR-APP-350 to SWR-APP-378). |
| 1.97 | 2026-12-26 | D-214: TC-APP-299 is new, for the signs of the road users, and TC-APP-293 reads them in the list (SWR-APP-379, SWR-APP-370). |
| 1.98 | 2026-12-26 | WP-102: TC-APP-286 to TC-APP-295, TC-APP-298 and TC-APP-299 are passed, because their automated tests pass. TC-APP-296 and TC-APP-297 are approved and wait for a production build on a phone. TC-APP-293 says what a screen reader gets: the picture as one image with the situation in one sentence, and what the sheet says after the answer. TC-APP-300 is new, for the pace that a tester reads (SWR-APP-380). |
| 1.99 | 2026-12-26 | WP-102: TC-APP-301 is new, for a scene that the phone takes back (SWR-APP-381 to SWR-APP-383), and TC-APP-302 for the situation that comes next (SWR-APP-385). TC-APP-293 and TC-APP-294 also look at the buttons, and TC-APP-294 at a web view that never answers. TC-APP-296 leaves the app for other apps and comes back. The same was done in the emulator, by taking the graphics from the web view and by ending its process. |
| 1.100 | 2026-12-26 | WP-102, D-216: TC-APP-303 is new, for the turn signals at the line and in the drive (SWR-APP-386), and passes. TC-APP-296 also looks at a car and a cyclist who turn (SWR-APP-387). The same was looked at in the emulator from all three views, with the ninth situation of the test package. |
| 1.101 | 2026-12-26 | WP-127, D-218: TC-APP-305 to TC-APP-315 are new, for the simulator by place and exercise, and pass (SWR-APP-389 to SWR-APP-404). TC-APP-302 is no longer run, because SWR-APP-385 is deprecated. TC-APP-287 also has a truck that turns in front of a car, and TC-APP-298 opens the page of the simulator. D-219: TC-APP-045 also has the list of the texts that wait for their translation. TC-APP-304 is kept for the 3D world (WP-178). |
| 1.102 | 2026-12-26 | WP-103, D-212, D-213: TC-APP-316 to TC-APP-330 are new, for the right-of-way questions in a roundabout and the drives with a teacher (SWR-APP-405 to SWR-APP-439). TC-APP-316 to TC-APP-329 pass, and TC-APP-330 is for a phone. TC-APP-301 also takes the scene in the middle of a drive (SWR-APP-440). |
| 1.103 | 2026-12-27 | WP-189, D-220: TC-APP-331 to TC-APP-343 are new, for the drives on a motorway (SWR-APP-441 to SWR-APP-454). TC-APP-331 to TC-APP-342 pass, and TC-APP-343 is for a phone. TC-APP-305 and TC-APP-315 no longer say how many situations the test package has. The test of the signs of the simulator, TC-APP-299, also has the sign of a motorway, that of 60 km/h and the one that shows the exit. |
| 1.104 | 2026-12-27 | D-221: TC-APP-344 and TC-APP-345 are new and pass, for the pace of an order (SWR-APP-455, SWR-APP-456) and for the lines before a scene (SWR-APP-375). TC-APP-316 no longer waits until the road is empty. The introduction counts the test cases again. |
| 1.105 | 2026-12-27 | WP-191, D-222: TC-APP-346 to TC-APP-356 are new, for the introduction before the first try of an exercise (SWR-APP-457 to SWR-APP-470) and for the lines between two scenes in the same place (SWR-APP-375). TC-APP-346 to TC-APP-355 pass, and TC-APP-356 is for a phone. |
| 1.106 | 2026-12-27 | WP-178: TC-APP-369 is new and passes, for the slow end of a wrong order in the scene (SWR-APP-482). |
| 1.107 | 2026-12-27 | D-223: TC-APP-357 is new and passes, for the camera in the films of the introductions (SWR-APP-471). |
| 1.108 | 2026-12-27 | WP-192, D-222: TC-APP-358 is new and passes, for what the introductions to the other exercises of the motorway and to the roundabout show (SWR-APP-472, SWR-APP-473). TC-APP-352 to TC-APP-354 and TC-APP-357 take the film of each introduction. TC-APP-346 has a drive off the motorway with an introduction of its own. |
| 1.109 | 2026-12-27 | WP-193, D-224: TC-APP-359 to TC-APP-361 are new and pass, for the road on the page of the simulator (SWR-APP-474 to SWR-APP-476). In TC-APP-305 the card names its exercise, and a place has no picture of its own. |
| 1.110 | 2026-12-27 | WP-190, D-226: TC-APP-370 to TC-APP-382 are new, for the drives on a country road (SWR-APP-490 to SWR-APP-504). TC-APP-370 to TC-APP-381 pass, and TC-APP-382 is for a phone. The introduction counts the test cases again. TC-APP-362 to TC-APP-369 are kept for the introductions. |
| 1.111 | 2026-12-27 | WP-192, D-225: TC-APP-362 to TC-APP-368 are new and pass, for the introductions to the crossings, the look before every turn signal and the even picture of a drive (SWR-APP-477 to SWR-APP-481). TC-APP-342, TC-APP-353, TC-APP-354 and TC-APP-358 change with their requirements. WP-185, D-227: TC-APP-383 to TC-APP-388 are new and pass, for the pedestrian crossings and those who walk and cycle (SWR-APP-483 to SWR-APP-486). |
| 1.112 | 2026-12-27 | WP-190: TC-APP-370 and TC-APP-377 also take the look round before each arrow, and TC-APP-377 has learners who do only what the teacher says (SWR-APP-505, SWR-APP-506). |
| 1.113 | 2026-12-27 | WP-190: TC-APP-305 also sees that every picture is a round world (D-224), because a merge had brought back the older ones that fill their frame. |
| 1.114 | 2026-12-27 | WP-185, D-227: TC-APP-389 to TC-APP-394 are new and pass, for the people whom the learner lets pass in the drives through a roundabout (SWR-APP-487 to SWR-APP-489, SWR-APP-507, SWR-APP-508). TC-APP-366 has a drive with them. |
| 1.115 | 2026-12-27 | WP-196, D-231: TC-APP-420 is new and passes, for the accident statistics on the page of a place (SWR-APP-530). TC-APP-395 to TC-APP-419 are kept for the introductions. |
| 1.116 | 2026-12-28 | WP-197, D-228: TC-APP-395 to TC-APP-399 are new and pass, for the introductions to the country road (SWR-APP-472, SWR-APP-509 to SWR-APP-514). TC-APP-352, TC-APP-353 and TC-APP-365 take the films of the country road too, and TC-APP-357 has the limits that its test has had since D-225. TC-APP-400 to TC-APP-419 are kept for the introductions. |
| 1.117 | 2026-12-28 | WP-195, D-229: TC-APP-400 and TC-APP-401 are new and pass, for the signs of the motorway and the pictures beside the roads (SWR-APP-515, SWR-APP-516). TC-APP-335 leaves the signs to them. WP-197, D-228: TC-APP-353 asks for the pace of the road in every film, TC-APP-352, TC-APP-358 and TC-APP-381 have the new films of the motorway, and TC-APP-358 also sees that the first step has what it is about in the picture of a phone. |
| 1.118 | 2026-12-28 | WP-197, D-228: TC-APP-402 is new and passes, for the introduction to those who walk at a roundabout (SWR-APP-517). |
| 1.119 | 2026-12-28 | WP-197, D-228: TC-APP-403 and TC-APP-404 are new and pass, for the introductions to a left turn off a country road (SWR-APP-518, SWR-APP-519). |
| 1.120 | 2026-12-28 | WP-194, D-230 and D-232 to D-234: TC-APP-421 to TC-APP-425 are new and pass, for overtaking and the left turn on a country road, the turn signal from outside, the exercise that begins with its film, and the two mirrors on the way back. WP-198, D-235: TC-APP-426 and TC-APP-427 are new and pass, for the sign of the risk, and TC-APP-428 for larger deer. |
| 1.121 | 2026-12-28 | WP-195, D-236: TC-APP-405 to TC-APP-407 are new and pass, for the signs of a town and their pictures (SWR-APP-516, SWR-APP-520, SWR-APP-521). TC-APP-383 has the sign of a pedestrian crossing on both sides of the road. |
| 1.122 | 2026-12-28 | WP-199, D-237: TC-APP-408 to TC-APP-410 are new and pass, for a learner who does only what the teacher says, the sign of a slow vehicle, and somebody who walks ahead. TC-APP-370, 371, 374, 375 and 399 have the five new drives on the country road. |
| 1.123 | 2026-12-29 | WP-128, D-238: section 25 with TC-APP-429 to TC-APP-454 is new, for the practice drives, and passes. TC-APP-455 is a real drive with a phone in a car, and waits (WP-247). |
| 1.124 | 2026-12-29 | WP-245, D-240: TC-APP-456 to TC-APP-463 are new and pass, for the changes of lanes of a practice drive and the turn signals of the car. TC-APP-464 is the same in a real car, and waits. TC-APP-439, TC-APP-441 and TC-APP-443 follow the map that comes late, the longer film and the new line of the sheet. |
| 1.125 | 2026-12-29 | WP-129, D-241: TC-APP-465 and TC-APP-466 are new and pass, for the parts of a lesson and the pictures of its check. TC-APP-125 follows the new form of a lesson. |
| 1.126 | 2026-12-30 | WP-245, D-242: TC-APP-467 is new and passes, for who gives way where they come in on a main road beside the others. TC-APP-437 also has the question about a lane of their own, and TC-APP-449 a main road that begins or has a gap. TC-APP-433 also has the slip roads beside a motorway. TC-APP-465 and TC-APP-466 are kept for the digital book. |
| 1.127 | 2026-12-30 | WP-248, D-243: TC-APP-469 and TC-APP-470 are new and pass, for the lane in a roundabout with two. |
| 1.128 | 2026-12-30 | WP-248 and WP-250, D-243 to D-245: TC-APP-468, TC-APP-471 and TC-APP-473 to TC-APP-479 are new and pass, for the roundabouts, the slip roads, the end of a motorway, the signs along the way and the small maps. TC-APP-472 is the same in a real car and waits. TC-APP-448 also has a speed that the phone missed, and TC-APP-441 gives the film three minutes. |
