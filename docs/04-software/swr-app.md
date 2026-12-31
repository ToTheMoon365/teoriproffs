---
id: SRS-001.APP
title: Software Requirements - Learner App (APP)
type: specification
part of: SRS-001
status: approved
version: 1.129
date: 2026-12-30
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Learner App (APP)

The learner app runs on iOS and Android and is built with Expo (ADR-002). All study logic runs on the device, on the local store, so study is fast and works offline (ADR-001, principle 1). Where a requirement says "the core", it is implemented in the shared domain core in `packages/core`, which the app uses (ADR-001, principle 7).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 594 software requirements, of which SWR-APP-089, SWR-APP-099, SWR-APP-138, SWR-APP-172, SWR-APP-195 and SWR-APP-385 are deprecated. Of the 588 in force, 547 are for the pilot, 37 for the launch and 4 for later.

## 1. Practice

### SWR-APP-001 Practice session scope

The app shall let the learner start a practice session in a package with a valid entitlement, with questions from all test areas or from one test area that the learner selects.

```req
id: SWR-APP-001
title: Practice session scope
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-001
sources: ADR-001
verification: test
rationale: Learners practise either broadly or focus on one area.
```

### SWR-APP-002 Questions from the local store

The app shall draw practice questions only from the published questions of the package's newest content release stored on the device, without a network request.

```req
id: SWR-APP-002
title: Questions from the local store
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-001, SYS-131
sources: ADR-001
verification: test
rationale: Study logic runs on the device, which keeps study fast and offline (ADR-001, principle 1).
```

### SWR-APP-003 Question screen

The question screen shall show the question text, the question image when the question has one, and all answer options of the question, of which the learner can select exactly one.

```req
id: SWR-APP-003
title: Question screen
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-002
verification: test
rationale: This matches the multiple-choice format of the Swedish theory test.
```

### SWR-APP-004 Image zoom

When the learner taps a question image, the app shall open it in full screen, where the learner can zoom it to at least three times its size and pan it.

```req
id: SWR-APP-004
title: Image zoom
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-003
verification: test
rationale: Details such as distant signs or road markings decide many answers.
```

### SWR-APP-005 Feedback time

In practice mode, the app shall mark the chosen option as correct or incorrect and highlight the correct option within 300 ms at p95 of the learner's answer on the reference devices.

```req
id: SWR-APP-005
title: Feedback time
type: quality
status: implemented
priority: must
phase: pilot
parents: SYS-004
verification: test
rationale: Feedback that arrives at once ties the result to the learner's reasoning.
```

### SWR-APP-006 Save a question

The app shall let the learner add the current question to the saved list of the package, or remove it, with one action on the question screen and on the explanation screen of practice and in the review of an exam simulation.

```req
id: SWR-APP-006
title: Save a question
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-005
sources: D-184
verification: test
rationale: Learners return to questions they find hard or interesting.
```

### SWR-APP-007 Practise saved questions

The app shall let the learner start a practice session that contains only the questions in the saved list of the package.

```req
id: SWR-APP-007
title: Practise saved questions
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-005
verification: test
rationale: The saved list is only useful if it can be practised.
```

### SWR-APP-008 Practise mistakes

The app shall let the learner start a practice session that contains only the questions of the package whose most recent answer by the learner was wrong.

```req
id: SWR-APP-008
title: Practise mistakes
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-006
verification: test
rationale: Targeted repetition of mistakes is the simplest form of adaptive practice.
```

### SWR-APP-213 Card on top of Övning

The app shall show on top of Övning (S43) the practice that the page's main button starts: questions from every test area until the learner's 20th answer (SWR-APP-175), then the test area with the lowest expected share of right answers, and an exam simulation once the expected share of every test area is at or over the pass mark's share of the scored questions. In the free version, it shall show the free questions and how many of them have an answer.

```req
id: SWR-APP-213
title: Card on top of Övning
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-001, SYS-021, SYS-028
sources: D-163, D-175, D-193, D-201
verification: test
rationale: The learner starts the practice that helps most now with one tap, and the card says why (D-175). The 20 answers are those after which Home shows the likely score (SWR-APP-175), and the shares are that estimate's.
```

### SWR-APP-214 Test areas on Övning

The app shall list each test area of the package on Övning (S43): in the package's order with its number of questions that the learner may practise until the learner's 20th answer (SWR-APP-175), and from then on with its expected share of right answers on a bar against the pass mark, as SWR-APP-212 shows it, the lowest share first.

```req
id: SWR-APP-214
title: Test areas on Övning
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-028, SYS-001
sources: D-173, D-175, D-193, D-201
verification: test
rationale: The learner sees the weak and the strong areas where they choose what to practise, in the colours of Här står du (D-173).
```

### SWR-APP-215 Tally of a session

The app shall show at the top of a practice session its right answers out of its answers so far, such as "7 av 9 rätt".

```req
id: SWR-APP-215
title: Tally of a session
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-001
sources: D-175
verification: test
rationale: The learner sees how the session goes without leaving the question (D-175).
```

### SWR-APP-224 Place of a missing picture

When a question of a practice session has no picture, the app shall show in the picture's place a drawing in Övning's colours with the sign of the question's test area, which screen readers skip.

```req
id: SWR-APP-224
title: Place of a missing picture
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-001
sources: D-176
verification: test
rationale: Every question shall have a picture (D-176). Until WP-147 makes them, the drawing holds the picture's frame, so that nothing moves once the picture comes.
```

### SWR-APP-225 Title of a practice session

The app shall show beside the close button of a practice session a title that names what it practises: Blandade frågor, the name of its test area, Dina fel, Sparade frågor or Dagens pass.

```req
id: SWR-APP-225
title: Title of a practice session
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-001
sources: D-176
verification: test
rationale: The learner sees what the session practises, as every page names what it shows (D-176).
```

### SWR-APP-226 Haptic of an answer

When the learner answers with Svara in practice or in the check of a moment, the app shall give a haptic, one for a right answer and another for a wrong answer, unless the learner has turned haptics off.

```req
id: SWR-APP-226
title: Haptic of an answer
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-001
sources: D-176
verification: test
rationale: The learner feels the answer land (D-176), in place of the haptic of the button (SWR-APP-261). An exam simulation does not tell the answer (SWR-APP-257).
```

### SWR-APP-227 Setting of haptics

The app shall let the learner turn its haptics on or off in Inställningar, keep the choice on the device between app starts, and give no haptic while they are off.

```req
id: SWR-APP-227
title: Setting of haptics
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-060
sources: D-176
verification: test
rationale: Some learners do not want the phone to vibrate (D-176).
```

### SWR-APP-217 End of a practice session

When the learner ends a practice session in which they have answered at least one question, the app shall show the end of the session (S44) with its answers, its test area and its minutes, its right answers out of its answers, each answer in the order given as right or wrong, and how many of its questions are now in Dina fel.

```req
id: SWR-APP-217
title: End of a practice session
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-001, SYS-006
sources: D-175
verification: test
rationale: The learner sees what the session gave and where its mistakes went (D-175). A session without answers goes back at once, because it has nothing to sum up.
```

### SWR-APP-218 Gain of a session

When a practice session began after the learner's 20th answer (SWR-APP-175), its end (S44) shall show the expected share of right answers before and after the session on a bar against the pass mark, with the change in percentage points, of the session's test area, or of all test areas together for a session that was not of one test area. When the session left the share as it was, the end shall say the share once.

```req
id: SWR-APP-218
title: Gain of a session
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-020, SYS-028
sources: D-175, D-201
verification: test
rationale: The learner sees that the practice moves the share that Övning and Home show (D-175). Before the 20th answer the estimate is not shown (SWR-APP-175), and the first result on Home marks the 20th answer (SWR-APP-182).
```

### SWR-APP-219 Dina fel and Din plan at the end of a session

The end of a practice session (S44) shall show the questions in Dina fel with how many of them the session added, and today's study minutes against the daily goal, and start a session of Dina fel or open Din plan when the learner taps them.

```req
id: SWR-APP-219
title: Dina fel and Din plan at the end of a session
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-220, SYS-001
sources: D-165, D-175
verification: test
rationale: The learner sees where the session's mistakes went and what it added to today's goal (SWR-APP-211, D-175).
```

### SWR-APP-220 No mistakes left

When a session of mistakes has no question left whose most recent answer is wrong, the app shall say at its end that no mistakes are left.

```req
id: SWR-APP-220
title: No mistakes left
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-006
sources: D-175
verification: test
rationale: Dina fel empties as the learner answers each mistake right, and the end says so (D-175).
```

### SWR-APP-223 Zoom buttons

The image in full screen (S09) shall offer a button that zooms in and a button that zooms out, with the size between them in percent.

```req
id: SWR-APP-223
title: Zoom buttons
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-003, SYS-062
sources: D-175
verification: test
rationale: A learner who cannot pinch can still zoom, and the size says how far (D-175, WCAG 2.2, 2.5.7).
```

## 2. Explanations and sources

### SWR-APP-009 Explanation for the chosen option

After each answer in practice mode, the app shall show the explanation of the option that the learner chose, in the content language shown.

```req
id: SWR-APP-009
title: Explanation for the chosen option
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-007
verification: test
rationale: An explanation of the specific choice addresses the learner's actual misunderstanding.
```

### SWR-APP-010 Source with the explanation

The app shall show with the explanation of the current question its legal basis: at least its first source reference, as the name of the statute, ordinance or regulation and the section, with how many more the question cites, and every source reference in full, with its number, at most one tap away.

```req
id: SWR-APP-010
title: Source with the explanation
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-010
sources: D-176
verification: test
rationale: The learner sees why the answer is right, not only that it is right. A link for each of up to eight sections was too many to be of use, so practice shows one link that opens them all (D-176).
```

### SWR-APP-011 Provision wording

The app shall open the wording of a cited provision when the learner taps its source reference, from the package data on the device, also without a network connection.

```req
id: SWR-APP-011
title: Provision wording
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-011
verification: test
rationale: Statutes and regulations are free to use and can be read offline.
```

### SWR-APP-221 Sheets over the answer

The app shall open the wording of a provision (S10) and the report of an error (S20) from the answer of a practice question as a sheet over the session, which shows the same question and answer when it closes.

```req
id: SWR-APP-221
title: Sheets over the answer
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-011, SYS-048
sources: D-175
verification: test
rationale: The learner reads the law or reports an error without losing their place in the session (D-175).
```

## 3. Exam simulation

### SWR-APP-012 Exam assembly

The core shall assemble an exam simulation with exactly the number of questions per test area that the package's exam format defines, drawn from the package's published questions.

```req
id: SWR-APP-012
title: Exam assembly
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-012
sources: ADR-001
verification: test
rationale: Each country and licence has its own format, and formats change.
```

### SWR-APP-013 Scored questions

The core shall mark as scored exactly the number of questions that the exam format defines as scored, chosen at random, without showing the learner which questions are scored.

```req
id: SWR-APP-013
title: Scored questions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-012
verification: test
rationale: The official test contains questions that are not scored, and the learner does not know which.
```

### SWR-APP-014 Pass mark

The core shall count an exam simulation as passed when the number of correct scored answers is at least the pass mark of the exam format.

```req
id: SWR-APP-014
title: Pass mark
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-012
verification: test
rationale: The result must follow the authority's rule.
```

### SWR-APP-015 No feedback during the exam

During an exam simulation, the app shall not show whether any answer is correct, on any screen and through no sound or haptic signal, until the exam has been submitted or the time has run out.

```req
id: SWR-APP-015
title: No feedback during the exam
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-014
verification: test
rationale: The official test gives no feedback during the test.
```

### SWR-APP-016 Remaining time

The app shall show the remaining time on every screen of an exam simulation, in minutes and seconds.

```req
id: SWR-APP-016
title: Remaining time
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-015
verification: test
rationale: Learners must practise managing their time.
```

### SWR-APP-017 Submission at the time limit

The app shall submit an exam simulation with the answers given so far when its time limit is reached, measured from the start of the exam, also when the app was in the background or closed in the meantime.

```req
id: SWR-APP-017
title: Submission at the time limit
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-015
verification: test
rationale: The time limit must hold even if the learner leaves the app.
```

### SWR-APP-018 Exam saved during the exam

The app shall store every answer of an ongoing exam simulation on the device when it is given, so that an exam in progress survives a restart of the app.

```req
id: SWR-APP-018
title: Exam saved during the exam
type: quality
status: implemented
priority: must
phase: pilot
parents: SYS-015, SYS-016
verification: test
rationale: A crash or a phone call must not lose an exam.
```

### SWR-APP-019 Exam navigation

The app shall let the learner go to any question of an exam simulation from an overview that shows which questions are answered, and change any answer until submission.

```req
id: SWR-APP-019
title: Exam navigation
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-016
verification: test
rationale: The official test allows it.
```

### SWR-APP-020 Exam result summary

After an exam simulation, the app shall show pass or fail, the number of correct scored answers together with the pass mark, and the share of correct answers per test area.

```req
id: SWR-APP-020
title: Exam result summary
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-017
verification: test
rationale: The result tells the learner where to practise next.
```

### SWR-APP-021 Exam review

After an exam simulation, the app shall let the learner go through every question with the learner's answer, the correct answer and the explanation.

```req
id: SWR-APP-021
title: Exam review
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-017
verification: test
rationale: Learners learn most from the questions they got wrong.
```

### SWR-APP-022 Extended time

Before an exam simulation in a package whose exam format lists extended time limits, the app shall let the learner choose the normal time limit or one of the extended limits, shall run the exam with the chosen limit, and shall keep the choice on the device for the next exam simulation of the same learner.

```req
id: SWR-APP-022
title: Extended time
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-018
sources: D-184
verification: test
rationale: Trafikverket offers adapted tests with extended time, for example for dyslexia. A learner who has it at the official test chooses it once (D-184).
```

### SWR-APP-023 One question per knowledge point

While the questions of a test area that the core selects first (SWR-APP-297) have other knowledge points, the core shall not select two questions with the same knowledge point for one exam simulation.

```req
id: SWR-APP-023
title: One question per knowledge point
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-019
sources: D-202
verification: test
rationale: Two questions about the same fact waste test coverage. The content checks give each test area enough knowledge points for an exam (SWR-CMS-009), so it takes two about one only when the learner has few new questions left.
```

In SWR-APP-241 to SWR-APP-252, the learner's exams are the submitted exam simulations on the device of the kind that the learner may start: whole exams with access to the package, and free exams without it (SWR-APP-096). A missed question is one that the learner answered wrong or left without an answer.

### SWR-APP-241 Latest exam on Prov

Prov (S33) shall show on top whether the learner passed the latest of the learner's exams, its number of correct scored answers on a bar against the pass mark, and its minutes out of its time limit, and before the first exam that the first exam is where to begin.

```req
id: SWR-APP-241
title: Latest exam on Prov
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017
sources: D-184
verification: test
rationale: The learner sees at once where the latest exam left them, as the card on top of every part shows where the learner stands (D-175, D-183, D-184).
```

### SWR-APP-242 Dina prov

Prov (S33) shall list the learner's exams, the newest first, each with its day, its minutes and its number of correct scored answers on a bar against the pass mark, shall open the result of the exam that the learner taps, and from the fifth exam on shall fold all but the three newest into one row, which opens and closes on a tap.

```req
id: SWR-APP-242
title: Dina prov
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017
sources: D-184
verification: test
rationale: The bars under each other show the way towards the pass mark, and an earlier exam can be gone through again (D-184). A learner who takes many exams must not scroll past all of them, so the PO asked on 2026-12-23 that the list folds. The exams stay on the phone where they were taken in the pilot, as the approved flow says.
```

### SWR-APP-243 How an exam goes

Before the learner's first exam, Prov (S33) shall say how an exam goes: the questions, with the mark on a question to see again, the submission with its result, and the practice of the missed questions.

```req
id: SWR-APP-243
title: How an exam goes
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-012, SYS-017
sources: D-184
verification: test
rationale: A learner who has not taken an exam knows what waits before they start one, and the list of exams has no empty place (D-184).
```

### SWR-APP-244 The real test on Prov

Prov (S33) shall show the planned test date with the days left until it, shall let the learner choose, change and remove the date until that day, and from that day on shall open the report of the official result (SWR-APP-056).

```req
id: SWR-APP-244
title: The real test on Prov
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045, SYS-051
sources: D-184
verification: test
rationale: The day of the real test belongs where the learner prepares for it, and the learner can move it there when the booking changes (D-184).
```

### SWR-APP-245 Practice of an exam's missed questions

From Prov (S33) for the latest exam, and from the result (S14) of each exam, the app shall let the learner start a practice session with the missed questions of that exam that the learner has not answered since and may practise.

```req
id: SWR-APP-245
title: Practice of an exam's missed questions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-006, SYS-017
sources: D-184
verification: test
rationale: The mistakes of an exam are the shortest way to a better one, so their practice is one tap from the result (D-167, D-184).
```

### SWR-APP-246 One start for every exam

Wherever the learner starts a new exam simulation, from Prov, Övning, Din plan or Home, the app shall first show the same sheet (S11) with the number of questions and how many of them are scored, the pass mark, the time limit, that right and wrong show only after the submission, and that the time runs on when the learner leaves the app.

```req
id: SWR-APP-246
title: One start for every exam
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-012, SYS-014, SYS-015
sources: D-184
verification: test
rationale: The learner meets the same start everywhere, and a tap by mistake never starts an exam (D-170, D-184).
```

### SWR-APP-247 Mark a question

In an exam simulation, the app shall let the learner mark a question and take the mark away until the submission, shall keep the marks through a restart of the app, and shall show the marked questions in the overview.

```req
id: SWR-APP-247
title: Mark a question
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-016
sources: D-184
verification: test
rationale: The official test lets the learner mark a question and answer it at the end, as Trafikverket says in the texts of its podcast Klar för körkort, so the learner practises that too (D-184).
```

### SWR-APP-248 Next step of the overview

While an exam simulation has questions without an answer, the main button of its overview shall open the first of them, and once every question has an answer, the button shall submit the exam after the confirmation of the submission.

```req
id: SWR-APP-248
title: Next step of the overview
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-016
sources: D-184
verification: test
rationale: A question without an answer counts as wrong, so the way to it stands first, while the learner can still submit at any time (D-184).
```

### SWR-APP-249 End of an exam without a result

The app shall let the learner end an exam simulation in progress without a result, after a sheet that says so: the app shall then record the answers given as practice answers, and shall not count the exam among the learner's exams.

```req
id: SWR-APP-249
title: End of an exam without a result
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-016, SYS-006
sources: D-184
verification: test
rationale: A learner who is interrupted must not get a result that says nothing about them, and must not lose the answers either (D-184).
```

### SWR-APP-250 Time that runs out

The app shall change the colours of the remaining time of an exam simulation step by step as the time runs out, from black when 30 % of the exam's time is left to red, which gets clearer until the end, with no orange or brown on the way, beside lines that shorten with the time left, without animation, sound or haptic.

```req
id: SWR-APP-250
title: Time that runs out
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-015, SYS-062
sources: D-184, D-187, D-194
verification: test
rationale: The learner sees more and more clearly that the exam is ending, without being stressed, and the time and the lines tell it without the colour (D-187). The PO asked for a clock that only gets redder (D-194).
```

### SWR-APP-251 The result in one word

The app shall say how an exam went with the word Godkänd or Underkänd, in the colour of its meaning, in its result (S14), on top of Prov (S33) and on Prov's door on Home, and with a symbol beside the word in S14 and S33.

```req
id: SWR-APP-251
title: The result in one word
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017, SYS-062
sources: D-184
verification: test
rationale: The PO asked for the one word in place of the distance to the pass mark (D-184), and the same word everywhere leaves no doubt.
```

### SWR-APP-252 Gain since the exam before

The result of an exam shall say how many more correct scored answers it has than the learner's exam before it, when it has more.

```req
id: SWR-APP-252
title: Gain since the exam before
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-017
sources: D-184
verification: test
rationale: The learner sees that the practice between two exams helped (D-184). A lower score is not commented on, because the bar already shows it.
```

### SWR-APP-253 Moments behind the mistakes

The result of an exam simulation shall show the moments of its missed questions, those with the most missed questions first, each with their number, the state of the moment (SWR-APP-163) and the way to its lesson.

```req
id: SWR-APP-253
title: Moments behind the mistakes
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017, SYS-209
sources: D-184
verification: test
rationale: The result says which rules to read again and not only which questions went wrong (D-184), which the official test does not tell.
```

### SWR-APP-254 Review of the missed questions or of all

The review of an exam simulation shall let the learner go through only its missed questions or every question, and shall show every question in an overview as right, wrong or without an answer, from which the learner opens any of them.

```req
id: SWR-APP-254
title: Review of the missed questions or of all
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017
sources: D-184
verification: test
rationale: After an exam the learner first wants the mistakes, and the corrected answer sheet shows the whole exam at once (D-184).
```

### SWR-APP-255 Stretch up to the pass mark

On each bar that shows a share of right answers under the pass mark against the pass mark, the app shall show the stretch between the share and the pass mark in a pale tone of the bar's colour.

```req
id: SWR-APP-255
title: Stretch up to the pass mark
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-017, SYS-028
sources: D-184, D-185
verification: test
rationale: The learner sees how far it is to the pass mark, and not only where they stand (D-185).
```

## 4. Adaptive practice and readiness

### SWR-APP-024 Mastery estimate

The core shall keep a mastery estimate between 0 and 1 for each question that the learner has answered, computed only from the learner's answer events for that question, so that a correct answer never lowers it and a wrong answer never raises it.

```req
id: SWR-APP-024
title: Mastery estimate
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-020
verification: test
rationale: Adaptive selection and readiness both build on knowing what the learner has mastered.
```

### SWR-APP-025 Adaptive selection

In adaptive practice, while the scope of the session has questions that the learner has never answered, the core shall begin a session with one of these new questions and select at least two of them between two questions that the learner has answered before. A question answered before shall be one whose latest answer was wrong, or else one due for repetition. Once no new question is left, the core shall select these first, then the questions with a mastery estimate below a configured threshold, with a default of 0.8, and the others only when none of these are available, each time among those that the learner had longest ago.

```req
id: SWR-APP-025
title: Adaptive selection
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-021, SYS-228
sources: D-009, D-202
verification: test
rationale: Practice time goes to what the learner does not yet know, and that is above all the questions that the learner has not met (D-202). A mistake still comes back before a question that is only due, and one question in three leaves room for both.
```

### SWR-APP-026 Repetition after a correct answer

After a correct answer, the core shall schedule the question for repetition after 7 days when it was the learner's first answer to the question, and otherwise after a longer interval than the question's previous one, which is 1 day after the first correct answer to a question that was answered wrongly.

```req
id: SWR-APP-026
title: Repetition after a correct answer
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-022
sources: D-202
verification: test
rationale: Spaced repetition counters forgetting. A question that the learner had right at the first try would only feel like the same question the next day, so it rests a week, and then 18 and 45 days (D-202).
```

### SWR-APP-027 Repetition after a wrong answer

After a wrong answer in adaptive practice, the core shall make the question due again after 20 further questions, also when the learner begins a new session, or once the learner has given no answer for an hour.

```req
id: SWR-APP-027
title: Repetition after a wrong answer
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-022, SYS-023
sources: D-202
verification: test
rationale: Mistakes come back soon, without breaking the rule against immediate repeats. Until D-202 a new session began with the mistakes of the one before, so a learner who went out and in again got the same questions at once.
```

### SWR-APP-028 No immediate repeats

In adaptive practice, the core shall not select a question among the learner's previous N questions, where N is 20, or one fewer than the number of questions in the session's scope when the scope has 20 questions or fewer. The previous questions shall count over the sessions of a sitting, which lasts until the learner has given no answer for an hour.

```req
id: SWR-APP-028
title: No immediate repeats
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-023
sources: D-009, D-202
verification: test
rationale: Repetitive questions are the PO's main complaint about existing apps (D-009). A learner who goes out of a session and in again at once is still in the same sitting, so the rule holds from one session to the next (D-202).
```

### SWR-APP-029 Mark a guess

The app shall let the learner mark an answer as a guess on the question screen, and shall store the mark with the answer event.

```req
id: SWR-APP-029
title: Mark a guess
type: functional
status: approved
priority: should
phase: launch
parents: SYS-024
verification: test
rationale: Lucky guesses otherwise look like knowledge.
```

### SWR-APP-030 Weight of a guess

The core shall raise the mastery estimate less for a correct answer marked as a guess than for the same correct answer without the mark.

```req
id: SWR-APP-030
title: Weight of a guess
type: functional
status: approved
priority: should
phase: launch
parents: SYS-024
verification: test
rationale: A correct guess is weaker evidence of knowledge.
```

### SWR-APP-031 Readiness estimate

The core shall estimate the probability that the learner passes an exam simulation assembled at that time (SWR-APP-297) by the package's exam format, from the learner's first answers to new questions, the mastery estimates of the questions and of their knowledge points, and the results of the learner's exam simulations in the last 30 days.

```req
id: SWR-APP-031
title: Readiness estimate
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-025
sources: D-201, D-202
verification: test
rationale: Learners want to know when to book the test. The real test asks questions that the learner has never met, and so does a new exam simulation, so the estimate rests on how the learner answers new questions and not on the practised ones that the learner knows by heart. What the learner knows about a rule counts for its other questions too, so a mistake put right or a rule forgotten moves the estimate (D-201).
```

### SWR-APP-032 Readiness per test area

The core shall estimate, for each test area, the expected share of correct answers in an exam simulation, and the app shall show it on the page of the readiness estimate, Framsteg (S16), from the learner's 20th answer on.

```req
id: SWR-APP-032
title: Readiness per test area
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-025
sources: D-199
verification: test
rationale: The learner sees which areas hold the result back. The shares are those of the likely score, so they come with it, as on Övning (SWR-APP-214).
```

### SWR-APP-033 Minimum data for readiness

The app shall show the readiness estimate only when the learner has given at least 150 answers to questions of the package, including at least 10 in each test area, and shall otherwise show how many more answers are needed, or in the free version that Hela vägen shows the estimate.

```req
id: SWR-APP-033
title: Minimum data for readiness
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-026
sources: D-193, D-201
verification: test
rationale: An estimate based on too few answers would mislead the learner. Every answer counts, as SWR-APP-175 says. The free questions are far fewer than 150, so the free version never promises the estimate for more answers (D-193).
```

### SWR-APP-034 Progress per test area

For each test area, the app shall show the change in the expected share of right answers (SWR-APP-032) compared with 30 days earlier, or with the day of the learner's 20th answer while that day is less than 30 days ago, and how many of the area's questions the learner has answered.

```req
id: SWR-APP-034
title: Progress per test area
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-028
sources: D-199, D-200, D-201
verification: test
rationale: Learners see where they improve and where they need more practice. Each test area has one figure in the app, the one of Övning, so that no two pages say two numbers for the same thing (D-199). A learner who began last week sees what that week gave.
```

### SWR-APP-286 Chance to pass in words

The app shall show the readiness estimate on Framsteg (S16) as how many times of ten the learner would pass an exam simulation today, in words and on ten parts with a mark where the learner is provklar: less than one time under 5 %, the nearest whole number from one to eight under 90 %, nine times from 90 %, and more than nine times over 95 %.

```req
id: SWR-APP-286
title: Chance to pass in words
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-025
sources: D-199, D-200
verification: test
rationale: One time of ten is easier to picture than 9 %. Nobody can promise ten times of ten, so the tenth part never fills. Under 90 % the words stop at eight, so that nine times always means provklar (SWR-APP-171).
```

### SWR-APP-287 Where the learner stands

From the learner's 20th answer on, Framsteg (S16) shall show on top the likely score with its range and the pass mark, and how many right answers the score is from the pass mark or over it, or, while the learner is provklar, since which day.

```req
id: SWR-APP-287
title: Where the learner stands
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-214, SYS-025
sources: D-199, D-200
verification: test
rationale: The first question that the learner has is how far it is to the pass mark, and an answer in right answers says how much is left to do. The score is the one of Home (SWR-APP-175), and the day is the one of Din plan.
```

### SWR-APP-288 Likely score over time

Framsteg (S16) shall show the likely score as a curve against the pass mark from the day of the learner's 20th answer (SWR-APP-175) to today, with the learner's exam simulations of the whole format as dots, and shall say how much the score has changed in the last 30 days, or since that first day while it is less than 30 days ago. The core shall estimate each point again from the answers given by the end of its day, for at most ten days spread evenly over that time.

```req
id: SWR-APP-288
title: Likely score over time
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-227
sources: D-199, D-200, D-167, D-201
verification: test
rationale: The learner sees that practice moves the score, and that an exam lies near it. The points come from the answers on the device, so the app stores nothing new, and ten are enough for the shape. The curve ends today, because the app never forecasts (D-167).
```

### SWR-APP-289 Test area in its sheet

When the learner chooses a test area on Framsteg (S16), the app shall open a sheet (S48) with the area's expected share of right answers against the pass mark, the progress of SWR-APP-034, and practice in the area as its main button.

```req
id: SWR-APP-289
title: Test area in its sheet
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-028
sources: D-199, D-200
verification: test
rationale: The page says how it goes in each area, and the sheet why and what to do about it, without leaving the page.
```

### SWR-APP-290 Moments behind the mistakes of an area

The sheet of a test area (S48) shall show the moments with the most of the area's questions whose latest answer was wrong, at most three, each with the number of those questions, the state of the moment (SWR-APP-163) and the way to its lesson, or say that no mistakes are left.

```req
id: SWR-APP-290
title: Moments behind the mistakes of an area
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-028, SYS-209
sources: D-199, D-200
verification: test
rationale: The learner reads the rule behind the mistakes and does not only answer the same questions again, as the result of an exam also leads to (SWR-APP-253). Three are enough to begin with.
```

### SWR-APP-291 Button of Framsteg

The main button of Framsteg (S16) shall start what the main button of Övning starts (SWR-APP-213).

```req
id: SWR-APP-291
title: Button of Framsteg
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-001, SYS-021, SYS-028
sources: D-199
verification: test
rationale: One rule says what helps most now, so that no two pages give two pieces of advice: the weakest test area, or a whole exam once every area is at or over the pass mark.
```

### SWR-APP-292 Framsteg before the first picture

Until the learner's 20th answer (SWR-APP-175), Framsteg (S16) shall show how many answers are left and about how many minutes they take, counted at half a minute an answer, what shows after 20 answers, day by day and after 150 answers, and how many answers the learner has given in each test area.

```req
id: SWR-APP-292
title: Framsteg before the first picture
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-214, SYS-028
sources: D-199, D-200, D-201
verification: test
rationale: A page without figures says when they come and how little is left, so that the learner has a reason to go on.
```

### SWR-APP-293 Framsteg in the free version

In the free version, until the learner has answered 20 different questions of the package, Framsteg (S16) shall say that Hela vägen shows the likely score, with a lock that opens the popup of SWR-APP-262, and shall show how many of the free questions of each test area have a right latest answer.

```req
id: SWR-APP-293
title: Framsteg in the free version
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-095, SYS-214
sources: D-193, D-199, D-200, D-201
verification: test
rationale: The free questions are too few for a likely score, so the page never counts down to one (D-193), but it still shows what the learner has done. A learner whose access has ended keeps the page as it was, because the progress is the learner's own (D-134).
```

### SWR-APP-294 Report of the real test from Framsteg

Framsteg (S16) shall open the report of the official result (SWR-APP-056) from the planned test date on, and also while the learner has no planned test date.

```req
id: SWR-APP-294
title: Report of the real test from Framsteg
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-051
sources: D-199
verification: test
rationale: The learner tells how it went where they look at how it goes. Before the test day there is nothing to tell. A learner who never gave a date may have taken the test, so the way is always there.
```

### SWR-APP-295 How the app counts

Framsteg (S16) shall let the learner read what the likely score and the chance to pass rest on, that they are an estimate and no promise, and why the learner is provklar at nine times of ten.

```req
id: SWR-APP-295
title: How the app counts
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-025
sources: D-199, D-200
verification: test
rationale: A learner trusts a number that explains itself. A likely score at the pass mark passes only a little more than every second time, which is why provklar comes later.
```

### SWR-APP-296 Rules and test areas apart

In adaptive practice, while other questions of the scope may come, the core shall not select a question with the knowledge point of one of the previous 10 questions or with the test area of the question just before, and shall select the test areas in proportion to their questions in the exam format. The questions of an exam simulation shall come in such an order too.

```req
id: SWR-APP-296
title: Rules and test areas apart
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-228, SYS-012
sources: D-202
verification: test
rationale: Two questions about the same rule feel like the same question, also when their words differ, and so do several in a row from one test area. The learner practises the areas as the exam asks about them. A mistake waits for another question when its rule or its area has just come up.
```

### SWR-APP-297 New questions in an exam simulation

The core shall assemble an exam simulation (SWR-APP-012) from the questions of each test area that the learner has never met. When these are too few, it shall add those met longest ago, and leave out the latest ones, as many as the exam has of the area, while there are others. A question that the learner left without an answer in a submitted exam simulation shall count as met.

```req
id: SWR-APP-297
title: New questions in an exam simulation
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-012, SYS-228
sources: D-202
verification: test
rationale: The real test asks questions that the learner has never met. Before D-202 an exam simulation was a random choice, so two in a row shared about 16 of 70 questions, and practised questions made the result better than the real one would be. With the latest ones left out, two in a row share none as long as the test area has twice as many questions as the exam, also when the new ones have run out.
```

### SWR-APP-298 Answer options in a new order

Each time that a question comes up in practice, in an exam simulation or in the check of a moment, the app shall show its answer options in a new order, with the correct option at another place than the last time. The order shall stay the same until the learner has left the question, and in the review of the exam simulation.

```req
id: SWR-APP-298
title: Answer options in a new order
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-228, SYS-002
sources: D-202
verification: test
rationale: The learner has to know the right answer, and not that it was the second one. The order is worked out from the question and from how many times the learner has answered it, so the app stores nothing new and the read-aloud reads what the screen shows.
```

### SWR-APP-299 Steps and rounds without what just came

When the core chooses the questions of a step of Din plan or the signs of a round of road sign practice, it shall take those that are among the learner's latest 20 of the sitting (SWR-APP-028) after all others. A road sign that the learner missed shall keep its place in the choice (SWR-APP-272), and a round shall ask about it after its other signs.

```req
id: SWR-APP-299
title: Steps and rounds without what just came
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-228, SYS-042
sources: D-202
verification: test
rationale: Two steps or two rounds after each other would otherwise be about the same questions and signs. The app promises that the signs that the learner missed come back the next time, so they do, with other signs in between.
```

### SWR-APP-300 Pages that show the study now

When Home, Framsteg, Övning, Din plan, Prov, Teorikunskap or Vägmärken comes into view, when a synchronisation brings data from another device while it shows, and when the learner comes back to the app on a new day, the app shall show on the page what it would show if the app started at that time.

```req
id: SWR-APP-300
title: Pages that show the study now
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-229
sources: D-201
verification: test
rationale: The app reacts to everything that the learner does, on whichever page or device, and to a new day, such as a new session in Din plan, also when the app has been open in the background since yesterday.
```

## 5. AI coach

### SWR-APP-035 Ask the coach

On the explanation of a practice question and in the review of an exam simulation, the app shall let the learner send the coach a free-text question of up to 500 characters about that question.

```req
id: SWR-APP-035
title: Ask the coach
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-029
sources: ADR-005
verification: test
rationale: Learners can ask exactly what they do not understand.
```

### SWR-APP-036 Content language in coach requests

The app shall send the content language shown for the question with every coach question.

```req
id: SWR-APP-036
title: Content language in coach requests
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-032
sources: ADR-005
verification: test
rationale: The coach answers in the language the learner studies in.
```

### SWR-APP-037 Streaming answer

The app shall show the coach's answer text as it arrives, starting with the first part received.

```req
id: SWR-APP-037
title: Streaming answer
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-036
sources: ADR-005
verification: test
rationale: Showing text as it streams makes the coach feel immediate.
```

### SWR-APP-038 Cited provisions under the answer

The app shall show the provisions that a coach answer cites under the answer, and open the wording of each provision when the learner taps it.

```req
id: SWR-APP-038
title: Cited provisions under the answer
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-030
sources: ADR-005
verification: test
rationale: The learner can check the answer against its source.
```

### SWR-APP-039 AI notice before the first question

Before the learner's first coach question, the app shall show a notice that the coach's answers are generated by AI, which the learner must acknowledge.

```req
id: SWR-APP-039
title: AI notice before the first question
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-035
verification: test
rationale: The EU AI Act requires that people are told when they interact with an AI system.
```

### SWR-APP-040 AI label on every answer

The app shall show a label stating that the answer is generated by AI next to every coach answer.

```req
id: SWR-APP-040
title: AI label on every answer
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-035
verification: test
rationale: The disclosure must stay visible with each answer.
```

### SWR-APP-041 Coach questions left

The app shall show the number of coach questions the learner has left today, and shall tell the learner when the daily limit is reached.

```req
id: SWR-APP-041
title: Coach questions left
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-037
verification: test
rationale: The learner understands why the coach stops answering.
```

### SWR-APP-042 Coach unavailable

When a coach question fails because of the network, the gateway, the cost cap or the AI service, the app shall tell the learner that the coach is temporarily unavailable, and all other functions shall keep working.

```req
id: SWR-APP-042
title: Coach unavailable
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-040
verification: test
rationale: An AI outage shall not stop core study (STK-047).
```

### SWR-APP-222 Coach's question and scope

The coach (S17) shall show the question that it is about with its right answer, and say under its title that it answers only about the question and the theory for the licence.

```req
id: SWR-APP-222
title: Coach's question and scope
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-175, ADR-005
verification: test
rationale: The learner sees what the coach answers about, so that it is not taken for a general chat (SWR-AI-005, D-175).
```

### SWR-APP-228 Test coach in a development build

A development build of the app without the API's address shall answer the coach questions of a signed-in learner with a test coach on the device, which waits 1.5 seconds and then writes, word by word, a fixed answer under the label Förhandsvisning that says that the AI coach is not set up yet.

```req
id: SWR-APP-228
title: Test coach in a development build
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-177, D-137, D-116, D-191
verification: test
rationale: The PO can try the coach's conversation on a phone before the pilot's server runs, without any call to the AI model (D-042), and the label does not claim that AI wrote the fixed answer. The coach needs an account in every build (D-178, D-191).
```

### SWR-APP-229 Test coach's questions of the day

The test coach shall allow 3 questions per calendar day of the device in the free version and 20 with access to the package, and the coach shall show how many of them are left from its opening.

```req
id: SWR-APP-229
title: Test coach's questions of the day
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-037
sources: D-177, D-178, D-191
verification: test
rationale: The PO sees the count of questions left go down and the limit close the field, as they will with the pilot's server (SWR-APP-041).
```

### SWR-APP-230 Coach typing indicator

Until the first part of the coach's answer arrives, the app shall show in the coach's bubble three dots that rise in turn, which stand still when the phone asks for reduced motion.

```req
id: SWR-APP-230
title: Coach typing indicator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-036
sources: D-177
verification: test
rationale: The learner sees at once that the coach is answering, during the seconds before its first words arrive (SYS-036).
```

### SWR-APP-231 Popup when the coach questions are used up

When the answer to the test coach's last question of the day has arrived, the app shall say in a popup that the coach questions for today are used up and that the learner gets new ones tomorrow, and in the free version that Hela vägen has more.

```req
id: SWR-APP-231
title: Popup when the coach questions are used up
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-037
sources: D-177, D-193
verification: test
rationale: The learner learns why the coach stops answering at the moment that it happens, as the PO asked to see on 2026-12-22, in the same popup as everything else that is used up (SWR-APP-264).
```

### SWR-APP-232 Coach haptics

The app shall give the haptic of its buttons (SWR-APP-261) when the learner sends a coach question and a success haptic when the coach's answer has arrived in full, unless the learner has turned haptics off in the setting of SWR-APP-227.

```req
id: SWR-APP-232
title: Coach haptics
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-179, D-190
verification: test
rationale: The learner feels that the question has gone and that the answer is complete, as Svara is felt in practice (SWR-APP-226).
```

### SWR-APP-233 Coach history

The app shall keep each finished coach exchange on the device, and show the earlier exchanges of a question under the day on which they were asked when the coach opens for that question again.

```req
id: SWR-APP-233
title: Coach history
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-179
verification: test
rationale: The learner can read an answer again without spending another question of the day, as the PO asked on 2026-12-22.
```

### SWR-APP-234 Notification of a coach answer

When the coach's answer arrives in full while the app is in the background, the app shall show a notification that the coach has answered, without the question or the answer, if the learner allows notifications.

```req
id: SWR-APP-234
title: Notification of a coach answer
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-179
verification: test
rationale: The learner can leave the app while the coach answers, and no text of the conversation shows on a locked screen.
```

### SWR-APP-235 Coach conversations

The app shall show the coach exchanges of the studied package on a page of their own as one conversation for each practice question, the most recent conversation first under the day of its latest exchange, and open the coach with the whole history for a conversation that the learner chooses.

```req
id: SWR-APP-235
title: Coach conversations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-180, D-179
verification: test
rationale: The learner finds an earlier answer without answering its question again, as the PO asked on 2026-12-22.
```

### SWR-APP-236 Search in the coach conversations

The page of the coach conversations shall show only the conversations whose practice question, learner's questions or coach's answers contain the search text, regardless of capital letters.

```req
id: SWR-APP-236
title: Search in the coach conversations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-180
verification: test
rationale: The history grows quickly, as the PO said on 2026-12-22.
```

### SWR-APP-237 Choices of the coach conversations

The page of the coach conversations shall offer the choices all, road signs and one for each test area of the package in the package's order, and show each choice other than all only when it has conversations.

```req
id: SWR-APP-237
title: Choices of the coach conversations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-180
verification: test
rationale: The learner narrows a long history by topic, and the page fills its choices from the questions without asking the learner for anything.
```

### SWR-APP-238 Coach conversations about road signs

The app shall count a coach conversation as one about road signs when the picture of its practice question or of one of its options is a road sign of the package, or when the question cites a provision, by its name, number and section, that a road sign of the package cites.

```req
id: SWR-APP-238
title: Coach conversations about road signs
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-180
verification: test
rationale: The questions need no field of their own, so the rule holds for every bank as it is imported.
```

### SWR-APP-239 Ways to the coach conversations

The app shall lead to the page of the coach conversations from Övning, from Prov (S33) when the package has coach conversations, and from the road sign library, with the choice road signs made, when the package has coach conversations about road signs.

```req
id: SWR-APP-239
title: Ways to the coach conversations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-029
sources: D-180, D-184
verification: test
rationale: The way stands only where the questions come from, as the PO asked on 2026-12-22.
```

## 6. Study content

### SWR-APP-043 Road sign library

The app shall show all road signs of the package, grouped by sign category, each with its image, name and meaning in the content language shown.

```req
id: SWR-APP-043
title: Road sign library
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-041
verification: test
rationale: Road signs are a core part of the test.
```

### SWR-APP-044 Sign to name practice

The app shall offer road sign practice in which the learner sees a sign and chooses its name among four names.

```req
id: SWR-APP-044
title: Sign to name practice
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: Learners must recognise signs.
```

### SWR-APP-045 Name to sign practice

The app shall offer road sign practice in which the learner sees a sign's name and chooses the sign among four signs.

```req
id: SWR-APP-045
title: Name to sign practice
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: Learners must also recall what a named sign looks like.
```

### SWR-APP-046 Correct sign after a mistake

After a wrong choice in road sign practice, the app shall show the correct sign together with its name and meaning.

```req
id: SWR-APP-046
title: Correct sign after a mistake
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: The learner learns from the mistake at once.
```

### SWR-APP-270 State of a road sign

The core shall count a road sign as new before the learner's first answer about it, as missed when the latest answer was wrong, as known when the latest answers are right both from sign to name and from name to sign, and otherwise as started. Only the first answer about a sign in a round of practice shall count.

```req
id: SWR-APP-270
title: State of a road sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189
verification: test
rationale: The learner sees what they know, sign by sign. To recognise a picture and to remember what a named sign looks like are two skills, so a sign is known when both are right. A right answer just after a mistake shows that the learner read the feedback, not that they know the sign.
```

### SWR-APP-271 Repetition of a known road sign

The core shall make a known road sign due for repetition after 1 day, and make the interval longer after each correct answer to a sign that is due: 3, 8, 20 and 50 days. A correct answer to a sign that is not due yet shall keep the interval.

```req
id: SWR-APP-271
title: Repetition of a known road sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042, SYS-022
sources: D-189
verification: test
rationale: Spaced repetition counters forgetting, with the intervals of the questions (SWR-APP-026). Several rounds on one evening do not show that the learner remembers the sign for weeks, so only an answer on time makes the interval longer.
```

### SWR-APP-272 Signs of a round

A round of road sign practice shall ask about ten signs, or about every sign that it may ask about when they are fewer. The core shall choose first the missed signs, then at most three known signs that are due, and then started and new signs in equal parts, in the order of the package's sign categories and of the signs' codes. When one kind has too few signs, the others shall fill the round. The signs that the learner has just had right shall wait (SWR-APP-299).

```req
id: SWR-APP-272
title: Signs of a round
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189, D-202
verification: test
rationale: The app chooses, so that the learner only has to start. A mistake comes back first, a few known signs keep the memory fresh, and every round brings something new while there is something new to learn.
```

### SWR-APP-273 Direction of a question about a road sign

The core shall ask about a road sign from sign to name until the learner's latest answer that way is right, then from name to sign until the latest answer that way is right, and about a known sign in the direction that it was asked about longest ago.

```req
id: SWR-APP-273
title: Direction of a question about a road sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189
verification: test
rationale: To recognise a sign is easier than to remember how it looks, so the easier way comes first. The learner need not choose between two kinds of practice.
```

### SWR-APP-274 Wrong choices of a question about a road sign

The core shall take the wrong choices of a question about a road sign first from the signs that this learner has mixed it up with, the latest first, then from the signs that are easily confused with it (SWR-CMS-062), then from its sign category, and last from the other categories. Two signs with the same name shall never be choices of the same question.

```req
id: SWR-APP-274
title: Wrong choices of a question about a road sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189
verification: test
rationale: Signs that look alike teach the most when they stand side by side. In car B, B3 and M15 are both called Övergångsställe, so with both among the choices two answers would be right.
```

### SWR-APP-275 Missed sign in the same round

After a wrong answer about a road sign, the core shall ask about the sign again in the same round after three other signs, or last when fewer are left, until the learner answers it right.

```req
id: SWR-APP-275
title: Missed sign in the same round
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042, SYS-022
sources: D-189
verification: test
rationale: The learner ends the round with every sign right, and has something else to think of in between.
```

### SWR-APP-276 Answers about road signs on the device

The app shall store each answer about a road sign on the device before it shows the feedback, as an event that never changes: the sign and its version, the content release, the direction, the sign that the learner chose, the round and the time.

```req
id: SWR-APP-276
title: Answers about road signs on the device
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189
verification: test
rationale: What the learner knows and mixes up follows from the answers, and an answer must not be lost when the app closes. The answers stay apart from those of the questions, so that they never count in the likely score. In the pilot they stay on the phone.
```

### SWR-APP-277 Card of the road signs

The page of the road signs shall show on a card which signs the next round begins with, and how many the learner knows of the signs that the learner may study. The card shall name the first sign category before the first answer, how many signs the learner has to practise again while there are any, the category of most of the coming signs otherwise, and that the learner knows every sign once that is so.

```req
id: SWR-APP-277
title: Card of the road signs
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041, SYS-042
sources: D-189, D-196
verification: test
rationale: The learner sees what the button starts and that the signs move from new to known. The pictures say more than a line about the next step, as the PO approved.
```

### SWR-APP-278 Sign categories with their progress

The page of the road signs shall show the sign categories of the package in the package's order, each with its typical sign (SWR-CMS-066), its name and how many of its signs the learner knows.

```req
id: SWR-APP-278
title: Sign categories with their progress
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041
sources: D-189, D-196
verification: test
rationale: The road signs are many, and a group is a part that the learner can finish. Its typical sign shows its shape and colour, by which the learner knows the group on the road.
```

### SWR-APP-279 Search of the road signs

The app shall find a road sign on the device by the beginning of its code, or by any part of its name or its meaning, in the content language shown and in Swedish. It shall show each hit with its picture, name, code, category and state, the hits on the code first, then those on the name and last those on the meaning, and among these a word that begins with the text before one that only holds it.

```req
id: SWR-APP-279
title: Search of the road signs
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041
sources: D-189
verification: test
rationale: A learner who has met a sign on the road, or read its code, finds what it means at once. A word that begins with the text comes first, so that cykel finds a cycle track before a motorcycle.
```

### SWR-APP-280 Page of a sign category

The app shall show a sign category on a page of its own: how to know its signs on the road, how many of its signs are in each state (SWR-APP-270), the way to the lesson of its moment when the package has that lesson, and the picture of each of its signs with the symbol of its state.

```req
id: SWR-APP-280
title: Page of a sign category
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041
sources: D-189, D-196
verification: test
rationale: The learner sees the whole group as on a poster, and where the gaps are, and reads the lesson before the practice.
```

### SWR-APP-281 Sheet of a road sign

The app shall open a road sign in a sheet with its picture, code, state, name, meaning and sources, with read-aloud, and with buttons and a swipe that lead to the next and the previous sign of the list from which the learner opened it.

```req
id: SWR-APP-281
title: Sheet of a road sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041
sources: D-189, D-196
verification: test
rationale: The picture stays large and the text short, and the learner goes through a group sign by sign without closing the sheet.
```

### SWR-APP-282 Two road signs side by side

The app shall show two road signs side by side, each with its picture, name and meaning: a sign and the one that the learner chooses among those that the sheet of the sign names as easily taken for it, which are the signs that the learner has mixed it up with and then those of SWR-CMS-062, and, after a wrong answer in road sign practice, the sign that the learner chose and the right one.

```req
id: SWR-APP-282
title: Two road signs side by side
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-041, SYS-042
sources: D-189, D-196
verification: test
rationale: The difference between two signs is what the learner has to learn, and it shows when they stand beside each other with the same words for both.
```

### SWR-APP-283 End of a round of road signs

When a round of road sign practice ends, or the learner closes one with answers, the app shall show how many of its signs the learner had right at the first try, how many the learner knows now of the signs that the learner may study, and the signs of the round with their new states, the missed ones first.

```req
id: SWR-APP-283
title: End of a round of road signs
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189, D-196
verification: test
rationale: The learner sees what the round gave, and which signs come back. The first try is the honest one, because a missed sign comes back until it is right.
```

### SWR-APP-284 Road signs on Home

Once the learner has answered about a road sign, the door of the road signs on Home shall say how many signs the learner knows, or how many are on the way while the learner knows none, and how many the learner has to practise again.

```req
id: SWR-APP-284
title: Road signs on Home
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042
sources: D-189, D-196
verification: test
rationale: The door says something made for the learner, as the other doors do (D-163), and the signs to practise again are the reason to open it.
```

### SWR-APP-285 Road signs of a moment

At the end of the check of a moment that a sign category names (SWR-CMS-064), the app shall offer a round of road sign practice with the signs of the moment's categories, and wherever the plan says what the moment holds, it shall say how many signs that round asks about in place of the number of questions.

```req
id: SWR-APP-285
title: Road signs of a moment
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-042, SYS-216
sources: D-189
verification: test
rationale: A lesson about signs is learned by meeting the signs. The round takes the place of the questions of the moment (SWR-APP-176), and the plan says what comes.
```

### SWR-APP-047 The book

The app shall show the book: the package's test areas in their order, each with its moments in the order of the book, from the package data on the device.

```req
id: SWR-APP-047
title: The book
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-043, SYS-205
sources: D-011, D-151, D-154
verification: test
rationale: Learners need theory to understand the questions. The book is a part of its own with a door on Home (D-154). Its chapters are the test areas in the order Trafikverket gives them, and its moments follow the order of the law (D-151).
```

### SWR-APP-048 From question to theory

With the explanation of a question, the app shall show a link to the lesson of the moment that the question's knowledge point belongs to, and open the lesson with one tap.

```req
id: SWR-APP-048
title: From question to theory
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-044
sources: D-152
verification: test
rationale: The learner reads the theory exactly where a question shows a gap.
```

### SWR-APP-049 Planned test date

The app shall let the learner set, change and remove a planned date for the official theory test.

```req
id: SWR-APP-049
title: Planned test date
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045, SYS-052, SYS-177
sources: D-140, D-184, D-185
verification: test
rationale: The study plan and the result prompt depend on the date. A new learner gives it among the first questions (SWR-APP-154), and Prov and Din plan change it or take it away (D-184, D-185).
```

### SWR-APP-050 Daily goal

The core shall set the learner's daily goal in minutes as the minutes left in the plan (SWR-APP-189) divided by the days left before the planned test day, at least 1, rounded up to a multiple of 5 and kept between 10 and 120 minutes; at 10 minutes when the learner is provklar (SWR-APP-171); and at 15 minutes without a planned test date. The app shall recompute it at the first start of each day and when the learner changes the test date.

```req
id: SWR-APP-050
title: Daily goal
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-045
sources: D-153, D-155, D-165, D-167
verification: test
rationale: The goal is the work that the learner's data shows is left, spread over the days to the test, and Home shows it as "Idag 0 av 15 min" (D-153). It grows when the data shows more gaps and shrinks as the learner mends them, and it never comes from a forecast (D-167). It holds for the day, so that it does not move while the learner studies. A learner who is provklar keeps the knowledge warm with 10 minutes a day.
```

### SWR-APP-051 Study reminders

When the learner has turned on reminders and allowed notifications, the app shall schedule a local notification at the learner's chosen time on each day with a planned session, and shall cancel it for a day when the learner starts a session that day.

```req
id: SWR-APP-051
title: Study reminders
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-046
sources: ADR-009, D-165
verification: test
rationale: Reminders help learners keep to the plan, and local notifications need no push service (ADR-009). They come into the pilot with the plan follower (D-165).
```

### SWR-APP-052 Video media

The app shall play a video that is the media of a question or part of an explanation, with play, pause and full-screen controls.

```req
id: SWR-APP-052
title: Video media
type: functional
status: approved
priority: could
phase: later
parents: SYS-047
sources: D-011
verification: test
rationale: Video is deferred (D-011), but the app shall support it when the content has it.
```

## 7. Reports from learners

### SWR-APP-053 Error report from a question

The app shall let the learner report a suspected error from the explanation of every question in practice and in the review of an exam simulation, with one category from a fixed list and an optional comment of up to 500 characters.

```req
id: SWR-APP-053
title: Error report from a question
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-048
sources: D-175, D-184
verification: test
rationale: Reports from learners find errors that verification missed. The learner reports once the explanation shows, and not during an exam simulation, whose time belongs to the test (D-184).
```

### SWR-APP-054 Error report sent later when offline

The app shall store an error report on the device when there is no connection and send it with the next sync, together with the question ID, the content version and the content language shown.

```req
id: SWR-APP-054
title: Error report sent later when offline
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-048
sources: ADR-001
verification: test
rationale: The report must point to the exact text the learner saw.
```

### SWR-APP-055 Resolution notice

At the first start after the API reports that an error the learner reported is resolved, the app shall show the learner a notice with the question and the outcome.

```req
id: SWR-APP-055
title: Resolution notice
type: functional
status: approved
priority: could
phase: launch
parents: SYS-050
sources: ADR-009
verification: test
rationale: Learners who see their reports acted on keep reporting. The notice needs no push service (ADR-009).
```

### SWR-APP-056 Official result report

The app shall let the learner report the date, the licence category, the attempt number and the result, pass or fail, of an official theory test, and shall send the report with the learner's readiness estimate on the test date.

```req
id: SWR-APP-056
title: Official result report
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-051
sources: D-015
verification: test
rationale: The data measures BG-003, supports guarantee claims and calibrates the readiness estimate (SYS-027).
```

### SWR-APP-057 Result prompt

When the learner has set a planned test date, the app shall ask for the result of the official test at the first start after that date.

```req
id: SWR-APP-057
title: Result prompt
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-052
sources: D-153, D-155
verification: test
rationale: Asking at the right time increases the number of reported results.
```

## 8. Languages

### SWR-APP-058 Interface language

The app shall show all interface texts in the interface language that the learner chooses among Swedish, English, Arabic and Somali, and shall start in the device language when it is one of them and in Swedish otherwise.

```req
id: SWR-APP-058
title: Interface language
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-053
sources: D-007
verification: test
rationale: Learners study in the language they read best.
```

### SWR-APP-059 Complete interface translations

The app's build shall fail when an interface text lacks a translation in Swedish, English, Arabic or Somali, including every plural form of the language, unless the text stands on the list of those that wait for their translation. It shall also fail when a text on the list has all its translations.

```req
id: SWR-APP-059
title: Complete interface translations
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-053
sources: D-007, D-219
verification: test
rationale: A missing text would show a key or another language to the learner. A text on the list shows in Swedish, and the list only becomes shorter: it holds the texts from the time when the PO wants new texts only in Swedish (D-219), and is empty again before the pilot (WP-180).
```

### SWR-APP-060 Right-to-left interface

When Arabic is the interface language, the app shall lay out every screen from right to left, with mirrored navigation and direction-dependent icons.

```req
id: SWR-APP-060
title: Right-to-left interface
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-055
sources: D-007
verification: test
rationale: Arabic is read from right to left.
```

### SWR-APP-061 Right-to-left content

The app shall show Arabic content text right-aligned in right-to-left direction, also when the interface language reads from left to right.

```req
id: SWR-APP-061
title: Right-to-left content
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-055, SYS-056
sources: D-007
verification: test
rationale: A learner can switch a single question to Arabic without changing the interface language.
```

### SWR-APP-062 Language switch per question

When the learner has chosen a secondary language, the app shall let the learner switch the current question, its answer options and its explanation between the interface language and the secondary language with one action, keeping the answer already given.

```req
id: SWR-APP-062
title: Language switch per question
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-056
sources: D-007, OPP-02, D-117
verification: test
rationale: Learners check a word or a rule in another language without losing their place.
```

### SWR-APP-063 Two languages side by side

The app shall let the learner show the current question and its answer options in the secondary language at the same time, below the interface language.

```req
id: SWR-APP-063
title: Two languages side by side
type: functional
status: approved
priority: should
phase: launch
parents: SYS-057
sources: OPP-02, D-117
verification: test
rationale: Learners who study in a second language compare the two versions.
```

### SWR-APP-145 Secondary language

The app shall let the learner choose in the settings one secondary content language among Swedish, English, Arabic and Somali, other than the interface language, or no secondary language.

```req
id: SWR-APP-145
title: Secondary language
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-056
sources: D-117
verification: test
rationale: A learner reads in one language and checks a hard question in the one other language they know, without a choice of four on every question.
```

### SWR-APP-216 One language button

When the learner has a secondary language, the app shall show on a question one button that names the other language of the question by its short name, such as AR while the question shows in Swedish and SV while it shows in Arabic, and that switches the question to it; on a question that lacks the secondary language, the button stays and says that the question is not yet translated.

```req
id: SWR-APP-216
title: One language button
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-056
sources: D-117, D-175, D-187
verification: test
rationale: One button in the round tools at the top replaces two pills, and its name says where it leads (D-175). The switch keeps the answer, as SWR-APP-062 asks. The button has one place in practice, in an exam and in its review, so a learner who has chosen a language never looks for it (D-187).
```

## 9. Read-aloud

### SWR-APP-064 Read-aloud control

The app shall offer a read-aloud control on the question screen and with the explanation, which reads the question, each answer option and the explanation in the content language shown.

```req
id: SWR-APP-064
title: Read-aloud control
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-059
sources: D-007, ADR-006
verification: test
rationale: Read-aloud helps learners with dyslexia or limited reading skills.
```

### SWR-APP-065 Device voices

The app shall read Swedish, English and Arabic content with a device voice for that language, and shall tell the learner how to install a voice when the device has none, instead of reading with a voice for another language.

```req
id: SWR-APP-065
title: Device voices
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: A text read with a voice for another language is not understandable.
```

### SWR-APP-066 Somali audio

The app shall read Somali content by playing the audio files that belong to the content version shown.

```req
id: SWR-APP-066
title: Somali audio
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: Many devices have no Somali voice (ADR-006).
```

### SWR-APP-067 Read-aloud speed

The app shall let the learner set the read-aloud speed in steps of 0.25 from 0.75 to 1.5 times normal speed, and shall use the setting for device voices and audio files alike.

```req
id: SWR-APP-067
title: Read-aloud speed
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-060
sources: ADR-006
verification: test
rationale: Learners need different speeds to follow.
```

### SWR-APP-068 Somali audio offline

The app shall let the learner download the Somali audio of a package after showing its size, and shall play the downloaded audio without a network connection.

```req
id: SWR-APP-068
title: Somali audio offline
type: functional
status: approved
priority: must
phase: launch
parents: SYS-061
sources: ADR-006
verification: test
rationale: Offline use covers the whole package, including read-aloud (D-023).
```

## 10. Accessibility

### SWR-APP-069 WCAG 2.2 AA conformance

Every screen of the app shall meet the WCAG 2.2 level A and AA success criteria, as applied to mobile apps by EN 301 549 clause 11, verified with TalkBack and automated checks before each delivery, and with VoiceOver from the launch.

```req
id: SWR-APP-069
title: WCAG 2.2 AA conformance
type: quality
status: implemented
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: inspection
rationale: The PO chose WCAG 2.2 AA (D-024).
```

### SWR-APP-070 Accessible controls

Every interactive element of the app shall have an accessible name, role and state that TalkBack and VoiceOver announce.

```req
id: SWR-APP-070
title: Accessible controls
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: test
rationale: Screen reader users must know what each control does.
```

### SWR-APP-071 Touch target size

Every interactive element of the app shall have a touch target of at least 44 by 44 density-independent pixels.

```req
id: SWR-APP-071
title: Touch target size
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: test
rationale: Large targets help users with limited motor control, and exceed the WCAG 2.2 minimum.
```

### SWR-APP-072 Image text alternatives

The app shall give every image answer option, and every question image that carries information needed to answer, the text alternative from the content as its accessible label.

```req
id: SWR-APP-072
title: Image text alternatives
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-063
verification: test
rationale: Screen reader users must be able to answer image questions.
```

### SWR-APP-073 Text size up to 200%

The app shall scale all text with the system text size setting up to 200%, and every screen shall keep all its content and functions reachable at 200%.

```req
id: SWR-APP-073
title: Text size up to 200%
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-064
verification: test
rationale: Many users need larger text, and WCAG requires text that can be resized to 200%.
```

### SWR-APP-074 Light and dark appearance

The app shall offer a light and a dark appearance, follow the system setting by default and let the learner choose one in the app.

```req
id: SWR-APP-074
title: Light and dark appearance
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-065
verification: test
rationale: Some users read better in dark mode.
```

### SWR-APP-075 Contrast in both appearances

Every text and every control boundary of the app shall meet the WCAG 2.2 AA contrast ratios in both the light and the dark appearance.

```req
id: SWR-APP-075
title: Contrast in both appearances
type: quality
status: approved
priority: should
phase: pilot
parents: SYS-065, SYS-062
sources: D-024
verification: test
rationale: Both appearances must be readable.
```

### SWR-APP-203 Colours of meaning

Wherever the app flags the state of an answer, a moment, a step or the plan, it shall show the state in the colour of its meaning, with a dot, or for a moment the symbol of its state (SWR-APP-164), beside its words: red for a wrong answer and a moment not understood; orange for a moment partly understood and the checks of the moments behind wrong answers; green for a right answer, a moment understood and a step done; and grey for a moment not done and a plan paused.

```req
id: SWR-APP-203
title: Colours of meaning
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-062, SYS-209, SYS-220
sources: D-152, D-166, D-167
verification: test
rationale: The PO asked for the right colour where it is due, everywhere in the app, so that the learner sees at once what needs care (D-166). The colours are those of the moment's states (D-152), and the dot, the symbol and the words make the state clear without the colour (WCAG 2.2, 1.4.1). The plan's statuses other than the pause went with D-167.
```

### SWR-APP-212 Test areas against the pass mark

The app shall show the share of right answers of each test area in Framsteg (S16) and in the result of an exam simulation on a bar that is orange under the pass mark's share of the scored questions and green at or over it, with the pass mark's share marked on the bar and said in words.

```req
id: SWR-APP-212
title: Test areas against the pass mark
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-028, SYS-017, SYS-062
sources: D-166, D-172, D-173
verification: test
rationale: The PO decided on 2026-12-22 that the areas of Framsteg and of an exam's result take the colours of Här står du (D-173), so that the learner sees at once which areas are under the pass mark. The mark on the bar and the words make it clear without the colour (WCAG 2.2, 1.4.1).
```

## 11. Offline use and sync

### SWR-APP-076 Offline package

The app shall keep the package data of every package with a valid entitlement on the device, so that practice, exam simulations, explanations, road signs, theory sections and progress work without a network connection.

```req
id: SWR-APP-076
title: Offline package
type: functional
status: approved
priority: must
phase: launch
parents: SYS-066
sources: D-023
verification: test
rationale: Learners often study on buses, trains and in cars (D-023).
```

### SWR-APP-077 Answers as events

The app shall store every answer as an immutable event with an ID created on the device, the question ID, the content version, the answer and the time, before it shows the feedback.

```req
id: SWR-APP-077
title: Answers as events
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: Progress is computed from events that can be synchronised safely (ADR-001, principle 3).
```

### SWR-APP-078 Event upload

When a connection is available, the app shall upload the answer events that the API has not yet confirmed, and shall mark an event as confirmed only after the API has confirmed it.

```req
id: SWR-APP-078
title: Event upload
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: No answer is lost when the connection drops during an upload.
```

### SWR-APP-079 Offline access period

The app shall keep a package usable without a connection for 30 days after the last successful entitlement check, but never after the end of its access period.

```req
id: SWR-APP-079
title: Offline access period
type: functional
status: approved
priority: must
phase: launch
parents: SYS-068
verification: test
rationale: Access needs an occasional check with the backend, and 30 days balances offline use against misuse.
```

### SWR-APP-080 Package storage size

The car B package in one content language shall take at most 150 MB of storage on the device, including images and excluding read-aloud audio.

```req
id: SWR-APP-080
title: Package storage size
type: quality
status: approved
priority: should
phase: launch
parents: SYS-069
verification: test
rationale: Many learners have phones with little free storage.
```

## 12. Accounts and sign-in

### SWR-APP-081 Email sign-in

The app shall let a person sign in by entering their email address and the one-time code that the API sends to that address.

```req
id: SWR-APP-081
title: Email sign-in
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-157, SYS-073
sources: ADR-001
verification: test
rationale: Email codes are the sign-in method of every learner (D-203).
```

### SWR-APP-082 Terms before account creation

Before the API creates an account, the app shall show the privacy notice and the terms of use and require the person to accept the terms.

```req
id: SWR-APP-082
title: Terms before account creation
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-144
verification: test
rationale: People must know how their data is used before they give it.
```

### SWR-APP-083 Privacy notice in the settings

The app shall show the current privacy notice and terms of use from its settings.

```req
id: SWR-APP-083
title: Privacy notice in the settings
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-144
verification: test
rationale: The information must stay available after the account is created.
```

### SWR-APP-084 Credentials in secure storage

The app shall keep session tokens only in expo-secure-store, never in the local store, logs or crash reports.

```req
id: SWR-APP-084
title: Credentials in secure storage
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-150
sources: ADR-002
verification: inspection
rationale: The platform's secure storage protects the credentials if the device is lost.
```

### SWR-APP-085 Restore after sign-in

After sign-in on a device without the learner's data, the app shall show the learner's entitlements, settings and progress within 60 seconds on a connection of 10 Mbit/s, for a learner with 20,000 answer events.

```req
id: SWR-APP-085
title: Restore after sign-in
type: quality
status: implemented
priority: must
phase: pilot
parents: SYS-074
sources: ADR-001
verification: test
rationale: A new phone must feel like the old one at once. Package content may continue to download afterwards.
```

### SWR-APP-086 Sync while in the foreground

While the app is in the foreground with a connection, it shall sync with the API within 5 seconds after a new answer, setting change or purchase, and at least every 25 seconds otherwise.

```req
id: SWR-APP-086
title: Sync while in the foreground
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-077
sources: ADR-009
verification: test
rationale: A change then reaches the learner's other online devices within 60 seconds without a push service (ADR-009).
```

### SWR-APP-087 Sync on return to the foreground

When the app returns to the foreground with a connection, it shall start a sync within 2 seconds.

```req
id: SWR-APP-087
title: Sync on return to the foreground
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-077
verification: test
rationale: A device that was in the background must catch up at once.
```

### SWR-APP-088 Change of email address

The app shall let the learner change their email address, with effect only after the learner has entered the one-time code sent to the new address.

```req
id: SWR-APP-088
title: Change of email address
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-078
verification: test
rationale: An unverified address could lock the learner out or send their codes to someone else.
```

### SWR-APP-089 eID sign-in

The app shall start eID sign-in in the platform's authentication session on the API's sign-in page, and shall receive only the API's session, never the eID broker's tokens.

```req
id: SWR-APP-089
title: eID sign-in
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-070, SYS-073
sources: ADR-004, D-203
verification: test
rationale: The tokens from the eID broker stay on the server (ADR-004). Deprecated by D-203: no eID is needed, and every learner signs in with a code by email (SYS-073).
```

### SWR-APP-090 Signed-in devices

The app shall list the devices signed in to the account with their name, platform and last use, and let the learner sign out any of them.

```req
id: SWR-APP-090
title: Signed-in devices
type: functional
status: approved
priority: should
phase: launch
parents: SYS-075
verification: test
rationale: A learner who loses a phone can lock it out from another device.
```

### SWR-APP-091 Session ended by the API

When the API reports that the device's session has ended, the app shall show the sign-in screen and keep the unconfirmed answer events until the same account signs in again on the device.

```req
id: SWR-APP-091
title: Session ended by the API
type: functional
status: approved
priority: must
phase: launch
parents: SYS-075, SYS-076
verification: test
rationale: A device signed out from elsewhere must stop showing the account, but no answer may be lost.
```

### SWR-APP-092 Guardian role

When a guardian or supervisor is signed in, the app shall show only the learner's progress per test area, readiness estimate, exam simulation results and study plan, without any study functions.

```req
id: SWR-APP-092
title: Guardian role
type: functional
status: approved
priority: should
phase: launch
parents: SYS-083
sources: D-021
verification: test
rationale: The guardian follows the learner without seeing or changing anything else (D-021).
```

### SWR-APP-093 Invite a guardian

The app shall let the learner invite a guardian or supervisor by entering their email address, and shall list the active invitations and links.

```req
id: SWR-APP-093
title: Invite a guardian
type: functional
status: approved
priority: should
phase: launch
parents: SYS-081
sources: D-021
verification: test
rationale: Guardians and supervisors help many young learners (D-021).
```

### SWR-APP-094 Revoke a guardian

The app shall let the learner revoke a guardian's or supervisor's access at any time.

```req
id: SWR-APP-094
title: Revoke a guardian
type: functional
status: approved
priority: should
phase: launch
parents: SYS-081
verification: test
rationale: The learner decides who sees their progress.
```

### SWR-APP-095 Free tier without an account

The app shall let a learner use the free tier without signing in, with the progress stored only on the device.

```req
id: SWR-APP-095
title: Free tier without an account
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-080
sources: D-017, D-134
verification: test
rationale: Trying the app without an account lowers the threshold to start (D-017).
```

### SWR-APP-096 Free tier contents

Without a valid entitlement to a package, the app shall offer only the package's free-tier questions, its free-tier exam simulation, its free moments (SWR-APP-183), its free road signs (SWR-APP-267), its free traffic situations (SWR-APP-401) and the practice of the questions of a free exam simulation that the learner has submitted, and show the rest of the package as locked.

```req
id: SWR-APP-096
title: Free tier contents
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-017, D-134, D-156, D-189, D-193
verification: test
rationale: The free tier shows the product without giving it away (D-017), with a taste of every part (D-193). The questions of a submitted exam are known to the learner, who learns the most from the mistakes.
```

### SWR-APP-097 Free progress kept

When the first account signs in on a device, the app shall upload the answer events made there without an account to that account.

```req
id: SWR-APP-097
title: Free progress kept
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-096
sources: D-134, D-192
verification: test
rationale: Progress from the free tier must not be lost when the learner buys. What is answered after a sign-out belongs to the account that was signed in last, whose study the device shows (SWR-APP-268).
```

### SWR-APP-152 Way through the sign-in to a locked function

When the learner signs in on the way to a locked function, from the popup of a lock (SWR-APP-262) or from the offer (S28), the app shall afterwards show that function if the account has access to it, and otherwise the offer.

```req
id: SWR-APP-152
title: Way through the sign-in to a locked function
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-134, D-193, D-204
verification: test
rationale: The learner comes to what they chose, or to what opens it, without having to find the way back (D-134, D-193). What only an account opens is open after the sign-in, so only what access opens leads to the offer (D-204).
```

### SWR-APP-153 Try without an account

The sign-in screen shall offer a person who is not signed in to use the free tier without an account.

```req
id: SWR-APP-153
title: Try without an account
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-080
sources: D-134
verification: test
rationale: The tour's Get started leads to the sign-in. A learner who is not ready for an account gets a clear way to try the app first (D-134).
```

### SWR-APP-268 A study of its own for each account

The app shall keep the study of each account that signs in on a device apart from every other account's: the answers, checks, exam simulations, saved questions, study time, plan, first questions and coach history. The first account that signs in on the device shall take over what was done there without an account, and after a sign-out the app shall show the study of the account that was signed in last until another account signs in.

```req
id: SWR-APP-268
title: A study of its own for each account
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-096, SYS-067
sources: D-192
verification: test
rationale: Three test accounts share the PO's phone (D-191), and a family may share one too. Nobody's answers may count for somebody else, and nothing may be lost when they take turns.
```

### SWR-APP-269 Accounts of the test server

The test server of a development build without the API's address shall give the accounts haidar@test.se, saif@test.se and test_tp@test.se access to the packages of the build, until a tester changes the access of their own account (SWR-APP-336, SWR-APP-337), shall give no other account any access without a purchase, and shall know after a restart of the app which accounts have signed in before.

```req
id: SWR-APP-269
title: Accounts of the test server
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-095, SYS-159
sources: D-137, D-191
verification: test
rationale: The PO tries the free version and Hela vägen on a phone before the pilot's server runs, and a new account gets the first questions once. A release build has no test server (D-137).
```

### SWR-APP-098 School link

The app shall let the learner accept a driving school's link and remove it at any time.

```req
id: SWR-APP-098
title: School link
type: functional
status: approved
priority: should
phase: later
parents: SYS-128
sources: D-035
verification: test
rationale: The learner decides whether a school sees their progress.
```

### SWR-APP-151 Welcome tour

The first time the app starts with nobody signed in, the app shall show after the launch screen a welcome tour of four pages, which the learner can leave from every page for the email sign-in and return to from it.

```req
id: SWR-APP-151
title: Welcome tour
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-080, SYS-084
sources: D-128, D-129, D-131, D-133, D-135
verification: test
rationale: A new learner sees what the app gives before the sign-in: the explained answers with the law, the coach and the packages (D-133). The tour can be left on every page for the sign-in, which continues it in place, and Back on the sign-in returns to the tour (D-135). The free tier stays open without an account from the sign-in (SWR-APP-153, SYS-080). Its last page shows which packages exist and which come (SYS-084, D-129).
```

### SWR-APP-154 Getting to know a new learner

After the first sign-in of a new account, the app shall show once a welcome page and five optional questions, for a name, a picture, a licence package, a level and the planned test date, which the learner can leave for the home screen from every page.

```req
id: SWR-APP-154
title: Getting to know a new learner
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-177
sources: D-140
verification: test
rationale: The design is S31 in the UX specification and its screenshots in `docs/06-ux/mockups/03-new-learner` (D-140). A learner who signed in from a locked function gets the function after the questions (SWR-APP-152). If the app closes during the questions, the next start opens the home screen with the answers given so far.
```

### SWR-APP-155 Defaults for unanswered questions

For a question of SWR-APP-154 that the learner does not answer, the app shall use its default: the initial of the name as the picture, or a plain picture without a name, car B as the licence package, "just begun" as the level, and no planned test date.

```req
id: SWR-APP-155
title: Defaults for unanswered questions
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-177
sources: D-140
verification: test
rationale: Every answer is optional (D-140), and the app works the same with or without them.
```

### SWR-APP-156 Greeting by the chosen name

When the right code signs in an account whose learner has chosen a name, the sign-in shall greet the learner by that name instead of saying that they are signed in.

```req
id: SWR-APP-156
title: Greeting by the chosen name
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-178
sources: D-140
verification: test
rationale: An existing learner meets "Välkommen tillbaka, Amina." on every phone, the new one too (D-140).
```

### SWR-APP-157 Change the answers

The app shall let the learner change the name, the picture, the licence package and the level that SWR-APP-154 asks for in the settings.

```req
id: SWR-APP-157
title: Change the answers
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-177, SYS-178
sources: D-140
verification: test
rationale: The end of the questions tells the learner that the answers can be changed in the settings (D-140). The planned test date is changed and removed there too (SWR-APP-049).
```

### SWR-APP-158 Start from the level

The home screen shall offer as the learner's first step the practice that the learner's level gives: the plan's first moment for "just begun", questions from all test areas for "studied some", and an exam simulation for "test soon".

```req
id: SWR-APP-158
title: Start from the level
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-179
sources: D-140, D-155
verification: test
rationale: The level's answer promises where practice starts: "Vi börjar med grunderna.", "Vi blandar frågor från alla områden." and "Vi börjar med hela prov." (D-140). The basics are the plan's first moment (D-155). Home is designed in WP-060.
```

## 13. Purchases and access

### SWR-APP-099 Pilot checkout

In the pilot, the app shall open the web checkout in the browser with a checkout token from the API that links the purchase to the signed-in account.

```req
id: SWR-APP-099
title: Pilot checkout
type: functional
status: deprecated
priority: must
phase: pilot
parents: SYS-088, SYS-160
sources: ADR-007, D-145, D-204
verification: test
rationale: The pilot has no eID, so the token tells the checkout which account buys (ADR-007). Since D-145, the API takes no payments in the pilot and gives no token. Deprecated by D-204: a store app may not lead to the web checkout (SWR-APP-106), so the app says itself that the purchase is not open yet (SWR-APP-309).
```

### SWR-APP-100 Access from entitlements only

The app shall decide access to a package only from the entitlements that the API returns, in every build and regardless of how the access was given.

```req
id: SWR-APP-100
title: Access from entitlements only
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-090, SYS-159
sources: ADR-001, D-191
verification: test
rationale: One entitlement model gives the same access on every device (ADR-001, principle 4). A build without the API's address once opened the whole package for everyone, so a build that lost its address would have given everything away (D-191).
```

### SWR-APP-262 Lock explained

When the learner chooses something that is locked, the app shall say in a popup what is locked and whether an account or access to the package opens it, and shall let the learner go on to the sign-in or to the offer (S28), or stay on the page.

```req
id: SWR-APP-262
title: Lock explained
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-134, D-193, D-204
verification: test
rationale: A learner who meets a lock learns at once why it is there and what to do, as the PO asked on 2026-12-23. Every lock says it in the same popup (C52), so that it is learnt once. What access opens leads every learner to the offer, with or without an account, so that nobody signs in before they know what they get (D-204).
```

### SWR-APP-263 Free version and Hela vägen in numbers

The popup of a lock that access to the package opens shall show side by side how much the free version and Hela vägen hold, with the numbers of the content release on the device.

```req
id: SWR-APP-263
title: Free version and Hela vägen in numbers
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-193, D-204
verification: test
rationale: The learner sees what they get before they decide, and the app never promises more than the release holds. The offer (S28) shows only what Hela vägen gives, because the learner has just met the numbers of the free version in the popup (D-204).
```

### SWR-APP-264 Free version used up

A practice session of the free questions shall ask those that have no answer yet. Once each of them has an answer, or the free exam simulation has been submitted, the app shall say so in a popup with what Hela vägen gives, and shall let the learner practise the same questions or take the same exam simulation again.

```req
id: SWR-APP-264
title: Free version used up
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-193
verification: test
rationale: The learner learns why nothing new comes, at the moment that it happens, and may still use what is free (D-193).
```

### SWR-APP-265 What the free version holds

When Home shows to a learner without access to the package, the app shall say once without an account, and once for each account, in a popup what the free version holds, with the way on and the way to the sign-in or, for an account, to Hela vägen.

```req
id: SWR-APP-265
title: What the free version holds
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-080, SYS-095
sources: D-193
verification: test
rationale: The learner knows from the start what there is to try. The popup replaces a notice that always stood on Home, as the PO asked on 2026-12-23.
```

### SWR-APP-266 Plan in the free version

In the free version, today's session on Din plan and the next step on Home shall hold first the steps that the learner may open, then the free practice questions and the free exam simulation that are left to do, and at last the next steps of the plan with a lock, which say that they come with Hela vägen.

```req
id: SWR-APP-266
title: Plan in the free version
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-207, SYS-211
sources: D-193
verification: test
rationale: The plan leads through all that is free before it meets a lock, and never leads to a lock without saying so.
```

### SWR-APP-267 Free road signs

Without a valid entitlement to a package, the app shall open the road signs of the first sign category of the package that has signs, in the library and in the practice, and show the other categories as locked.

```req
id: SWR-APP-267
title: Free road signs
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-226
sources: D-189, D-193
verification: test
rationale: The learner gets a taste of the road signs too, as the PO asked on 2026-12-23. The first category follows from the order of the package and needs no mark in the content. In car B, it is the warning signs.
```

### SWR-APP-301 Access periods on the offer

The offer (S28) shall show the access periods of 1, 3 and 12 months to the package, each with its price in kronor including VAT, and shall let the learner choose one of them.

```req
id: SWR-APP-301
title: Access periods on the offer
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084
sources: D-203, D-204
verification: test
rationale: Three prices side by side are compared at a glance. Until the launch they are the prices of D-203, 199, 349 and 599 kr, and then the store's own (SWR-APP-101).
```

### SWR-APP-302 Recommended access period

The offer shall choose in advance, and mark as the one that fits, the access period of 1 month when the planned test date is at most 21 days ahead, of 3 months when it is at most 77 days ahead or when no test date lies ahead, and of 12 months when it is later.

```req
id: SWR-APP-302
title: Recommended access period
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-230
sources: D-203, D-204
verification: test
rationale: Each limit leaves at least a week of access after the test, for a test that is moved or taken again. The core decides it, so that every page says the same.
```

### SWR-APP-303 Last day of an access period

The core shall give the last day of an access period of a number of months as the day of the purchase that many months later, or as the last day of that month when the month lacks the day.

```req
id: SWR-APP-303
title: Last day of an access period
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-231
sources: D-203
verification: test
rationale: The offer promises the same day as the API gives when the order is paid, also at the end of a month and in a leap year. A purchase on 30 November for 3 months lasts through 28 February.
```

### SWR-APP-304 Access period against the test date

For the chosen access period, the offer shall show its last day and how many days after or before the planned test date it ends, in words and as the learner's road, which ends before the flag when the access period does.

```req
id: SWR-APP-304
title: Access period against the test date
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-231
sources: D-203, D-204
verification: test
rationale: The learner sees at once that a period is too short, and may still choose it, for example to move the test. Without a test date, the offer says nothing about how far a period lasts.
```

### SWR-APP-305 Test date from the offer

The offer shall show the planned test date at the flag of the road, and shall let the learner set, change and remove it there for the whole app.

```req
id: SWR-APP-305
title: Test date from the offer
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-231, SYS-052
sources: D-204
verification: test
rationale: The question stands where its answer is used, and the plan gets the day too, so that no learner has to answer it twice.
```

### SWR-APP-306 What access opens

The offer shall list every part of the app that access to the package opens in full, with how much of it the content release on the device holds, and with how many questions a day the AI coach then answers.

```req
id: SWR-APP-306
title: What access opens
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084
sources: D-204
verification: test
rationale: The learner knows what they pay for, and the app never promises more than the release holds. A package without road signs leaves them out.
```

### SWR-APP-307 Pass guarantee on the offer

The offer shall say that a learner who was provklar and does not pass gets 60 more days without paying, and shall explain in a sheet when the guarantee holds and what the learner does to get it.

```req
id: SWR-APP-307
title: Pass guarantee on the offer
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084, SYS-091
sources: D-203, D-204
verification: test
rationale: The guarantee is part of what the learner buys, so its conditions stand on the offer and not only in the terms.
```

### SWR-APP-308 Way from the offer through the sign-in

When a learner who is not signed in chooses an access period to buy, or says that they already have access, the app shall open the sign-in, and when it then shows the offer, the same access period shall be chosen.

```req
id: SWR-APP-308
title: Way from the offer through the sign-in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084, SYS-090
sources: D-203, D-204
verification: test
rationale: Access belongs to an account, and the account is enough to buy (D-203). The learner reads the offer first and signs in only for the purchase, and a tester with an invitation finds the way in from the same page.
```

### SWR-APP-309 Purchase not open yet

While the app can take no purchase, the offer shall say that the purchase opens when Teoriproffs is launched, and its button shall lead back to what is free.

```req
id: SWR-APP-309
title: Purchase not open yet
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084
sources: D-145, D-204
verification: test
rationale: The pilot takes no payments (D-145). The learner reads it before they choose, and is never led to a purchase that cannot be made.
```

### SWR-APP-310 Purchase that did not go through

When a purchase is cancelled, is declined or finds no connection, the app shall say so in one row where the learner started it, with the assurance that nothing has been charged, and shall keep the chosen access period and the consent.

```req
id: SWR-APP-310
title: Purchase that did not go through
type: functional
status: verified
priority: must
phase: launch
parents: SYS-089
sources: D-204
verification: test
rationale: The first thing that a learner wants to know then is whether money has been drawn, and the second how to try again.
```

### SWR-APP-311 Purchase that waits for approval

While a purchase waits for someone else's approval, the app shall say so on the offer with the access period that waits, shall keep open what is free, and shall open the package as soon as the purchase is approved.

```req
id: SWR-APP-311
title: Purchase that waits for approval
type: functional
status: verified
priority: should
phase: launch
parents: SYS-089
sources: ADR-009, D-204
verification: test
rationale: The stores let a parent approve what a child buys, which may take hours. Without the notice, the learner would believe that the purchase was lost and buy again.
```

### SWR-APP-312 Opened road

When a purchase has opened a package, the app shall show a page (S49) with what the offer listed, now open, and with the last day of the access, whose button goes on with what the lock had stopped, or leads to Home when nothing had.

```req
id: SWR-APP-312
title: Opened road
type: functional
status: verified
priority: should
phase: launch
parents: SYS-232
sources: D-204
verification: test
rationale: The learner gets line by line what the offer promised, and goes on with what they were about to do.
```

### SWR-APP-313 Page of a learner with access

For a learner with access to the package, the page of the offer shall show what is open, the last day of the access and how many days after or before the planned test date it ends, in place of the access periods.

```req
id: SWR-APP-313
title: Page of a learner with access
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-086
sources: D-204
verification: test
rationale: A learner who has paid is never asked to pay by the page, but finds there how long the access lasts.
```

### SWR-APP-314 More time

When a learner with access chooses to add time, the offer shall count every access period from the last day of the access that the learner has.

```req
id: SWR-APP-314
title: More time
type: functional
status: verified
priority: should
phase: launch
parents: SYS-087
sources: D-204
verification: test
rationale: The offer shows the same last day as the extension gives, so the learner sees that no day is lost.
```

### SWR-APP-315 Purchase on the test server

In a development build without the API's address, the app shall let the learner make a purchase without money on the test server, choose whether it is paid, cancelled, declined, waits for approval or finds no connection, and get the access that such a purchase gives.

```req
id: SWR-APP-315
title: Purchase on the test server
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-159
sources: D-137, D-145, D-204
verification: test
rationale: The PO tries the whole way to the opened road on a phone before any store takes a payment. A release build has no test server (D-137), so the choice can never reach a learner.
```

### SWR-APP-327 Row of the purchases

For a learner whose account has a purchase, the settings shall have a row that opens the purchases and shows the price and the day of the latest one, or that it waits for approval or was refunded.

```req
id: SWR-APP-327
title: Row of the purchases
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233, SYS-234
sources: D-206, D-207
verification: test
rationale: What is paid stands right under what it opens, and a learner who has bought nothing has no such row (D-207).
```

### SWR-APP-328 Receipt

For each purchase of the account, the app shall show a receipt with the package, the access period, the last day of the access, the day and the time of the payment in Swedish time, the way of payment, the number of the purchase, the price and the VAT in it.

```req
id: SWR-APP-328
title: Receipt
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233
sources: D-206, D-207
verification: test
rationale: The PO asked for the time as well as the day. A phone in another time zone shows the same receipt.
```

### SWR-APP-329 State of a purchase

The receipt shall say whether the purchase is paid, waits for approval, was refunded and on which day, or is a test in which no money was drawn.

```req
id: SWR-APP-329
title: State of a purchase
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233
sources: D-206, D-207
verification: test
rationale: A receipt that looks paid after a refund, or for a purchase without money, would be false.
```

### SWR-APP-330 Receipt as a file

The app shall let the learner keep the receipt of a payment as a PDF, which it hands to the phone to save, send or print.

```req
id: SWR-APP-330
title: Receipt as a file
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233
sources: D-206, D-207
verification: test
rationale: A file is a form that can be kept, and works also after the learner has left the app.
```

### SWR-APP-331 What the file says

The PDF of a receipt shall give the seller, the email address of the buyer, what the receipt shows (SWR-APP-328, SWR-APP-329), and what the buyer agreed to: that the purchase is not renewed, that the access began at once without the right of withdrawal, and the pass guarantee.

```req
id: SWR-APP-331
title: What the file says
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233, SYS-091, SYS-092
sources: D-206, D-207
verification: test
rationale: The file is also meant as the confirmation of the agreement (lag 2005:59, 2 kap. 4 §). A lawyer and an accountant check it before the launch (WP-164).
```

### SWR-APP-332 Purchases without a connection

The app shall keep the purchases of the signed-in account on the device, so that their receipts open without a connection.

```req
id: SWR-APP-332
title: Purchases without a connection
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233
sources: D-206, D-207
verification: test
rationale: The learner finds a receipt wherever they are, as the rest of the app works without a connection (SWR-APP-130).
```

### SWR-APP-333 The receipt of the store

For a purchase in an app store, the receipt shall lead to the purchases that the store has.

```req
id: SWR-APP-333
title: The receipt of the store
type: functional
status: verified
priority: should
phase: launch
parents: SYS-233, SYS-093
sources: D-206, D-207
verification: test
rationale: The app store sends the receipt of an in-app purchase (ADR-009), and a refund is asked for there.
```

### SWR-APP-101 In-app purchase

The app shall offer every package and access period as an in-app purchase through expo-iap: a non-renewing subscription in the App Store and a consumable one-time product in Google Play.

```req
id: SWR-APP-101
title: In-app purchase
type: functional
status: approved
priority: must
phase: launch
parents: SYS-089
sources: ADR-009
verification: test
rationale: Learners who find the app in a store expect to pay there (D-018, ADR-009).
```

### SWR-APP-102 Account link in store purchases

The app shall pass the account's purchase ID as appAccountToken in App Store purchases and as obfuscatedAccountId in Google Play purchases.

```req
id: SWR-APP-102
title: Account link in store purchases
type: functional
status: approved
priority: must
phase: launch
parents: SYS-089, SYS-090
sources: ADR-009
verification: test
rationale: The API can then link every store purchase to the right account.
```

### SWR-APP-103 Store purchase sent for verification

After a completed store purchase, the app shall send the purchase to the API, and shall finish an App Store transaction only after the API has confirmed the entitlement.

```req
id: SWR-APP-103
title: Store purchase sent for verification
type: functional
status: approved
priority: must
phase: launch
parents: SYS-089
sources: ADR-009
verification: test
rationale: An unfinished transaction is delivered again, so no purchase is lost if the app stops.
```

### SWR-APP-104 Information before an in-app purchase

Before the store's payment sheet opens, the app shall show in a sheet over the offer the access period, its last day, that it is never renewed, the price including VAT, the pass guarantee with the way to its conditions and the information on the right of withdrawal.

```req
id: SWR-APP-104
title: Information before an in-app purchase
type: functional
status: verified
priority: must
phase: launch
parents: SYS-091
sources: D-203, D-204
verification: test
rationale: Consumer law requires the information before payment. Everything that the learner commits to stands on one sheet, with the offer and the test day in view behind it (D-204).
```

### SWR-APP-105 Consent before an in-app purchase

Before the store's payment sheet opens, the app shall ask the buyer to agree to immediate access and to confirm that the right of withdrawal is thereby lost, in a box that is never ticked beforehand, shall say what is missing when the buyer goes on without it, and shall send the answer to the API with the purchase.

```req
id: SWR-APP-105
title: Consent before an in-app purchase
type: functional
status: verified
priority: must
phase: launch
parents: SYS-092
sources: D-204
verification: test
rationale: Without the consent, the buyer could withdraw after using the content.
```

### SWR-APP-106 No web checkout in store builds

Builds distributed through the App Store or Google Play shall contain no link to the web checkout and no mention of its prices.

```req
id: SWR-APP-106
title: No web checkout in store builds
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-089
sources: ADR-009
verification: inspection
rationale: The store rules do not allow steering buyers to other payment methods from the app (ADR-009).
```

### SWR-APP-107 Access end date

The app shall show the last day of the access to the package in its settings.

```req
id: SWR-APP-107
title: Access end date
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-086
sources: D-204
verification: test
rationale: The learner knows how long the access lasts. The row leads to the page of the offer (SWR-APP-313).
```

### SWR-APP-108 Access end notice

When Home opens within the last 7 days of the access to the package, the app shall say once in a popup how many days are left, the last day, that nothing is renewed and that the progress stays, with the way to more time while a purchase can be made.

```req
id: SWR-APP-108
title: Access end notice
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-086
sources: D-204
verification: test
rationale: The learner can extend in time, and is told once and not every day, because a reminder that nags is a pressure to buy (D-193). An extension moves the last day, so its last 7 days say it once more.
```

### SWR-APP-109 Access end notification

When the learner has allowed notifications, the app shall schedule a local notification for 7 days before the end of each entitlement.

```req
id: SWR-APP-109
title: Access end notification
type: functional
status: approved
priority: should
phase: launch
parents: SYS-086
sources: ADR-009
verification: test
rationale: Notifications are local, so no push service is needed (ADR-009).
```

### SWR-APP-144 Ended access notice

When an entitlement ends before its end date, the app shall tell the learner at the next sync that the access to the package has ended.

```req
id: SWR-APP-144
title: Ended access notice
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-174
sources: D-114
verification: test
rationale: Without a notice, a learner whose access was ended would only find the package closed.
```

### SWR-APP-110 Session events

The app shall record the start and end of every study session with its package as session events, and sync them like answer events.

```req
id: SWR-APP-110
title: Session events
type: functional
status: approved
priority: must
phase: launch
parents: SYS-098
sources: D-015
verification: test
rationale: The engagement log needs the study time per day (SYS-098).
```

### SWR-APP-111 Guarantee claim

The app shall let the learner claim the pass guarantee by uploading a picture of the result of an official test that they did not pass.

```req
id: SWR-APP-111
title: Guarantee claim
type: functional
status: approved
priority: must
phase: launch
parents: SYS-100
sources: D-015, D-203
verification: test
rationale: The guarantee is part of the offer (D-015), and the picture proves the result (D-203).
```

## 14. Content updates

### SWR-APP-112 Pilot content through app updates

In the pilot, the app shall receive new content releases through the app updates of SWR-APP-136.

```req
id: SWR-APP-112
title: Pilot content through app updates
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-110
sources: ADR-003, ADR-010
verification: test
rationale: Object Storage is not used in the pilot, so the content ships with the app (ADR-003).
```

### SWR-APP-113 Withdrawn questions

When a new content release no longer contains a question, the app shall leave the question out of practice, exam simulations and the readiness estimate, and keep the learner's answer events for it.

```req
id: SWR-APP-113
title: Withdrawn questions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-110
verification: test
rationale: A withdrawn question may be wrong, but the history must stay complete.
```

### SWR-APP-114 Check for content releases

When the app is opened with a connection, it shall ask the API for the latest content release of every package with a valid entitlement and of the free tier.

```req
id: SWR-APP-114
title: Check for content releases
type: functional
status: approved
priority: must
phase: launch
parents: SYS-112
sources: ADR-001
verification: test
rationale: Corrections reach learners without an app update (SYS-112).
```

### SWR-APP-115 Background installation

The app shall download a newer content release in the background and switch to it only after every file has been downloaded and verified.

```req
id: SWR-APP-115
title: Background installation
type: functional
status: approved
priority: must
phase: launch
parents: SYS-112
verification: test
rationale: A half-downloaded release must never be shown, and study must not be interrupted.
```

### SWR-APP-116 Signature check

The app shall install a content release only when its Ed25519 signature verifies with a public key built into the app and every file matches the SHA-256 hash in the release manifest.

```req
id: SWR-APP-116
title: Signature check
type: functional
status: approved
priority: must
phase: launch
parents: SYS-105, SYS-112
sources: ADR-008
verification: test
rationale: Only releases approved by a person can reach learners (SYS-105).
```

### SWR-APP-117 Exam format from the release

The core shall take the number of questions, the scored questions, the pass mark, the time limits and the questions per test area only from the exam format in the installed content release.

```req
id: SWR-APP-117
title: Exam format from the release
type: functional
status: verified
priority: must
phase: launch
parents: SYS-113
sources: A-004
verification: test
rationale: A format change then needs only a content release (SYS-113).
```

### SWR-APP-118 Package catalogue

The app shall list the packages that the API's package catalogue offers for the learner's country.

```req
id: SWR-APP-118
title: Package catalogue
type: functional
status: approved
priority: must
phase: later
parents: SYS-115
sources: D-010
verification: test
rationale: A new package then appears without an app update (D-010).
```

### SWR-APP-119 Local formats

The app shall format dates, numbers and prices by the conventions of the learner's interface language and country.

```req
id: SWR-APP-119
title: Local formats
type: functional
status: approved
priority: should
phase: later
parents: SYS-117
verification: test
rationale: Familiar formats avoid misunderstandings, for example of dates.
```

## 15. Surveys and reasons for stopping

### SWR-APP-120 In-app survey

When the sync response contains a survey for the learner, the app shall show the survey once, at the next app start without an exam simulation in progress, and let the learner answer or dismiss it.

```req
id: SWR-APP-120
title: In-app survey
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-120
sources: D-040, D-188
verification: test
rationale: The pilot exit criteria rely on survey answers (D-040).
```

### SWR-APP-121 Reason after a break

When the learner opens the app after 14 days or more without use, the app shall ask for the reason, with predefined options and a free text field, and let the learner skip the question.

```req
id: SWR-APP-121
title: Reason after a break
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-121
sources: D-002
verification: test
rationale: Reasons for stopping show what to improve (D-002).
```

### SWR-APP-122 Reason when deleting the account

When the learner starts to delete their account, the app shall ask for the reason, with predefined options and a free text field, and let the learner skip the question.

```req
id: SWR-APP-122
title: Reason when deleting the account
type: functional
status: approved
priority: must
phase: launch
parents: SYS-121, SYS-147
verification: test
rationale: The reason matters most when the learner leaves for good.
```

## 16. Privacy rights

### SWR-APP-123 Download own data

The app shall let the user download the export of their personal data from the API as a JSON file, and save or share it with the platform's share sheet.

```req
id: SWR-APP-123
title: Download own data
type: functional
status: approved
priority: must
phase: launch
parents: SYS-145
verification: test
rationale: The GDPR gives the right of access and to data portability.
```

### SWR-APP-124 Correct own data

The app shall let the user correct the personal data that they have entered: their email address, interface language and settings.

```req
id: SWR-APP-124
title: Correct own data
type: functional
status: approved
priority: must
phase: launch
parents: SYS-146
verification: test
rationale: The GDPR gives the right to rectification. Names and identity numbers are not stored (SYS-140).
```

### SWR-APP-125 Delete account

The app shall let the user delete their account after a confirmation that states what is deleted and that it cannot be undone.

```req
id: SWR-APP-125
title: Delete account
type: functional
status: approved
priority: must
phase: launch
parents: SYS-147
verification: test
rationale: The GDPR gives the right to erasure, and a deletion must not happen by mistake.
```

## 17. Performance and reliability

### SWR-APP-126 Cold start

The app shall render the home screen within 2.5 seconds of a cold start at p95 on the reference Android device, even when the launch screen still covers it, measured over 20 starts of a release build.

```req
id: SWR-APP-126
title: Cold start
type: quality
status: approved
priority: must
phase: pilot
parents: SYS-130
sources: D-132
verification: test
rationale: A slow start makes the app feel broken (SYS-130). A tap on the launch screen shows the rendered home screen at once (D-132).
```

### SWR-APP-127 Home screen without the network

The app shall render the home screen from the local store without waiting for any network request.

```req
id: SWR-APP-127
title: Home screen without the network
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-130, SYS-137
sources: ADR-001
verification: test
rationale: The network is the least predictable part of a start.
```

### SWR-APP-150 Launch screen

From the first frame of a cold start, the app shall show the launch screen, on which the logo appears, until it hands over to the first screen at most 5.5 seconds after the app's first render, or at once when the learner taps it, with no blank frame in between.

```req
id: SWR-APP-150
title: Launch screen
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-130
sources: D-128, D-129, D-130, D-131, D-132, D-198
verification: test
rationale: A blank or jumping start looks broken, and the PO wants the learner to enjoy the brand at each start (D-132). A tap skips it, so a learner in a hurry starts at once (SYS-130).
```

### SWR-APP-128 Next question time

The app shall show the next question within 300 ms at p95 on the reference Android device, measured over 100 questions in a Maestro flow.

```req
id: SWR-APP-128
title: Next question time
type: quality
status: approved
priority: must
phase: pilot
parents: SYS-131
verification: test
rationale: Quick transitions keep the learner in the flow (SYS-131).
```

### SWR-APP-129 Image preloading

During practice and exam simulations, the app shall load the images of the next 3 questions before they are shown.

```req
id: SWR-APP-129
title: Image preloading
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-131
verification: test
rationale: The next question then has no empty placeholder.
```

### SWR-APP-130 Study without the backend

The app shall keep practice, exam simulations, explanations and progress working when the API and the AI service are unreachable, and shall show only the coach as unavailable.

```req
id: SWR-APP-130
title: Study without the backend
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-137
sources: D-014
verification: test
rationale: Study must never depend on the network (SYS-137).
```

### SWR-APP-131 App session events

The app shall report the start of every app session to the API with the pseudonymous analytics ID, the app version and the platform, at the next sync if it is offline.

```req
id: SWR-APP-131
title: App session events
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-132, SYS-118
verification: test
rationale: Active users and the crash-free rate are counted from app sessions.
```

### SWR-APP-132 Crash reports

The app shall send a report of every crash and unhandled error to the API with the app version, the operating system version and the stack trace, at the next start if it cannot be sent at once.

```req
id: SWR-APP-132
title: Crash reports
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-132
sources: ADR-003
verification: test
rationale: Our own crash reports measure SYS-132 without a third-party tracker (ADR-003).
```

### SWR-APP-133 No personal data in crash reports

The app's crash and error reports shall contain no email address, sign-in code, session token, coach text or free text written by the learner.

```req
id: SWR-APP-133
title: No personal data in crash reports
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-153
verification: test
rationale: Developers read the reports, and they must not expose learners.
```

## 18. Platforms and distribution

### SWR-APP-134 Supported versions

The app shall install and run on iOS 16 and later and on Android 9 (API level 28) and later.

```req
id: SWR-APP-134
title: Supported versions
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-129
sources: D-026
verification: test
rationale: These versions cover the phones that learners have (D-026).
```

### SWR-APP-135 Pilot APK

The pilot app shall be built as an installable APK with the EAS Build preview profile.

```req
id: SWR-APP-135
title: Pilot APK
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-161
sources: ADR-002
verification: inspection
rationale: Testers install it without a store (ADR-002).
```

### SWR-APP-136 Updates over the air

The app shall check for and download the updates for its runtime version only from the system's own update server.

```req
id: SWR-APP-136
title: Updates over the air
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-171
sources: ADR-002, ADR-010, D-113
verification: test
rationale: Corrections reach the users without a new installation, in the pilot and in the store apps (D-113). The server runs in the EU, because EAS Update would send the users' data to the United States (SYS-138, ADR-010). When the app downloads and applies an update follows the learner's choice (SWR-APP-146 to SWR-APP-149).
```

### SWR-APP-143 Signed updates only

The app shall apply an update only when its signature verifies against the code signing certificate that the app was built with.

```req
id: SWR-APP-143
title: Signed updates only
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-172
sources: ADR-010
verification: test
rationale: Only the holder of the private key can then publish an update (SWR-API-100). expo-updates checks the signature of each update against the certificate in the app.
```

### SWR-APP-146 Update choice

The app shall let the learner choose in the settings between asking before each update and updating automatically, with asking before each update as the default.

```req
id: SWR-APP-146
title: Update choice
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: D-125
verification: test
rationale: The app changes only with the learner's consent (D-125). A learner who trusts the updates gives it once, for all of them. The choice belongs to the device and is not synced.
```

### SWR-APP-147 Update offer

When the update server has another version for the app and the learner has not chosen automatic updates, the app shall offer that version to the learner at each launch until the learner accepts it.

```req
id: SWR-APP-147
title: Update offer
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: D-125
verification: test
rationale: Corrections reach the learners who ask before each update (D-125). Another version is a new update, or a return to the APK's own code after a bad update (ADR-010). A launch is a start of the app, not a return from the background.
```

### SWR-APP-148 Update on acceptance

When the learner has not chosen automatic updates, the app shall download an offered version only after the learner accepts it, and then restart with it.

```req
id: SWR-APP-148
title: Update on acceptance
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: D-125
verification: test
rationale: The app changes only with the learner's consent (D-125). The restart applies the version at once, while the learner waits for it.
```

### SWR-APP-149 Automatic updates

When the learner has chosen automatic updates, the app shall download an offered version without asking and run it from the next launch.

```req
id: SWR-APP-149
title: Automatic updates
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: D-125
verification: test
rationale: The learner has given their consent once, for all updates (SWR-APP-146), and a new version never interrupts their study.
```

### SWR-APP-137 Installation instructions

The repository shall contain installation instructions for testers in Swedish, with the steps to download the APK, allow the installation and sign in.

```req
id: SWR-APP-137
title: Installation instructions
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-161
sources: D-038
verification: inspection
rationale: Testers install the app without help from a developer.
```

### SWR-APP-138 Pilot in Expo Go

The pilot app shall run in Expo Go on iPhone, using only native libraries that Expo Go includes.

```req
id: SWR-APP-138
title: Pilot in Expo Go
type: constraint
status: deprecated
priority: could
phase: pilot
parents: SYS-168
sources: ADR-002, D-103
verification: test
rationale: iPhone testers can join as best effort (D-103). Deprecated by D-110: the pilot runs only on Android, because Expo Go would send testers' data to Expo in the United States (ADR-010).
```

## 19. Security

### SWR-APP-139 HTTPS only

The app shall connect to the API only over HTTPS with TLS 1.2 or later.

```req
id: SWR-APP-139
title: HTTPS only
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-148
verification: test
rationale: Personal data must be encrypted in transit.
```

### SWR-APP-140 No advertising or tracking libraries

CI shall fail when the app's dependency tree contains a package from the deny list of advertising and tracking libraries kept in the repository.

```req
id: SWR-APP-140
title: No advertising or tracking libraries
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-154
sources: A-003
verification: test
rationale: A tracker can enter through a transitive dependency without anyone noticing.
```

### SWR-APP-141 App security review

Before the public launch and before each major release, the app shall pass a review against OWASP MASVS with the MAS-L1 profile, with the findings and their resolution recorded in the repository.

```req
id: SWR-APP-141
title: App security review
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-151
verification: inspection
rationale: Learners trust the app with their identity and their payments.
```

### SWR-APP-142 Open-source notices in the settings

The app shall show, from its settings, the open-source software that it contains, with the name, version and full licence text of each package and native library.

```req
id: SWR-APP-142
title: Open-source notices in the settings
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-169
sources: D-107
verification: test
rationale: The licence texts carry the copyright notices that the licences require in every copy, and a list generated from the build stays complete when dependencies change.
```

## 20. Moments, checks and the plan

The book shows the moments by test area (SWR-APP-047), and Din plan shows them in the plan's order. A moment opens its lesson, and the lesson ends with its check. Provklar, the moment, the lesson, the check, the plan and the likely score are defined in the SyRS, section 5. The approved chart of the next step, in `docs/03-system/flowcharts/04-home`, shows how the plan chooses (D-153, D-155).

### SWR-APP-159 The lesson

The app shall show a moment's lesson in the order of the package data on the device: its headings, its paragraphs with their points, rows and source references, its pictures, its road signs, and what to remember.

```req
id: SWR-APP-159
title: The lesson
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-043, SYS-215
sources: D-152, D-241
verification: test
rationale: The lesson explains the moment in Teoriproffs' own words, and each paragraph shows where its facts come from. A cited provision opens its wording, as in an explanation (SWR-APP-011). Headings, points and rows take the place of long texts, so that a tired learner finds the way back (D-241).
```

### SWR-APP-160 Lesson read aloud

The app shall offer a read-aloud control in a lesson, which reads the lesson's text in the content language shown, with the voices of SWR-APP-065 and SWR-APP-066.

```req
id: SWR-APP-160
title: Lesson read aloud
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-202
sources: D-146, ADR-006
verification: test
rationale: A lesson read aloud helps learners with dyslexia or limited reading skills, and it can be heard like an audiobook (D-146).
```

### SWR-APP-161 Feedback in a check

The app shall show after each answer of a check whether it was right, with the explanation of the right answer.

```req
id: SWR-APP-161
title: Feedback in a check
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-208
sources: D-152
verification: test
rationale: The learner learns from a mistake in the check at once, as in practice.
```

### SWR-APP-162 Check without the lesson

The app shall let the learner start the check of any moment from the moment's row in the book and in Din plan, without opening its lesson.

```req
id: SWR-APP-162
title: Check without the lesson
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-210
sources: D-155
verification: test
rationale: A learner who already knows a moment shows it and goes on (D-155).
```

### SWR-APP-163 State from the check

The core shall set a moment's state from the learner's latest check of it: understood when every answer was right, partly understood when at least half of the answers were right, not understood when fewer than half were right, and not done before the first check.

```req
id: SWR-APP-163
title: State from the check
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-209
sources: D-152, D-155
verification: test
rationale: With four questions, four right is understood, two or three right is partly understood, and none or one right is not understood (D-155).
```

### SWR-APP-164 State shown

Wherever the app lists a moment, it shall show the moment's state as a symbol whose shape tells the state, full in green for understood, half in orange for partly understood, a quarter in red for not understood and empty in grey for not done, and shall give the screen reader the word of the state.

```req
id: SWR-APP-164
title: State shown
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-209, SYS-062
sources: D-152, D-157
verification: test
rationale: The PO chose the colours (D-152), and asked that symbols replace long texts in the rows (D-157). The shape makes the state clear without the colour (WCAG 2.2, 1.4.1), the screen reader reads its word (WCAG 2.2, 1.1.1), and the end of Boken explains the symbols (SWR-APP-184).
```

### SWR-APP-165 Din plan's road

The app shall show on Din plan the road of the plan: the number of moments understood, partly understood and not understood, the moment of now with its test area and its minutes, the next four moments that are not done in the order of SWR-APP-166 with their test areas, the number of moments after them, and the test day.

```req
id: SWR-APP-165
title: Din plan's road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-207
sources: D-148, D-155, D-166
verification: test
rationale: The road shows how far the learner has come and what comes next, as the approved design of S32 shows it (D-166): the moments behind the car counted by their states, the car at the moment of now, the next moments by name, and the rest counted, so that the road fits a phone. Alla moment shows every moment with its state.
```

### SWR-APP-166 Order of the plan

The core shall order the moments that are not done by the plan's order, and from the learner's 20th answer (SWR-APP-175) on, first by the expected share of correct answers of their test area (SWR-APP-032), lowest first, and then by the plan's order. It shall compute the order at the first start of each day and keep it for the day.

```req
id: SWR-APP-166
title: Order of the plan
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-207
sources: D-153, D-155, D-201
verification: test
rationale: The approved chart of the next step lets the order follow the learner's level and answers, the weakest area first (D-153). The order of the content starts with what a beginner needs first and mixes the test areas (D-009, D-155). An order that holds for the day keeps the road still while the learner studies.
```

### SWR-APP-167 Moment of now

The core shall take as the moment of now the first moment that is not done in the order of SWR-APP-166, and when every moment is done, the first moment in the plan's order that is partly understood or not understood, or else the moment whose knowledge points have the lowest mean mastery estimate.

```req
id: SWR-APP-167
title: Moment of now
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-207, SYS-211
sources: D-153, D-155
verification: test
rationale: The plan goes through the new moments first and comes back to the gaps when every moment is done, as the approved chart of the next step says (D-153, D-155).
```

### SWR-APP-168 Starting the moment of now

When the learner starts the moment of now, the app shall open its check if the learner gave the level "studied some" or "test soon" and the check is not done, and its lesson otherwise.

```req
id: SWR-APP-168
title: Starting the moment of now
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-210, SYS-211, SYS-179
sources: D-140, D-155
verification: test
rationale: A learner who has studied shows first what they know, and reads the lesson when the check shows a gap. A beginner reads the lesson first (D-155).
```

### SWR-APP-169 Next step

When no exam simulation is in progress and the learner has taken the first step (SWR-APP-158), the core shall propose as the next step the first of these that applies: the warm-up (SWR-APP-180) on the planned test day; the exam simulation that the level asks for (SWR-APP-319); the warm-up after 14 days or more without a session; the practice of the missed questions of the latest exam simulation, answered wrong or left without an answer, wherever the learner started it, while that practice is not done; as one step, the checks of the moments of those questions whose state is other than understood, while any of them has not been done since that exam simulation; 10 questions, those due for repetition first, when the learner is provklar; when the learner has not studied that day, the first moment in the plan's order whose latest check, done before that day, showed it not understood, with its lesson, and otherwise 10 of the weak questions (SWR-APP-204) when there are at least 10; an exam simulation in the exam training, which is when the planned test day is 14 days away or less, the likely score has reached the pass mark or every moment has been checked; and otherwise the moment of now.

```req
id: SWR-APP-169
title: Next step
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-211, SYS-220
sources: D-148, D-153, D-155, D-165, D-167, D-184
verification: test
rationale: Home shows the next step with Börja (D-148). The plan reads all of the learner's data after every step and goes to the weakest spot first (D-167). The mistakes of an exam simulation come first wherever the learner took it, and the checks of the moments behind them show whether the learner has understood the rule and not only the answer (D-165). A day starts with what the learner has not understood and then goes on with new moments, so that the plan mends the gaps without standing still (D-167).
```

### SWR-APP-170 Reason for the next step

The app shall show with the next step on Home the reason for the case of SWR-APP-169 that chose it, and for the moment of now the reason why it is the moment of now: the first moment of the plan, the plan's order before the learner's 20th answer, the weakest test area, or the order of the test areas by their expected share of correct answers (SWR-APP-166).

```req
id: SWR-APP-170
title: Reason for the next step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-212
sources: D-155, D-167, D-172
verification: test
rationale: Home's Börja starts the step of now of today's session, so Home gives the reasons that the plan has for its steps (D-167, D-170), each in a short text of its own in the UX specification, such as "Trafikregler är ditt svagaste område." (D-172). A rule answered unevenly and the lowest mastery no longer choose the moment of now since D-167.
```

### SWR-APP-171 Provklar

The core shall count the learner as provklar when the learner has the answers that SWR-APP-033 requires for the readiness estimate and the readiness estimate is at least 0.9.

```req
id: SWR-APP-171
title: Provklar
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-211, SYS-222
sources: D-153, D-155
verification: test
rationale: Provklar means that the learner would pass the test 9 times in 10, with the answers that the estimate needs, as the approved chart of the next step says (D-153).
```

### SWR-APP-172 Forecast of provklar

From the learner's third day of study, the core shall forecast the day on which the learner will be provklar as the day on which the lower end of the likely score's range reaches the pass mark if it goes on rising as it rose over the last 14 days, and it shall give no forecast while that end has not risen over the last 14 days.

```req
id: SWR-APP-172
title: Forecast of provklar
type: functional
status: deprecated
priority: should
phase: pilot
parents: SYS-213, SYS-225
sources: D-153, D-155, D-167
verification: test
rationale: The lower end of the range reaches the pass mark when the chance to pass reaches 9 in 10. The forecast followed the learner's pace and how fast the score rose (D-153). Deprecated by D-167: the plan never forecasts.
```

### SWR-APP-173 Study time

The core shall count as study time the time in which the app shows a lesson, a check, a practice session, a road sign practice, an exam simulation, the review of an exam simulation or a traffic situation in the foreground, and shall stop counting after 3 minutes without a touch until the next touch.

```req
id: SWR-APP-173
title: Study time
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045, SYS-223
sources: D-155, D-165
verification: test
rationale: The daily goal and the minutes of today need the minutes that the learner really studies, and a phone left on the table must not count (D-155). The road signs and the review of an exam are study too, and Din vecka shows them (D-165).
```

### SWR-APP-174 Likely score

The core shall estimate the likely score of an exam simulation as the expected number of correct answers of the exam's scored questions, with the range in which the score falls with 80 % probability, from the same mastery estimates and exam results as the readiness estimate (SWR-APP-031).

```req
id: SWR-APP-174
title: Likely score
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-214
sources: D-153, D-155
verification: test
rationale: The likely score and the chance to pass come from one estimate, so the chance to pass is the share of the range at or above the pass mark (D-153).
```

### SWR-APP-175 Likely score shown

The app shall show the likely score with its range once the learner has given 20 answers to questions of the package, and shall otherwise show how many more answers are needed, or in the free version that Hela vägen shows the score. Every answer shall count, also a new one to a question that the learner has answered before, except in the free version, where each question shall count once.

```req
id: SWR-APP-175
title: Likely score shown
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-214
sources: D-155, D-193, D-201
verification: test
rationale: The range is wide while the score rests on few answers and narrows with more, so the score is honest from the 20th answer (D-153, D-155). The PO answered 16 questions and the app said 11, because it counted different questions, so now every answer counts (D-201). The free version of car B has 15 questions, so it never counts down to a score that it cannot show, however often the learner answers them (D-193).
```

### SWR-APP-176 Practice of a moment

After the check of a moment, the app shall offer a practice session with the questions of the moment's knowledge points.

```req
id: SWR-APP-176
title: Practice of a moment
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-216
sources: D-155
verification: test
rationale: The questions of the moment train what the lesson taught, in the form of the test (D-155).
```

### SWR-APP-177 End of a check

At the end of a check, the app shall show the moment's new state and, when the state is partly understood or not understood, offer to read the lesson and to take the check again.

```req
id: SWR-APP-177
title: End of a check
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-208, SYS-209
sources: D-152
verification: test
rationale: The learner sees at once what the check showed, and a gap leads back to the lesson (D-152).
```

### SWR-APP-178 Check answers as events

The app shall store each answer of a check as an immutable answer event marked as a check answer, and shall upload it as it uploads the other answer events (SWR-APP-078).

```req
id: SWR-APP-178
title: Check answers as events
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-209, SYS-067
sources: ADR-001
verification: test
rationale: The states of the moments are computed from events, so they follow the learner to every device, as the answers to questions do (ADR-001, principle 3).
```

### SWR-APP-179 Check answers outside the estimates

The core shall leave the answers of checks out of the mastery estimates, the readiness estimate, the likely score and the progress per test area.

```req
id: SWR-APP-179
title: Check answers outside the estimates
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-208
sources: D-152
verification: test
rationale: The check questions are about a lesson and are no part of the question bank, so they must not change what the estimates say about the test (D-152).
```

### SWR-APP-180 Warm-up

The core shall fill a warm-up with 10 questions whose latest answer was right, those due for repetition first.

```req
id: SWR-APP-180
title: Warm-up
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-218
sources: D-153, D-155
verification: test
rationale: On the test day, new questions only make the learner unsure, and after a break, questions that the learner knew bring them back (D-153).
```

### SWR-APP-181 What to bring on the test day

On the planned test day, the app shall show with the warm-up what the learner must bring to the test.

```req
id: SWR-APP-181
title: What to bring on the test day
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-218
sources: D-153
verification: test
rationale: Nobody takes the test without what Trafikverket asks for, such as a valid ID, so the approved chart of the next step reminds of it on the day (D-153).
```

### SWR-APP-182 First result

After the learner's 20th answer (SWR-APP-175), the app shall show where the learner stands: the likely score with its range against the pass mark, the expected share of correct answers of each test area against the pass mark, the number of rules that the learner has answered unevenly, and the daily goal. A rule is answered unevenly when the latest answers to the questions of its knowledge point are both right and wrong.

```req
id: SWR-APP-182
title: First result
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-217
sources: D-153, D-155, D-172, D-201
verification: test
rationale: "Här står du" is the first picture of where the learner stands, free for every learner, as the approved chart of the next step says (D-153). The pilot takes no payments, so no offer follows it (D-145). The content names no rule apart from its moment, so the sheet gives their number (D-172).
```

### SWR-APP-183 Free moments

Without a valid entitlement to a package, the app shall open the lessons and checks of the first three moments of the package's plan, and show every other moment as locked.

```req
id: SWR-APP-183
title: Free moments
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-219
sources: D-156, D-193
verification: test
rationale: The first three moments show a new learner what Boken is (D-156). A press on a locked moment says what opens it, as every lock does (SWR-APP-262).
```

### SWR-APP-184 The meaning of a state

When the learner taps the state symbol of a moment in Boken, the app shall open a dialog that shows the state's word in a head of the state's colour, the moment's name, the result of its latest check, the meaning of the state and the questions answered wrong in the latest check without their right answers, and that offers to start the check and, unless the moment is understood, to read its lesson.

```req
id: SWR-APP-184
title: The meaning of a state
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-209
sources: D-157, D-159
verification: test
rationale: A row shows the state as a symbol only (SWR-APP-164). A tap on the symbol tells a learner who wonders what it means where the symbol is, and what to practise, which the PO chose over the symbols explained at the end of Boken (D-159). The right answers stay out, so that the learner reads the lesson before the next check.
```

### SWR-APP-185 Check at the end of a lesson

The app shall enable the button that starts the check at the end of a lesson only when the learner has scrolled to the end of the lesson, or at once when the lesson fits on the screen, and until then shall show in the button how much of the lesson the learner has read and why the button is not enabled.

```req
id: SWR-APP-185
title: Check at the end of a lesson
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-208
sources: D-160
verification: test
rationale: The check is about the lesson, so the learner reads it to the end first, and a button that shows how far there is to go does not leave the learner wondering why it does not work (D-160). A learner who wants the check without the lesson starts it from the moment's row (SWR-APP-162).
```

### SWR-APP-186 Sources of a paragraph

Under each paragraph of a lesson that has sources, the app shall name each of them once, by its short name where the package data gives one and otherwise by its name, followed by the paragraph's sections of that source, each of which opens the wording of its provision.

```req
id: SWR-APP-186
title: Sources of a paragraph
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-215
sources: D-152, D-160
verification: test
rationale: The long names of laws and regulations made a lesson dense, so a short name and one quiet line per source keep the text in front (D-160). The wording that a section opens shows the full name (SWR-APP-011).
```

### SWR-APP-610 What the numbers of a picture stand for

Under a picture of a lesson, the app shall show each number that the package data explains, with what it stands for.

```req
id: SWR-APP-610
title: What the numbers of a picture stand for
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-043
sources: D-241
verification: test
rationale: A picture has numbers and no words, so the same picture serves every language. The learner finds the number in the picture and reads what it is.
```

### SWR-APP-611 Advice in a lesson

The app shall mark each paragraph of a lesson that the package data marks as advice with the word "Råd" in the line of its sources.

```req
id: SWR-APP-611
title: Advice in a lesson
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-215
sources: D-230, D-241
verification: test
rationale: The learner sees what the law demands and what is only wise. An examiner asks for the first, and life for both (D-230).
```

### SWR-APP-612 Road signs in a lesson

The app shall show each road sign of a lesson with its picture, its name and its meaning, and open the sign's sheet in Vägmärken with one tap.

```req
id: SWR-APP-612
title: Road signs in a lesson
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-043, SYS-041
sources: D-241
verification: test
rationale: A sign means the same in the lesson as in Vägmärken, where the learner reads more about it and practises it.
```

### SWR-APP-613 Picture of a check question

The app shall show the picture of a check question above the question's text.

```req
id: SWR-APP-613
title: Picture of a check question
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-208
sources: D-176, D-181, D-241
verification: test
rationale: The real test shows the picture first, and every check question has a picture of its own (SWR-CMS-102).
```

### SWR-APP-614 Picture that the app does not have

In place of a picture of the book that the app does not have, the app shall show the picture's text alternative.

```req
id: SWR-APP-614
title: Picture that the app does not have
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-043
sources: D-241
verification: test
rationale: The content may be newer than the app. The text alternative says what the picture shows, so the learner misses no fact.
```

### SWR-APP-240 Moments understood in Teorikunskap

Teorikunskap shall show in its card on top how many of the package's moments the learner has understood out of all its moments, as a figure and as a bar that is full when every moment is understood.

```req
id: SWR-APP-240
title: Moments understood in Teorikunskap
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-209
sources: D-183
verification: test
rationale: The bar grows with each moment the learner understands, as the card on top of Övning grows with the answers, so that Teorikunskap shows how far the learner has come, as the PO asked on 2026-12-22.
```

## 21. Today's session and the plan follower

Din plan gives the learner today's session and says every day whether the plan holds (D-165). Today's session and the plan follower are defined in the SyRS, section 5. The chart of the plan, in `docs/03-system/flowcharts/04-home`, shows how they work.

### SWR-APP-187 Today's session

The core shall plan today's session as at most 4 steps: the next step (SWR-APP-158, SWR-APP-169), and after it each step that SWR-APP-169 would propose once the steps before it were done and had gone well, so that their checks showed their moments understood and their questions were answered right. It shall plan the next step whatever its minutes when the learner has not studied that day or when the step is the exam simulation that the level asks for (SWR-APP-319), and any other step only while the study time of the day and the minutes of the planned steps (SWR-APP-188) are below the daily goal and the step takes them at most 5 minutes over it. On the planned test day, it shall plan the warm-up (SWR-APP-180) alone. It shall plan again after each step, and today's session is done when it plans no step.

```req
id: SWR-APP-187
title: Today's session
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045, SYS-224
sources: D-165, D-166, D-167
verification: test
rationale: Today's session tells the learner what the plan asks today and how long it takes (D-165). A step is planned as if it went well, so that the session does not grow from a gap that has not shown, and the session is planned again after each step. The first step of a day is never cut, so a day that starts with an exam simulation is that exam. After it, a step comes only when it fits, so that the session is done when the next step would take the day far over the goal, and the test day starts calm with the warm-up (D-166).
```

### SWR-APP-188 Minutes of a step

The core shall estimate the minutes of a step from 6 minutes for a lesson, 2 minutes for a check, half a minute for each question of a practice session or a warm-up, and the time limit of an exam simulation, and for each of these kinds of which the learner has done at least 3 in the last 14 days, from the learner's mean study time of that kind instead. A moment takes the minutes of its lesson, unless the learner starts the moment with its check (SWR-APP-168), of its check and of its questions.

```req
id: SWR-APP-188
title: Minutes of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-165
verification: test
rationale: The plan needs the length of each step to fill the daily goal (D-165). The defaults are estimates that the simulation of the plan tests (TC-APP-146), and the learner's own times replace them as soon as there are three of a kind.
```

### SWR-APP-189 Minutes left in the plan

The core shall estimate the minutes left in the plan as the sum of: 35 minutes for each of the last 14 days before the planned test day, or for every day left when fewer are left; the minutes (SWR-APP-188) of each moment whose check has shown a gap, with its lesson; the minutes of a question for each weak question (SWR-APP-204); and, outside the exam training (SWR-APP-169), the minutes of each moment not done.

```req
id: SWR-APP-189
title: Minutes left in the plan
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045, SYS-224
sources: D-165, D-167
verification: test
rationale: The daily goal comes from the work that the learner's data shows is left (D-167): the gaps that the checks have shown, the questions answered wrongly or weakly, and before the exam training the moments not done. The last 14 days are exam training: an exam simulation, its mistakes and the checks behind them, about 35 minutes a day (D-165). In the exam training, the exams and their follow-up take the place of the moments not done.
```

### SWR-APP-190 Today's session shown

The app shall show today's session on Din plan, with each step's name, what it holds and its minutes, the steps done today as done, a moment with the state that its check gave, the study time of the day against the daily goal, and a button that starts the first planned step. While today's session is not done and the step that would follow its planned steps is an exam simulation, it shall say that the exam comes the next day, with its minutes. Once today's session is done (SWR-APP-187), it shall say so, with the next step for a learner who wants more. On the planned test day, it shall show the warm-up without the daily goal.

```req
id: SWR-APP-190
title: Today's session shown
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-045
sources: D-165, D-166
verification: test
rationale: The learner sees the whole day at once and starts it with one button at the bottom, where every page has it (D-162, D-165). A step done shows what its check gave, so that the learner sees at once what needs care, and an exam simulation, the longest step, is told a day ahead (D-166). A learner who wants more may go on, as the chart of the next step says (D-153). On the test day only a calm start counts, not the minutes.
```

### SWR-APP-205 Steps done today folded

When two or more steps are done today, the app shall show them in today's session as one row that gives their number and how many checks gave each state, and that shows the steps done, each as SWR-APP-190 shows it, while the learner has opened it with a tap. The row shall be closed each time Din plan comes into view.

```req
id: SWR-APP-205
title: Steps done today folded
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-045
sources: D-169
verification: test
rationale: On a long day the steps done would fill the card, so that what comes next falls out of sight (D-169). One row keeps the card short and still says what the day gave, and the steps stay one tap away.
```

### SWR-APP-206 Sheet of a step

When the learner taps a planned step of today's session or a moment on Din plan's road that is not understood, the app shall show a sheet with the drawing of the part where the step is done, the step's name, what it holds, its minutes and its reason (SWR-APP-207), with a button that starts that step and a button that closes the sheet.

```req
id: SWR-APP-206
title: Sheet of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-170
verification: test
rationale: A learner who taps a step wants to know what it is and why it comes today (D-170). The sheet answers both, and its button starts the step that the learner chose, also before the step of now, since the plan guides and the learner chooses. A sheet rather than a start keeps a tap by mistake from starting a whole exam.
```

### SWR-APP-207 Reason of a step

The app shall give each planned step of today's session the reason that the plan has it: for a moment, its test area as the learner's weakest while the plan ranks the moments by test area, the plan's order before that, and what its latest check showed once it has one; for the practice of an exam's mistakes and for the checks of their moments, the day of that exam; for an exam simulation, that it is like the test and that its mistakes become the next step; and for the questions from all test areas, the warm-up, the repetition and the weak questions, what each step is for.

```req
id: SWR-APP-207
title: Reason of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-167, D-170
verification: test
rationale: The plan follows the learner's data (D-167), and the reason says which data put the step in today's session, so that the plan reads as made for the learner. Each reason states facts and never forecasts.
```

### SWR-APP-208 Facts of a step

The sheet of an exam simulation shall show the number of questions of the package's exam, how many of them are scored, its time limit and its pass mark. The sheet of the practice of an exam's mistakes shall show how many of its questions belong to each test area, the most first, and a link that opens those questions in the review of that exam (SWR-APP-021).

```req
id: SWR-APP-208
title: Facts of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-170
verification: test
rationale: A whole exam is the longest step, so the learner sees what it takes before it starts. The mistakes of an exam are numbers until the learner sees where they came from and which questions they are, which the PO asked for on 2026-12-22 (D-170).
```

### SWR-APP-209 Steps done today opened

When the learner taps a moment whose check was done today in today's session, the app shall show what its state means as SWR-APP-184 describes it. When the learner taps an exam simulation submitted today, the app shall open its review (SWR-APP-021).

```req
id: SWR-APP-209
title: Steps done today opened
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-159, D-170
verification: test
rationale: A step done answers a tap with what it gave, in the place that already shows it: the meaning of a moment's state, with the questions missed, as in Teorikunskap (D-159), and the review of an exam, as in Prov (D-170).
```

### SWR-APP-210 Pages of the plan

The app shall offer on Din plan four pages, each with what it holds: Alla moment with the number of moments and test areas, Framsteg with the likely score or the answers left before it, Dina fel with the number of questions whose latest answer was wrong, and Sparade frågor with the number of saved questions. A page without questions shall not open.

```req
id: SWR-APP-210
title: Pages of the plan
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-166
verification: test
rationale: The plan leads to the pages that it draws on, as the approved design of S32 shows them (D-166): every moment in Teorikunskap, the progress, the mistakes and the saved questions, each with the number that says whether it is worth a visit.
```

### SWR-APP-211 Today's minutes on Home

The app shall show on Din plan's door on Home the study time of the day against the daily goal (SWR-APP-050, SWR-APP-173), that the day is done once the study time of the day reaches the goal, and that the test is that day on the planned test day.

```req
id: SWR-APP-211
title: Today's minutes on Home
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-220
sources: D-165, D-172
verification: test
rationale: The learner sees from Home how far the day has come, on the plan's own door, so that the foot keeps only the next step and Börja, as the PO approved it (D-172). The test day has no daily goal (D-165).
```

### SWR-APP-191 Phase

The core shall set the learner's phase as the first of these that applies: the test day, on the planned test day; getting started, before the learner's 20th answer (SWR-APP-175); keeping in form, when the learner is provklar; exam training, when the planned test day is 14 days away or less, the likely score has reached the pass mark or every moment has been checked; and the moments otherwise.

```req
id: SWR-APP-191
title: Phase
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-207, SYS-211
sources: D-165, D-167, D-201
verification: test
rationale: The phases tell the learner where the steps of SWR-APP-169 come from, in the order in which they come (D-165). The UX specification gives their Swedish names: Kom igång, Momenten, Provträning, Håll formen and Provdagen.
```

### SWR-APP-192 Phase shown

The app shall show on Din plan the name of the learner's phase, what the learner does in it, and its place among the five phases.

```req
id: SWR-APP-192
title: Phase shown
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-207
sources: D-165
verification: test
rationale: The learner sees where they are on the way to the test and what comes next (D-165).
```

### SWR-APP-193 Plan status

The core shall set the plan's status to paused when the learner has studied on an earlier day but not today or on the 3 days before, and to none otherwise. It shall set it again at the first start of each day and after each step.

```req
id: SWR-APP-193
title: Plan status
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-220
sources: D-165, D-167
verification: test
rationale: The plan says what holds now and never forecasts, so of the statuses of D-165 only the pause stays (D-167). A plan that follows the learner's data also notices when no data comes. The UX specification gives its Swedish name, Paus.
```

### SWR-APP-194 Head of Din plan

The app shall show as the title of Din plan the first of these that applies: a wish of good luck on the planned test day; that the learner is provklar; the planned test date; and that the learner has no test date. Under the title that the learner is provklar, it shall show the day since when. When the plan is paused, it shall show under the title the status Paus in the colour of its meaning (SWR-APP-203), with at most two short sentences that state the last day of study and the minutes of today's session. It shall show no forecast of when the learner will be provklar and no judgement of whether the learner will make the test.

```req
id: SWR-APP-194
title: Head of Din plan
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-220
sources: D-165, D-166, D-167, D-168
verification: test
rationale: The head says what holds now, in facts and never as pressure (D-165). It never forecasts and never advises the learner against taking the test, because whether to take it is up to the learner (D-167). Two short sentences read at a glance (D-166).
```

### SWR-APP-195 Suggest moving the test

When the plan's status becomes out of reach, the app shall suggest once for each planned test date moving the test to the day of the forecast of provklar or later, with the forecast and the minutes a day that the planned test date needs, and shall open the change of the test date (SWR-APP-049) when the learner accepts.

```req
id: SWR-APP-195
title: Suggest moving the test
type: functional
status: deprecated
priority: should
phase: pilot
parents: SYS-221
sources: D-165, D-167
verification: test
rationale: Once is enough: the status kept the action to move the test, and the learner who kept the date was not asked again until the date changed (D-165). Deprecated by D-167: the plan never advises the learner against taking the test, and the idea waits on the shelf (WP-144).
```

### SWR-APP-196 Suggest a test date

Without a planned test date, when the learner is provklar (SWR-APP-171), the app shall suggest on Din plan booking the test, and shall open the setting of the test date (SWR-APP-049) when the learner accepts.

```req
id: SWR-APP-196
title: Suggest a test date
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-222
sources: D-165, D-167
verification: test
rationale: A learner who is provklar would pass the test 9 times in 10, so it is time to book, and the plan says so without a forecast (D-167).
```

### SWR-APP-197 Study time by part

The core shall sum the study time (SWR-APP-173) of each day by the part of the app that the activity belongs to, wherever the learner started it: a lesson or a check to Teorikunskap; a practice session, a warm-up, and the practice of mistakes or of saved questions to Övning; a road sign practice to Vägmärken; an exam simulation and its review to Prov; and a traffic situation to Simulator.

```req
id: SWR-APP-197
title: Study time by part
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-223
sources: D-165
verification: test
rationale: The learner sees which parts the time went to (D-165). The time follows what the learner did, not the door that started it, so a lesson that Din plan starts counts as Teorikunskap, and Din plan has no time of its own. In the pilot the sums stay on the device, and from the launch they follow the account with the session events (SWR-APP-110).
```

### SWR-APP-198 Din vecka

The app shall show on Din plan, as "Din vecka", the study time of each of the last 7 days, today last, as a bar in minutes made of the study time of each part in the part's colour, with the daily goal as a line across the bars and the study time of the 7 days in hours and minutes.

```req
id: SWR-APP-198
title: Din vecka
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-223
sources: D-165
verification: test
rationale: The PO asked for a graph of how active the learner is, split by the doors where the time went (D-165). Each part has a colour of its own that no other part shares (D-148).
```

### SWR-APP-199 Din vecka in words

The app shall give under Din vecka the study time of the 7 days in each part in words, such as "Teorikunskap 1 h 10 min", and shall give each day's bar a label for the screen reader with the day, its study time and its study time in each part.

```req
id: SWR-APP-199
title: Din vecka in words
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-223, SYS-062
sources: D-165
verification: test
rationale: Colour must not be the only way to tell the parts apart, and a chart needs a text alternative (WCAG 2.2 success criteria 1.4.1 and 1.1.1, SYS-062).
```

### SWR-APP-200 Earlier weeks

The app shall let the learner step Din vecka back 7 days at a time to the 7 days that hold the learner's first day of study, and forward again to the last 7 days.

```req
id: SWR-APP-200
title: Earlier weeks
type: functional
status: implemented
priority: could
phase: pilot
parents: SYS-223
sources: D-165
verification: test
rationale: The weeks before show the learner how the activity has grown, as a log of the study (D-165).
```

### SWR-APP-201 Reminder offer

The first time that today's session is done (SWR-APP-187), the app shall ask the learner once whether to get a daily reminder at the time when the learner began to study that day, rounded to the nearest quarter of an hour, and shall ask the operating system for the permission to notify only when the learner says yes.

```req
id: SWR-APP-201
title: Reminder offer
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-046
sources: D-165, D-166
verification: test
rationale: After a whole session, the learner knows what the plan asks and has shown when they study, so the question makes sense then, as the PO asked: after the first finished session (D-165, D-166). Only a learner who wants reminders gets the operating system's question.
```

### SWR-APP-202 Reminder setting

The app shall let the learner turn the study reminders on and off and set their time in the settings, and when the operating system does not let the app notify, shall say so there and open the app's notification settings in the operating system on a tap.

```req
id: SWR-APP-202
title: Reminder setting
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-046
sources: D-165
verification: test
rationale: The PO asked that the reminders are a setting (D-165). The reminder time is one of the settings that the API stores (SWR-API-068).
```

### SWR-APP-204 Weak questions

The core shall count as weak, among the questions of the package that the learner has answered, those whose latest answer was wrong, the oldest such answer first, and then those whose mastery estimate is below the threshold of SWR-APP-025, the lowest first.

```req
id: SWR-APP-204
title: Weak questions
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-220
sources: D-167
verification: test
rationale: The plan goes to the weak spots first (D-167). A wrong answer is a weak spot until the learner answers the question right, and a question answered right whose mastery is still low is one too. A question answered right that is only due for repetition is not: the warm-up and the steps of a learner who is provklar repeat those (SWR-APP-169, SWR-APP-180).
```

### SWR-APP-256 The test day on Din plan

With a planned test date, Din plan (S32) shall show its day on the leaf of a calendar beside the title, and shall open the calendar of the test date when the learner taps it, until the test day.

```req
id: SWR-APP-256
title: The test day on Din plan
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-045
sources: D-185
verification: test
rationale: The plan's title names the day, so the learner changes the day where they read it (D-185, SWR-APP-049).
```

### SWR-APP-257 Haptics of an exam

In an exam simulation, the app shall give one haptic when the learner chooses an option, the same for every option, and another one when the learner presses a button at the top or at the bottom of its pages, on its overview, in its sheets or in its popup, the same for all of them and also in the review of the exam, unless the learner has turned haptics off.

```req
id: SWR-APP-257
title: Haptics of an exam
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-014
sources: D-186, D-187, D-188
verification: test
rationale: The learner feels each step of the exam, and the haptics do not tell whether an answer is right (D-186, SWR-APP-015).
```

### SWR-APP-258 Question about an exam in progress

When the app opens or returns from the background while an exam simulation has time left and its page is not open, the app shall show the learner how many of its questions have an answer and the time left, and let the learner go on with it or leave it for later.

```req
id: SWR-APP-258
title: Question about an exam in progress
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-015, SYS-016
sources: D-188
verification: test
rationale: The time of an exam goes on without the learner, who may have opened the app for something else (D-188).
```

### SWR-APP-259 Message that the time of an exam is over

When the app has submitted an exam simulation at its time limit (SWR-APP-017) while the page of the exam was not open, the app shall tell the learner so without saying whether they passed, and let the learner open the result or close the message.

```req
id: SWR-APP-259
title: Message that the time of an exam is over
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-015
sources: D-188
verification: test
rationale: The learner knows what happened to the exam, and chooses when to see the result (D-188).
```

### SWR-APP-260 One window at a time

The app shall open a window that comes by itself only when no window has been open for 500 ms, and the one about an exam simulation (SWR-APP-258, SWR-APP-259) before the others: the first result (SWR-APP-182), the end of an access (SWR-APP-144), what the free version holds (SWR-APP-265), what is used up (SWR-APP-264), the survey (SWR-APP-120) and the reason after a break (SWR-APP-121).

```req
id: SWR-APP-260
title: One window at a time
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-015, SYS-120, SYS-121, SYS-174
sources: D-188, D-193
verification: test
rationale: An iPhone shows one window at a time, so a second one would never appear (D-188).
```

### SWR-APP-261 Haptics of buttons and choices

The app shall give one haptic, the same on every page, when the learner presses a button, an icon, a row or a link, and another one, the same for every option, when the learner chooses an option that is not chosen already, except where Svara gives the haptic of an answer (SWR-APP-226) and while the learner has turned haptics off (SWR-APP-227).

```req
id: SWR-APP-261
title: Haptics of buttons and choices
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-001
sources: D-190
verification: test
rationale: Every press feels the same wherever the learner is, and a choice feels like a choice, as in an exam simulation (D-190, SWR-APP-257).
```

## 22. Settings

### SWR-APP-316 Settings with what holds now

The settings shall show each setting that the learner can change in a row of its own, with what holds now.

```req
id: SWR-APP-316
title: Settings with what holds now
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234
sources: D-206, D-207
verification: test
rationale: The learner sees every value without opening anything, and only what they want to change opens in a sheet.
```

### SWR-APP-317 A change holds at once

When the learner changes a setting, the app shall apply the change everywhere at once, without a button that saves it, also without a connection.

```req
id: SWR-APP-317
title: A change holds at once
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234
sources: D-206, D-207
verification: test
rationale: Nothing is lost when the learner closes a sheet by a swipe, by Back or outside it.
```

### SWR-APP-318 Settings without an account

While nobody is signed in, the settings shall offer the sign-in in the place of the learner's card, and shall leave out the answers of the first questions and the account.

```req
id: SWR-APP-318
title: Settings without an account
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234, SYS-080
sources: D-206, D-207
verification: test
rationale: The answers belong to an account (SWR-APP-154), and everything else in the settings works without one.
```

### SWR-APP-319 Whole exam for "test soon"

When the learner changes the level to "test soon", the core shall propose an exam simulation as the next step until the learner has submitted one after the change, except on the planned test day.

```req
id: SWR-APP-319
title: Whole exam for "test soon"
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-211, SYS-179
sources: D-206, D-207
verification: test
rationale: The choice says "Nästa steg blir ett helt prov." (D-207), also for a learner who has practised for weeks. The first step already does so for a new learner (SWR-APP-158).
```

### SWR-APP-320 The tour again

The settings shall let the learner see the welcome tour again, and shall show themselves again when the learner leaves it.

```req
id: SWR-APP-320
title: The tour again
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234
sources: D-206, D-207
verification: test
rationale: A learner who skipped the tour finds what the app can do. The tour is the one of the first start (SWR-APP-151).
```

### SWR-APP-321 Version of the app

When the learner opens the version in the settings, the app shall show its version and the day when it was last updated, ask the update server for another version, and say what the server answers or that it does not answer.

```req
id: SWR-APP-321
title: Version of the app
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-171, SYS-234
sources: D-125, D-206, D-207
verification: test
rationale: The PO asked for the updates over the air in the settings (D-206). The learner knows whether the app is up to date without waiting for a new launch.
```

### SWR-APP-322 Update from the settings

When the update server has another version, the settings shall say so on the row of the version, and shall let the learner download that version and restart with it there, also while automatic updates are on.

```req
id: SWR-APP-322
title: Update from the settings
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-171
sources: D-125, D-206, D-207
verification: test
rationale: A learner who has said "Inte nu" finds the version again (SWR-APP-147), and one with automatic updates does not have to wait for the next launch.
```

### SWR-APP-323 Question before a sign-out

Before the app signs the learner out from the settings, it shall ask once, and shall say that the study stays with the account and how many answers wait to be sent.

```req
id: SWR-APP-323
title: Question before a sign-out
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234, SYS-067
sources: D-206, D-207
verification: test
rationale: A press by mistake costs a new code, and a learner must not fear for what they have done.
```

### SWR-APP-324 What the account has

The settings shall say that the account has every answer that the app uploads (SWR-APP-078), or how many of them wait to be sent.

```req
id: SWR-APP-324
title: What the account has
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-067, SYS-234
sources: D-206, D-207
verification: test
rationale: The learner knows before a change of phone that nothing is missing. The answers of the checks count here once the app uploads them (SWR-APP-178).
```

### SWR-APP-325 Speed that is heard

When the learner chooses a read-aloud speed, the app shall read a sentence aloud at that speed in the interface language.

```req
id: SWR-APP-325
title: Speed that is heard
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-060
sources: D-206, D-207
verification: test
rationale: A number such as 1.25 says nothing until it is heard.
```

### SWR-APP-326 Own address

When the learner enters the address that they already sign in with as the new one, the app shall say so and send no code.

```req
id: SWR-APP-326
title: Own address
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-078
sources: D-206, D-207
verification: test
rationale: The API would send no code to an address that is taken, and the learner would wait for it.
```

### SWR-APP-348 Free version or Hela vägen

The first row of the settings shall say whether the learner has the free version or access to the package, also without an account.

```req
id: SWR-APP-348
title: Free version or Hela vägen
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-234, SYS-086
sources: D-207, D-208
verification: test
rationale: The learner sees at once what the account has, and the row leads to what Hela vägen has.
```

## 23. Settings of a tester

### SWR-APP-334 Who has the settings of a tester

In a development build without the API's address, the settings of the account haidar@test.se, also once its address has changed, shall lead to the settings of a tester, and those of every other account shall not mention them.

```req
id: SWR-APP-334
title: Who has the settings of a tester
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-137, D-191, D-206, D-207
verification: test
rationale: The other test accounts see what a learner sees.
```

### SWR-APP-335 Nothing for testers in a release

A release build shall contain neither the settings of a tester nor what they change.

```req
id: SWR-APP-335
title: Nothing for testers in a release
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-235
sources: D-137, D-206
verification: test
rationale: Nobody can open the package or move the day in the app that learners have. "pnpm check:licences" builds the app and looks for them.
```

### SWR-APP-336 Free or bought

The settings of a tester shall move the account between the free version and bought access with one press, and shall keep its answers and its purchases.

```req
id: SWR-APP-336
title: Free or bought
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-095
sources: D-206, D-207
verification: test
rationale: The PO asked for it: both sides of a lock are tested on the same study.
```

### SWR-APP-337 Time left

The settings of a tester shall let the tester choose that bought access lasts until its last day, has 7 days left or has ended.

```req
id: SWR-APP-337
title: Time left
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-086
sources: D-206, D-207
verification: test
rationale: The popup of the last days (SWR-APP-108) and the end of the access are seen without waiting for months.
```

### SWR-APP-338 Made-up purchase

The settings of a tester shall let the tester make up a purchase of 1, 3 or 12 months that is paid, waits for approval or is refunded, and shall open its receipt.

```req
id: SWR-APP-338
title: Made-up purchase
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-233
sources: D-206, D-207
verification: test
rationale: The PO asked to see a receipt without the whole way through the offer. The ends without a receipt stay in the purchase itself (SWR-APP-315).
```

### SWR-APP-339 Jump to a moment

The settings of a tester shall put the account at the first start, the first day, two weeks in, provklar, the planned test day or the day after it, with the answers, checks, exam simulations and traffic situations that such a learner has.

```req
id: SWR-APP-339
title: Jump to a moment
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: The whole way from the first start to the day after the real test takes a minute to walk (D-206).
```

### SWR-APP-340 Question before a jump

Before a jump, the app shall list what it will hold and say that this replaces what the account has done on the device.

```req
id: SWR-APP-340
title: Question before a jump
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: The tester knows what to look for, and never loses an own study by mistake.
```

### SWR-APP-341 Other accounts during a jump

A jump shall leave what every other account has done on the device as it is.

```req
id: SWR-APP-341
title: Other accounts during a jump
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-096
sources: D-206, D-207
verification: test
rationale: The three test accounts share a phone (D-191), and each has a study of its own (SWR-APP-268).
```

### SWR-APP-342 Day of the app

The settings of a tester shall move the day that the whole app goes by forward: to the next day, to a week later or to a day in the calendar.

```req
id: SWR-APP-342
title: Day of the app
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: The plan, the repetitions, the access and the test day all follow the day. It never goes back, because answers from a day that has not come would confuse the plan. A jump or a reset brings today back.
```

### SWR-APP-343 Content of the build

The settings of a tester shall let the tester choose which content package of the build the app shows.

```req
id: SWR-APP-343
title: Content of the build
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: The drafts of car B are still too few for a whole exam, and the test package has one (WP-008).
```

### SWR-APP-344 Answer of the update server

The settings of a tester shall let the tester choose whether the update server answers that the app has the latest version, that there is another one, or not at all.

```req
id: SWR-APP-344
title: Answer of the update server
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-171
sources: D-206, D-207
verification: test
rationale: Expo Go loads no updates over the air, so every answer of the sheet (SWR-APP-321) is seen only this way.
```

### SWR-APP-345 Facts of the build

The settings of a tester shall show the version, the content with its day, how many answers to its questions the device has and how many answers wait to be sent, and shall hand these facts to the phone's own sheet as text without any answer.

```req
id: SWR-APP-345
title: Facts of the build
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: A report of an error says where it was seen, and never what a learner has answered.
```

### SWR-APP-346 Tag on Home

While a tester has changed anything, Home shall show a tag that says what, and that leads to the settings of a tester.

```req
id: SWR-APP-346
title: Tag on Home
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: Nobody takes the changed app for the real one.
```

### SWR-APP-347 Reset

After a question, the settings of a tester shall delete all that every account has done on the device, and start the app as on a new device.

```req
id: SWR-APP-347
title: Reset
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-206, D-207
verification: test
rationale: The PO follows the data from the first start again (2026-12-22).
```

### SWR-APP-349 App without a connection

The settings of a tester shall let the tester put the app without a connection, so that nothing reaches a server until the tester gives it back.

```req
id: SWR-APP-349
title: App without a connection
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235
sources: D-208
verification: test
rationale: Answers that wait, a sign-out while they wait, the offer and the version look different without a network, and flight mode would also cut a development build from its computer.
```

### SWR-APP-380 Pace of the simulator

The settings of a tester shall show how many pictures a second the last drive of a traffic situation had on the device, the time within which 95 % of them came, how sharp they were, and how long the last visit waited for its first scene.

```req
id: SWR-APP-380
title: Pace of the simulator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-235, SYS-195
sources: ADR-013
verification: test
rationale: Whoever holds a phone can then say how the simulator runs on it, without a cable or a tool.
```

## 24. Simulator

A traffic situation is one description in the content release (SWR-CMS-067). The right-of-way rules and the drive are worked out from it by code that draws nothing, in `packages/simulator`, which the content build, the tests and the phone share (ADR-013).

A right-of-way situation asks "Vem kör först?". In a drive, the question is "Vad gör du?": the learner drives, and the app has the part of a teacher in the seat beside (D-212). A remark of the teacher is either help, for what was late or was said first, or a fault.

### SWR-APP-350 Scene from its description

The app shall draw each traffic situation in 3D from its description in the content release: its place, its signs and its road users.

```req
id: SWR-APP-350
title: Scene from its description
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-180
sources: D-209, D-218, ADR-013
verification: test
rationale: A new situation then needs no new code and no new drawing. The light and the weather are the learner's (SWR-APP-400).
```

### SWR-APP-351 Scene without a connection

The app shall draw traffic situations without a network request.

```req
id: SWR-APP-351
title: Scene without a connection
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-066, SYS-180
sources: ADR-013
verification: test
rationale: The models and the code that draws them are in the app.
```

### SWR-APP-352 From above at first

The app shall show a traffic situation from above until the learner has chosen another view.

```req
id: SWR-APP-352
title: From above at first
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-236
sources: D-210
verification: test
rationale: From above one sees everyone at once.
```

### SWR-APP-353 Buttons of the views

A traffic situation shall have one button for each of its views: from above, from behind the learner's car and from the driver's seat.

```req
id: SWR-APP-353
title: Buttons of the views
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-243
sources: D-210, D-213
verification: test
rationale: The seat shows what a driver sees, and one tap gives it.
```

### SWR-APP-354 Chosen view on the device

The app shall store the view that the learner last chose on the device, and show the next traffic situation in it.

```req
id: SWR-APP-354
title: Chosen view on the device
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-254
sources: D-210
verification: test
rationale: A learner who likes one view does not choose it again each time.
```

### SWR-APP-355 Head that follows the finger

In the view from the driver's seat, the app shall turn the view with the learner's finger by up to 90 degrees to each side.

```req
id: SWR-APP-355
title: Head that follows the finger
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-256
sources: D-210
verification: test
rationale: A driver looks to both sides before driving on.
```

### SWR-APP-356 Head that turns by itself

When a right-of-way situation plays in the view from the driver's seat, the app shall turn the view towards the road user that the learner yields to until that road user has passed.

```req
id: SWR-APP-356
title: Head that turns by itself
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-255
sources: D-210
verification: test
rationale: It shows where a driver looks, and the one who comes would otherwise be outside the picture.
```

### SWR-APP-357 Pace by the clock

The app shall move a traffic situation on by the time that has passed since its last picture.

```req
id: SWR-APP-357
title: Pace by the clock
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-272
sources: D-212
verification: test
rationale: A phone that draws fewer pictures shows the same drive in the same time.
```

### SWR-APP-358 Number by a tap

In a right-of-way situation, a tap on a road user shall give it the next number of the order, and a tap on a road user that has a number shall take the number back.

```req
id: SWR-APP-358
title: Number by a tap
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181
sources: D-209, D-213
verification: test
rationale: The learner points at who drives, as one would beside a teacher.
```

### SWR-APP-359 Name at the edge

While the learner gives the order, the app shall show the name of each road user that is outside the picture at the edge of the picture nearest to it, where a tap gives it its number.

```req
id: SWR-APP-359
title: Name at the edge
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-275
sources: D-213
verification: test
rationale: From the seat the learner sees one of three road users.
```

### SWR-APP-360 Kör when everyone has a number

The button Kör of a right-of-way situation shall open when every road user has a number.

```req
id: SWR-APP-360
title: Kör when everyone has a number
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181
sources: D-209
verification: test
rationale: An order with someone missing cannot play.
```

### SWR-APP-361 Right orders

The app shall take every order that the right-of-way rules of the simulator allow as right.

```req
id: SWR-APP-361
title: Right orders
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-237
sources: D-209
verification: test
rationale: Two who do not cross each other's way may drive at the same time.
```

### SWR-APP-362 Learner's order plays

After a wrong order, the app shall play the situation with the two road users of the mistake driving as the learner's order says.

```req
id: SWR-APP-362
title: Learner's order plays
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-184
sources: D-144, D-209
verification: test
rationale: The learner sees what the choice leads to before the reason.
```

### SWR-APP-363 Stop before a touch

The app shall stop the playback of a wrong order while the two road users of the mistake are still at least 0.5 m apart.

```req
id: SWR-APP-363
title: Stop before a touch
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185
sources: D-144
verification: test
rationale: The learner sees why the rule is there without seeing a crash.
```

### SWR-APP-364 Marks of the conflict

When the playback of a wrong order has stopped, the app shall mark the place where the two road users would have met, the way of the one that drives first, and the line where the other one waits.

```req
id: SWR-APP-364
title: Marks of the conflict
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-185
sources: D-209, D-213
verification: test
rationale: The rule is seen in the scene, and not only read.
```

### SWR-APP-365 Reason of a mistake

After a wrong order, the app shall say which road user had to wait, for whom, and by which rule.

```req
id: SWR-APP-365
title: Reason of a mistake
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-144, D-213
verification: test
rationale: The reason is about what the learner did.
```

### SWR-APP-366 Right order plays

After a right-of-way situation is answered, the app shall play it in a right order each time the learner asks for it.

```req
id: SWR-APP-366
title: Right order plays
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-184, SYS-186
sources: D-209, D-213
verification: test
rationale: What the learner remembers is the right order, and it helps to see it more than once.
```

### SWR-APP-367 Reason for each road user

With the right order, the app shall show one reason for each road user's place in it.

```req
id: SWR-APP-367
title: Reason for each road user
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-209, D-213
verification: test
rationale: The learner sees why each one drives when it does, and not only the first.
```

### SWR-APP-368 Two at the same time

When two road users of a right-of-way situation may drive at the same time, the explanation shall say which two.

```req
id: SWR-APP-368
title: Two at the same time
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-237
sources: D-209, D-213
verification: test
rationale: Otherwise a learner who gave another right order would wonder.
```

### SWR-APP-369 Provisions of a situation

The explanation of a right-of-way situation shall name the provision of each rule that decides its order, and open its wording with a tap.

```req
id: SWR-APP-369
title: Provisions of a situation
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-144, D-213
verification: test
rationale: The app shows where every rule comes from, as for the questions (SYS-010).
```

### SWR-APP-370 List of the road users

When a screen reader is on or the device asks for reduced motion, the app shall list the road users of a right-of-way situation, each with its name, where it comes from, the sign of that road and where it goes, and the learner shall give the order in the list.

```req
id: SWR-APP-370
title: List of the road users
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-193, SYS-194
sources: D-144, D-213
verification: test
rationale: The phone's own settings give the list, so there is no setting to find.
```

### SWR-APP-371 Still pictures

When the device asks for reduced motion, the app shall show a right-of-way situation as still pictures: the question, the moment before two would touch, and everyone past the crossing.

```req
id: SWR-APP-371
title: Still pictures
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-194
sources: D-144
verification: test
rationale: A learner whom motion makes unwell gets the same lesson.
```

### SWR-APP-372 Situation without its picture

When the device cannot draw the scene, the app shall show the situation with the list of its road users.

```req
id: SWR-APP-372
title: Situation without its picture
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-193
sources: ADR-013
verification: test
rationale: The learner can answer on every phone that runs the app.
```

### SWR-APP-373 Frame time of the simulator

On the reference Android device, at least 95 % of the pictures of a right-of-way situation shall take at most 17 ms.

```req
id: SWR-APP-373
title: Frame time of the simulator
type: performance
status: approved
priority: must
phase: pilot
parents: SYS-195
sources: D-144, ADR-013
verification: analysis
measure: Share of the pictures of a situation that take at most 17 ms
target: 95 % on the reference Android device
rationale: The scene moves softly.
```

### SWR-APP-374 Fewer points on a slow phone

When the app draws fewer than 48 pictures of a traffic situation in a second, it shall draw the next pictures with fewer points, down to one for each dp.

```req
id: SWR-APP-374
title: Fewer points on a slow phone
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-195
sources: D-212, ADR-013
verification: test
rationale: A softer picture that moves well is better than a sharp one that jerks.
```

### SWR-APP-375 Lines of the place

While the app builds a scene, it shall draw the lines of the roads where the scene will stand.

```req
id: SWR-APP-375
title: Lines of the place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-180
sources: D-213, D-221
verification: test
rationale: The learner never sees an empty page.
```

### SWR-APP-376 Learner's light and weather

A right-of-way situation and a drive shall have a button that lets the learner change its light between daylight, dusk and darkness, and its weather between dry weather, rain, snow and fog.

```req
id: SWR-APP-376
title: Learner's light and weather
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-244, SYS-276
sources: D-213
verification: test
rationale: The same rule holds in snow and in the dark, and the learner sees how it looks.
```

### SWR-APP-377 Question of a situation read aloud

The app shall read the question of a traffic situation aloud, with what the learner has to go by, when the learner asks for it.

```req
id: SWR-APP-377
title: Question of a situation read aloud
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-059
sources: D-213
verification: test
rationale: The questions of the practice have it too.
```

### SWR-APP-378 Door of the simulator

The door Simulator on Home shall open the traffic situations when the content release on the device has any, and otherwise the page Under utveckling.

```req
id: SWR-APP-378
title: Door of the simulator
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-180
sources: D-161, D-209
verification: test
rationale: The content decides, so a release without situations never opens an empty part.
```

### SWR-APP-379 Sign of each road user

In a right-of-way situation, the app shall show the official sign of the road that a road user comes from beside the number of that road user, while the learner gives the order and when the right order is explained.

```req
id: SWR-APP-379
title: Sign of each road user
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181, SYS-275
sources: D-214
verification: test
rationale: A house, a tree or a truck can hide a sign in the scene, and the learner needs every sign to decide.
```

### SWR-APP-381 Lost scene built again

When the device takes back the scene of a traffic situation that stands on the screen, the app shall build it again while the learner is in the app, with the learner's answer as it was.

```req
id: SWR-APP-381
title: Lost scene built again
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-180
sources: ADR-013, D-215
verification: test
rationale: A phone needs its memory while the learner is in another app, and may take it from the scene. The learner goes on where they were.
```

### SWR-APP-382 When a device cannot draw

The app shall take it that the device cannot draw the scene of a traffic situation when the device refuses it, when the scene has not come after 20 seconds in the app, and when the device takes it back twice within 30 seconds.

```req
id: SWR-APP-382
title: When a device cannot draw
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-193
sources: ADR-013, D-215
verification: test
rationale: The learner always gets a situation to answer, and never waits for a picture that will not come.
```

### SWR-APP-383 No buttons without a scene

When the device cannot draw the scene, a traffic situation shall have no buttons for its views, its light and its weather.

```req
id: SWR-APP-383
title: No buttons without a scene
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-193
sources: D-215
verification: test
rationale: A button that changes nothing on the screen makes the learner believe that something is wrong.
```

### SWR-APP-384 Replay only with motion

The app shall offer to play a right-of-way situation again only when its road users move on the screen.

```req
id: SWR-APP-384
title: Replay only with motion
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-193, SYS-194
sources: D-215
verification: test
rationale: The still pictures and the list look the same after a replay as before it.
```

### SWR-APP-385 Next situation

The app shall open Simulator with the traffic situation after the one that the learner answered last, and go on to the one after that when the learner taps Nästa.

```req
id: SWR-APP-385
title: Next situation
type: functional
status: deprecated
priority: should
phase: pilot
parents: SYS-180
sources: D-209
verification: test
rationale: The learner meets something new at each visit. Deprecated by D-218: a round chooses the situations by what the learner knows (SWR-APP-394, SWR-APP-395), and the page of the simulator shows which one comes (SWR-APP-403).
```

### SWR-APP-386 Turn signals

While a vehicle of a right-of-way situation waits to turn or turns, the app shall show its turn signal on the side that it turns to.

```req
id: SWR-APP-386
title: Turn signals
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181
sources: D-216
verification: test
rationale: A driver shows the signal in good time before the turn (trafikförordningen 3 kap. 65 §). Without it the learner cannot see where the others go.
```

### SWR-APP-387 Arm of a cyclist who turns

While a cyclist of a right-of-way situation waits to turn, the app shall show the cyclist with an arm stretched out to the side that the cyclist turns to.

```req
id: SWR-APP-387
title: Arm of a cyclist who turns
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-181
sources: D-216
verification: test
rationale: Who has no turn signals shows the turn with the arm (trafikförordningen 3 kap. 65 §). In the bend both hands are on the handlebars.
```

### SWR-APP-389 Places of the simulator

The page of the simulator shall show each place of the package that has traffic situations, in the package's order, with its name and how many of its situations the learner has solved.

```req
id: SWR-APP-389
title: Places of the simulator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-277, SYS-278
sources: D-218, D-224
verification: test
rationale: The learner finds a place in the simulator as a group of road signs on the page of the road signs (SWR-APP-278). The exercises of the place follow it with their pictures (SWR-APP-474).
```

### SWR-APP-390 Places to come

Below the places, the page of the simulator shall name in one line at most three places of the package that have no traffic situation yet.

```req
id: SWR-APP-390
title: Places to come
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-277
sources: D-218
verification: test
rationale: The learner sees what is on its way, and nothing looks finished that is not.
```

### SWR-APP-391 Page of a place

The app shall show a place of the simulator on a page of its own: what the learner practises there, how many of its situations are in each state (SWR-APP-392), and each of its exercises with a picture of one of its situations, its name, how many of its situations the learner has solved and the symbol of its state (SWR-APP-393).

```req
id: SWR-APP-391
title: Page of a place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-277, SYS-278
sources: D-218
verification: test
rationale: The learner sees the whole place at once and where the gaps are, as on the page of a sign category (SWR-APP-280).
```

### SWR-APP-392 State of a traffic situation

The core shall count a traffic situation as new before the learner's first answer to it, as solved when the latest answer that counts was right, and otherwise as missed. Only the first answer to a situation in a round shall count.

```req
id: SWR-APP-392
title: State of a traffic situation
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278
sources: D-218
verification: test
rationale: A right answer just after a mistake shows that the learner read the reason, and not that they will know it tomorrow. So a missed one stays missed until a later round, as a road sign does (SWR-APP-270).
```

### SWR-APP-393 State of an exercise

The core shall count an exercise of the simulator as missed while one of its situations is missed, as solved when all of them are solved, as new before the first answer to one of them, and otherwise as started.

```req
id: SWR-APP-393
title: State of an exercise
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278
sources: D-218
verification: test
rationale: The symbol of the exercise then says at once where to go on. The four states have the four symbols that the moments have.
```

### SWR-APP-394 Round of traffic situations

The app shall start a round of traffic situations from the whole simulator, from a place, from an exercise or from one situation, as the learner chooses. A round shall have five situations, or every one that it may take when they are fewer.

```req
id: SWR-APP-394
title: Round of traffic situations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-239, SYS-277
sources: D-209, D-218
verification: test
rationale: Five situations take a few minutes. The learner can leave the choice to the app, or go straight to what they want to practise.
```

### SWR-APP-395 Choice of the situations in a round

The core shall choose for a round first the missed situations, the one missed longest ago first, then at most two solved ones that are due, and then new ones, the first of each exercise before the second of any. When too few are left, the solved ones that are due next shall fill the round, and last those that the learner solved in this sitting. The round shall give the missed ones first, then a new one, then the solved ones and then the others, but those that the learner has met in this sitting after the rest.

```req
id: SWR-APP-395
title: Choice of the situations in a round
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-239, SYS-022
sources: D-201, D-218
verification: test
rationale: A mistake comes back first, a few solved ones keep the memory fresh, and every round has something new and more than one rule (D-201). No exercise waits for the others, also when a round has no room for them all. The new one comes before the solved ones, because it looks as its picture on the card does (SWR-APP-403), while a solved one comes as a variant (SWR-APP-397).
```

### SWR-APP-396 Missed situation in the same round

After a wrong answer in a round, the core shall give the situation again after two others, or last when fewer are left, until the learner answers it right.

```req
id: SWR-APP-396
title: Missed situation in the same round
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-240
sources: D-209, D-218
verification: test
rationale: The rule comes back while it is fresh, with something else to think of in between, as a missed road sign does (SWR-APP-275).
```

### SWR-APP-397 Variant of a traffic situation

When the learner meets a traffic situation that they have already answered, the app shall show it with other vehicles that come from the same roads and go the same way, or with the houses and the gardens on other sides of the crossing.

```req
id: SWR-APP-397
title: Variant of a traffic situation
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-187, SYS-240
sources: D-144, D-218
verification: test
rationale: The rules and the right order stay the same, so the learner needs the rule and not the memory of the picture. The content build has played every variant (SWR-CMS-080).
```

### SWR-APP-398 Situation answers on the device

The app shall store each answer to a traffic situation on the device as an event that never changes: the situation and its version, the content release, the order that the learner gave or the remarks of the teacher, whether it was right, the round and the time. An order shall be stored before anyone drives, and a drive when it ends.

```req
id: SWR-APP-398
title: Situation answers on the device
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278
sources: D-218
verification: test
rationale: What the learner has solved follows from the answers, and an answer must not be lost when the app closes. The answers stay apart from those of the questions, so that they never count in the likely score. In the pilot they stay on the phone.
```

### SWR-APP-399 End of a round of traffic situations

When a round of traffic situations ends, or the learner closes one with answers, the app shall show how many of its situations the learner had right at the first try, how many the learner has solved now of all the situations, and the exercises of the round, those with a mistake first and with the way to the lesson that explains the rule when the package has that lesson.

```req
id: SWR-APP-399
title: End of a round of traffic situations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-239, SYS-278
sources: D-213, D-218
verification: test
rationale: The learner sees what the round gave and what comes back, in the same places as at the end of a round of road signs (SWR-APP-283).
```

### SWR-APP-400 Light and weather that stay

The app shall show every right-of-way situation and every drive in the light and the weather that the learner last chose, and in daylight and dry weather until the learner has chosen.

```req
id: SWR-APP-400
title: Light and weather that stay
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-276
sources: D-218
verification: test
rationale: What the learner practises does not depend on the weather, so the choice belongs to the learner and not to the situation. It stays as the view does (SWR-APP-354).
```

### SWR-APP-401 Free traffic situations

Without a valid entitlement to a package, the app shall open the first traffic situation of each place of the simulator, and show the other situations as locked.

```req
id: SWR-APP-401
title: Free traffic situations
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-203, SYS-095
sources: D-191, D-218
verification: test
rationale: A learner without access tries every place, as the first sign of each road sign category is free (SWR-APP-267).
```

### SWR-APP-402 Simulator on Home

Once the learner has solved or missed a traffic situation, the door of the simulator on Home shall say how many situations the learner has solved and how many the learner has to practise again.

```req
id: SWR-APP-402
title: Simulator on Home
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278
sources: D-218
verification: test
rationale: The door says something made for the learner, as that of the road signs does (SWR-APP-284), and the situations to practise again are the reason to open it.
```

### SWR-APP-403 Next traffic situation

The page of the simulator shall show on a card the situation that the next round begins with, with its picture, its question and its scene in one sentence, and with the name of its exercise and the state of each situation there (SWR-APP-392). The card shall say whether the round is the learner's first, begins with a situation to practise again, goes on with the next one, or repeats because every situation is solved. When a learner without access to the package has solved the free situations, the card shall show the next one as locked.

```req
id: SWR-APP-403
title: Next traffic situation
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-239, SYS-278
sources: D-218, D-224
verification: test
rationale: The learner sees what the button starts, and where in the exercise it is. The card never says the rule, because the rule is the answer.
```

### SWR-APP-404 Repetition of a solved situation

The core shall make a solved traffic situation due for repetition after 1 day, and make the interval longer after each right answer to one that is due: 3, 8, 20 and 50 days. A right answer to one that is not due yet shall keep the interval.

```req
id: SWR-APP-404
title: Repetition of a solved situation
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278, SYS-022
sources: D-218
verification: test
rationale: Spaced repetition counters forgetting, with the intervals of the questions and the road signs (SWR-APP-026, SWR-APP-271).
```

### SWR-APP-405 Right of way in a roundabout

In a right-of-way situation in a roundabout, the app shall let a road user who is in the roundabout drive before everyone who waits to drive into it and whose way meets theirs.

```req
id: SWR-APP-405
title: Right of way in a roundabout
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181
sources: D-218
verification: test
rationale: Whoever drives into a roundabout yields to every vehicle in it (trafikförordningen 3 kap. 22 §).
```

### SWR-APP-406 Clue in a roundabout

Before the answer to a right-of-way situation in a roundabout, the app shall say by which road the learner drives out and whether the learner is in the roundabout already.

```req
id: SWR-APP-406
title: Clue in a roundabout
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181, SYS-193
sources: D-218
verification: test
rationale: The learner needs the facts and not the rule, as in a crossing.
```

### SWR-APP-407 Exit that the teacher asks for

When a drive through a roundabout opens, the app shall ask the learner to take the road out of its situation, by its number in the order in which the roads come, or to turn back when it is the learner's own road.

```req
id: SWR-APP-407
title: Exit that the teacher asks for
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-263
sources: D-212, D-213
verification: test
rationale: To count the exits is a part of driving through a roundabout. The learner who no longer needs help hears a direction in place of the number (SWR-APP-432).
```

### SWR-APP-408 Drawing of the way

Beside the words of the teacher, the app shall draw the roundabout with the way to the road out that the teacher asks for.

```req
id: SWR-APP-408
title: Drawing of the way
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-263
sources: D-212, D-213
verification: test
rationale: A sign before a roundabout shows the same thing, and a drawing is quicker to read than a sentence.
```

### SWR-APP-409 Pedal of the car

In a drive through a roundabout, the app shall let the car pull away while the learner holds the button Håll in för att köra, and brake while the learner does not hold it.

```req
id: SWR-APP-409
title: Pedal of the car
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-212, D-213
verification: test
rationale: One thumb does what the foot does, and to let go is always safe.
```

### SWR-APP-410 Turn signals by the learner

When the learner taps an arrow in a drive, the app shall turn that turn signal of the car on, or off when it is on already.

```req
id: SWR-APP-410
title: Turn signals by the learner
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-212, D-213
verification: test
rationale: To show the way in time is one of the things to practise (trafikförordningen 3 kap. 65 §).
```

### SWR-APP-411 Turn signals that go out

The app shall turn off the signal to the left when the car of a drive has come into the roundabout, and the signal to the right when the car has driven out of it.

```req
id: SWR-APP-411
title: Turn signals that go out
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-212, D-213
verification: test
rationale: The signal stops when the manoeuvre is done (trafikförordningen 3 kap. 65 §), and a car's own lever goes back by itself.
```

### SWR-APP-412 Way of the car

In a drive, the app shall lead the car out of the roundabout by the next road while the car shows to the right, and on round the roundabout while it does not.

```req
id: SWR-APP-412
title: Way of the car
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-212, D-213
verification: test
rationale: The car keeps to its lane by itself, so the learner thinks of the traffic and the signals and not of a steering wheel on a screen.
```

### SWR-APP-413 Way on the road

In a drive, the app shall show on the road the way that the car takes next.

```req
id: SWR-APP-413
title: Way on the road
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-262
sources: D-212, D-213
verification: test
rationale: The learner sees at once what the arrow did.
```

### SWR-APP-414 Another lap

When the car of a drive passes the road out that the teacher asked for, the app shall say so and let the learner drive round once more.

```req
id: SWR-APP-414
title: Another lap
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-263
sources: D-212, D-213
verification: test
rationale: Everybody may drive another lap, and it is better than to turn out late.
```

### SWR-APP-415 Kinds of traffic

The app shall give a drive through a roundabout the kind of traffic of its situation: nobody whom the learner has to yield to, somebody who turns out just before the learner, several close behind each other, or a few at a time in vehicles of different kinds.

```req
id: SWR-APP-415
title: Kinds of traffic
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-257
sources: D-210, D-212
verification: test
rationale: Each kind trains something of its own, such as to wait for a gap or to see that nobody is in the way.
```

### SWR-APP-416 Others who yield

In a drive, the app shall let every other driver yield to those who are in the roundabout, keep a distance to the one ahead and brake for the learner's car.

```req
id: SWR-APP-416
title: Others who yield
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-257
sources: D-210, D-212
verification: test
rationale: The learner sees the rules in what everybody does, and nobody drives into a car that stands still (SYS-185).
```

### SWR-APP-417 Room to drive in

When the learner waits at the line of a roundabout, the app shall give room to drive in within 15 seconds.

```req
id: SWR-APP-417
title: Room to drive in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-258
sources: D-210
verification: test
rationale: Whoever decides right must be able to drive on. The tests take the traffic of every drive that the app can choose.
```

### SWR-APP-418 New traffic for each drive

When the learner drives a situation again, the app shall give it other traffic, and other houses and gardens round the roundabout, than the last time.

```req
id: SWR-APP-418
title: New traffic for each drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-259, SYS-187
sources: D-210, D-212
verification: test
rationale: The learner decides from what comes, and not from the memory of a picture.
```

### SWR-APP-419 Start of a drive

The app shall let the time of a drive begin when the learner first holds the pedal.

```req
id: SWR-APP-419
title: Start of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-273
sources: D-212, D-213
verification: test
rationale: The learner has heard what the teacher asks for, and has looked at the place, before anybody moves.
```

### SWR-APP-420 Word in time

In a drive through a roundabout, the app shall tell the learner what is left to do before the car comes to where it has to be done: to show to the right before the road out, to give way at the line, to let somebody who walks over the road pass, to drive on when there is room, or not to turn out by a road that the teacher did not ask for.

```req
id: SWR-APP-420
title: Word in time
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268
sources: D-212, D-213
verification: test
rationale: A teacher in the seat beside says it before the mistake. How early it is said follows the help that the learner needs (SWR-APP-432).
```

### SWR-APP-421 Words of the teacher

In a drive, the app shall show the teacher's latest words at the top of the scene, on one colour for what is good to know, on another for what has to be done now, and on a third when the teacher brakes.

```req
id: SWR-APP-421
title: Words of the teacher
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-268, SYS-271
sources: D-212, D-213
verification: test
rationale: What matters most is seen without reading.
```

### SWR-APP-422 Ring round a control

While the teacher speaks of the pedal or of an arrow, the app shall show a ring round that control.

```req
id: SWR-APP-422
title: Ring round a control
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-268
sources: D-212, D-213
verification: test
rationale: The learner finds the control without looking for it.
```

### SWR-APP-423 Fault against the duty to give way

In a drive, the app shall note a breach of the duty to give way only when somebody who was in the roundabout before the learner has to brake harder than 1.5 m/s² for the learner's car, and count it as a fault from 2.7 m/s² on.

```req
id: SWR-APP-423
title: Fault against the duty to give way
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-266
sources: D-212, D-213
verification: test
rationale: The PO drove a little over the line without hindering anybody, and that is no fault (D-212). The driver who lets go of the pedal brakes by about 1 m/s², and 2.7 m/s² is a brake that everybody in the car feels.
```

### SWR-APP-424 Who had to brake

When another driver has to brake for the learner's car, the app shall say at once who it was and mark that vehicle in the scene.

```req
id: SWR-APP-424
title: Who had to brake
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-266, SYS-268
sources: D-212, D-213
verification: test
rationale: The learner connects what they did with who it touched.
```

### SWR-APP-425 Brake of the teacher

When the learner's car is about to touch somebody who cannot stop softly in time, or somebody who walks over the road, the app shall brake the car and end the drive before the two touch.

```req
id: SWR-APP-425
title: Brake of the teacher
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185
sources: D-212, D-213
verification: test
rationale: A driving instructor has a brake too, and no drive shows a collision.
```

### SWR-APP-426 Standing in the roundabout

When the learner's car stands still in a roundabout without a reason, the app shall tell the learner within 3 seconds to drive on.

```req
id: SWR-APP-426
title: Standing in the roundabout
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-267
sources: D-212, D-213
verification: test
rationale: The PO stopped in the middle of a roundabout and nothing happened (D-212). To hinder others without a valid reason is not allowed (trafikförordningen 3 kap. 16 §).
```

### SWR-APP-427 Horn from behind

When the learner's car stands still without a reason and somebody has to stand behind it, the app shall sound that vehicle's horn.

```req
id: SWR-APP-427
title: Horn from behind
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-267
sources: D-212, D-213
verification: test
rationale: The learner hears who waits, as on the road. It takes 3 seconds in the roundabout and 5 before it.
```

### SWR-APP-428 What the teacher saw

After a drive through a roundabout, the app shall show one sentence with its provision for each of the duty to give way, those who walk over the road, the turn signals, the flow and the road out that needed help or was a fault, and name those that went well.

```req
id: SWR-APP-428
title: What the teacher saw
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-212, D-213
verification: test
rationale: What was not so good comes first and says why. What went well needs no more than its name.
```

### SWR-APP-429 Heading of a drive

After a drive, the app shall say that it went well when the teacher had no remark, that it went well with some help when no remark was a fault, that it was not quite right when one was, and that the teacher braked when the teacher did.

```req
id: SWR-APP-429
title: Heading of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-184, SYS-186
sources: D-212, D-213
verification: test
rationale: One look says how it went, before the learner reads the reasons.
```

### SWR-APP-430 Right drive

The app shall take a drive without a fault as solved right.

```req
id: SWR-APP-430
title: Right drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-278
sources: D-212, D-213
verification: test
rationale: A reminder is a part of learning. Another road out than the one that was asked for is the wrong way and no fault in the traffic (D-212).
```

### SWR-APP-431 Moment again

When the learner taps a remark after a drive, the app shall play the seconds round its moment from above and slower than in the drive, with a mark on the road user that the remark is about.

```req
id: SWR-APP-431
title: Moment again
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-270
sources: D-212, D-213
verification: test
rationale: The learner sees what the teacher saw.
```

### SWR-APP-432 Help by the last drives

The core shall give the first drive of a learner the most help of three steps, one step less after a drive without remarks, and one step more after a drive with a fault.

```req
id: SWR-APP-432
title: Help by the last drives
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-269
sources: D-212, D-213
verification: test
rationale: With the most help the teacher says everything before it comes, with less only what the learner forgets, and with the least almost nothing, as on the way to the driving test.
```

### SWR-APP-433 Voice of the teacher

In a drive, the app shall read each new line of the teacher aloud when the device has a voice for the language.

```req
id: SWR-APP-433
title: Voice of the teacher
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-271
sources: D-212, D-213
verification: test
rationale: A driver looks at the traffic and not at a text. The voice is the device's own and costs nothing.
```

### SWR-APP-434 Sound of a drive off

A drive shall have a button that turns the voice of the teacher, the horns and the ticking of the turn signal off and on, and the app shall keep the choice for the next drives.

```req
id: SWR-APP-434
title: Sound of a drive off
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-271
sources: D-212, D-213
verification: test
rationale: Many learners practise where others hear them.
```

### SWR-APP-435 List of a drive

When a screen reader is on, or when the device asks for reduced motion or cannot draw the scene, the app shall stop a drive where the learner has to decide, say in one sentence who comes or walks over the road, and list three things that a driver could do there.

```req
id: SWR-APP-435
title: List of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-182, SYS-193, SYS-194
sources: D-212, D-213
verification: test
rationale: Whoever does not see the scene, or feels sick when it moves, practises the same rule (D-213).
```

### SWR-APP-436 Choice from the list of a drive

When the learner chooses from the list of a drive, the app shall let a driver who does what the learner chose take the drive to its end, and show what the teacher saw.

```req
id: SWR-APP-436
title: Choice from the list of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-182, SYS-184
sources: D-212, D-213
verification: test
rationale: The choice has the same consequence as the same drive with the pedal, because the same traffic and the same teacher work it out.
```

### SWR-APP-437 View that goes with the car

In a drive, the view from above shall go with the learner's car and keep the road ahead of it in the picture until the drive ends.

```req
id: SWR-APP-437
title: View that goes with the car
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-236
sources: D-210, D-212
verification: test
rationale: The PO drove out by the third exit and did not see who walked over the road there.
```

### SWR-APP-438 Look to the left at a roundabout

On the way into a roundabout, the app shall turn the view from the driver's seat to the left, towards those whom the learner has to yield to.

```req
id: SWR-APP-438
title: Look to the left at a roundabout
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-255
sources: D-210
verification: test
rationale: The PO wants to see more to the left, as when one turns the head (D-210).
```

### SWR-APP-439 Turn signals in a roundabout

In a roundabout, the app shall show the turn signal to the right of every vehicle but the learner's from the road before the one where it drives out.

```req
id: SWR-APP-439
title: Turn signals in a roundabout
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-181, SYS-257
sources: D-212, D-216
verification: test
rationale: Whoever waits at the line can then see who turns out before them (trafikförordningen 3 kap. 65 §).
```

### SWR-APP-440 Drive that begins again after a lost scene

When the device takes back the scene of a drive before the drive has ended, the app shall begin a new drive with the same task and the same traffic when it has built the scene again.

```req
id: SWR-APP-440
title: Drive that begins again after a lost scene
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-180, SYS-262
sources: D-212, D-215
verification: test
rationale: The drive goes on where the scene is drawn, so a new scene knows nothing of how far the learner had come.
```

### SWR-APP-441 Two pedals on a road

In a drive along a road, the app shall let the car speed up while the learner holds Gas, brake while the learner holds Broms, and roll on while the learner holds neither.

```req
id: SWR-APP-441
title: Two pedals on a road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-220
verification: test
rationale: On a fast road one lifts the foot to keep a distance, and brakes only when it is needed. With the one pedal of a roundabout the car would brake every time that the learner lets go, which is a fault on a motorway (trafikförordningen 3 kap. 16 §).
```

### SWR-APP-442 Change of lanes with one tap

When the learner taps an arrow in a drive along a road, the app shall move the car to the lane on that side, and then turn the arrow off, as soon as the arrow has shown for 1.2 seconds, the lane is there and nobody is beside the car in it.

```req
id: SWR-APP-442
title: Change of lanes with one tap
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262, SYS-265
sources: D-212, D-220
verification: test
rationale: The arrow is what the learner decides, and the car keeps to its lane by itself. A signal has to be seen before the car moves (trafikförordningen 3 kap. 65 §), so it shows for a moment first.
```

### SWR-APP-443 What the teacher asks for on a motorway

When a drive on a motorway opens, the app shall ask the learner in words and with a drawing for what its situation trains: to drive on to the motorway, to take the next exit, to drive past a truck, to change lanes or to keep to the right lane.

```req
id: SWR-APP-443
title: What the teacher asks for on a motorway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279
sources: D-212, D-220
verification: test
rationale: The learner knows what the drive is about before it begins, as beside a teacher in a car. The drawing shows the lanes and the way through them.
```

### SWR-APP-444 Word in time on a motorway

In a drive on a motorway, the app shall tell the learner what is left to do before it has to be done: to reach the speed of the motorway, to choose a gap, to show the way, to wait for somebody, to brake first in the exit, to make room, or to go back to the right lane.

```req
id: SWR-APP-444
title: Word in time on a motorway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268
sources: D-212, D-220
verification: test
rationale: A teacher in the seat beside says it before the mistake. How early it is said follows the help that the learner needs (SWR-APP-432).
```

### SWR-APP-445 Nobody is hit on a road

When the learner's car is about to touch somebody in a drive along a road, or to move over so close in front of somebody that they could not brake in time, the app shall brake the car or keep it in its lane.

```req
id: SWR-APP-445
title: Nobody is hit on a road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185
sources: D-212, D-220
verification: test
rationale: A driving instructor has a brake and a hand for the wheel, and no drive shows a collision. The learner hears that the teacher held the car, and for whom.
```

### SWR-APP-446 List of a drive on a motorway

In the list of a drive on a motorway, the app shall have three things to choose from, of which one leads to a drive without a remark and each of the two others to a remark on what was wrong with it.

```req
id: SWR-APP-446
title: List of a drive on a motorway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-182, SYS-193
sources: D-213, D-220
verification: test
rationale: Whoever does not see the scene practises the same rules (D-213). The same traffic and the same teacher work out what the choice leads to.
```

### SWR-APP-447 What the teacher saw on a motorway

After a drive on a motorway, the app shall show one sentence with its provision for each of the speed, the lane, the distance, the turn signals, the flow and the exit that needed help or was a fault, and name those that went well.

```req
id: SWR-APP-447
title: What the teacher saw on a motorway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-212, D-220
verification: test
rationale: What was not so good comes first and says why. What went well needs no more than its name.
```

### SWR-APP-448 Speed beside its limit

In a drive along a road, the app shall show the speed of the learner's car in the scene beside the sign with the highest speed that is allowed there, in red while the car is faster, and from the driver's seat on the instrument of the car.

```req
id: SWR-APP-448
title: Speed beside its limit
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-280
sources: D-220
verification: test
rationale: The learner reads both with one look, and sees at once when the limit changes, as in the exit of a motorway.
```

### SWR-APP-449 View that turns with the road

In a drive along a road, the view from above shall have the road upright in the picture and the learner's car in its lower part.

```req
id: SWR-APP-449
title: View that turns with the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-236
sources: D-210, D-220
verification: test
rationale: The road bends, and 110 km/h are 30 metres a second. With the road upright one always sees both lanes and farthest ahead.
```

### SWR-APP-450 Who comes from behind outside the picture

In a drive along a road, the app shall show at the lower edge of the scene the colour of the nearest vehicle in each lane that comes from behind outside the picture within 120 metres, and how far away it is.

```req
id: SWR-APP-450
title: Who comes from behind outside the picture
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-281
sources: D-220
verification: test
rationale: From above and from behind the car the picture ends just behind the car, and whoever wants to change lanes has to know who is farther back. In a car the mirrors say it.
```

### SWR-APP-451 Mirror over the road

From the driver's seat in a drive along a road, the app shall show what the mirror of the car shows over the road, while the learner looks ahead.

```req
id: SWR-APP-451
title: Mirror over the road
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-281
sources: D-220
verification: test
rationale: A phone is so narrow that the mirror of the car stands outside its picture.
```

### SWR-APP-452 Look over the shoulder

When the learner taps an arrow in a drive along a road, the app shall turn the view from the driver's seat to the side mirror and then over the shoulder on that side, for at most 3 seconds, and back to the road before the car comes over.

```req
id: SWR-APP-452
title: Look over the shoulder
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-255
sources: D-210, D-220, D-225
verification: test
rationale: The PO wants to see more to the side, as when one turns the head (D-210). The head goes past the pillar of the door, because the blind spot is behind it, and then one looks at the road again. SWR-APP-481 says when the arrow comes on.
```

### SWR-APP-453 Motorway as it is on the road

The motorway of the simulator shall have the lanes and the road markings that vägmärkesförordningen and TSFS 2010:171 give for a motorway, with 110 km/h on it and 60 km/h in its exit.

```req
id: SWR-APP-453
title: Motorway as it is on the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279
sources: D-218, D-220
verification: test
rationale: What the learner sees in the scene has to be what they meet on the road: 3 metres of line and 9 between them, and a line twice as wide beside a slip road. SWR-APP-515 has the signs.
```

### SWR-APP-454 Lines of the lanes in every weather

In every light and weather, the scene of a drive along a road shall show the lines between the lanes.

```req
id: SWR-APP-454
title: Lines of the lanes in every weather
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-244
sources: D-218, D-220
verification: test
rationale: The learner chooses the weather, and the task is to keep to a lane and to change it. In snow a motorway is ploughed and salted, so its lines are seen there too.
```

### SWR-APP-455 Next one on its way

While an order plays, the app shall let a road user that waits for others set off before the last of them is 2 m past the place where their ways meet.

```req
id: SWR-APP-455
title: Next one on its way
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-180, SYS-184
sources: D-221
verification: test
rationale: People who know whose turn it is roll when the one before is on its way out. A vehicle that stands still until the road is empty looks wrong, and the learner has to wait for it.
```

### SWR-APP-456 Time of a right order

The app shall show the reasons for a right order at most 9 s after the order has begun to play.

```req
id: SWR-APP-456
title: Time of a right order
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-184, SYS-186
sources: D-221
verification: test
rationale: A round has several situations, and the PO found the 13 s that an order took on average far too long. The last road user drives out while the learner already reads.
```

### SWR-APP-457 When an introduction comes

When a situation opens whose kind has an introduction, the app shall show the introduction first, until the learner has gone past it or tried what it shows.

```req
id: SWR-APP-457
title: When an introduction comes
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282
sources: D-222
verification: test
rationale: The learner sees how one does it before the first try. Whoever leaves in the middle of it has not seen it, so it comes again the next time.
```

### SWR-APP-458 Step of an introduction

The app shall show each step of an introduction with its title, one sentence and the provision that it rests on.

```req
id: SWR-APP-458
title: Step of an introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-241
sources: D-213, D-222
verification: test
rationale: One thing at a time and in few words, as the PO wants the texts of the simulator, with the law behind it, whose wording opens with a tap.
```

### SWR-APP-459 Line of the steps

While an introduction is on the screen, the app shall show a line with one part for each of its steps, which fills as the steps go on.

```req
id: SWR-APP-459
title: Line of the steps
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241
sources: D-213, D-222
verification: test
rationale: The learner sees how much there is and how far it has come. The PO asked for it on 2026-12-27.
```

### SWR-APP-460 Way past an introduction

In every step of an introduction, the app shall have a button that takes the learner to the situation.

```req
id: SWR-APP-460
title: Way past an introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-283
sources: D-222
verification: test
rationale: The PO wants the learner to be able to skip it.
```

### SWR-APP-461 Time of an introduction stopped

When the learner taps the scene of an introduction, the app shall stop the time in it until the next tap.

```req
id: SWR-APP-461
title: Time of an introduction stopped
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241
sources: D-213, D-222
verification: test
rationale: The learner can look round for as long as they want. The time also stands still while the wording of a provision or the light and the weather are open.
```

### SWR-APP-462 View of a step

The app shall show each step of an introduction in the view that is set for the step, until the learner chooses a view.

```req
id: SWR-APP-462
title: View of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241, SYS-254
sources: D-210, D-222
verification: test
rationale: A gap in the traffic shows best from above, the speed and the turn signal from behind, and the mirrors only from the seat. A view that the learner chooses stays, and one that came with a step does not change the view of the drives.
```

### SWR-APP-463 End of an introduction

After the last step of an introduction, the app shall let the learner choose between seeing it again and driving.

```req
id: SWR-APP-463
title: End of an introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-242, SYS-284
sources: D-213, D-222
verification: test
rationale: What one has just seen, one should try at once.
```

### SWR-APP-464 Button of an introduction

The app shall open the introduction from a button over the scene of each situation that it introduces, before the learner drives and after it.

```req
id: SWR-APP-464
title: Button of an introduction
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-284
sources: D-222
verification: test
rationale: The PO wants the learner to be able to go back to it.
```

### SWR-APP-465 Eyes before a change of lanes

Before the turn signal shows a change of lanes in an introduction, other than the way back on a country road (SWR-APP-512), the scene shall show from the driver's seat first the mirror, then the side mirror of the lane that the car goes to, and then the blind spot.

```req
id: SWR-APP-465
title: Eyes before a change of lanes
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-241
sources: D-222
verification: test
rationale: The PO asked for it on 2026-12-27. Who changes lanes has to do it without danger and without being in the way of others (trafikförordningen 3 kap. 43 §), and no mirror shows the blind spot.
```

### SWR-APP-466 Introduction read aloud

While the sound of the drives is on, the app shall read the title and the sentence of each step of an introduction aloud.

```req
id: SWR-APP-466
title: Introduction read aloud
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-271
sources: D-222
verification: test
rationale: The eyes are on the scene, as when somebody sits beside and tells.
```

### SWR-APP-467 Introduction without motion

When the device reads the screen aloud, asks for reduced motion or cannot draw the scene, the app shall show each step of an introduction until the learner goes to the next one.

```req
id: SWR-APP-467
title: Introduction without motion
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-193, SYS-194
sources: D-024, D-222
verification: test
rationale: Each learner takes the time that they need. Where the device can draw the scene, a still picture shows each step in its view, and otherwise the words stand over the lines of the road.
```

### SWR-APP-468 Introduction by the rules

The car in an introduction shall drive so that the teacher of the drives has no remark on it.

```req
id: SWR-APP-468
title: Introduction by the rules
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-241
sources: D-222
verification: test
rationale: The learner does as it does. The engine drives it and judges it as it does the learner's own drive, so a test finds a change of the rules or of the road that breaks it.
```

### SWR-APP-469 Time of a step

Each step of an introduction shall last at least 3.4 s, and at least as long as the voice needs for its words at the speed that the learner has chosen. The film shall show the drive as fast as one drives it.

```req
id: SWR-APP-469
title: Time of a step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241
sources: D-222
verification: test
rationale: Two seconds of a real drive are too short to read a sentence and to see what it is about. The step over the shoulder has three places to look at and lasts longer. The PO took the slow films in town for a slow phone on 2026-12-27, so every step has as much to drive as its words and its looks need (D-228).
```

### SWR-APP-470 From step to step

The app shall let the learner go to the step before and to the step after, with a button and with a swipe over the words.

```req
id: SWR-APP-470
title: From step to step
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241
sources: D-213, D-222
verification: test
rationale: One can see a step once more without the whole introduction. The steps turn as the signs of a group do (SWR-APP-281).
```

### SWR-APP-471 One soft take

While an introduction plays, the scene shall turn its picture by at most 90 degrees a second, and change how fast it turns by at most 190 degrees a second in each second, or by at most 300 in a roundabout.

```req
id: SWR-APP-471
title: One soft take
type: performance
status: verified
priority: must
phase: pilot
parents: SYS-195, SYS-241
sources: D-223
verification: test
rationale: The PO said on 2026-12-27 that the films must not be stiff or have sharp movements of the camera, and that it must not hurt to look at them. Before that the picture turned by up to 182 degrees a second. The head goes past the pillar of the door to the blind spot (D-225), and in a roundabout the car itself turns, so the limits are higher than the first ones of D-223. Where the camera goes through the body of the car, one picture melts into the next.
```

### SWR-APP-472 Exercises with an introduction

The app shall have an introduction to each exercise of the simulator.

```req
id: SWR-APP-472
title: Exercises with an introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282
sources: D-222
verification: test
rationale: The PO named the way off a motorway and into a roundabout when they ordered the introductions, liked the first one, and asked for a film of every exercise on 2026-12-27 (D-228). What happens in a drive decides which one belongs to it, so a new situation of the same kind has it too. In a crossing, the introduction shows how one drives there before the learner gives the first order.
```

### SWR-APP-473 Names in an introduction

While a step of an introduction is about a gap, an exit, a distance, the place to brake, a sign, an animal or another road user, the scene shall show its name beside it.

```req
id: SWR-APP-473
title: Names in an introduction
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-241
sources: D-222, D-223
verification: test
rationale: The learner understands with the eyes, without searching for what the sentence is about. What is a piece of the road has a green ground too, also in the mirrors. A name fades away when the car comes to it.
```

### SWR-APP-474 Exercises on the page of the simulator

Under each place, the page of the simulator shall show its exercises in the package's order, each with a picture of one of its situations, its name, the state of each of its situations (SWR-APP-392), how many of them the learner has solved, and the symbol of its state (SWR-APP-393). When the learner taps an exercise, the app shall start a round of its situations.

```req
id: SWR-APP-474
title: Exercises on the page of the simulator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-277, SYS-278
sources: D-224
verification: test
rationale: The learner sees the whole way at once, in the order in which one learns to drive, with what is done and what is left on it. The exercise of the next situation has its card there (SWR-APP-403).
```

### SWR-APP-475 The learner's car on the page of the simulator

The page of the simulator shall show a road from place to place through every exercise, in green where the learner has practised, with the learner's car before the exercise of the next situation. When that exercise is further down the road than the last time that the learner saw the page, the car shall drive there, and the page shall go along until the learner scrolls it. When the device asks for reduced motion, the car shall stand at its new place at once.

```req
id: SWR-APP-475
title: The learner's car on the page of the simulator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-278
sources: D-224
verification: test
rationale: The PO asked for a page that is enticing and that the learner can follow. The road and the car show with a picture what the names and the figures of the exercises say, so a screen reader does not read them.
```

### SWR-APP-476 Introduction from the page of the simulator

The page of the simulator shall have a button at each exercise that has an introduction and that the learner may open. The button shall start a round of the exercise that begins with its introduction, also when the learner has seen it.

```req
id: SWR-APP-476
title: Introduction from the page of the simulator
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-282
sources: D-222, D-224
verification: test
rationale: The learner sees where the app can show how one does it, and comes back to it without a drive first (SWR-APP-464).
```

### SWR-APP-477 Introduction to a crossing

An introduction to a crossing shall show where one slows down, where one looks, who drives first, and when it is the learner's turn.

```req
id: SWR-APP-477
title: Introduction to a crossing
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282, SYS-241
sources: D-222
verification: test
rationale: The order that the learner gives after it has the same four parts. The engine drives everyone in the film by the rules, so nobody has to brake for somebody who should have waited.
```

### SWR-APP-478 Scene of an introduction to a crossing

In an introduction to a crossing, the scene shall show the way of the learner's car as far as it is free, the line at which the car waits, and who drives first. From the driver's seat it shall turn the eyes to the side from which the others come.

```req
id: SWR-APP-478
title: Scene of an introduction to a crossing
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-282, SYS-236
sources: D-222, D-223
verification: test
rationale: The learner understands with the eyes. The way ends at the line until the crossing is free, so nobody has to read that the car waits.
```

### SWR-APP-479 Even picture of a drive

While somebody drives in the scene, the app shall move the picture by the time that has gone since the last one, so that nothing jumps when the pictures come unevenly or when the car takes another way in a ring.

```req
id: SWR-APP-479
title: Even picture of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-236
sources: D-223
verification: test
rationale: The PO saw on 2026-12-27 that the picture jerked from the seat, and that a drive in a roundabout skipped a little. A phone does not give every picture the same time.
```

### SWR-APP-480 Eyes before a turn

Before the turn signal comes on for a turn in a crossing or out of a roundabout in an introduction, the scene shall show the mirror and then the side mirror of that side. In a crossing it shall show the blind spot of that side too.

```req
id: SWR-APP-480
title: Eyes before a turn
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-285, SYS-282
sources: D-225
verification: test
rationale: Somebody who cycles can be beside the car before a turn in a crossing. In a roundabout with one lane nobody can be there, as the PO said, so the head does not turn back there.
```

### SWR-APP-481 Look between the tap and the arrow

When the learner taps an arrow from the driver's seat in a drive along a road, the turn signal shall come on when the look over the shoulder is over, and the car shall come over only after that. From above, from behind the car and in the list, the turn signal shall come on at once.

```req
id: SWR-APP-481
title: Look between the tap and the arrow
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-285
sources: D-225, D-232
verification: test
rationale: The learner's own drives teach the same order as the introductions. From outside one sees all that is round the car already, and in the list there is nothing to look at.
```

### SWR-APP-482 Slow end before a touch

In the last 0.7 seconds before the app stops the playback of a wrong order, the app shall slow the playback down evenly until it stands still.

```req
id: SWR-APP-482
title: Slow end before a touch
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-184, SYS-185
sources: D-209
verification: test
rationale: The PO wants the scenes to move as smoothly as those of a game (2026-12-26). A picture that stops dead looks like a fault, and in a slow end the learner has time to see who meets whom.
```

### SWR-APP-483 Pedestrian crossings in the scene

Where the place of a situation has a pedestrian crossing, the scene shall show its stripes over the whole road, and its sign on both sides of the road, for who drives in and for who drives out.

```req
id: SWR-APP-483
title: Pedestrian crossings in the scene
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-286, SYS-240
sources: D-227, D-236
verification: test
rationale: The learner recognises the place from the road. The sign is the one of the road signs in the app, B3, and stands on both sides of the road (TSFS 2019:74, 3 kap. 10 §).
```

### SWR-APP-484 Those who walk in an introduction

An introduction to a turn, the one to the roundabout and the one to those who walk shall show people who walk over the road at a pedestrian crossing, and the learner's car that lets them pass. Whoever walks shall look to both sides before they step out, and shall let a car pass that can no longer stop.

```req
id: SWR-APP-484
title: Those who walk in an introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-286, SYS-282
sources: D-227
verification: test
rationale: The PO asked for it on 2026-12-27. Whoever has turned or leaves a roundabout yields to those who are on the crossing or are about to walk out (trafikförordningen 3 kap. 61 §).
```

### SWR-APP-485 Order with those who go over the road

When somebody walks or cycles over a road in a situation that asks for an order, the app shall let the learner give them a place in the order, and shall show the sign of the pedestrian crossing at who walks. The view from above shall show all of the crossing that they go over.

```req
id: SWR-APP-485
title: Order with those who go over the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-286, SYS-254
sources: D-227
verification: test
rationale: The question is the same as between vehicles: who is first? From above one sees the signs of the road only from their edge, so the label at who walks has it.
```

### SWR-APP-486 People who move as people do

The scene shall show those who walk and cycle as people with one soft body that bends at its joints. Whoever walks shall land on the heel, roll over the foot and leave from the toes, and a foot on the ground shall stand still.

```req
id: SWR-APP-486
title: People who move as people do
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-236, SYS-286
sources: D-227
verification: test
rationale: The PO found on 2026-12-27 that those who walked looked square and did not feel like people. The bodies are our own, from the kit of the mockups.
```

### SWR-APP-487 Somebody walks over the road in a drive

In a drive through a roundabout that is about those who walk, one or two people shall walk over the road where the learner drives in, where the learner drives out, or both, just as the learner's car comes. They shall come so early that the learner can stop softly also when it takes a second to see them, and no other car shall drive out there before the learner.

```req
id: SWR-APP-487
title: Somebody walks over the road in a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-286, SYS-257
sources: D-227
verification: test
rationale: The PO asked for it on 2026-12-27: people whom the learner lets pass in the roundabouts. Whoever drives has to yield to those who have walked out on a crossing without signals, or are just about to (trafikförordningen 3 kap. 61 §). When a car ahead stops for them first, the learner has nothing to do.
```

### SWR-APP-488 Word about those who walk

When somebody walks over the road ahead or is just about to, the teacher shall say so: at once to a learner who needs most help, and to the others only while they still hold the pedal and there is just time enough to hear it and stop. When the learner has let them pass, the teacher shall say that it was right.

```req
id: SWR-APP-488
title: Word about those who walk
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268, SYS-286
sources: D-227
verification: test
rationale: A word that comes when it is too late to brake helps nobody. A learner who has let go of the pedal has seen them, and needs no word (SWR-APP-432).
```

### SWR-APP-489 Remark on those who walk

When the learner drives on before somebody who walks over the road or is just about to, although there was time to stop, the app shall remark on it as a fault, with trafikförordningen 3 kap. 61 §. When the learner stopped after the word of the teacher, the app shall say so as a help and not as a fault.

```req
id: SWR-APP-489
title: Remark on those who walk
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186, SYS-286
sources: D-227
verification: test
rationale: Those who walk are the ones who get hurt. They wait themselves for a car that can no longer stop, and that is no fault of the learner.
```

### SWR-APP-490 What the teacher asks for on a country road

When a drive on a country road opens, the app shall ask the learner in words and with a drawing for what its situation trains: to follow the road, to drive into a village or out of it, to drive over a railway, or to drive past somebody slow when it is free. In an A-tractor the words shall say how fast it may go.

```req
id: SWR-APP-490
title: What the teacher asks for on a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279
sources: D-212, D-226
verification: test
rationale: The words say the task and not the answer. That a bend, a deer or a queue comes, the learner reads from the signs and the road, as in traffic.
```

### SWR-APP-491 Word in time on a country road

In a drive on a country road, the app shall tell the learner what is left to do before it has to be done: to keep a longer distance, to slow down for somebody, a bend, a village, a railway or an animal, to wait for who comes towards the car, for a train or for room behind the rails, to go back to the right lane, or to drive on when it is free.

```req
id: SWR-APP-491
title: Word in time on a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268
sources: D-212, D-226
verification: test
rationale: A teacher in the seat beside says it before the mistake. How early it is said follows the help that the learner needs (SWR-APP-432).
```

### SWR-APP-492 Lane of those who come towards

In a drive on a country road, the app shall keep the learner's car in its lane while it could not be back there before it meets who comes towards it. Before the car meets anybody in their lane, the app shall take it back.

```req
id: SWR-APP-492
title: Lane of those who come towards
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185, SYS-265
sources: D-212, D-226
verification: test
rationale: Nobody may drive past somebody when that is a danger to who comes towards them (trafikförordningen 3 kap. 36 §), and no drive shows a collision. When the way is free 4 seconds after they have gone by, the car waits with its arrow on. Else the learner hears that the teacher held it, and for whom.
```

### SWR-APP-493 Stop before a railway

When the learner's car is about to drive over the stop line of a railway while the red lights blink, a train is near or there is no room for the car behind the rails, the app shall stop the car at the line and not let it drive on until the way is free.

```req
id: SWR-APP-493
title: Stop before a railway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185
sources: D-212, D-226
verification: test
rationale: A driving instructor has a brake, and nobody may drive on to the rails then (trafikförordningen 2 kap. 7 §).
```

### SWR-APP-494 Animals that run over the road

In a drive with animals, one of them shall run over the road ahead of the learner and another one follow it, each only while everyone who drives there can still stop. The app shall brake the learner's car for them when the learner does not.

```req
id: SWR-APP-494
title: Animals that run over the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185
sources: D-212, D-226
verification: test
rationale: Roe deer are seldom alone, so whoever drives on after the first one meets the next. No drive shows an animal that is hit.
```

### SWR-APP-495 List of a drive on a country road

In the list of a drive on a country road, the app shall have three things to choose from, of which one leads to a drive without a remark and each of the two others to a remark on what was wrong with it.

```req
id: SWR-APP-495
title: List of a drive on a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-182, SYS-193
sources: D-213, D-226
verification: test
rationale: Whoever does not see the scene practises the same rules (D-213). The same traffic and the same teacher work out what the choice leads to.
```

### SWR-APP-496 What the teacher saw on a country road

After a drive on a country road, the app shall show one sentence with its provision for each of the overtaking, the railway, the animals, the speed, the lane, the distance, the turn signals and the flow that needed help or was a fault, and name those that went well.

```req
id: SWR-APP-496
title: What the teacher saw on a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-186
sources: D-212, D-226
verification: test
rationale: What the situation is about comes first. What was not so good says why, and what went well needs no more than its name.
```

### SWR-APP-497 Country road as it is on the road

The country road of the simulator shall have one lane in each direction and the road markings and signs that TSFS 2010:171 and vägmärkesförordningen give for 80 km/h, a sharp bend, animals, a railway with barriers, one without, a lay-by, and a village with 50 km/h.

```req
id: SWR-APP-497
title: Country road as it is on the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279
sources: D-218, D-226
verification: test
rationale: What the learner sees in the scene has to be what they meet on the road: 3 metres of line and 9 between them, 9 and 3 before a whole line, a whole line where nobody sees far enough, and the signs long before what they warn of.
```

### SWR-APP-498 How others drive on a country road

On the country road, everyone else shall drive as fast as the signs, the bends and who is ahead allow, stop at a railway when it is closed, and show it in time when they turn off.

```req
id: SWR-APP-498
title: How others drive on a country road
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-279, SYS-187
sources: D-212, D-226
verification: test
rationale: The learner judges the distance and the gap from how others drive, so they drive as people do who know the road. A tractor and somebody who cycles keep as near the right edge as they can (trafikförordningen 3 kap. 7 §).
```

### SWR-APP-499 Look both ways before a railway

When the learner comes to a railway without lights slower than 50 km/h, the app shall turn the view from the driver's seat to the left and then to the right, before the car is at the line.

```req
id: SWR-APP-499
title: Look both ways before a railway
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-255
sources: D-212, D-226
verification: test
rationale: There one has to see for oneself that no train comes (trafikförordningen 2 kap. 7 §). Whoever comes faster has no time to look, and that is what the learner hears.
```

### SWR-APP-500 Who is ahead outside the picture

In a drive on a country road, the view from above shall have a label at the edge of the picture for the nearest vehicle ahead in each lane that is outside it, for an animal that runs, for somebody who walks along the road and for a train, with how far away it is.

```req
id: SWR-APP-500
title: Who is ahead outside the picture
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-290
sources: D-212, D-226
verification: test
rationale: Two cars that meet in 80 km/h come 44 metres nearer each second, so whoever wants to drive past somebody has to know who comes several hundred metres ahead. The label stands where they will come into the picture. From behind the car one sees along the road, and only the train has its label there.
```

### SWR-APP-501 Brake that takes as much as it needs

While the learner holds Broms in a drive on a country road, the car shall brake softly as long as that is enough for what lies ahead, and harder when it is not.

```req
id: SWR-APP-501
title: Brake that takes as much as it needs
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-262
sources: D-212, D-226
verification: test
rationale: A thumb on a phone holds the pedal or lets it go, and cannot press it a little as a foot does. Whoever brakes in time would else brake too hard and hear it from the teacher.
```

### SWR-APP-502 Signs that warn, beside the speed

In a drive on a country road, the app shall show the signs that warn of what is ahead beside the speed, from where a driver can read them until what they warn of is past, and the red lights of a railway while they blink.

```req
id: SWR-APP-502
title: Signs that warn, beside the speed
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-280, SYS-290
sources: D-212, D-226
verification: test
rationale: On a phone a sign beside the road is small, and gone in a second. Beside the speed the learner sees what it means for the speed.
```

### SWR-APP-503 View that leans forward

In a drive on a motorway or a country road, the view from above shall lean forward so that 100 metres of road ahead of the car are in the picture at 45 km/h and faster, and on a country road also while the learner waits for somebody or something that far away.

```req
id: SWR-APP-503
title: View that leans forward
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-236, SYS-290
sources: D-210, D-226
verification: test
rationale: From 80 km/h a car needs about 60 metres to stop on a dry road, so the learner has to see farther than that. The car stays in its place in the picture, and when it is slow the camera looks down as elsewhere, so that one sees well what is near.
```

### SWR-APP-504 Animal far away in the picture

In the view from above, an animal that runs over the road and somebody who walks along it shall have the label of SWR-APP-500 at their place in the picture while they are more than 38 metres ahead.

```req
id: SWR-APP-504
title: Animal far away in the picture
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-290
sources: D-212, D-226
verification: test
rationale: A roe deer is a metre long, and that far away nobody sees on a phone what it is.
```

### SWR-APP-505 Time to drive past somebody

In a drive on a country road, the app shall say that the lane of those who come towards the car is free only while at least 5.5 seconds would be left between the learner's car and the next one who comes, after the look round before each arrow, the arrows, the way past and the way back to the right lane.

```req
id: SWR-APP-505
title: Time to drive past somebody
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185, SYS-265, SYS-268
sources: D-212, D-226
verification: test
rationale: Whoever does what the teacher says must have time for it. It takes a learner up to 2.5 seconds to find the arrow and the gas, and whoever comes towards the car begins to brake when about 4 seconds are left. The learner looks round for 2.6 seconds before each arrow, which is long in the lane of the others.
```

### SWR-APP-506 Gas on the way out past somebody

While the learner holds the gas and is on the way out past somebody slow on a country road, the app shall give the car only as much gas as lets it leave their lane 9 metres behind them.

```req
id: SWR-APP-506
title: Gas on the way out past somebody
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-185, SYS-265
sources: D-212, D-226
verification: test
rationale: A pedal on a phone is held or not, and most learners press it when they tap the arrow. While they look round and the arrow shows, the car would come so near that the teacher has to brake, although the learner does as the teacher says.
```

### SWR-APP-507 People on the pavements

In every drive of the learner through a roundabout, people shall walk along the pavements whom no driver has to let pass.

```req
id: SWR-APP-507
title: People on the pavements
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-286, SYS-236
sources: D-227
verification: test
rationale: A town has people in it. The learner has to see who is about to walk out, and who only walks by.
```

### SWR-APP-508 Eyes on those who walk

From the driver's seat, the view shall follow somebody who walks over the road ahead until they have gone past the car, and then turn back to the road.

```req
id: SWR-APP-508
title: Eyes on those who walk
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-255, SYS-286
sources: D-227
verification: test
rationale: So does whoever drives. The view turns softly, as in the introductions (SWR-APP-479).
```

### SWR-APP-509 Introduction to a country road

An introduction to a distance, a bend, a village, a railway or an animal on a country road shall show by what one knows of it in time, where one slows down for it, and when one drives on.

```req
id: SWR-APP-509
title: Introduction to a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282, SYS-290
sources: D-222, D-228
verification: test
rationale: The learner's own drive after it has the same parts. The sign, the lights or the animal comes first, because a car goes 22 metres in a second at 80 km/h.
```

### SWR-APP-510 Introduction to driving past somebody

An introduction to driving past somebody on a country road shall show the learner's car behind them until nobody comes in the other lane, then past them, and back in its lane when all of them is behind it.

```req
id: SWR-APP-510
title: Introduction to driving past somebody
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282, SYS-290
sources: D-228
verification: test
rationale: To wait is a part of it. One may drive past only where the other lane is free for long enough, and only when one can come back without danger (trafikförordningen 3 kap. 36 and 37 §§).
```

### SWR-APP-511 Introduction to being driven past

An introduction to being driven past on a country road shall show the learner's car at the right of its lane and no faster until the other one is ahead, and then until it has its distance back.

```req
id: SWR-APP-511
title: Introduction to being driven past
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282, SYS-290
sources: D-228
verification: test
rationale: Whoever sees that somebody wants past to the left keeps as far to the right as possible and does not speed up (trafikförordningen 3 kap. 38 §). The car moves in its lane, so that the learner sees what the words mean.
```

### SWR-APP-512 Eyes before the way back

Before the turn signal shows the way back past somebody on a country road in an introduction, the scene shall show from the driver's seat first the mirror and then the right side mirror.

```req
id: SWR-APP-512
title: Eyes before the way back
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-285, SYS-282
sources: D-225, D-228
verification: test
rationale: The road has one lane in each direction, so nobody can be beside the car there but the one that it has just driven past, and the mirrors show when all of them is behind it. No provision says how one looks, so the film says that it is advice (D-230).
```

### SWR-APP-513 Eyes along a country road

In an introduction to a country road, the scene shall turn the eyes from the driver's seat through a sharp bend, along both edges of the road in a village, and to both sides before a railway.

```req
id: SWR-APP-513
title: Eyes along a country road
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-282, SYS-290
sources: D-223, D-228
verification: test
rationale: The learner sees where a driver looks, and does not only read it: where the car will be, and from where somebody can come.
```

### SWR-APP-514 People beside the road through a village

In the drives and in the introduction through the village of the country road, the scene shall show people who walk beside the road and turn the head to the learner's car when it is near.

```req
id: SWR-APP-514
title: People beside the road through a village
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-290
sources: D-228
verification: test
rationale: A driver keeps a low speed in a built-up area, and near children who are on the road or beside it (trafikförordningen 3 kap. 15 §). An empty village shows nobody to look for.
```

### SWR-APP-515 Signs of the motorway

The motorway of the simulator shall have the signs E1, E2, F4, F7, F13, F19, X4 and C31 in the order, at the distances, beside the road and at the height that TSFS 2019:74 gives for a motorway, with none of them in front of another one.

```req
id: SWR-APP-515
title: Signs of the motorway
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279
sources: D-229
verification: test
rationale: The learner is to recognise a real junction (D-229). A driver plans the way off by the signs, which come 1 000 and 500 metres before it (TSFS 2019:74, 8 kap. 12 §), and moves over in good time (trafikförordningen 3 kap. 23 §).
```

### SWR-APP-516 Pictures of the signs beside a road

Each sign beside a road of the simulator shall show the picture of that sign in the content, or a board that is laid out of pieces of those pictures.

```req
id: SWR-APP-516
title: Pictures of the signs beside a road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279, SYS-290
sources: D-229, D-236
verification: test
rationale: A learner meets the same signs behind the door Vägmärken, in the simulator and on the road. The official pictures of the boards name different towns, so a board with the names of this road is laid out of their words, letters, figures, arrows and grounds. What one reaches by a motorway stands on green, another public road on blue, and a place inside a town on white (TSFS 2019:74, 7 kap. 1 §).
```

### SWR-APP-517 Introduction to those who walk at a roundabout

The introduction to a drive through a roundabout in which somebody walks over the road shall name the crossings for those who walk on the way in and on the way out, and shall show the car stop before each of them until they have passed.

```req
id: SWR-APP-517
title: Introduction to those who walk at a roundabout
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282
sources: D-227, D-228
verification: test
rationale: A roundabout has one crossing before it and one after it, and the second comes just when the learner has signalled and looks for the way out. One gives way at both of them (trafikförordningen 3 kap. 61 §) and drives so that one does not have to stop on them (3 kap. 62 §).
```

### SWR-APP-518 Introduction to a left turn off a country road

The introduction to a left turn off a country road shall show the car wait near the middle of the road until everyone who comes towards it is past, look back once more and turn in on the right half of the side road. The one to a left turn with a queue behind and no gap ahead shall show the car drive on past the side road at the same speed, without a turn signal.

```req
id: SWR-APP-518
title: Introduction to a left turn off a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282, SYS-290
sources: D-228, D-230
verification: test
rationale: A left turn crosses the lane of those who come towards, who must not be hindered (trafikförordningen 3 kap. 24 §), and it may be made only without danger or needless hindrance to those behind (3 kap. 26 §). A learner has to see both: when one can turn, and when one drives on.
```

### SWR-APP-519 Straight wheels before a left turn

While the learner's car waits before a left turn off a country road, the scene shall show its front wheels straight, and shall turn them as the car pulls away.

```req
id: SWR-APP-519
title: Straight wheels before a left turn
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-282
sources: D-228
verification: test
rationale: The introduction advises it. If somebody drives into the car from behind, straight wheels do not send it into the lane of those who come towards. No provision asks for it, so the app says that it is advice (D-230).
```

### SWR-APP-520 Direction signs of a roundabout

At each road out of a roundabout, the scene shall show a direction sign on the refuge that names where the road leads, points out along it and is read by who comes round the ring.

```req
id: SWR-APP-520
title: Direction signs of a roundabout
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-180
sources: D-236
verification: test
rationale: On a real road one finds the way out of a ring by its sign. The sign is F5, which names a goal and points along the road to it.
```

### SWR-APP-521 Names of the streets at a crossing

At a crossing of two streets, the scene shall show the names of both on one post at a corner behind the pavement, each along its own street and for who comes from both sides.

```req
id: SWR-APP-521
title: Names of the streets at a crossing
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-180
sources: D-236
verification: test
rationale: A crossing in a real town says where one is. The sign is F11, which gives the name of a road.
```

### SWR-APP-522 Out of a village

In a drive out of a village, the app shall let the gas take the car over the speed of the village before the sign that ends it, and the teacher shall tell a learner who drives faster there that the speed holds until the sign.

```req
id: SWR-APP-522
title: Out of a village
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-280, SYS-268
sources: D-237
verification: test
rationale: The houses end before the sign does, and many drive faster from there. The speed on a sign holds until another sign gives a new one (vägmärkesförordningen 2 kap. 8 §). In the other drives the gas stops at the limit, so that the learner can look at the road.
```

### SWR-APP-523 Red lights before the learner comes

The app shall have a drive over a railway without barriers whose red lights blink already when the learner comes, and one over a railway where the train is past and the barriers go up. In both, the app shall hold the learner’s car at the line until the lights are out.

```req
id: SWR-APP-523
title: Red lights before the learner comes
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-267, SYS-290
sources: D-237
verification: test
rationale: Nobody may drive over a railway while a light shows red, a bell rings, or a barrier goes down, is down or goes up (trafikförordningen 2 kap. 7 §). Whoever sees no train, or sees it leave, is tempted to drive.
```

### SWR-APP-524 Past somebody who walks along the road

In a drive past somebody who walks along the road, the teacher shall tell the learner in time to slow down, and to go out when nobody comes towards the car. When there is no time to go out, the teacher shall advise the learner to drive past at no more than 30 km/h.

```req
id: SWR-APP-524
title: Past somebody who walks along the road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279, SYS-268
sources: D-237
verification: test
rationale: One drives with care, and so that one can stop for what one can foresee (trafikförordningen 2 kap. 1 § and 3 kap. 14 §). The law has no distance in metres and no speed beside somebody on foot, so the teacher says that it is advice (D-230).
```

### SWR-APP-525 Slow with a queue behind

In a drive in which the learner’s vehicle may go no faster than 30 km/h, the app shall let a queue grow behind it, and the teacher shall tell the learner in time to drive aside at the lay-by, to wait there until everyone is past, and to drive on when it is free. The car shall stand still in the lay-by while the learner looks round before the turn signal.

```req
id: SWR-APP-525
title: Slow with a queue behind
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-279, SYS-281
sources: D-237
verification: test
rationale: Whoever drives slowly where it is hard to overtake slows down, and moves aside as soon as that is possible (trafikförordningen 3 kap. 38 §). An A-tractor may go 30 km/h (4 kap. 20 §). Whoever leaves the lay-by gives way to those on the road (3 kap. 21 §).
```

### SWR-APP-526 Words that stand until they are done

In a drive on a country road, the words with which the teacher asks the learner to slow down or to stop shall stand there until the car is slow enough or has stopped.

```req
id: SWR-APP-526
title: Words that stand until they are done
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268
sources: D-237
verification: test
rationale: Words that went away as soon as the learner braked, and came back when they let go of the brake, looked as if it was done already.
```

### SWR-APP-527 Words that are enough

In the drives of SWR-APP-522 to SWR-APP-525, a learner who does only what the teacher says, 0.6 seconds after it is said, shall have no remark at the end, however much help they have.

```req
id: SWR-APP-527
title: Words that are enough
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268, SYS-269
sources: D-237
verification: test
rationale: A remark on a learner who did as they were told teaches them not to listen.
```

### SWR-APP-528 Eyes at the lights of a railway

While the learner waits in the driver’s seat at a railway that has red lights and no barriers, the scene shall turn the eyes to the lights until they go out.

```req
id: SWR-APP-528
title: Eyes at the lights of a railway
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-290
sources: D-237
verification: test
rationale: The lights stand beside the road. From the line one does not see them straight ahead.
```

### SWR-APP-529 Sign of a slow vehicle

When the learner drives an A-tractor, the scene shall show the sign of a slow vehicle on its back, upright, with its point up and its lower edge 0.6 to 1.8 metres above the road.

```req
id: SWR-APP-529
title: Sign of a slow vehicle
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-180
sources: D-237
verification: test
rationale: VVFS 2003:19, 4 kap. 160 §, 163 § and 164 §, ask for it. It tells those behind that the vehicle is slow.
```

### SWR-APP-530 In reality

On the page of a place for which the package has accident statistics (SWR-CMS-089), the app shall show how many people died at such places in the year of the statistics. A press on it shall open a sheet with what the teacher says of them, each kind of accident with how many died in it and the names of the exercises and places in which one practises against it, the sources, and a button that starts a round of the place.

```req
id: SWR-APP-530
title: In reality
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-291
sources: D-231
verification: test
rationale: The number stands beside the exercises that are about it, and the button leads from the number to the practice. The bars show how one kind of accident compares with all who died, and the app has no pictures of accidents.
```

### SWR-APP-531 Blind spot from outside

From above and from behind the car, in a drive along a road, the app shall show the name of the blind spot over who is in it on the side that the arrow points to, and over nobody else.

```req
id: SWR-APP-531
title: Blind spot from outside
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-285
sources: D-232
verification: test
rationale: The PO drove from above and was told of the blind spot at each change of lanes, although nobody was there. From outside one sees who is there, so the name is for them and not for the learner's own car.
```

### SWR-APP-532 Where nobody may overtake

On a country road, the app shall keep the learner's car in its lane and say why while the line beside it is whole or would be whole before the car was back, while somebody behind has begun to overtake, and while the one ahead turns left.

```req
id: SWR-APP-532
title: Where nobody may overtake
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-185, SYS-265, SYS-292
sources: D-230
verification: test
rationale: Nobody may take a wheel over a whole line (trafikförordningen 3 kap. 11 §), overtake when somebody behind has begun to, or overtake on the left of somebody who has shown that they go there (32 §).
```

### SWR-APP-533 What one waits for behind somebody slow

While the learner is behind somebody slow on a country road and may not overtake them, the app shall say what to wait for: who comes towards the car, the line to be broken again, who overtakes already, or the one ahead to turn left.

```req
id: SWR-APP-533
title: What one waits for behind somebody slow
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268, SYS-292
sources: D-230
verification: test
rationale: Who knows what they wait for learns to see it on their own. How early the app says it follows the help that the learner needs (SWR-APP-432), and whoever needs none has to see it.
```

### SWR-APP-534 While somebody overtakes the learner

While somebody overtakes the learner on a country road, the app shall ask the learner not to drive faster, remark on it when they do, and say when they may drive faster again.

```req
id: SWR-APP-534
title: While somebody overtakes the learner
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-268, SYS-292
sources: D-230
verification: test
rationale: Whoever is overtaken may not speed up or make it harder in any other way (trafikförordningen 3 kap. 38 §). The remark comes only for what the learner did when there had been time to see the other car.
```

### SWR-APP-535 How others overtake

On the country road, whoever overtakes the learner shall show it with the turn signal first, begin only where the line is broken and nobody comes towards them within 15 seconds, and go back to the right when there is room.

```req
id: SWR-APP-535
title: How others overtake
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-187, SYS-292
sources: D-230
verification: test
rationale: What others do in the scene is an example, so they do it by the rules (trafikförordningen 3 kap. 11, 32, 36 and 37 §§), except that they are in a hurry, as many are who overtake. When somebody comes towards them after all, they go back behind the learner, and nobody is hit.
```

### SWR-APP-536 Exercise begins with its introduction

When the learner opens an exercise that has an introduction, on the page of the simulator, on the page of its place, or with the card or the button of the next situation, the app shall begin the round with that introduction, also when the learner has seen it.

```req
id: SWR-APP-536
title: Exercise begins with its introduction
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-282
sources: D-233
verification: test
rationale: The PO asked for it: a tap on an exercise always begins with the film when there is one. The learner can go past it at once (SWR-APP-460). After it comes the next situation of the exercise that the introduction shows.
```

### SWR-APP-537 Left turn off a country road

In a left turn off a country road, the teacher shall say in time when to show it, when to slow down, whom to wait for and when it is free. The teacher shall tell the learner who has so many behind that a stop would hinder them, and no gap ahead, to drive on, and shall say that this is advice. The app shall stop the learner's car near the middle of the road when somebody comes who could not brake in time.

```req
id: SWR-APP-537
title: Left turn off a country road
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-293, SYS-267, SYS-268
sources: D-230, D-234
verification: test
rationale: The learner crosses the lane of those who come towards the car (trafikförordningen 3 kap. 24 §) and slows down before those behind (26 §). Six situations have both: with nobody near, with somebody close behind, with others who come, with a queue behind, with a car behind a lorry that comes, and with somebody who drives past already. Whoever comes too fast to the corner drives on, because a hard brake there is worse than another way (15 § and 16 §).
```

### SWR-APP-538 Picture that goes with a left turn

When the learner's car turns off a country road, the scene shall go with it to the side road in every view, with the road that it turns into in the picture before the car begins to turn.

```req
id: SWR-APP-538
title: Picture that goes with a left turn
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-293
sources: D-234
verification: test
rationale: Whoever turns has to see where to. The picture turns no faster than one can follow with the eyes.
```

### SWR-APP-539 Two mirrors on the way back

When the learner taps the right arrow on the way back past somebody on a country road, the app shall show the look in the mirror and in the side mirror before the turn signal, without the look over the shoulder.

```req
id: SWR-APP-539
title: Two mirrors on the way back
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-285, SYS-292
sources: D-228, D-234
verification: test
rationale: The road has one lane in each direction, so nobody can be beside the car there but the one that it has just driven past. The car comes back when the mirror shows that one. A look over the shoulder takes the eyes away from those who come towards the car.
```

### SWR-APP-540 Deer that one sees in time

The scene shall draw a deer 1.8 times as large as it is, and larger still from high above, up to 2.3 times. The first one shall begin to run when the learner's car is 92 to 104 metres away.

```req
id: SWR-APP-540
title: Deer that one sees in time
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-292, SYS-185
sources: D-234
verification: test
rationale: The PO asked for larger deer. On a phone a deer of its own size is a few points high from above. At 80 km/h a car goes 22 metres in a second, so whoever sees the deer at 100 metres has time to brake.
```

### SWR-APP-541 Sign of the risk

On the world of each exercise that has a number for its risk, on the road of the simulator, on the card of the next situation and on the page of its place, the app shall show the word "Risk" and one, two or three filled triangles of three: one when fewer than 10 people died in five years in the kind of accident that the exercise is about, two for 10 to 99, and three for 100 or more. A screen reader shall hear the grade with the name of the exercise.

```req
id: SWR-APP-541
title: Sign of the risk
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-294
sources: D-235
verification: test
rationale: The number of triangles says it, and never the colour alone. The limits lie where few numbers are near them, so that a new year does not move an exercise by chance.
```

### SWR-APP-542 What the sign of the risk means

The sheet "I verkligheten" of a place shall say what one, two and three triangles stand for, that they are about the kind of accident that the exercise is about, and that the scale is our own.

```req
id: SWR-APP-542
title: What the sign of the risk means
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-294, SYS-291
sources: D-235, D-231
verification: test
rationale: The numbers of the scale are added up, and whoever works up the statistics may not name Trafikanalys as the source of the result. So the scale stands apart from the numbers of the year, which have their source.
```

## 25. Practice drives

The requirements of the door "Övningskörning" (D-238). The engine that follows a drive and judges it is in `packages/simulator/src/route`, and the pages are in `apps/learner/src/driving` (ADR-014). No release has them yet (SWR-APP-591).

### SWR-APP-543 Yes to the recording

Before the first drive, S35 shall ask in a sheet whether the app may record their drives, and shall say that it records where they drive, how fast and how the car turns while they drive, that the drive stays on the phone, and that they can delete it. Before the answer "Ja, spela in" the app shall neither ask the phone for its place nor record anything.

```req
id: SWR-APP-543
title: Yes to the recording
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-296
sources: D-238, D-240
verification: test
rationale: The app's own question comes first, so that they know why the phone asks for the place.
```

### SWR-APP-544 One press to drive

Once they have said yes, one press on the steering wheel "Starta körning" at the foot of S35 shall open S37, which begins to look for the place of the phone at once.

```req
id: SWR-APP-544
title: One press to drive
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295
sources: D-238
verification: test
rationale: The PO wants to start a drive without a choice before it. Whoever sits in the car wants to leave.
```

### SWR-APP-545 First place of a drive

The recording shall begin with the first place that the phone gives as at most 25 metres wrong and that comes less than 5 seconds after the one before it.

```req
id: SWR-APP-545
title: First place of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-295
sources: D-238
verification: test
rationale: A phone may begin with an old place that it remembers, and indoors it is often a street wrong.
```

### SWR-APP-546 What is recorded

The app shall ask the phone for its place once a second, and shall store each place as it comes, with its time, how wrong it may be, the speed and the direction, in a database on the phone that holds only the drives.

```req
id: SWR-APP-546
title: What is recorded
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-295, SYS-298
sources: D-238
verification: test
rationale: A phone that runs out of power still has the drive until then. A database of its own keeps the drives out of the sync.
```

### SWR-APP-547 Ready before the car rolls

Until the car has gone more than 30 metres, S37 shall show what has to be ready: the phone in its holder, the supervisor beside with the certificate, and the sign on the back of the car.

```req
id: SWR-APP-547
title: Ready before the car rolls
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-297
sources: D-238
verification: test
rationale: The supervisor sits beside the learner and counts as the driver (körkortsförordningen 4 kap. 6 and 7 §§), the certificate is in the car (9 §), and the car shows that somebody practises in it (5 §). Nobody holds the phone (trafikförordningen 4 kap. 10 e §).
```

### SWR-APP-548 Dark page on the way

During a drive, S37 shall keep the screen on, go dark 6 seconds after the last touch, light up at a touch, and have one button, "Vi är framme".

```req
id: SWR-APP-548
title: Dark page on the way
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-297
sources: D-238
verification: test
rationale: A light page draws the eyes from the road, above all in the dark. Android gives the app a place only while it is open on the screen, so the screen may not go off.
```

### SWR-APP-549 Way back on the road

During a drive, the phone's own way back shall light S37 and leave the recording as it is.

```req
id: SWR-APP-549
title: Way back on the road
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295
sources: D-238
verification: test
rationale: A press by mistake may not end a drive.
```

### SWR-APP-550 A drive that goes on

When S37 goes away during a drive, the recording shall go on, S35 shall leave that drive out of its list, and its steering wheel shall say "Tillbaka till körningen" and lead back to it.

```req
id: SWR-APP-550
title: A drive that goes on
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295, SYS-299
sources: D-238
verification: test
rationale: A page that goes away does not mean that they have arrived.
```

### SWR-APP-551 Too short a drive

When a drive ends before the car has gone 150 metres, the app shall delete it, and S35 shall say in a popup that no drive was registered and how far they have to go.

```req
id: SWR-APP-551
title: Too short a drive
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295, SYS-299
sources: D-238
verification: test
rationale: The PO asked for the popup after a test of 100 metres that seemed to disappear. A phone that lies still wanders some metres every second and is no drive.
```

### SWR-APP-552 Phone without its place

When the app may not have the place of the phone, has it only roughly, or the phone has turned it off, S37 shall say which of the three it is and what to do, and shall look again once the app has the place.

```req
id: SWR-APP-552
title: Phone without its place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295
sources: D-238
verification: test
rationale: Each of the three has another way out, and nobody should have to guess at the side of the road.
```

### SWR-APP-553 The way of a drive

The app shall take as the way of a drive the roads that together fit all its places best, by how far each place is from the road and how far the car went between them, and shall leave a gap where the phone was silent or lost the car.

```req
id: SWR-APP-553
title: The way of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-302
sources: ADR-014
verification: test
rationale: A phone is some metres wrong, so the nearest road is often not the right one. What it does not know it does not guess.
```

### SWR-APP-554 Crossroads

The app shall count crossings of roads that are less than 26 metres apart as one crossroads, and shall say whether one road ends there, three meet or four, and which way the car went.

```req
id: SWR-APP-554
title: Crossroads
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-302
sources: D-238
verification: test
rationale: A map draws a wide crossroads as several, and the learner drives through one.
```

### SWR-APP-555 Who gives way

The app shall say of a crossroads who gives way by its lights, its signs, its main road or the way out of a car park where the map shows them, shall say that the map shows no sign where equal roads meet without one, and shall say nothing of who gives way where a greater road meets a smaller one without a sign, where a main road begins on their own way, or where their own main road has a gap on the map.

```req
id: SWR-APP-555
title: Who gives way
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-305, SYS-306
sources: D-238
verification: test
rationale: Where a greater road meets a smaller one there is often a sign that the map lacks. The register has gaps in many a main road.
```

### SWR-APP-556 Roundabouts

The app shall say of a roundabout whether it has one lane or two or is a small one, and which exit the car took.

```req
id: SWR-APP-556
title: Roundabouts
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-302
sources: D-238
verification: test
rationale: What one does there differs between the three.
```

### SWR-APP-557 Traffic lights

The app shall count the lights of a crossroads as one set, also those at its crossings, and shall say for how many seconds the car stood still before them.

```req
id: SWR-APP-557
title: Traffic lights
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-302
sources: D-238
verification: test
rationale: A map has a light at each road, and the learner waits once. A phone sees no colour, so the app does not say what the light showed.
```

### SWR-APP-558 Only where the car was

The app shall leave out a place where the line of the phone and the road of the map differ by more than 7 metres in their form, and a roundabout that the car went through faster than 52 km/h.

```req
id: SWR-APP-558
title: Only where the car was
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-305, SYS-302
sources: D-238
verification: test
rationale: A phone is wrong in the same way for a while, so the form of its line is true although its place is not. A car on the motorway above a roundabout is not in it.
```

### SWR-APP-559 Town, country road and motorway

The app shall count a road in a built-up area as town, one that the map has as a motorway as motorway, and any other as country road, shall let a stretch of less than 350 metres belong to what is around it, and shall count the minutes in a car park apart.

```req
id: SWR-APP-559
title: Town, country road and motorway
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-313, SYS-315
sources: D-239
verification: test
rationale: A country road is a road outside a built-up area (D-239). A drive is easier to read in its large parts.
```

### SWR-APP-560 Over the limit

The app shall say that they drove too fast when the car went more than 5 km/h over the limit for at least 15 seconds, by the highest limit within 80 metres of the road before and after, and by that of a road in the same direction within 18 metres beside it.

```req
id: SWR-APP-560
title: Over the limit
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-305
sources: D-238
verification: test
rationale: The PO set the 15 seconds: one overtakes, comes down a hill or sees a new sign. The speedometer never shows less than the car drives (UN Regulation 39), so whoever drives 5 km/h over the limit has seen it. A map puts its sign some metres wrong, and a phone cannot tell two roads beside each other apart.
```

### SWR-APP-561 Room to stop

The app shall say that the car could not have stopped when even its lowest speed over the last 40 metres needs more than 19 metres to stop before a crossroads where the learner gives way, or more than 24 metres before a roundabout, with one second to react and a grip of 0.6.

```req
id: SWR-APP-561
title: Room to stop
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-304
sources: D-238
verification: test
rationale: Whoever gives way shows it by slowing down in time or stopping (trafikförordningen 3 kap. 5 §). The reaction and the grip are those of the simulator. How far one sees is our estimate, so the app gives its numbers and says nothing of a broken rule.
```

### SWR-APP-562 Stop sign

The app shall say of a stop sign that the car never stood still when its lowest speed there was over 9 km/h, that it stopped when the speed was 3.5 km/h or less, and nothing in between.

```req
id: SWR-APP-562
title: Stop sign
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-305
sources: D-238
verification: test
rationale: The speed of a phone comes late, so it cannot tell a short stop from a slow roll.
```

### SWR-APP-563 On to a fast road

The app shall say that they joined a fast road slowly when the highest speed of the car over the first 250 metres was at least 40 km/h but more than 35 km/h under the limit, and the car then sped up by at least 20 km/h within 30 seconds, to at most 20 km/h under the limit.

```req
id: SWR-APP-563
title: On to a fast road
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-305
sources: D-238
verification: test
rationale: One matches the speed to the lane beside (trafikförordningen 3 kap. 23 §). Whoever speeds up at once on the fast road had it free, and whoever does not was held back by the traffic, such as a car in a queue, which never came up to 40 km/h.
```

### SWR-APP-564 Hard brake

The app shall say that they braked hard when the speed fell by at least 4 metres a second in each second for 1.8 seconds or more, from at least 25 km/h.

```req
id: SWR-APP-564
title: Hard brake
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-305
sources: D-238
verification: test
rationale: A phone gives a single speed a little wrong, so one second alone says nothing.
```

### SWR-APP-565 What held them back

S55 shall say how many times they stopped at traffic lights and how many minutes they were in a queue, and that neither counts.

```req
id: SWR-APP-565
title: What held them back
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-305
sources: D-238
verification: test
rationale: Whoever sees that the app understood the queue trusts the rest of what it says.
```

### SWR-APP-566 Question about a sign

Where the map shows no sign at a crossroads and the car came too fast to stop for somebody from the right, S55 shall ask "Fanns det en skylt här?" for one crossroads at a time, and shall use the answer on every drive through it.

```req
id: SWR-APP-566
title: Question about a sign
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-306, SYS-307
sources: D-238
verification: test
rationale: The app asks only where the answer matters, and never twice.
```

### SWR-APP-567 Not right

The sheet of a thing to practise shall have one answer that takes it back, such as "Kartan har fel hastighet" or "Vi stannade", after which the app shall leave it out of that drive and count it as done well.

```req
id: SWR-APP-567
title: Not right
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-307
sources: D-238
verification: test
rationale: The answers name what is most often wrong with each kind, so that one press is enough.
```

### SWR-APP-568 Why they braked

The sheet of a hard brake shall ask what happened, with three answers, and shall show the rule that belongs to the one that they choose.

```req
id: SWR-APP-568
title: Why they braked
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-309
sources: D-238
verification: test
rationale: Only those in the car know why they braked. Often it was right.
```

### SWR-APP-569 The drives

S35 shall show the last drive as a round map with the places that it met around it, and the drives before it in a list, three of them at first and all of them month by month after a press, each with its day, its times, how far and how long it was, and how many things there are to practise.

```req
id: SWR-APP-569
title: The drives
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-299
sources: D-238
verification: test
rationale: The last drive is the one that they want to see, and its places tell without a word what it was.
```

### SWR-APP-570 The example

While the phone has no drive, S35 shall show the example in the place of the last drive, with the words "Se ett exempel" and "Påhittad körning".

```req
id: SWR-APP-570
title: The example
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-316
sources: D-238
verification: test
rationale: It is a round on real streets of Gothenburg that nobody drove, with the errors of a phone.
```

### SWR-APP-571 Name of a drive

The learner shall be able to give a drive a name, which then stands over its day in the list and on its page.

```req
id: SWR-APP-571
title: Name of a drive
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-299
sources: D-238
verification: test
rationale: One finds "Till mormor" sooner than a date.
```

### SWR-APP-572 Delete a drive

After the question "Ta bort körningen?", the app shall delete the places, the turns of the car, the name, the answers, the results and the pictures of a drive from the phone.

```req
id: SWR-APP-572
title: Delete a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-300
sources: D-238, D-240
verification: test
rationale: What is deleted is gone everywhere, because it was only there.
```

### SWR-APP-573 Page of a drive

S55 shall show, from its top, the map of the drive, from when to when it was with how far and how long, what there is to practise with the most dangerous first, the places that it met along a road from start to end, the road signs, and the speed.

```req
id: SWR-APP-573
title: Page of a drive
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-304
sources: D-238
verification: test
rationale: First what they came for, and then everything to explore.
```

### SWR-APP-574 Figure of each kind of place

S55 shall say of each kind of place that the app can judge how many times went well out of how many it judged, of the speed for what share of the time they kept the limit, and of every other kind how many times they met it or how far they drove on it.

```req
id: SWR-APP-574
title: Figure of each kind of place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-303, SYS-301
sources: D-238
verification: test
rationale: Of a place that the app cannot judge, the number says that it was there and nothing more.
```

### SWR-APP-575 Signs that they met

S55 shall show each road sign that stands along the way by the map or by a photograph on its post, with how many times they met it or for how many kilometres it held, and a press on it shall open its sheet in Vägmärken.

```req
id: SWR-APP-575
title: Signs that they met
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-314, SYS-310
sources: D-238, D-244
verification: test
rationale: The learner knows the sign again from the street, and reads there what it means.
```

### SWR-APP-576 Words on what the phone does not see

S55 shall say "Speglar, blinkers och placering ser inte telefonen. Det ser handledaren."

```req
id: SWR-APP-576
title: Words on what the phone does not see
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-308
sources: D-238
verification: test
rationale: It gives the supervisor their part, and keeps the app honest.
```

### SWR-APP-577 Speed beside the limit

S55 shall draw the speed of the whole drive with the limit where the map knows it, and shall move the car on the map to the moment under a finger on that picture, with the speed, the street and the limit in words.

```req
id: SWR-APP-577
title: Speed beside the limit
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311, SYS-303
sources: D-238
verification: test
rationale: A finger on the curve is the shortest way to "what was that?".
```

### SWR-APP-578 Map in full screen

A press on the map of S55 shall open it in full screen, where the learner moves, turns and leans it with fingers, comes nearer and goes farther away with fingers or with buttons, and sees the whole drive with one press, and the way back shall close the map before the page.

```req
id: SWR-APP-578
title: Map in full screen
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301, SYS-311
sources: D-238
verification: test
rationale: The PO wanted to zoom with fingers and with buttons.
```

### SWR-APP-579 The film on the map

"Se rundan" shall drive the way again on the map from its start to its end, slower past each place than between them and in at most three minutes for a drive of 19 minutes, and shall stop for a press or a finger on the speed.

```req
id: SWR-APP-579
title: The film on the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311
sources: D-238, D-240, D-243, D-245
verification: test
rationale: Nobody watches a drive in its real time. Calm at each place, one sees where it was. At a change of lanes it takes some seconds more, so that one sees the lanes.
```

### SWR-APP-580 From place to place

Over the film, the learner shall be able to go to the next place and to the one before, and to choose one main kind of place, such as the roundabouts, after which the map and the film shall have only those.

```req
id: SWR-APP-580
title: From place to place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311, SYS-301
sources: D-238
verification: test
rationale: Whoever wants to see all roundabouts of a drive should not have to look for them.
```

### SWR-APP-581 Simple map

When the phone cannot draw the map, S55 shall show the way over streets that the app draws itself, with the signs of what there is to practise.

```req
id: SWR-APP-581
title: Simple map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301
sources: ADR-014
verification: test
rationale: The map runs in a web view, which a phone can lack the graphics or the memory for.
```

### SWR-APP-582 Kept picture of a map

The app shall keep the drawn map of the 20 newest drives as pictures on the phone, and shall show them at once the next time.

```req
id: SWR-APP-582
title: Kept picture of a map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-299, SYS-298
sources: D-238
verification: test
rationale: A web view takes a second or more to draw a map, and the PO found that slow.
```

### SWR-APP-583 Outside the maps

Of a drive outside the areas that the app has a map of, S55 shall show the way, the times and how far they drove, say that the map is missing there, and judge nothing.

```req
id: SWR-APP-583
title: Outside the maps
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-305, SYS-299
sources: D-238
verification: test
rationale: The drive is theirs also where we have no map.
```

### SWR-APP-584 Page of a kind of place

S56 shall show a film from above of a car that drives through the kind of place, with three to five steps, each with its provision, which plays by itself, goes to the step that the learner presses, and stops at a press on it.

```req
id: SWR-APP-584
title: Page of a kind of place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-309
sources: D-230, D-238
verification: test
rationale: One sees what one does, and reads it at the moment when it happens. A step without a provision says that it is advice (D-230).
```

### SWR-APP-585 Films that keep to the rules

In every film of S56 the driver shall look before the turn signal comes on, and no road user shall run into another.

```req
id: SWR-APP-585
title: Films that keep to the rules
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-309
sources: D-225, D-230
verification: test
rationale: A film that teaches a mistake is worse than none (D-225).
```

### SWR-APP-586 On from a place

S56 shall lead to the lesson about the kind of place, to its film and its exercise in the simulator where there is one, and from each road sign that stands there to its sheet in Vägmärken.

```req
id: SWR-APP-586
title: On from a place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-310
sources: D-238
verification: test
rationale: The road gives the reason to learn, and the rest of the app has the way to do it.
```

### SWR-APP-587 Sheet of a place

The sheet of a place shall show it from above with the way of the car, say what the phone measured there, name the rule with its provision, and open the street in Google Maps only at a press on a row that says so.

```req
id: SWR-APP-587
title: Sheet of a place
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301, SYS-298, SYS-309
sources: D-238
verification: test
rationale: The street itself shows a sign that the map lacks. Google then learns which place it is, so it is their choice.
```

### SWR-APP-588 Film of what could have happened

"Se vad som hände" shall show the place in 3D from its own streets, how fast they came and how far the car needs to stop, and shall say of a road user whom the app puts there that it is made up.

```req
id: SWR-APP-588
title: Film of what could have happened
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-312
sources: D-238
verification: test
rationale: The app does not know who was there, and may not let the learner believe that it does.
```

### SWR-APP-589 The place again

After that film, the learner shall be able to drive the place again with the brake, and shall read afterwards how fast the car came and whether it stopped in time.

```req
id: SWR-APP-589
title: The place again
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-312
sources: D-238
verification: test
rationale: To feel how early one has to brake teaches more than to read it.
```

### SWR-APP-590 Who made the map

S35, S55 and the film of a place shall name "© OpenStreetMap contributors" at their map, and "Trafikverket" where the register is in it.

```req
id: SWR-APP-590
title: Who made the map
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-301, SYS-169
sources: D-239, ADR-014
verification: test
rationale: The Open Database License asks for it.
```

### SWR-APP-591 Not in a release

A release of the app shall hold none of the pages S35, S37 and S55 to S57, and its door Övningskörning shall lead to S42.

```req
id: SWR-APP-591
title: Not in a release
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-169, SYS-298
sources: D-161, D-182, D-238
verification: test
rationale: The library that gives the place brings a library of Google whose licence the PO has not decided on (D-182), and the privacy notice does not name the drives yet. WP-247 (#445) takes this requirement away.
```

### SWR-APP-592 A drive to the computer

In a development build, a press on "Skicka till datorn" at the foot of S55 shall send that drive over the home network to the computer that the app itself came from, and to no other.

```req
id: SWR-APP-592
title: A drive to the computer
type: functional
status: verified
priority: could
phase: pilot
parents: SYS-298
sources: D-238
verification: test
rationale: To hold each sign against its street, whoever builds the app needs a real drive. It never leaves the home of the tester.
```

### SWR-APP-593 Read once

The app shall read a drive over the map once and keep what it found, and shall read it again when the rules of the judging, the map of the area or an answer about a sign has changed.

```req
id: SWR-APP-593
title: Read once
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-299, SYS-303
sources: D-238
verification: test
rationale: To read a drive takes a phone a second or more, and the list has many.
```

### SWR-APP-594 How the car turns

While it records a drive, the app shall store, for each fifth of a second, how far the car has turned to the left or to the right, however the phone leans, and nothing else of what the phone feels.

```req
id: SWR-APP-594
title: How the car turns
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-295
sources: D-240
verification: test
rationale: The gyroscope feels each small turn, and so a change of lanes. One number says nothing of how somebody held the phone or what they did with it.
```

### SWR-APP-595 Yes to more than before

When the learner has said yes to less than the app records now, the app shall ask again before the next drive.

```req
id: SWR-APP-595
title: Yes to more than before
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-296
sources: D-240
verification: test
rationale: A yes holds for what it was said to. The first version of the page did not record how the car turns.
```

### SWR-APP-596 Phone that somebody moves

While somebody moves or turns the phone itself, the app shall store nothing of how the car turns.

```req
id: SWR-APP-596
title: Phone that somebody moves
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-295, SYS-319
sources: D-240
verification: test
rationale: The app cannot tell the turn of a hand from the turn of the car.
```

### SWR-APP-597 Turns held against the road and the places

The engine shall use what the phone felt only when it agrees with the road on the map or with the directions that the places have, and otherwise those directions alone.

```req
id: SWR-APP-597
title: Turns held against the road and the places
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-319
sources: D-240
verification: test
rationale: A phone that lies loosely feels other turns than those of the car. In a town the directions of the places are some degrees wrong, and the line of a road is rough, so either of them alone would blame a phone that lay still. A good receiver knows its direction well enough at speed.
```

### SWR-APP-598 Where a change of lanes is looked for

The engine shall look for changes of lanes only on roads with a roadway for each way and at least two lanes for the way of the car, at least 160 metres from a slip road and 60 metres from where the lanes become more or fewer, outside sharp bends, and where the car drove at least 36 km/h for 20 seconds.

```req
id: SWR-APP-598
title: Where a change of lanes is looked for
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-319
sources: D-240
verification: test
rationale: Near a slip road and where a lane begins or ends, the line of the map itself moves to the side. The path of a slow car is too unsure. Real drives in open data gave the limits (tools/roads/README.md).
```

### SWR-APP-599 A change that is sure

The engine shall tell of a change of lanes, with its side, its lanes, its place, its time and the speed, only when the path of the car is much less likely without it.

```req
id: SWR-APP-599
title: A change that is sure
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-319
sources: D-240
verification: test
rationale: The error of a phone walks slowly, and a car that changes lanes goes over one lane in a few seconds and stays there.
```

### SWR-APP-600 Changes that the phone could not tell

When a drive went on a road with lanes on which the engine cannot follow the car, S55 shall say "Filbytena kunde appen inte se den här gången. De syns bäst när telefonen sitter fast i en hållare."

```req
id: SWR-APP-600
title: Changes that the phone could not tell
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-320
sources: D-240
verification: test
rationale: They learn what to do the next time, and do not think that the app forgot it.
```

### SWR-APP-601 Filbyte

S55 and S56 shall show the changes of lanes as a kind of place of their own, "Filbyte", with how many there were, and never whether one went well.

```req
id: SWR-APP-601
title: Filbyte
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-305, SYS-308
sources: D-240
verification: test
rationale: Whether they looked and signalled the supervisor knows, and not the phone.
```

### SWR-APP-602 Change of lanes from above

The card and the sheet of a change of lanes shall show the road from above with its lanes, the way of the car from the one to the other, and the car before it with its turn signal on, with the side and the speed in words.

```req
id: SWR-APP-602
title: Change of lanes from above
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-321
sources: D-240
verification: test
rationale: A street with a line on it does not show a change of lanes. The road is drawn wider than it is, because a change is long and a lane is narrow.
```

### SWR-APP-603 What the turn signal says

The sheet of a change of lanes shall say "Bilen visar hur man blinkar. Telefonen ser inte om ni gjorde det."

```req
id: SWR-APP-603
title: What the turn signal says
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-308
sources: D-240
verification: test
rationale: Without it, the learner could think that the app saw their indicator.
```

### SWR-APP-604 From a change to the map

A press on "Se filbytet på kartan" in the sheet of a change of lanes shall open the map in full screen, with Filbyte chosen, and drive the car there from five seconds before the change.

```req
id: SWR-APP-604
title: From a change to the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-311
sources: D-240
verification: test
rationale: The PO wants to see on the map how they changed lanes.
```

### SWR-APP-605 Lanes on the map

Where the car changed lanes, the map of a drive shall have the road with its lanes, as wide as they are, and the way and the car shall go over from the one lane to the other.

```req
id: SWR-APP-605
title: Lanes on the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-311
sources: D-240
verification: test
rationale: On the rest of the way the line lies in the middle of the road, because the app does not know the lane.
```

### SWR-APP-606 Down to the lanes

The film on the map shall come so near that one sees the lanes on the six pieces of road on which they changed lanes most often, or on every such piece when Filbyte is chosen.

```req
id: SWR-APP-606
title: Down to the lanes
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-318, SYS-311
sources: D-240
verification: test
rationale: From where one sees a whole crossroads a road is only a line. On a long drive on a motorway the film would otherwise go up and down all the time.
```

### SWR-APP-607 Turn signal of the car

In the film on the map the car shall blink to its side from 70 metres before a change of lanes or a slip road, from 45 metres before a turn, and from the last road before its own in a roundabout, until it is over, and never before the car has passed the crossroads before it.

```req
id: SWR-APP-607
title: Turn signal of the car
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-321
sources: D-225, D-240
verification: test
rationale: The law says in good time and gives no figure (trafikförordningen 3 kap. 65 §), so the figures are ours. A signal before another crossroads misleads the others.
```

### SWR-APP-608 Film before the map is drawn

S55 shall have "Se rundan" on the map from the start, so that a press before the map is drawn starts the film when it is.

```req
id: SWR-APP-608
title: Film before the map is drawn
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311
sources: D-238
verification: test
rationale: The map takes some seconds, and longer on a phone that has much to do. The PO looked for the button and found none.
```

### SWR-APP-609 Map that says nothing

When the web view with the map of a drive has said nothing for 20 seconds, or has stopped, the app shall begin with the map again, each time after a longer wait of at most a minute.

```req
id: SWR-APP-609
title: Map that says nothing
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301, SYS-311
sources: ADR-014
verification: test
rationale: The web view does not tell the app that it found no page, so S55 would keep the picture of the last time, without a film, until somebody closes it.
```

### SWR-APP-615 Who gives way on the way in

Where a one-way road runs together with a main road, the app shall say that they gave way there where the map has the sign, that they had a lane of their own where the map has no sign and gives the main road one lane more outside towns with a limit from 60 km/h, and otherwise the rule for both cases, and shall not judge how they came in.

```req
id: SWR-APP-615
title: Who gives way on the way in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-305, SYS-322
sources: D-242
verification: test
rationale: Of such places in Sweden 4 per cent have a sign outside towns, and 21 per cent in towns, where the new lane is often one for a turn (tools/roads/README.md). A motorway has a place of its own (SWR-APP-564).
```

### SWR-APP-616 Question about a lane of their own

Where they turned on to a main road beside the others, and the map has neither the sign nor the lanes that settle who gives way, S55 shall ask "Hade ni en egen fil här?" once for each such place, and shall use the answer on every drive through it.

```req
id: SWR-APP-616
title: Question about a lane of their own
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-307, SYS-322
sources: D-242
verification: test
rationale: Only the two in the car saw it. After one answer nobody has to say it again.
```

### SWR-APP-617 Slip roads as a kind of their own

S55 and its map shall show the slip roads on to a road and off it as one main kind of place beside the motorway, with the name of the one that the drive had, or of both when it had both.

```req
id: SWR-APP-617
title: Slip roads as a kind of their own
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301
sources: D-238
verification: test
rationale: Whoever has practised the way on to a motorway or off it looks for it by its name. As a small picture under the motorway nobody found it (the PO, 2026-12-30).
```

### SWR-APP-618 Path through a roundabout

From 95 metres before a roundabout with two lanes to 60 metres after it, the engine shall lay the path that the speeds and the turns of the car give on the places of the phone and on the lines of the map, and shall weigh by it every way to go through: the lane well before it, just before it, in it and after it.

```req
id: SWR-APP-618
title: Path through a roundabout
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-323, SYS-324
sources: D-243
verification: test
rationale: A place of a phone is as wrong as a lane is wide, and one is in a roundabout only for some seconds. The shape of the path is right to within some decimetres (tools/roads/README.md).
```

### SWR-APP-619 Seen by the phone, or a guess

The engine shall give the lane in a roundabout as seen by the phone only when it is at least 90 per cent likely, and otherwise the one that most people take who go the same way, as a guess.

```req
id: SWR-APP-619
title: Seen by the phone, or a guess
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-305, SYS-323, SYS-324
sources: D-243
verification: test
rationale: Whoever turns left most often comes in the left lane and takes the inner one, and whoever turns right the outer one. The app shall never let a guess pass for something that it saw.
```

### SWR-APP-620 Roundabout on the map

Where one sees it from near by, the map of a drive shall have a roundabout as wide as it is, with its island, the lanes that each part of it has and the roads that meet it, and the way and the car shall go through it in the lane that the car took.

```req
id: SWR-APP-620
title: Roundabout on the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301, SYS-323
sources: D-243
verification: test
rationale: The PO wants to see in which lane they came, drove around and left. Some roundabouts have two lanes only on a part of the way around.
```

### SWR-APP-621 Down to the roundabouts and the slip roads

The film on the map shall come so near that one sees the lanes at up to ten roundabouts of a drive, those with two lanes first, and at up to eight slip roads, or at all of them when only that kind is chosen, and shall keep the roundabout or the road still in the picture while the car drives there.

```req
id: SWR-APP-621
title: Down to the roundabouts and the slip roads
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311, SYS-323, SYS-325
sources: D-243, D-245
verification: test
rationale: A drive through a town has many roundabouts, and a film that goes down to each of them has no end. The PO has tried the zoom on a phone and wants it as it is.
```

### SWR-APP-622 Roundabout from above

The card and the sheet of a roundabout whose form the map has shall show it from above with its lanes, the roads that meet it and the way of the car in its lane, and shall break that line where the app only guesses the lane.

```req
id: SWR-APP-622
title: Roundabout from above
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-305, SYS-323
sources: D-243
verification: test
rationale: One sees at a look which way the car went, and whether the app knows it.
```

### SWR-APP-623 From a roundabout to the map

A press on "Se rondellen på kartan" in the sheet of a roundabout shall open the map in full screen, with the roundabouts chosen, and drive the car there from 135 metres before it.

```req
id: SWR-APP-623
title: From a roundabout to the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-311, SYS-323
sources: D-243
verification: test
rationale: One chooses the lane well before the roundabout, and often waits before it, so the film begins by metres and not by seconds.
```

### SWR-APP-624 Their word for the lane

The sheet of a roundabout with two lanes shall say which lane the app has and whether those in the car, the phone, the map or only a guess says so, and one press on the other lane shall put it right on that drive.

```req
id: SWR-APP-624
title: Their word for the lane
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-307, SYS-323
sources: D-243
verification: test
rationale: The two in the car were there. What they say goes before the phone and the map.
```

### SWR-APP-625 How many lanes a roundabout has

Where the map does not say how many lanes a roundabout has, the app shall take two when a street with two lanes leads into it and otherwise one, shall say in its sheet that it guesses, and shall use the answer of those in the car on every drive there.

```req
id: SWR-APP-625
title: How many lanes a roundabout has
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-305, SYS-307, SYS-323
sources: D-243
verification: test
rationale: The open map says it for about half of the roundabouts, and the guess is right for 83 of 100 (tools/roads/README.md). After one answer nobody has to say it again.
```

### SWR-APP-626 Outer lane that leads out

Where the outer lane of a roundabout leads out of it before the car does, the engine shall take the inner lane as the one that the car was in, and shall say that the map knows it.

```req
id: SWR-APP-626
title: Outer lane that leads out
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-323
sources: D-243
verification: test
rationale: Nobody can go on in a lane that has left the roundabout, so there is nothing to guess.
```

### SWR-APP-627 Lane of a calm driver

Where neither the phone nor those in the car say the lane, the car of the film shall keep its lane as long as that goes on, shall be in the lane for its turn from 150 metres before it, and shall signal each time it goes over to another lane.

```req
id: SWR-APP-627
title: Lane of a calm driver
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-321, SYS-323
sources: D-243, D-245
verification: test
rationale: One takes the lane for a turn in good time (trafikförordningen 3 kap. 25 §). The film shows how one does it, and a car that wanders between lanes, or goes over without a signal, would teach the wrong thing.
```

### SWR-APP-628 Where the car goes over at a slip road

For each slip road with a lane beside the road, by the map or by the path of the car, the engine shall give where the car went over between the two: as seen by the phone when the ways to have done so that fit its path lie within 20 metres of each other, and otherwise where a calm driver goes over, as a guess.

```req
id: SWR-APP-628
title: Where the car goes over at a slip road
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-305, SYS-325
sources: D-245
verification: test
rationale: Whoever joins a motorway goes over once, so the engine asks only where. The map has the lane at two of three slip roads that lead on, and at one of three that lead off (tools/roads/README.md).
```

### SWR-APP-629 Slip road on the map

Where one sees it from near by, the map of a drive shall have a slip road with the lanes of the road, the lane beside it and the broken line between them, and the way and the car shall go over that line with the turn signal on.

```req
id: SWR-APP-629
title: Slip road on the map
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-321, SYS-325
sources: D-245
verification: test
rationale: The PO wants to see when they came on to the motorway and when they left it. Where a lane goes on with the road nobody goes over, and there is no signal.
```

### SWR-APP-630 End of a motorway

Where a drive went on along the road past the end of a motorway, S55, its map and S56 shall have "Motorvägens slut" as a place of its own, with its sign, how fast they drove there and the rules that hold after it.

```req
id: SWR-APP-630
title: End of a motorway
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-301, SYS-309
sources: D-245
verification: test
rationale: After the sign one may meet others, and somebody may walk, cycle or cross the road (trafikförordningen 9 kap. 1 §). The PO missed it on a drive of their own.
```

### SWR-APP-631 Signs where they stand

The engine shall place a road sign where a photograph shows it, and a sign that nobody has photographed only where the rules for signs want it: 40 metres after a roundabout or a crossroads, or where a limit changes along the road, and never before a roundabout or in it.

```req
id: SWR-APP-631
title: Signs where they stand
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-314, SYS-305
sources: D-244
verification: test
rationale: The register says where a rule holds, and not where its sign stands. A sign where none stands makes the learner look for the wrong thing. Where a photograph says another limit than the map, it is of another day.
```

### SWR-APP-632 Limit after a crossroads

Where a limit begins at a crossroads and no photograph shows its sign, the engine shall give no sign, and S55 shall still say the limit.

```req
id: SWR-APP-632
title: Limit after a crossroads
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-305, SYS-314
sources: D-244
verification: test
rationale: After every other crossroads where the map lets a limit begin, no sign stands on the photographs of the region (tools/roads/README.md).
```

### SWR-APP-633 Signs on one post

On the map, signs that stand less than 25 metres apart shall share a post, at most three on one, with a warning on top, then the limit, what else is forbidden or ordered, the signs of the road, and the sign of a main road lowest.

```req
id: SWR-APP-633
title: Signs on one post
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-314
sources: D-244
verification: test
rationale: Signs beside each other covered each other. At most three signs belong in one set (TSFS 2019:74, advice to 1 kap. 3 § vägmärkesförordningen), and most photographed posts of the region have this order. The PO chose it.
```

### SWR-APP-634 One sign for one thing

The map shall have the sign of a place once, and for the end of a motorway only the first sign that the driver meets.

```req
id: SWR-APP-634
title: One sign for one thing
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-314
sources: D-244
verification: test
rationale: A road can have a sign 200 metres before a motorway ends and one where it ends. On the map that looked like two ends (the PO, 2026-12-30).
```

### SWR-APP-635 Who found the signs

Where S55 shows signs from photographs, it shall have the logo of Mapillary beside the name of the map, and a press on it shall open the home page of Mapillary.

```req
id: SWR-APP-635
title: Who found the signs
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-314, SYS-169
sources: D-244
verification: test
rationale: The terms of Mapillary want the logo and the link wherever its data shows. Nobody else gets anything from the app.
```

### SWR-APP-636 Small map of each drive

S35 shall show each drive in its list with a small round map of its way, shall draw the maps that the phone does not have yet one after the other once the map of the last drive stands there, and shall keep those of the 300 newest drives.

```req
id: SWR-APP-636
title: Small map of each drive
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-299
sources: D-245
verification: test
rationale: The PO wants to know a drive again by its map, as the last one on top. A phone that draws two maps at a time gets slow, and a kept one is there at once.
```

### SWR-APP-637 Speed where the phone missed one

Where the phone gave no speed for a moment, the engine shall take the one between the speeds before it and after it.

```req
id: SWR-APP-637
title: Speed where the phone missed one
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-303, SYS-305
sources: D-238
verification: test
rationale: Its places stood still for a second and then leapt to where the car was, and the leap looked like a speed that the car never had.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Added SWR-APP-081 to SWR-APP-141 for SYS-070 to SYS-168, approved by the PO's merge. |
| 1.2 | 2026-12-08 | SWR-APP-140 is verified: WP-001 added the tracker check to CI, and TC-APP-106 passes. |
| 1.3 | 2026-12-08 | Change request for D-107: SWR-APP-142 adds the open-source notices in the settings. |
| 1.4 | 2026-12-09 | SWR-APP-012, SWR-APP-013, SWR-APP-014, SWR-APP-023 and SWR-APP-117 are verified: WP-004 added exam assembly and scoring to the core, and TC-APP-010, TC-APP-011 and TC-APP-088 pass. |
| 1.5 | 2026-12-09 | SWR-APP-024 to SWR-APP-028 are verified: WP-005 added the mastery estimate, spaced repetition and adaptive selection to the core, and TC-APP-019 to TC-APP-022 pass. SWR-APP-008 stays approved: the core finds the mistakes and TC-APP-006 passes, but the app cannot start a mistakes session until WP-007 adds the screen. |
| 1.6 | 2026-12-09 | SWR-APP-059 is verified: WP-009 added the build check for the interface texts, and TC-APP-045 passes. SWR-APP-058, SWR-APP-060 and SWR-APP-061 are implemented: the app has the four interface languages, the language setting and right-to-left layout, with component tests. They become verified when the system tests TC-APP-044 and TC-APP-046 pass on the Android emulator. |
| 1.7 | 2026-12-09 | Change request: SWR-APP-028 could not be met with a scope of exactly 20 questions, because after 20 answers every question was among the previous 20. A scope of 20 or fewer now waits for every other question of the scope, which the core already does. |
| 1.8 | 2026-12-10 | Change request for ADR-010: SWR-APP-136 takes the app updates from the system's own update server instead of EAS Update, and SWR-APP-112 refers to those updates. EAS Update would send testers' IP addresses to Expo in the United States (SYS-138, SYS-139). |
| 1.9 | 2026-12-10 | SWR-APP-031 is verified: WP-018 added the readiness estimate to the core, and TC-APP-024 passes. SWR-APP-032, SWR-APP-033 and SWR-APP-034 stay approved: the core computes the shares per test area, the answers still needed and the progress per test area, and TC-APP-027 passes, but the app shows them only when the readiness screen comes. |
| 1.10 | 2026-12-10 | Change request for D-110: SWR-APP-138 (the pilot in Expo Go on iPhone) is deprecated, because the pilot runs only on Android. |
| 1.11 | 2026-12-10 | WP-007 adds the practice screens. SWR-APP-010 is verified, because TC-APP-008 passes. SWR-APP-077 is verified: the app now shows the feedback from the stored event, and TC-APP-059 passes. SWR-APP-002, SWR-APP-005, SWR-APP-008, SWR-APP-009 and SWR-APP-011 are implemented, and their system test cases follow with the nightly emulator job (D-111). SWR-APP-001 waits for the entitlement from the sign-in (WP-011), and SWR-APP-003 for the question images (WP-007, part 2). |
| 1.12 | 2026-12-10 | Change request for D-113 and D-114: SWR-APP-136 applies to the store apps too and refines SYS-171. SWR-APP-143 applies only signed updates, and SWR-APP-144 tells the learner when an access has ended. |
| 1.13 | 2026-12-11 | WP-008 adds the exam simulation. SWR-APP-016 is verified, because TC-APP-013 passes. SWR-APP-015 and SWR-APP-017 to SWR-APP-022 are implemented, and their system test cases follow with the nightly emulator job (D-111, WP-038). |
| 1.14 | 2026-12-11 | WP-047 adds the progress screen. SWR-APP-032 and SWR-APP-033 are verified, because TC-APP-025 and TC-APP-026 pass, and SWR-APP-034 is verified, because the screen shows the progress that TC-APP-027 checks in the core. |
| 1.15 | 2026-12-12 | WP-007 draws the images of questions, answer options and road signs from their SVG text (ADR-011). SWR-APP-003 is verified, because TC-APP-002 passes with the image drawn, and SWR-APP-004 is implemented: the image opens in full screen and zooms to four times its size. Its system test case TC-APP-003 follows with the nightly emulator job (D-111, WP-038). |
| 1.16 | 2026-12-12 | WP-014 adds the road sign library and the two kinds of road sign practice. SWR-APP-043 to SWR-APP-046 are implemented. Their system test cases TC-APP-034 and TC-APP-035 follow with the nightly emulator job (D-111, WP-038). |
| 1.17 | 2026-12-12 | WP-037 adds saved questions: a toggle on the question and with its explanation, and a practice session of only the saved questions. SWR-APP-006 and SWR-APP-007 are implemented. Their system test case TC-APP-005 follows with the nightly emulator job (D-111, WP-038). |
| 1.18 | 2026-12-12 | Change request for D-117: SWR-APP-145 lets the learner choose one secondary language or none. SWR-APP-062 switches a question between the interface language and the secondary language, only when one is chosen, and SWR-APP-063 shows the secondary language below the interface language. |
| 1.19 | 2026-12-12 | WP-032 adds the secondary language and the switch on a question. SWR-APP-145 is verified, because TC-APP-111 passes, and SWR-APP-062 is implemented. Its system test case TC-APP-047 follows with the nightly emulator job (D-111, WP-038). |
| 1.20 | 2026-12-12 | WP-024 adds the error report from a question and the report of an official result, which wait on the device in an outbox. SWR-APP-053 is implemented. SWR-APP-054 and SWR-APP-056 stay approved until the sync of WP-026 sends the outbox. The system test cases TC-APP-041 and TC-APP-043 follow with WP-038. |
| 1.21 | 2026-12-12 | WP-032 adds read-aloud with the device's voices and the choice of speed. SWR-APP-064, SWR-APP-065 and SWR-APP-067 are implemented. Their system test cases TC-APP-049 and TC-APP-050 follow with WP-038, and TC-APP-050 also needs the Somali audio (SWR-APP-066) |
| 1.22 | 2026-12-12 | WP-011 adds the sign-in with an email code, and keeps the session in expo-secure-store. SWR-APP-081 and SWR-APP-084 are implemented. TC-APP-063 needs the pilot's server, and TC-APP-065 a review of a device backup |
| 1.23 | 2026-12-13 | WP-026 starts the sync in the app: after sign-in and at start, which restores a new device, 2 seconds after a change, every 25 seconds in the foreground and at once on return to it. SWR-APP-078 and SWR-APP-113 are verified, because TC-APP-060 and TC-APP-085 pass. SWR-APP-085, SWR-APP-086, SWR-APP-087, SWR-APP-127, SWR-APP-130 and SWR-APP-144 are implemented until their system test cases run on emulators (WP-038) and against the pilot's server (TC-ADM-007). |
| 1.24 | 2026-12-13 | WP-022 adds the coach screen, reached from the explanation in practice and from the exam review. SWR-APP-037 is verified, because TC-APP-029 passes. SWR-APP-035, SWR-APP-036 and SWR-APP-038 to SWR-APP-042 are implemented. Their system test cases TC-APP-028 and TC-APP-030 to TC-APP-033 need the gateway with recorded model responses (WP-038). |
| 1.25 | 2026-12-13 | WP-027 adds the change of email address to the settings. SWR-APP-088 is implemented until its system test case TC-APP-068 runs against the pilot's server (WP-038, D-116). |
| 1.26 | 2026-12-13 | WP-033 adds automated accessibility checks of every screen and fixes what they found: rows below the touch size, controls narrower than it, and screens that did not scroll at a text size of 200 %. SWR-APP-070 and SWR-APP-071 are verified, because TC-APP-053 passes. SWR-APP-069, SWR-APP-072 and SWR-APP-073 are implemented until the accessibility audit before the pilot (TC-APP-052) and the system tests with TalkBack (TC-APP-054) and a text size of 200 % (TC-APP-055) pass. |
| 1.27 | 2026-12-13 | WP-034 adds the app's own measures. The app starts an app session when it starts and when it comes back to the foreground after 30 minutes or more in the background, reports the errors that reach React Native's global handler and, in a release build, the promise rejections that nothing handles, and removes email addresses, sign-in codes, tokens and quoted text from the reports. The reports wait in the outbox until the next sync. SWR-APP-131, SWR-APP-132 and SWR-APP-133 are verified, because TC-APP-100 passes. A crash in native code that never reaches JavaScript is not reported, because the pilot has no native crash reporter (ADR-003). |
| 1.28 | 2026-12-13 | WP-011 lets the learner study a package only with access to it. Practice, the exam simulation and the road signs open only when an entitlement from the last sync holds today and the signed-in account owns the store on the device. Otherwise the app says why and offers the sign-in. A build without the API's address stays open until the pilot's server runs (D-116). SWR-APP-100 is verified, because TC-APP-077 passes. SWR-APP-001 is implemented until its system test case TC-APP-001 runs on an emulator (WP-038). |
| 1.29 | 2026-12-13 | WP-036: the app takes the API's address only with https, and a development build also with http for an API in the local network (SWR-APP-139). SWR-APP-139 is implemented. TC-APP-105 runs its http part automatically, and its review of the release build's configuration follows with the pilot's build (WP-012). |
| 1.30 | 2026-12-13 | WP-035: the app shows a survey that a sync brought once, at the next start, and the learner answers it or dismisses it (SWR-APP-120). When the learner opens the app after 14 days or more without use, it asks for the reason, with the five reasons of S23 in the UX specification and a free text, and the learner may skip the question (SWR-APP-121). It asks only while an account is signed in whose study the store holds, because only then can a reply reach the API, and at most one of the two questions shows at a start. The replies wait on the device until the next sync sends them. SWR-APP-120 and SWR-APP-121 are implemented. |
| 1.31 | 2026-12-13 | WP-024: the sync sends the error reports and the official results that wait on the device, also those made offline, and each goes with the ID that the device gave it, so that the API stores a report that the device sends again after a lost response once (SWR-APP-054). The official result carries the readiness estimate from the answers given until the end of the test date (SWR-APP-056). SWR-APP-054 and SWR-APP-056 are implemented. |
| 1.32 | 2026-12-13 | WP-034: SWR-APP-129 is met by the images in the app's bundle (ADR-011). The app holds the SVG text of every image of its releases from its start, so the images of the next questions are loaded before they are shown, and a question draws them in its first render, without a stand-in. `apps/learner/src/content/images.test.tsx` checks both, and TC-APP-098 measures the time to the next question on the reference device. A preloader is needed once the app shows images that it downloads, which ADR-011 reviews at the launch. SWR-APP-129 is implemented. |
| 1.33 | 2026-12-13 | WP-011: the API creates an account when it first takes a sign-in code, so the app asks for a code only after the person has accepted the terms of use, with the privacy notice and the terms one tap away on the sign-in screen (SWR-APP-082). The settings show the current privacy notice and terms of use with their version and date (SWR-APP-083). During the pilot, both are in Swedish, and the build takes the controller's name and address from its environment (G-6, D-123). SWR-APP-082 and SWR-APP-083 are implemented. |
| 1.34 | 2026-12-13 | WP-012: the installation guide for testers, in Swedish, is `docs/07-pilot/installation.md`. It takes the tester from the link in the invitation through the download of the APK, the permission to install it and Play Protect, to the sign-in with the acceptance of the terms and the code, with what to do when a step fails. SWR-APP-137 is implemented, and TC-APP-103 follows the guide with the pilot's build. |
| 1.35 | 2026-12-13 | Change request for D-125 and WP-012. A build of the app with the https address of the API in `TEORIPROFFS_API_URL` checks for and downloads its updates only from the API's update server (SWR-APP-136), and with them the content releases in the bundle (SWR-APP-112). It applies only updates whose signature verifies against the certificate in `apps/learner/certs/`, whose key stays outside the repository (SWR-APP-143). The app changes only with the learner's consent: the settings offer asking before each update, the default, or automatic updates (SWR-APP-146). Without automatic updates, the start screen offers another version at each launch (SWR-APP-147), and the app downloads it and restarts only when the learner accepts (SWR-APP-148). With automatic updates, it downloads the version in the background and runs it from the next launch (SWR-APP-149). The runtime version is the fingerprint of the app's native parts, and a build with EAS refuses to start without an https address. SWR-APP-112, SWR-APP-136 and SWR-APP-143 are implemented, and TC-APP-084, TC-APP-103 and TC-APP-110 run on the first APK, which is built after the visual design (D-124). SWR-APP-146 to SWR-APP-149 are new and verified, because TC-APP-112 to TC-APP-114 pass. |
| 1.36 | 2026-12-13 | WP-030: SWR-APP-099 is verified, because TC-APP-115 passes. The screen Access and purchase (S28) shows the access to the package, and opens the web checkout in the browser at the address that the API returns, with the checkout token in its fragment (D-126). The statement is unchanged. TC-APP-076 runs the whole checkout with Mollie's test card once the web checkout exists. |
| 1.37 | 2026-12-14 | WP-013: SWR-APP-142 is implemented. The open-source notices now also list the 144 native libraries that Gradle adds to the Android build, such as React Native, Hermes, Fresco, AndroidX and Kotlin, with the licence text of each and the notices of its NOTICE files, which Apache-2.0 asks every copy to show. `pnpm notices:native` lists them from the build on a computer with the Android SDK, and `pnpm check:licences` fails when the npm packages with native code change without a new list. The statement is unchanged. TC-APP-108 runs on the first APK, which is built after the visual design (D-124). |
| 1.38 | 2026-12-14 | WP-053: SWR-APP-150 is new and implemented. From the first frame of a cold start, the app shows the launch screen (S29), where the brand mark of D-130 builds itself up below the blue wave of D-131 on the milk white background, and hands over to the first screen at most 5.5 seconds after its first render, or at once at a tap (D-132). TC-APP-116 checks the frames of a start on the first APK (D-124). Change request for D-132: SWR-APP-126 counts a cold start until the home screen has rendered, even when the launch screen still covers it. The count of requirements in the introduction now includes SWR-APP-143 to SWR-APP-150. |
| 1.39 | 2026-12-16 | WP-055: SWR-APP-151 is new and implemented. The first time the app starts with nobody signed in, the home route shows the welcome tour of four pages that the PO approved as drawings (D-133): the crossroads, an explained practice question, a question to the coach and the six packages. Skip and Get started open the email sign-in with the home screen below it, and the device remembers that the tour was seen. TC-APP-117 checks the tour on a phone. The count of requirements in the introduction now includes SWR-APP-151. |
| 1.40 | 2026-12-16 | Change request for D-134: the free tier without an account comes into the pilot. SWR-APP-095 to SWR-APP-097 move from the launch to the pilot, and SWR-APP-095 becomes a must. SWR-APP-152 is new: a locked function opens the sign-in and shows the function after it. SWR-APP-153 is new: the sign-in screen offers to try the free tier without an account. |
| 1.41 | 2026-12-17 | WP-087: SWR-APP-097 is verified: the answers given without an account go to the account at the sign-in, and TC-APP-074 passes against the API's sync. SWR-APP-095 is implemented: the app offers the free tier from the release on the device without an account, with the progress on the device only. TC-APP-073 verifies it once WP-088 shows the rest of the package as locked, which SWR-APP-096 also needs, so SWR-APP-096 stays approved. |
| 1.42 | 2026-12-17 | WP-088: the app shows what needs an account or access as locked: the progress without an account, and the road signs, the whole practice, the whole exam and the coach without access. A lock opens the sign-in, which then shows the chosen function, or access and purchase for an account without access. The sign-in offers to try the free tier without an account. SWR-APP-095, SWR-APP-096 and SWR-APP-152 are verified, because TC-APP-073 passes, and SWR-APP-153 is verified, because TC-APP-118 passes. |
| 1.43 | 2026-12-17 | Change request for D-135: the sign-in continues the welcome tour in place, and Back on the sign-in returns to the tour. SWR-APP-151 no longer keeps the home screen below the sign-in; the free tier stays open from the sign-in instead (SWR-APP-153). SWR-APP-151 is approved again until WP-057 implements the change. |
| 1.44 | 2026-12-17 | WP-057: SWR-APP-151 is implemented again: Skip and Get started hand the tour over to the sign-in in place, and Back on the sign-in returns to the page of the tour (D-135). |
| 1.45 | 2026-12-18 | Change request for D-140: the app gets to know a new learner once after the first sign-in. SWR-APP-154 asks five optional questions, SWR-APP-155 gives the defaults, SWR-APP-156 greets an existing learner by the chosen name, SWR-APP-157 lets the settings change the answers, and SWR-APP-158 starts practice from the level. SWR-APP-049 moves from the launch to the pilot, because a new learner gives the planned test date among the questions. |
| 1.46 | 2026-12-20 | WP-101, D-143: the rationale of SWR-APP-154 points to the screenshots of S31 in `docs/06-ux/mockups/03-new-learner`, in place of the drawing, which leaves the mockups. The statement is unchanged. |
| 1.47 | 2026-12-20 | Change request for D-145: the rationale of SWR-APP-099 says that the API takes no payments in the pilot, so the app says that purchases are not open yet. The statement is unchanged. The introduction counts every requirement. |
| 1.48 | 2026-12-20 | Change request for the plan (D-151 to D-155): section 20 adds the lesson and its read-aloud (SWR-APP-159, SWR-APP-160), the check, its end and its answers (SWR-APP-161, SWR-APP-162, SWR-APP-177 to SWR-APP-179), the state of a moment (SWR-APP-163, SWR-APP-164), Din plan's road, its order and the moment of now (SWR-APP-165 to SWR-APP-168), the next step, its reason and provklar (SWR-APP-169 to SWR-APP-171), the forecast and the study time (SWR-APP-172, SWR-APP-173), the likely score (SWR-APP-174, SWR-APP-175), the practice of a moment (SWR-APP-176), the warm-up (SWR-APP-180, SWR-APP-181) and the first result (SWR-APP-182), as the approved chart of the next step has them. SWR-APP-047 becomes the book, SWR-APP-048 opens the lesson of the question's moment and SWR-APP-050 becomes the daily goal in minutes, and with SWR-APP-057, the result prompt, they move from the launch to the pilot. SWR-APP-158 starts a beginner with the plan's first moment. |
| 1.49 | 2026-12-21 | Change request for D-156 and D-157: SWR-APP-164 shows the state of a moment as a symbol whose shape tells it, and gives the screen reader its word. SWR-APP-183 opens the first three moments of the plan without an entitlement, and SWR-APP-096 counts them in the free tier, so it goes back to approved. SWR-APP-184 explains the symbols at the end of Boken. |
| 1.50 | 2026-12-21 | WP-132 builds Boken, a lesson and its check. SWR-APP-047, SWR-APP-161, SWR-APP-164, SWR-APP-177, SWR-APP-179 and SWR-APP-183 are implemented. SWR-APP-163 and SWR-APP-184 are verified, because TC-APP-128 and TC-APP-143 pass. SWR-APP-159 stays approved until the lessons play their scenes (WP-110), SWR-APP-162 until Din plan starts a check too, and SWR-APP-178 until the app uploads the check answers. The introduction counts SWR-APP-183 and SWR-APP-184. |
| 1.51 | 2026-12-21 | Change request for D-159 and D-160. SWR-APP-184 no longer explains the states at the end of Boken: a tap on a moment's state symbol opens a dialog with the meaning of the state, the result of the latest check and the questions answered wrong, and it goes back from verified to approved. SWR-APP-185 enables the check at the end of a lesson only when the learner has read to the end, and SWR-APP-186 names the sources of a paragraph in one line each, by a short name where the content gives one. |
| 1.52 | 2026-12-21 | WP-132 builds D-159 and D-160. SWR-APP-184, SWR-APP-185 and SWR-APP-186 are verified, because TC-APP-143, TC-APP-144 and TC-APP-145 pass in the automated tests of Boken and on the emulator at 100 % and 200 % text size. |
| 1.53 | 2026-12-21 | WP-060 builds Home with its design (D-162 to D-164). SWR-APP-158, SWR-APP-174 and SWR-APP-175 are verified, because TC-APP-124, TC-APP-137 and TC-APP-138 pass in the automated tests of the core and of Home. |
| 1.54 | 2026-12-21 | Change request for the plan follower (D-165). Section 21 adds today's session (SWR-APP-187 to SWR-APP-190), the phases (SWR-APP-191, SWR-APP-192), the plan's status (SWR-APP-193, SWR-APP-194), the suggestions to move the test and to book it (SWR-APP-195, SWR-APP-196), Din vecka (SWR-APP-197 to SWR-APP-200) and the offer and setting of the reminders (SWR-APP-201, SWR-APP-202). SWR-APP-050 sets the daily goal from the work left in the plan when there is no forecast, instead of 15 minutes. SWR-APP-169 puts the checks of the moments behind an exam's mistakes after their practice, as one step. SWR-APP-173 counts a road sign practice and the review of an exam simulation as study time. SWR-APP-051 moves from the launch to the pilot and from could to should. SWR-APP-172 traces also to SYS-225, the accuracy of its forecast. |
| 1.55 | 2026-12-21 | Change request for the design of S32 (D-166), which the PO approved with five changes. SWR-APP-187 never cuts the first step of a day, plans a later step only when it fits, so that today's session is done when no step fits, and plans the warm-up alone on the test day. SWR-APP-190 shows what each step holds, the state that a moment's check gave, the exam simulation of the next day and the test day without the daily goal. SWR-APP-194 gives the status in its colour with at most two short sentences that leave out the forecast, which is the title. SWR-APP-201 offers the reminders the first time that today's session is done, instead of the first time that the daily goal is reached. SWR-APP-203 shows the state of what the app flags in the colour of its meaning, in the whole app. |
| 1.56 | 2026-12-21 | Change request for D-167: the plan follows the learner's data and never forecasts. SWR-APP-172, the forecast of provklar, and SWR-APP-195, the suggestion to move the test, are deprecated. SWR-APP-169 puts the mistakes of the latest exam simulation and the checks behind them first in every phase, starts a day with a moment not understood or 10 weak questions, and begins the exam training also once every moment has been checked, as SWR-APP-191 does. SWR-APP-204 says which questions are weak. SWR-APP-050 sets the daily goal from the minutes left alone, and SWR-APP-189 counts in them the gaps and the weak questions also in the exam training. SWR-APP-193 keeps only the pause, SWR-APP-194, now Head of Din plan, gives the title without a forecast, SWR-APP-196 suggests booking the test once the learner is provklar, and SWR-APP-203 drops the colours of the statuses that went. SWR-APP-187 plans a step as if the steps before it went well. SWR-APP-171 and SWR-APP-173 trace to SYS-222 and SYS-223 in place of SYS-213. |
| 1.57 | 2026-12-21 | WP-140 builds the engine of the plan in the core and keeps the study time on the phone. SWR-APP-166, SWR-APP-167, SWR-APP-169, SWR-APP-171, SWR-APP-173, SWR-APP-187 to SWR-APP-189, SWR-APP-191, SWR-APP-193, SWR-APP-197 and SWR-APP-204 are verified, because TC-APP-132, TC-APP-133, TC-APP-136, TC-APP-146, TC-APP-148 to TC-APP-150, TC-APP-152, TC-APP-156 and TC-APP-160 pass. SWR-APP-180 is implemented, and TC-APP-140 verifies it with Home (WP-136). SWR-APP-050 stays approved until the app sets the goal at the first start of each day and when the test date changes (WP-125, WP-136). |
| 1.58 | 2026-12-21 | D-168: SWR-APP-194 shows the title that the learner is provklar, with the day since when under it, so that the title of Din plan stays on one line on every phone. The PO approved the change in chat for WP-125. |
| 1.59 | 2026-12-22 | D-169: SWR-APP-205 shows the steps done today as one row from the second, with their number and how many checks gave each state, which opens on a tap and is closed each time Din plan comes into view. The PO approved the change in chat for WP-125. |
| 1.60 | 2026-12-22 | D-170: SWR-APP-206 to SWR-APP-209 open a step of today's session with a tap: a step to come in a sheet with its reason and Börja for that step, the facts of an exam and of an exam's mistakes, a moment done in what its state means, and an exam done in its review. The PO approved the change in chat for WP-125. |
| 1.61 | 2026-12-22 | Change request for the road and the pages of Din plan, as the approved design of S32 shows them (D-166): SWR-APP-165 counts the moments behind the car by their states and names the moment of now and the next four moments, SWR-APP-206 also opens a moment of the road in its sheet, and SWR-APP-210 is new. The PO approved the change in chat for WP-125. |
| 1.62 | 2026-12-22 | WP-125 builds S32 Din plan with its design (D-166 to D-171). SWR-APP-165, SWR-APP-196 and SWR-APP-206 to SWR-APP-210 are verified, because TC-APP-131, TC-APP-155 and TC-APP-163 to TC-APP-166 pass in the automated tests of the app. SWR-APP-168, SWR-APP-190, SWR-APP-192, SWR-APP-194, SWR-APP-198 to SWR-APP-200 and SWR-APP-205 are implemented: their test cases also ask for a phone at 200 % text size or with TalkBack, which WP-145 (#317) does, or for the row of Boken and Din plan that starts a check without its lesson, which WP-132 (#285) builds. |
| 1.63 | 2026-12-22 | Change request for Home's next step and today's minutes, as the PO approved the design (D-172): SWR-APP-170 gives the reasons of the plan of D-167, SWR-APP-182 the number of rules answered unevenly and what such a rule is, and SWR-APP-211 is new. |
| 1.64 | 2026-12-22 | WP-136 builds Home's next step, today's minutes and Här står du (D-172). SWR-APP-170, SWR-APP-181 and SWR-APP-182 are verified, because TC-APP-134, TC-APP-167 and TC-APP-141 passed. |
| 1.65 | 2026-12-22 | The PO accepted the changes to SWR-APP-170 and SWR-APP-182 and the new SWR-APP-211 on 2026-12-22. SWR-APP-211 is verified, because TC-APP-167 passed. |
| 1.66 | 2026-12-22 | D-173: the new SWR-APP-212 colours the test areas of Framsteg and of an exam's result against the pass mark, as the PO decided in chat on 2026-12-22 for WP-141. SWR-APP-203 and SWR-APP-212 are verified by TC-APP-159 and TC-APP-168 (WP-141). |
| 1.67 | 2026-12-22 | D-175: SWR-APP-213 to SWR-APP-223 build Övning (S43), the session's tally and language button, the end of a session (S44), the sheets over the answer, the coach's scope and the zoom buttons, from the design that the PO approved on 2026-12-22 for WP-137. |
| 1.68 | 2026-12-22 | D-176: the new SWR-APP-224 holds the place of a question's missing picture with a drawing, and SWR-APP-225 gives a practice session a title beside its close button that names what it practises, as the PO asked when testing WP-137 on the phone. SWR-APP-010 changes from every source reference with the explanation to at least the first, with how many more, and all of them in full at most one tap away, because the PO found a link for each section too many; it goes back to review for the PO's acceptance. The new SWR-APP-226 gives Svara a haptic for right and wrong, and SWR-APP-227 a setting that turns the app's haptics off. |
| 1.69 | 2026-12-22 | The PO accepted SWR-APP-213 to SWR-APP-227 and the change to SWR-APP-010 on 2026-12-22. They are verified, because TC-APP-169 to TC-APP-184 passed (WP-137). |
| 1.70 | 2026-12-22 | D-177 adds the test coach of a development build without the API's address: SWR-APP-228 its answer, SWR-APP-229 its 3 questions a day, SWR-APP-230 the typing dots of every coach answer and SWR-APP-231 the sheet when the free questions of the day are used up (WP-149). |
| 1.71 | 2026-12-22 | D-179 adds the haptics of the coach (SWR-APP-232), its history on the device (SWR-APP-233) and a notification when its answer arrives in the background (SWR-APP-234) (WP-149). |
| 1.72 | 2026-12-22 | D-180 adds the page of the coach conversations: SWR-APP-235 the conversations, SWR-APP-236 the search, SWR-APP-237 the choices, SWR-APP-238 the rule for a conversation about road signs and SWR-APP-239 the ways from Övning, the start of an exam and the road sign library (WP-151). |
| 1.73 | 2026-12-22 | The PO accepted SWR-APP-228 to SWR-APP-239 on 2026-12-22 after testing them on the phone. They are verified, because TC-APP-185 to TC-APP-196 passed (WP-149, WP-151). |
| 1.74 | 2026-12-22 | D-183 adds SWR-APP-240: Teorikunskap shows the moments understood out of all in its card on top, as a figure and a bar (WP-152). |
| 1.75 | 2026-12-22 | The PO accepted SWR-APP-240 on the phone on 2026-12-22. It is verified, because TC-APP-197 passed (WP-152). |
| 1.76 | 2026-12-23 | Change request for Prov and a whole exam (D-184) and for the pages already built (D-185), whose design the PO approved on 2026-12-23 in WP-126. SWR-APP-241 to SWR-APP-254 are new: the latest exam, Dina prov, how an exam goes, the real test and the practice of the missed questions on Prov (S33), one start for every exam, the mark on a question, the next step of the overview, the end of an exam without a result, the last five minutes, and the result with its one word, its gain, the moments behind the mistakes and the two ways through the review. SWR-APP-255 shows the stretch up to the pass mark, and SWR-APP-256 the test day on Din plan. SWR-APP-022 keeps the chosen time limit for the next exam. SWR-APP-053 reports an error from the explanation in practice and in the review, and no longer from the questions of an exam. SWR-APP-006 saves a question in the review too. SWR-APP-239 leads to the coach conversations from Prov in place of the start of an exam. SWR-APP-169 counts a question that the learner left without an answer among the exam's mistakes in the plan too, as its result does, so that Din plan and Prov give the same number. These five go back to review for the PO's acceptance. SWR-APP-210, SWR-APP-217, SWR-APP-219 and SWR-APP-225 name Dina fel in place of Mina fel, and the rationale of SWR-APP-049 names Prov and Din plan. |
| 1.77 | 2026-12-23 | D-186, after the PO's first test of Prov on the phone: SWR-APP-257 gives an exam a haptic for each choice, the same for every option, and another for Hoppa över. The rationale of SWR-APP-226 names it in place of saying that an exam gives none; its statement stands. |
| 1.78 | 2026-12-23 | The PO accepted SWR-APP-241 to SWR-APP-257 and the changes to SWR-APP-006, SWR-APP-022, SWR-APP-053, SWR-APP-169 and SWR-APP-239 on 2026-12-23, after testing Prov on the phone. They are verified, because TC-APP-133, TC-APP-196 and TC-APP-198 to TC-APP-212 passed. SWR-APP-049 is verified with them: Prov and Din plan change and remove the test date, and TC-APP-200 and TC-APP-211 passed (WP-126). |
| 1.79 | 2026-12-23 | D-187, after the PO's second test of Prov on the phone: SWR-APP-250, before called The last five minutes, changes the colours of the time left step by step from 30 % of the time to the end, in place of once at 5 minutes, SWR-APP-257 gives Nästa and Föregående the haptic of Hoppa över, and SWR-APP-216 keeps the language button on every question of an exam and of its review, as in practice. They are in review until the PO has tested them (WP-126). |
| 1.80 | 2026-12-23 | D-188, as the PO asked in chat: SWR-APP-258 asks about an exam in progress when the app opens, SWR-APP-259 tells that the time of an exam ran out, and SWR-APP-260 lets the windows that come by themselves show one at a time. SWR-APP-257 gives every button of an exam and of its review the haptic of Hoppa över, and SWR-APP-120 keeps a survey for a start without an exam in progress. They are in review until the PO has tested them (WP-126). |
| 1.81 | 2026-12-23 | The PO accepted SWR-APP-258 to SWR-APP-260 and the changes to SWR-APP-120, SWR-APP-216, SWR-APP-250 and SWR-APP-257 on 2026-12-23 (D-187, D-188). SWR-APP-216, SWR-APP-250 and SWR-APP-257 to SWR-APP-260 are verified, because TC-APP-172, TC-APP-206, TC-APP-212 and TC-APP-214 to TC-APP-216 passed, and SWR-APP-120 is implemented again (WP-126). |
| 1.82 | 2026-12-23 | D-190, as the PO asked in chat: SWR-APP-261 gives every button, icon, row and link of the app the haptic of Hoppa över, and every choice the click of an exam's option. SWR-APP-232 gives Skicka in the coach the haptic of a button in place of a light one. They are in review until the PO has felt them on the phone (WP-155). |
| 1.83 | 2026-12-23 | D-191 to D-194, as the PO asked in chat: SWR-APP-262 to SWR-APP-267 explain a lock in a popup, compare the free version with premium, say what is used up and what the free version holds, lead the plan through what is free, and open the first group of road signs. SWR-APP-268 gives each account a study of its own on a phone, and SWR-APP-269 gives the test server its three accounts with premium. SWR-APP-100 holds in every build, SWR-APP-152 comes after the popup of a lock, SWR-APP-096, SWR-APP-097, SWR-APP-033, SWR-APP-175, SWR-APP-213, SWR-APP-214 and SWR-APP-260 follow the free version, SWR-APP-228, SWR-APP-229 and SWR-APP-231 the coach's two limits, and SWR-APP-250 takes the clock from black straight to red. They are in review until the PO has tested them on the phone (WP-156). |
| 1.84 | 2026-12-23 | WP-075, D-189: SWR-APP-270 to SWR-APP-276 state what the learner knows of a road sign, when a known sign comes back, which ten signs a round asks about, in which direction and with which wrong choices, how a missed sign comes back, and that the answers are stored on the device. They are in review until the PO has tried the practice on the phone. The summary counts them, and SWR-APP-261 to SWR-APP-269, which it had left out. |
| 1.85 | 2026-12-23 | WP-074, WP-075, D-196: SWR-APP-277 to SWR-APP-285 describe the page of the road signs, its groups and its search, the page of a group, the sheet of a sign, two signs side by side, the end of a round, the road signs on Home, and the round after a moment about signs. The PO approved the design in chat. They are in review until the PO has tried the pages on the phone. |
| 1.86 | 2026-12-23 | The PO accepted SWR-APP-261 to SWR-APP-285 and the changes to SWR-APP-033, SWR-APP-096, SWR-APP-097, SWR-APP-100, SWR-APP-152, SWR-APP-175, SWR-APP-213, SWR-APP-214, SWR-APP-228, SWR-APP-229, SWR-APP-231, SWR-APP-232, SWR-APP-250 and SWR-APP-260 on 2026-12-23, after the test on the phone (D-189 to D-196). They are verified, because TC-APP-073, TC-APP-217 to TC-APP-236 and the other test cases that verify them passed. TC-APP-035 and TC-APP-142 also wait for their run on the reference devices (WP-074, WP-075, WP-155, WP-156). |
| 1.87 | 2026-12-24 | D-198: SWR-APP-150 names the logo of Teoriproffs in place of the brand mark of D-130. The PO asked in chat for the new name, the new logo and the new launch screen. The time, the tap and the start without a blank frame stay (WP-158). The name is Teoriproffs in place of the working name, and the state of a learner who would pass the test is named provklar (WP-159). |
| 1.88 | 2026-12-24 | D-199, D-200, the flow and the design of Framsteg that the PO approved in chat: SWR-APP-286 to SWR-APP-295 show the chance to pass as times of ten, where the learner stands against the pass mark, the likely score over time, a test area in its sheet with the moments behind its mistakes, what the button starts, the page before the first picture and in the free version, the way to the report, and how the app counts. SWR-APP-032 shows the shares from the 20th answer on, and SWR-APP-034 follows the expected share of right answers in place of the share of the latest answers, so that each test area has one figure. They are in review until the PO has tested the page on the phone (WP-073). |
| 1.89 | 2026-12-24 | D-201 and D-202, which the PO asked for in chat after a test on the phone. Every answer counts towards the first likely score and the chance to pass, except in the free version, where each question counts once: SWR-APP-033, SWR-APP-034, SWR-APP-166, SWR-APP-175, SWR-APP-182, SWR-APP-191, SWR-APP-213, SWR-APP-214, SWR-APP-218, SWR-APP-288, SWR-APP-292 and SWR-APP-293. The end of a session says a share that did not change once (SWR-APP-218). Practice brings new questions first and keeps the 20 questions between two of the same over the sessions of a sitting (SWR-APP-025 to SWR-APP-028), and the estimate is for the questions that an exam simulation would take now (SWR-APP-031). SWR-APP-296 to SWR-APP-300 are new: rules and test areas apart, new questions in an exam simulation, answer options in a new order, steps and rounds without what just came, which changes SWR-APP-272, and pages that show the study now. They are in review until the PO has tested them on the phone (WP-073, WP-162). |
| 1.90 | 2026-12-24 | D-202: SWR-APP-297 leaves out the latest questions, so that two exam simulations in a row share none when the new ones have run out, and SWR-APP-023 lets a second question about a knowledge point come when the new ones are about too few. With the preview of car B, which has 304 questions about 151 knowledge points, two in a row had shared about 9 of 70 questions, and now share none. Both are in review until the PO has tested them on the phone (WP-162). |
| 1.91 | 2026-12-24 | The PO approved Framsteg, the mix and the changed requirements in chat, and their test cases pass: SWR-APP-023, SWR-APP-025 to SWR-APP-028, SWR-APP-031 to SWR-APP-034, SWR-APP-166, SWR-APP-175, SWR-APP-182, SWR-APP-191, SWR-APP-213, SWR-APP-214, SWR-APP-218, SWR-APP-272 and SWR-APP-286 to SWR-APP-300 are verified (WP-073, WP-162). |
| 1.92 | 2026-12-24 | Change request for Hela vägen (D-203, D-204, WP-080). SWR-APP-301 to SWR-APP-315 describe the offer with its three access periods, the one that fits the test date, what access opens, the guarantee, the way through the sign-in, a purchase that is not open, did not go through or waits, the opened road, the page of a learner with access and the purchase on the test server. SWR-APP-099, the pilot's way to the web checkout, is deprecated. SWR-APP-104 and SWR-APP-105 put what the learner buys and the consent on a sheet, SWR-APP-107 and SWR-APP-108 move to the pilot and say the last day in the settings and once in a popup, and SWR-APP-152, SWR-APP-262 and SWR-APP-263 lead a lock to the offer, which no longer shows the free version. They are in review until the PO has tested them on the phone. Hela vägen replaces premium in SWR-APP-033, SWR-APP-175, SWR-APP-231, SWR-APP-264 to SWR-APP-266, SWR-APP-269 and SWR-APP-293, whose meaning stays. |
| 1.93 | 2026-12-25 | Change request for D-203: SWR-APP-089 is deprecated, because no eID is needed, and SWR-APP-111 claims the guarantee with a picture of the result. SWR-APP-081 refines SYS-073 in place of SYS-165, and SWR-APP-091 no longer refines SYS-166 (WP-080). |
| 1.94 | 2026-12-25 | SWR-APP-104, SWR-APP-105, SWR-APP-107, SWR-APP-108, SWR-APP-152, SWR-APP-262, SWR-APP-263 and SWR-APP-301 to SWR-APP-315 are verified, because the automated tests of TC-APP-073, TC-APP-220, TC-APP-223 and TC-APP-251 to TC-APP-261 pass (WP-080). The purchase in the stores themselves is tested at the launch (TC-APP-079). |
| 1.95 | 2026-12-25 | Change request for the settings (D-206, D-207, WP-076 to WP-079, WP-166, WP-167). Section 22 is new: SWR-APP-316 to SWR-APP-326 describe the settings with what holds now, a change that holds at once, the settings without an account, a whole exam for the level "test soon", the tour again, the version with its answers and its update, the question before a sign-out, what the account has, a speed that is heard and the own address. SWR-APP-327 to SWR-APP-333 describe the purchases and their receipts, also as a file and without a connection. Section 23 is new: SWR-APP-334 to SWR-APP-347 describe the settings of a tester, which no release has. SWR-APP-169 has the whole exam of the level before the other steps, after the warm-up of the test day, and SWR-APP-269 lets a tester change the access of their own account. The PO approved the flow and the design in chat, and the merge baselines them. |
| 1.96 | 2026-12-25 | Change request for D-208: SWR-APP-348 says in the first row of the settings whether the learner has the free version or access, and SWR-APP-349 lets a tester put the app without a connection (WP-076, WP-166). |
| 1.97 | 2026-12-25 | SWR-APP-157 and SWR-APP-316 to SWR-APP-349 are verified, because the automated tests of TC-APP-262 to TC-APP-285 pass (WP-076 to WP-079, WP-166, WP-167). Four statements say what the app does: SWR-APP-187 plans the exam simulation that the level asks for whatever its minutes, SWR-APP-324 counts the answers that the app uploads, SWR-APP-334 lets the settings of a tester follow the account to a new address, and SWR-APP-345 hands the facts to the phone's own sheet in place of the clipboard. |
| 1.98 | 2026-12-26 | WP-102, D-209, D-210, D-213: section 24 is new. SWR-APP-350 to SWR-APP-378 describe a traffic situation in the app, with who drives first as the first kind: the scene and its views, the order that the learner gives, what it leads to, the reasons with their provisions, the list for a screen reader and reduced motion, and the pace on every phone. |
| 1.99 | 2026-12-26 | D-214: SWR-APP-379 shows the sign of everyone's road beside the number, and the list of SWR-APP-370 has the signs too (WP-102). |
| 1.100 | 2026-12-26 | WP-102: the first kind of traffic situation is built. SWR-APP-352 to SWR-APP-354, SWR-APP-357, SWR-APP-358, SWR-APP-360 to SWR-APP-363, SWR-APP-365 to SWR-APP-372 and SWR-APP-376 to SWR-APP-379 are verified, because TC-APP-286 to TC-APP-295, TC-APP-298 and TC-APP-299 pass. SWR-APP-350, SWR-APP-351, SWR-APP-355, SWR-APP-356, SWR-APP-359, SWR-APP-364, SWR-APP-374 and SWR-APP-375 are implemented and wait for TC-APP-296 and TC-APP-297 on a phone, and SWR-APP-373 is approved until its time is measured there. SWR-APP-380 is new and verified: a tester reads how the simulator runs on the phone. |
| 1.101 | 2026-12-26 | D-215: SWR-APP-381 to SWR-APP-384 are new, after the scene was taken from the app in the emulator, as a phone does that needs its memory. The app builds it again, says when a device cannot draw it, and shows no button that would change nothing. SWR-APP-385 says with which situation Simulator opens, as the app has done from the start. TC-APP-293, TC-APP-294, TC-APP-301 and TC-APP-302 pass, so they are verified (WP-102). |
| 1.102 | 2026-12-26 | D-216, as the PO asked in chat after testing on the phone: SWR-APP-386 and SWR-APP-387 are new. Whoever turns shows it from the question on, with the turn signals or the arm. SWR-APP-386 is verified, because TC-APP-303 passes, and SWR-APP-387 is implemented and waits for TC-APP-296 on a phone (WP-102). |
| 1.103 | 2026-12-26 | WP-127, D-218: SWR-APP-389 to SWR-APP-404 are new, for the simulator by place and exercise: its page and the page of a place, what the learner has solved, the rounds and the choice of their situations, the variants, the answers on the device, the end of a round, the light and the weather that stay, the free version and the door on Home. SWR-APP-385 is deprecated, SWR-APP-350 no longer takes the light and the weather from the content, and SWR-APP-339 gives a tester's learner solved situations too. D-219: SWR-APP-059 has a list of the texts that wait for their translation. SWR-APP-096 names the free traffic situations. The new ones are verified, because TC-APP-305 to TC-APP-315 pass. SWR-APP-388 is kept for the 3D world (WP-178). |
| 1.104 | 2026-12-26 | WP-103, D-212, D-213, D-218: SWR-APP-405 to SWR-APP-440 are new, for the roundabouts: the right-of-way questions in them, and the drives, in which the learner has a pedal and two arrows and a teacher sits beside. They have the kinds of traffic, the room to drive in, what the teacher says, sees and does, the result with the moment again, the help that fades, the sound and the list. SWR-APP-376 and SWR-APP-400 also hold for a drive, and SWR-APP-398 also stores the remarks of the teacher when a drive ends. They are built: SWR-APP-405 to SWR-APP-412, SWR-APP-414 to SWR-APP-436, SWR-APP-439 and SWR-APP-440 are verified, because TC-APP-316 to TC-APP-329 and TC-APP-301 pass, and SWR-APP-413, SWR-APP-437 and SWR-APP-438 are implemented and wait for TC-APP-330 on a phone. |
| 1.105 | 2026-12-27 | WP-189, D-212, D-220: SWR-APP-441 to SWR-APP-454 are new, for the drives on a motorway: two pedals and one tap for a change of lanes, what the teacher asks for, says, sees and does there, the list, the speed beside its limit, the view that turns with the road, who comes from behind, the mirror and the look over the shoulder, and the road itself. SWR-APP-407, SWR-APP-409, SWR-APP-415, SWR-APP-420 and SWR-APP-428 say that they are about a drive through a roundabout, which was the only one before. SWR-APP-441 to SWR-APP-447, SWR-APP-449, SWR-APP-452 and SWR-APP-453 are verified, because TC-APP-331 to TC-APP-342 pass. SWR-APP-448, SWR-APP-450, SWR-APP-451 and SWR-APP-454 are implemented and wait for TC-APP-343 on a phone, where one sees what the scene draws. |
| 1.106 | 2026-12-27 | D-221, after the PO's test of the simulator on a phone: SWR-APP-455 and SWR-APP-456 are new, for the pace at which an order plays. They are verified, because TC-APP-344 passes. SWR-APP-375 is verified by TC-APP-345: the lines of the roads now have the size of the scene and go out of the picture as the roads do. |
| 1.107 | 2026-12-27 | WP-191, D-222: SWR-APP-457 to SWR-APP-470 are new, for the introduction that shows how one does it before the first try: when it comes and how one goes past it and back to it, its steps with their line, their view and their time, the looks before a change of lanes, the voice, the list, and that it is driven by the rules. They are verified, because TC-APP-346 to TC-APP-354 pass. SWR-APP-375 is also verified by TC-APP-355: between two scenes in the same place the lines stay until the next one stands there. |
| 1.108 | 2026-12-27 | WP-178: SWR-APP-482 is new, for the slow end of a wrong order in the scene. It is verified, because TC-APP-369 passes. The numbers up to SWR-APP-481 belong to the work packages of the introductions and of the simulator's page, which come after this one. |
| 1.109 | 2026-12-27 | D-223: SWR-APP-471 is new, because the films of the introductions must not have sharp movements of the camera. It is verified, because TC-APP-357 passes. |
| 1.110 | 2026-12-27 | WP-192, D-222: SWR-APP-472 and SWR-APP-473 are new, for the introductions to the other exercises of the motorway and to the roundabout, and for the names of what they are about. They are verified, because TC-APP-352 and TC-APP-358 pass. |
| 1.111 | 2026-12-27 | WP-193, D-224: SWR-APP-474 to SWR-APP-476 are new, for the road on the page of the simulator: its exercises with their states, the learner's car, and the introduction from there. SWR-APP-389 no longer has a picture of a place, SWR-APP-403 also says how far the learner has come in the exercise, and SWR-APP-391 has a picture of one of its situations. They are verified, because TC-APP-305, TC-APP-306 and TC-APP-359 to TC-APP-361 pass. The figures at the top of the file count every requirement again. |
| 1.112 | 2026-12-27 | WP-190, D-226: SWR-APP-490 to SWR-APP-504 are new, for the drives on a country road. They are verified, because TC-APP-370 to TC-APP-381 pass. SWR-APP-477 to SWR-APP-489 are kept for the introductions. |
| 1.113 | 2026-12-27 | WP-192, D-225: SWR-APP-477 to SWR-APP-481 are new, for the introductions to the crossings, the even picture of a drive, and the look before every turn signal. SWR-APP-452, SWR-APP-465, SWR-APP-469 and SWR-APP-472 change for that. WP-185, D-227: SWR-APP-483 to SWR-APP-486 are new, for the pedestrian crossings, for those who walk and cycle over a road, and for people who move as people do. They are verified, because TC-APP-342, TC-APP-352 to TC-APP-354, TC-APP-358, TC-APP-362 to TC-APP-368 and TC-APP-383 to TC-APP-388 pass. SWR-APP-487 to SWR-APP-489 are kept for the introductions. |
| 1.114 | 2026-12-27 | WP-190: SWR-APP-505 and SWR-APP-506 are new, because the teacher said that the lane was free without the time for the look round, the arrows and the way back. SWR-APP-491 also has the word to go back. They are verified, because TC-APP-370 and TC-APP-377 pass. |
| 1.115 | 2026-12-27 | WP-185, D-227: SWR-APP-487 to SWR-APP-489, SWR-APP-507 and SWR-APP-508 are new. The learner lets people pass in the drives through a roundabout, the teacher says it in time and remarks on it, people walk along the pavements, and the eyes follow who walks over the road. SWR-APP-420, SWR-APP-425, SWR-APP-428 and SWR-APP-435 name those who walk. They are verified, because TC-APP-366 and TC-APP-389 to TC-APP-394 pass. |
| 1.116 | 2026-12-27 | WP-196, D-231: SWR-APP-530 is new, for what the accident statistics say on the page of a place. It is verified, because TC-APP-420 passes. SWR-APP-509 to SWR-APP-529 are kept for the introductions. |
| 1.117 | 2026-12-28 | WP-197, D-228: SWR-APP-509 to SWR-APP-514 are new, for the introductions to the country road, and are verified. Every exercise has an introduction now (SWR-APP-472). The films of the country road go as fast as one drives (SWR-APP-469), and names also stand at a sign, a distance, the place to brake and an animal (SWR-APP-473). SWR-APP-471 has the limits that its test has had since D-225. SWR-APP-515 to SWR-APP-529 are kept for the introductions. |
| 1.118 | 2026-12-28 | WP-195, D-229: SWR-APP-515 and SWR-APP-516 are new, for the signs of the motorway and their pictures, and are verified. SWR-APP-453 leaves the signs to them. WP-197, D-228: the films of the motorway go as fast as one drives too (SWR-APP-469), and the view from above leans forward there as on a country road (SWR-APP-503). |
| 1.119 | 2026-12-28 | WP-197, D-228: SWR-APP-517 is new, for the introduction to those who walk at a roundabout, and is verified, because TC-APP-402 passes. |
| 1.120 | 2026-12-28 | WP-197, D-228: SWR-APP-518 and SWR-APP-519 are new, for the introductions to a left turn off a country road and the straight wheels of a car that waits there, and are verified, because TC-APP-403 and TC-APP-404 pass. |
| 1.121 | 2026-12-28 | WP-194, D-230, D-232, D-233 and D-234: SWR-APP-531 to SWR-APP-540 are new and verified, for overtaking and the left turn on a country road, for the turn signal that comes on at once from outside, for the exercise that begins with its film, and for larger deer. WP-198, D-235: SWR-APP-541 and SWR-APP-542 are new and verified, for the sign of the risk. |
| 1.122 | 2026-12-28 | WP-195, D-236: SWR-APP-520 and SWR-APP-521 are new, for the direction signs of a roundabout and the names of the streets at a crossing, and are verified, because TC-APP-406 and TC-APP-407 pass. SWR-APP-483 has the sign on both sides of the road, and SWR-APP-516 also holds for the boards of a town. |
| 1.123 | 2026-12-28 | WP-199, D-237: SWR-APP-522 to SWR-APP-529 are new, for five more situations on the country road, and are verified, because TC-APP-408 to TC-APP-410 pass and TC-APP-370, 371, 374 and 375 pass with the new drives. SWR-APP-490, 497, 500 and 504 also have the way out of the village, the lay-by, and somebody who walks along the road. |
| 1.124 | 2026-12-29 | WP-128, D-238: section 25 with SWR-APP-543 to SWR-APP-593 is new, for the practice drives, and is verified, because TC-APP-429 to TC-APP-454 pass. |
| 1.125 | 2026-12-29 | WP-245, D-240: SWR-APP-594 to SWR-APP-609 are new, for the changes of lanes of a practice drive, the turn signals of the car on its map, and a map that comes late. SWR-APP-543, SWR-APP-572 and SWR-APP-579 follow. They are verified, because TC-APP-432, TC-APP-439, TC-APP-441, TC-APP-443 and TC-APP-456 to TC-APP-463 pass. |
| 1.126 | 2026-12-29 | WP-129, D-241: SWR-APP-610 to SWR-APP-614 are new, for the numbers of a picture, advice, road signs and the pictures of a lesson and its check, and are verified, because TC-APP-465 and TC-APP-466 pass. SWR-APP-159 has the headings, points and rows of a lesson and is implemented. SWR-APP-186 holds for a paragraph that has sources. |
| 1.127 | 2026-12-30 | WP-245, D-242: SWR-APP-615 and SWR-APP-616 are new, for who gives way where they come in on a main road beside the others, and SWR-APP-555 says nothing where a main road begins or has a gap. SWR-APP-617 is new, for the slip roads as a kind of place of their own. They are verified, because TC-APP-433, TC-APP-437, TC-APP-449 and TC-APP-467 pass. SWR-APP-610 to SWR-APP-614 are kept for the digital book. |
| 1.128 | 2026-12-30 | WP-248, D-243: SWR-APP-618 and SWR-APP-619 are new, for the lane in a roundabout with two, and are verified, because TC-APP-469 and TC-APP-470 pass. |
| 1.129 | 2026-12-30 | WP-248, D-243: SWR-APP-620 to SWR-APP-627 are new, for the roundabouts on the map and from above, and for what the two in the car say of them. WP-250, D-244, D-245: SWR-APP-628 to SWR-APP-637 are new, for the slip roads, the end of a motorway, the signs where they stand, the small maps and the speed. SWR-APP-575 also has the signs of photographs, and SWR-APP-579 gives the film three minutes. All are verified, because their test cases pass. |
