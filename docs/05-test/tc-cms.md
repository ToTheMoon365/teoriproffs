---
id: TCS-001.CMS
title: Test Cases - Content System (CMS)
type: specification
part of: TCS-001
status: approved
version: 1.30
date: 2026-12-30
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Content System (CMS)

Test cases for the content schema, the content checks and the content build. Unit tests run with Vitest on the test package and on fixtures that each contain one deliberate fault. The [test plan](test-plan.md) describes the test package and the environments.

This file has 61 test cases: 45 unit, 9 integration, 1 system, 6 review.

## 1. Questions, explanations and sources

### TC-CMS-001 Answer options

Run the checks on questions with 1, 2, 5 and 6 options and with 0, 1 and 2 correct options. Expected: only the questions with 2 to 5 options and exactly one correct option pass.

```test
id: TC-CMS-001
title: Answer options
verifies: SWR-CMS-001, SYS-002, SYS-109
level: unit
status: passed
```

### TC-CMS-002 Explanation for every option

Run the checks on a release in which one option of one question lacks its Somali explanation. Expected: the release is rejected, and the missing explanation is named.

```test
id: TC-CMS-002
title: Explanation for every option
verifies: SWR-CMS-002, SYS-008, SYS-109
level: unit
status: passed
```

### TC-CMS-003 Source reference

Run the checks on questions without a source reference and with references that lack the name, the number or the section. Expected: each is rejected, and "Trafikförordningen (1998:1276) 3 kap. 18 §" passes.

```test
id: TC-CMS-003
title: Source reference
verifies: SWR-CMS-003, SYS-009, SYS-109
level: unit
status: passed
```

### TC-CMS-004 Provision wording in the release

Build a release of the test package. Expected: it contains the wording of every provision that a published question cites.

```test
id: TC-CMS-004
title: Provision wording in the release
verifies: SWR-CMS-004
level: integration
status: passed
```

## 2. Exam formats

### TC-CMS-005 Exam format consistency

Run the checks on a format whose area counts do not add up to its total, on formats whose scored count or pass mark exceeds the total, and on a release with fewer knowledge points in an area than the format needs. Expected: each is rejected, and the test format passes.

```test
id: TC-CMS-005
title: Exam format consistency
verifies: SWR-CMS-005, SYS-012, SYS-113, SWR-CMS-009, SYS-019
level: unit
status: passed
```

### TC-CMS-006 Car B exam format

Compare the car B format with Trafikverket's current information and with the release's check record. Expected: 70 questions, 65 scored, a pass mark of 52, 50 minutes, extended limits of 75 and 90 minutes, and a check record with the date and the address of the source.

```test
id: TC-CMS-006
title: Car B exam format
verifies: SWR-CMS-006, SYS-013, SWR-CMS-007, SYS-113, SWR-CMS-008, SYS-018
level: review
status: passed
```

## 3. Study content

### TC-CMS-007 Lessons, links and video

Validate lessons in every content language with their blocks and the sources of each paragraph, a release in which the knowledge point of a question belongs to no moment, one in which it belongs to two moments, and a question with a video and an explanation with a video block. Expected: the lessons and the video media validate, and both releases with a wrong link are rejected.

```test
id: TC-CMS-007
title: Lessons, links and video
verifies: SWR-CMS-010, SYS-043, SWR-CMS-011, SYS-044, SWR-CMS-012, SYS-047
level: unit
status: approved
```

### TC-CMS-028 Road sign model and categories

Validate a complete road sign and copies that each lack one field of the model. Validate the test package definition and a copy in which a road sign category lacks its Arabic name. Build a release with a road sign in a category that the package does not define. Expected: the complete sign and the test package definition pass, each copy is rejected with the missing field named, and the release is rejected with the sign named.

```test
id: TC-CMS-028
title: Road sign model and categories
verifies: SWR-CMS-049, SYS-041, SWR-CMS-050, SWR-CMS-051
level: unit
status: passed
```

### TC-CMS-038 Easily confused signs

Validate a road sign that names two other signs, one that names none, one that names itself and one that names the same sign twice. Then build a release of the test package in which a road sign names a sign that the release does not contain. Expected: the first two pass, the next two are rejected with the reason, and the release is rejected with the sign named.

```test
id: TC-CMS-038
title: Easily confused signs
verifies: SWR-CMS-062, SWR-CMS-065
level: unit
status: passed
```

### TC-CMS-039 Description, moment and typical sign of a sign category

Validate a package definition whose road sign categories have a description in every content language and a typical sign, one of them with a moment and one without. Then remove a description, the Somali text of a description, and a typical sign. Last, build a release of the test package in which one category names a moment that the release does not contain and another names a sign of the first category. Expected: the first definition passes, the three others are rejected with the category named, and the release is rejected with the moment and the sign named.

```test
id: TC-CMS-039
title: Description, moment and typical sign of a sign category
verifies: SWR-CMS-063, SWR-CMS-064, SWR-CMS-065, SWR-CMS-066
level: unit
status: passed
```

### TC-CMS-032 Moments and the goals of the course plan

Validate the moments of the test package, each with its test area, its name in every content language, its place in the book, its place in the plan, its knowledge points and the goals that it covers, and the goals of the course plan with their chapters and sections. Then validate a moment without a test area and one without a place in the plan. Expected: the moments and the goals validate, and the two moments that lack a field are rejected.

```test
id: TC-CMS-032
title: Moments and the goals of the course plan
verifies: SWR-CMS-055, SWR-CMS-056, SYS-205
level: unit
status: passed
```

### TC-CMS-033 Coverage of the course plan

Build a release in which every goal of the course plan is covered by a moment, then remove the only moment that covers one goal and build again. Expected: the first release passes, and the second is rejected with the goal that no moment covers.

```test
id: TC-CMS-033
title: Coverage of the course plan
verifies: SWR-CMS-057, SYS-206
level: unit
status: passed
```

### TC-CMS-034 Check questions

Validate moments with two, three, five and six check questions, each with its answer options, its right answer and its explanation in every content language, and build a release. Expected: the moments with three and five questions validate, those with two and six are rejected, and the question bank of the release holds no check question.

```test
id: TC-CMS-034
title: Check questions
verifies: SWR-CMS-058, SWR-CMS-059, SYS-208
level: unit
status: passed
```

### TC-CMS-035 Sources in a lesson

Validate a lesson in which every paragraph references a provision, the course plan or a publication of an authority, and a lesson with one paragraph without a source. Expected: the first lesson validates, and the second is rejected with the paragraph that lacks a source.

```test
id: TC-CMS-035
title: Sources in a lesson
verifies: SWR-CMS-060, SYS-215
level: unit
status: passed
```

### TC-CMS-062 Parts of a lesson

Validate a lesson with every part. Then take a language from each part: a heading, a point, a row, what a number stands for and what to remember. Take the mark of advice from a paragraph without a source. Give a list a single point, a table a single row, and a block seven road signs. Last, build a release in which a lesson shows a road sign that the release does not have. Expected: only the first lesson passes, and each message names the block, the part and the requirement.

```test
id: TC-CMS-062
title: Parts of a lesson
verifies: SWR-CMS-010, SWR-CMS-060, SWR-CMS-100
level: unit
status: passed
```

### TC-CMS-063 Lessons of car B with their pictures

Read the lessons of car B that have the form of D-241, and the pictures of the book in the app. Expected: the app has each picture that a lesson or its check names, and none takes more than 130 kB. Every check question has a picture, and no two in a check have the same one. A text points only at a number that a picture under the same heading has.

```test
id: TC-CMS-063
title: Lessons of car B with their pictures
verifies: SWR-CMS-101, SWR-CMS-102, SWR-CMS-103
level: integration
status: passed
```

### TC-CMS-036 Moments against course books

Compare the moments of car B with the tables of contents of two current course books for car B, and keep the notes in `.research/` (D-151). Expected: every topic that a book gives a chapter or a section of its own is covered by a moment, and no name, text or order of a book is copied.

```test
id: TC-CMS-036
title: Moments against course books
verifies: SYS-206
level: review
status: passed
```

### TC-CMS-037 Short name of a source

Give the content checks a provision with a name of 24 characters and no short name, one with a name of 25 characters and no short name, one with a name of 25 characters and a short name of 24 characters, and one with a short name of 25 characters. Expected: the first and the third pass, and the second and the fourth are rejected with the provision's file and the reason.

```test
id: TC-CMS-037
title: Short name of a source
verifies: SWR-CMS-061
level: unit
status: passed
```

### TC-CMS-040 Situation model

Validate the sample situation of the test package, and copies of it with one fault each: without its knowledge point, without its exercise or its number there, without its scene in one sentence, with a road user that comes from a road that the place does not have, with two road users from the same road, without the learner's own car, with two of the same kind, with an order that leaves out a road user, and, in the state verified, with a sentence that lacks Somali. Expected: only the sample passes, and each message names the field and the requirement.

```test
id: TC-CMS-040
title: Situation model
verifies: SWR-CMS-067, SWR-CMS-068, SWR-CMS-077
level: unit
status: passed
```

### TC-CMS-041 Order by the rules

Validate the sample situation with each of the other orders of its road users. Expected: the content check rejects each order that the rules do not allow, and names who has to wait for whom.

```test
id: TC-CMS-041
title: Order by the rules
verifies: SWR-CMS-069, SYS-188
level: unit
status: passed
```

### TC-CMS-042 Provisions of the rules

Validate a situation in which the learner turns left on the main road and another one has a stop sign, with and without each of its two provisions. Expected: the check passes only when both are cited, and names the provision that is missing.

```test
id: TC-CMS-042
title: Provisions of the rules
verifies: SWR-CMS-070
level: unit
status: passed
```

### TC-CMS-043 Situation played by the build

Validate a situation in which nobody crosses the way of another, and the nine crossings of the design with every order of their road users. Then validate the sample situation with an engine that lets two touch in a right order, and with one in which a mistake brings nobody near anybody. Expected: the check rejects the first, because every order would be right, passes the nine, and rejects the last two with a message that names the order or the mistake.

```test
id: TC-CMS-043
title: Situation played by the build
verifies: SWR-CMS-071, SWR-CMS-072, SWR-CMS-075
level: unit
status: passed
```

### TC-CMS-044 Situations in a release

Build a release of the test package with its sample situation, with the situation as a draft, and with a knowledge point that no moment has. Expected: the first release contains the situation with the provision that it cites, the second one does not contain it, and the third is rejected with a message that names the knowledge point.

```test
id: TC-CMS-044
title: Situations in a release
verifies: SWR-CMS-073, SWR-CMS-074
level: integration
status: passed
```

### TC-CMS-045 Places and exercises

Validate a package definition with two places of the simulator, and copies of it with the same place twice, with an exercise in two places, with a place that has exercises and no description, and with an exercise without a name. Then build a release with a situation in an exercise that the package does not have, and one with two situations of the same number. Expected: the places and their exercises keep their order, a place that is still to come passes without a description, and every fault is rejected with a message that names the place, the exercise or the situation.

```test
id: TC-CMS-045
title: Places and exercises
verifies: SWR-CMS-076, SWR-CMS-078
level: unit
status: passed
```

### TC-CMS-046 All-way stop

Validate a crossing in which all four roads have the stop sign. Expected: it is rejected with the message that no provision says who begins.

```test
id: TC-CMS-046
title: All-way stop
verifies: SWR-CMS-079
level: unit
status: passed
```

### TC-CMS-047 Variants that hold

Validate the sample situation, which has a taxi and a truck, with an engine in which a bus touches another vehicle in a right order, and with one in which a mistake with a bus brings nobody near anybody. Expected: both are rejected because of the variants with a bus, and each message names the vehicles of the variant and what goes wrong.

```test
id: TC-CMS-047
title: Variants that hold
verifies: SWR-CMS-080, SYS-187
level: unit
status: passed
```

### TC-CMS-048 Languages of the places

Build a release of the test package in which the names of the places and of one exercise are only in Swedish. Expected: the release is rejected, and a message names each language that a place or an exercise with situations lacks. The places that are still to come are not in the way.

```test
id: TC-CMS-048
title: Languages of the places
verifies: SWR-CMS-081
level: integration
status: passed
```

### TC-CMS-049 Situation in a roundabout

Validate a crossing without the kind of its place, a roundabout with a road user in it, a roundabout with signs, and a crossing with a road user in a roundabout. Expected: the first two are valid, the place of the first is a crossing, and the last two are rejected.

```test
id: TC-CMS-049
title: Situation in a roundabout
verifies: SWR-CMS-082, SWR-CMS-083
level: unit
status: passed
```

### TC-CMS-050 Drive

Validate a drive that is complete, one without its road out, one with a kind of traffic that does not exist, one with road users of its own, and one without 3 kap. 16 § among its sources. Expected: the first is valid, the others are rejected, and the message of the last names the provision.

```test
id: TC-CMS-050
title: Drive
verifies: SWR-CMS-084, SWR-CMS-086
level: unit
status: passed
```

### TC-CMS-051 Somebody who comes first

Validate a roundabout where the learner and a taxi on the next road to the right both wait to drive in. Expected: it is rejected with the message that no provision says who begins.

```test
id: TC-CMS-051
title: Somebody who comes first
verifies: SWR-CMS-085, SYS-188
level: unit
status: passed
```

### TC-CMS-052 Drive on a motorway

Validate a drive on a motorway that is complete, one without what happens there, one with something that does not exist, one with road users or a road out of its own, one in a roundabout, and one for each of its provisions without that one among its sources. Expected: the first is valid, the others are rejected, and each message names the field or the provision.

```test
id: TC-CMS-052
title: Drive on a motorway
verifies: SWR-CMS-082, SWR-CMS-086, SWR-CMS-087
level: unit
status: passed
```

### TC-CMS-053 Drive on a country road

Validate a drive on a country road for each thing that happens there, with every provision that the teacher can name and without the one that the drive is about. Then put each of these on a motorway, and each of those of the motorway on a country road. Expected: the first are valid, the second are rejected with the provision that they lack, and the last with the message that it happens on another road than its place.

```test
id: TC-CMS-053
title: Drive on a country road
verifies: SWR-CMS-082, SWR-CMS-086, SWR-CMS-087, SWR-CMS-088
level: unit
status: passed
```

### TC-CMS-054 Accident statistics of a place

Validate a package with accident statistics, and one without them. Then give them a place and an exercise that the simulator does not have, a place and a kind of accident twice, a less common kind first, kinds that add up to more than all who died, and a source without its address. Expected: the first two are valid, and each of the others is rejected with what is wrong.

```test
id: TC-CMS-054
title: Accident statistics of a place
verifies: SWR-CMS-089
level: unit
status: passed
```

### TC-CMS-055 Who goes over a road

Validate a situation in which somebody walks over a road that has a crossing for that, and one in which somebody cycles over it. Then change one thing at a time. Expected: both are accepted. The content build rejects a road without such a crossing, a way that does not go from one side to the other, somebody who walks over no road, a car that goes over it, a truck that waits on the stripes, a roundabout, and a driver who meets who cycles there without a turn. Each message names the field and SWR-CMS-090.

```test
id: TC-CMS-055
title: Who goes over a road
verifies: SWR-CMS-090
level: unit
status: passed
```

### TC-CMS-056 Drive with those who walk

Validate a drive through a roundabout in which somebody walks over the road on the way in, one on the way out and one with both. Then take away the provision on those who walk, and name a place that is none of the three. Expected: the three are accepted with trafikförordningen 3 kap. 61 § among their sources. Without it, the content build names the provision and SWR-CMS-086, and for a place that it does not know the field and SWR-CMS-091. A drive in which nobody walks over the road needs no such provision.

```test
id: TC-CMS-056
title: Drive with those who walk
verifies: SWR-CMS-091, SWR-CMS-086
level: unit
status: passed
```

### TC-CMS-058 Risks of the exercises

Validate a package that has a number for each exercise of the simulator, and one without such numbers. Then leave out one exercise, name one twice, name a place, and give a number that is not whole. Expected: the first two are accepted. The content build rejects each of the others, and the message names the exercise or the field and SWR-CMS-094.

```test
id: TC-CMS-058
title: Risks of the exercises
verifies: SWR-CMS-094
level: unit
status: passed
```

## 4. Languages and translations

### TC-CMS-008 All content languages

Remove the Somali text of the name of one road sign, of the meaning of another road sign and of one theory section in a release. Expected: the release is rejected, and the three items are named.

```test
id: TC-CMS-008
title: All content languages
verifies: SWR-CMS-013, SYS-054, SYS-109
level: unit
status: passed
```

### TC-CMS-009 Translation verification

Change the Swedish original of a verified item and keep its Arabic translation with the old verification record. Expected: the release is rejected until the translation has a passed record against the new version.

```test
id: TC-CMS-009
title: Translation verification
verifies: SWR-CMS-014, SYS-058
level: unit
status: passed
```

### TC-CMS-010 Text alternatives in every language

Remove the Arabic text alternative of an image option and of a question image that is needed to answer. Expected: the release is rejected, and both are named.

```test
id: TC-CMS-010
title: Text alternatives in every language
verifies: SWR-CMS-015, SYS-063
level: unit
status: passed
```

## 5. Read-aloud audio and images

### TC-CMS-011 Somali audio build

Build the audio of the test package against a stub of the voice service, then change one Somali text and build again. Expected: there is an MP3 file, mono at 16 kHz and 32 kbit/s with the voice so-SO-UbaxNeural, for every Somali question, option and explanation, symbols and abbreviations from the list are sent as words, files are named by hash, and the second build generates only the changed text.

```test
id: TC-CMS-011
title: Somali audio build
verifies: SWR-CMS-016, SYS-059, SWR-CMS-017, SWR-CMS-018, SYS-162
level: integration
status: approved
```

### TC-CMS-012 Free allowance for audio

Set the characters used this month just below the free allowance and build texts that would exceed it. Expected: generation stops before the allowance is exceeded, and the remaining texts are listed.

```test
id: TC-CMS-012
title: Free allowance for audio
verifies: SWR-CMS-019, SYS-162
level: unit
status: approved
```

### TC-CMS-013 Audio for every Somali text

Delete one audio file from the test release. Expected: the release is rejected.

```test
id: TC-CMS-013
title: Audio for every Somali text
verifies: SWR-CMS-020, SYS-059, SYS-109
level: unit
status: approved
```

### TC-CMS-014 Somali audio download

Build a release of the test package. Expected: the Somali audio is a separate download, and the manifest lists its size and the hash of every audio file.

```test
id: TC-CMS-014
title: Somali audio download
verifies: SWR-CMS-021, SYS-061
level: integration
status: approved
```

### TC-CMS-015 Images for the app

Build the car B package, then add images until one language exceeds 150 MB without audio. Expected: every image is AVIF or WebP at the sizes the app displays, and the second build fails.

```test
id: TC-CMS-015
title: Images for the app
verifies: SWR-CMS-022, SYS-069
level: integration
status: approved
```

## 6. Content model and states

### TC-CMS-016 Question model

Validate a complete question and copies that each lack one field of the model. Expected: the complete question passes, and each copy is rejected with the missing field named.

```test
id: TC-CMS-016
title: Question model
verifies: SWR-CMS-023, SYS-102, SWR-CMS-024
level: unit
status: passed
```

### TC-CMS-017 States and verification records

Validate items in each state, an item in an unknown state, and a verified item whose Arabic version lacks a passed record for one cited provision. Expected: only draft, verified, approved and withdrawn are accepted, the incomplete item is rejected, and a complete record holds the result, the verifier with the model name for an AI agent, and the time.

```test
id: TC-CMS-017
title: States and verification records
verifies: SWR-CMS-025, SYS-103, SWR-CMS-026, SYS-104, SWR-CMS-029
level: unit
status: passed
```

### TC-CMS-018 Release contents and versions

Build a release from items in every state and approve it, then change one item and build the next release. Expected: only approved item versions are in the first release and are recorded as published from its approval, the changed item gets a new version number, and both versions remain in the release archive.

```test
id: TC-CMS-018
title: Release contents and versions
verifies: SWR-CMS-027, SWR-CMS-028, SWR-CMS-033, SYS-108
level: integration
status: passed
```

### TC-CMS-019 Release approval in the pilot

Inspect the branch protection of main and the release workflow. Expected: releases are built only from main, only the approver can merge to main, and the content checks are required on every pull request.

```test
id: TC-CMS-019
title: Release approval in the pilot
verifies: SWR-CMS-030, SYS-105, SWR-CMS-035, SYS-109
level: review
status: approved
```

### TC-CMS-020 Review sample

Draw samples for releases with 10, 150 and 1,000 new or changed items, twice with the same seed. Expected: samples of 10, 20 and 100 items, and the same seed gives the same sample.

```test
id: TC-CMS-020
title: Review sample
verifies: SWR-CMS-031, SYS-106
level: unit
status: passed
```

### TC-CMS-021 Content origin

Validate items without an origin, with "original", with a named free source, and without the flag for AI participation. Expected: the items without an origin or without the flag are rejected.

```test
id: TC-CMS-021
title: Content origin
verifies: SWR-CMS-032, SYS-107
level: unit
status: passed
```

## 7. Packages

### TC-CMS-022 Package definition

Validate the test package definition and copies that each lack one field. Expected: the country, licence category, content languages, test areas and exam format are required.

```test
id: TC-CMS-022
title: Package definition
verifies: SWR-CMS-036, SYS-114
level: unit
status: passed
```

### TC-CMS-023 Pilot package

List the packages in the pilot's content folder and release. Expected: only car B for Sweden.

```test
id: TC-CMS-023
title: Pilot package
verifies: SWR-CMS-037, SYS-155
level: review
status: approved
```

### TC-CMS-029 Pilot question bank

Count the questions per test area in the car B content release that the pilot starts with. Expected: at least 300 questions in all, and at least 60 in each of the five test areas.

```test
id: TC-CMS-029
title: Pilot question bank
verifies: SWR-CMS-052, SYS-170
level: review
status: approved
```

### TC-CMS-024 Free tier selection

Mark 50 questions and one fixed exam simulation of the test package as free. Expected: the release lists exactly these as the free tier.

```test
id: TC-CMS-024
title: Free tier selection
verifies: SWR-CMS-038
level: unit
status: passed
```

### TC-CMS-030 Free exam format

Give the free exam of the test package a format of its own, then try a format whose area counts do not add up, and a free exam whose questions do not match its format. Expected: the release carries the format of the free exam beside the full one, and the checks reject the two faulty ones.

```test
id: TC-CMS-030
title: Free exam format
verifies: SWR-CMS-053, SYS-095
level: unit
status: passed
```

### TC-CMS-031 Car B free tier

Read the free tier of the car B release. Expected: five practice questions and ten other questions, two from each test area, all approved; a free exam format of ten questions, a pass mark of eight, seven minutes and extended limits of 11 and 13 minutes; and the PO's approval of the chosen questions.

```test
id: TC-CMS-031
title: Car B free tier
verifies: SWR-CMS-054, SYS-176
level: review
status: approved
```

## 8. Content tool and releases from the launch

### TC-CMS-025 Content tool roles and import

Import the pilot content into the content tool, then sign in as an editor and as an approver. Expected: every item keeps its versions, states and verification records, and only the approver can approve a release.

```test
id: TC-CMS-025
title: Content tool roles and import
verifies: SWR-CMS-040, SYS-111, SWR-CMS-041, SWR-CMS-042
level: system
status: approved
```

### TC-CMS-026 Agent access

Create a draft and a verification record through the REST API with an agent's key, then revoke the key. Expected: both are created with the agent named, and the revoked key is refused.

```test
id: TC-CMS-026
title: Agent access
verifies: SWR-CMS-043
level: integration
status: approved
```

### TC-CMS-027 Release signing and storage

Approve a release in the content tool. Expected: it is signed with Ed25519 with a key that is neither in the repository nor in the database, and it is uploaded to Object Storage in the Paris region.

```test
id: TC-CMS-027
title: Release signing and storage
verifies: SWR-CMS-044, SWR-CMS-045
level: integration
status: approved
```

## 9. Maps of real roads

### TC-CMS-059 Map of an area

Make the map of a small area from an answer of the open map and from pictures of the register. Give the register a main road, built-up areas, signs at clear and at unclear crossings, and a sign beside no road. Expected: the file has the roads that one drives on with their names, limits and directions, the lights and the crossings, and the houses, the trees and the green land. The main road, the built-up areas and the clear signs are those of the register. The unclear signs are left out, and the map names who made it.

```test
id: TC-CMS-059
title: Map of an area
verifies: SWR-CMS-095, SWR-CMS-096, SWR-CMS-097, SYS-315
level: unit
status: passed
```

### TC-CMS-060 Drives of a tester

Send drives to the receiver on the computer from addresses at home and outside, send it something that is no drive, and name a folder in the repository. Expected: it takes only drives, only from the home network, and only into a folder outside the repository.

```test
id: TC-CMS-060
title: Drives of a tester
verifies: SWR-CMS-098
level: unit
status: passed
```

### TC-CMS-061 Lanes of the roads

Give the tool roads with their lanes as the open map writes them: a motorway, one with a lane that only leads off, a road for both ways with as many lanes for each and with more for one, one with a lane to turn left from, and one with an odd number that the map does not explain. Expected: the file has the lanes of each way, which of them only lead off or on to the road, and where the line of the road lies among them. A road with one lane for each way has only a mark that says so, and one of which the map does not know has nothing.

```test
id: TC-CMS-061
title: Lanes of the roads
verifies: SWR-CMS-099
level: unit
status: passed
```

### TC-CMS-064 Lanes of the roundabouts

Give the tool roundabouts whose lanes the open map has in part: one with other pieces that agree and one whose pieces do not, a large one and a small one between streets with two lanes, and one where somebody has said the lanes of a piece. Expected: what somebody has said goes first, also where the map says something else. The other pieces get their lanes from those that agree, and then from the streets of a large one. What the map has stays as it is, and what nobody knows stays without lanes.

```test
id: TC-CMS-064
title: Lanes of the roundabouts
verifies: SWR-CMS-104
level: unit
status: passed
```

### TC-CMS-065 Signs from photographs

Give the tool what Mapillary answers for an area: a limit that was photographed in three years with two numbers, the two sides of one post, a sign that no car heeds, one without a place, and a kind that turned out to be another sign in Sweden. Give it an area that is larger than one question may be. Expected: each sign is there once, as somebody last saw it, with its code, its place, the way that it faces and the month. The other three are left out. Every code is a sign of Vägmärken, and the questions cover the whole area.

```test
id: TC-CMS-065
title: Signs from photographs
verifies: SWR-CMS-105
level: unit
status: passed
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | TC-CMS-001, -002, -003, -008, -009, -010, -016, -017, -021 and -022 passed in WP-002. They are Vitest tests in packages/content-schema and packages/test-package that carry their IDs. |
| 1.2 | 2026-12-09 | TC-CMS-004, TC-CMS-005, TC-CMS-018 and TC-CMS-020 passed: the automated tests in `tools/content/content.test.ts` build releases of the test package into a temporary archive, reject broken formats, too few knowledge points, missing provisions and changes without a new version number, and draw review samples of 10, 150 and 1,000 items (WP-003). |
| 1.3 | 2026-12-10 | WP-014: TC-CMS-028 for the road sign model and the sign categories. TC-CMS-008 also removes the Somali meaning of a road sign, and returns to approved until it passes again. |
| 1.4 | 2026-12-10 | Change request for D-109: TC-CMS-029 counts the questions of the car B release that the pilot starts with (SWR-CMS-052, SYS-170). |
| 1.5 | 2026-12-11 | TC-CMS-008 and TC-CMS-028 passed: Vitest tests in packages/content-schema and tools/content that carry their IDs check the road sign model, the road sign categories and the languages of the sign meaning (WP-014). |
| 1.6 | 2026-12-13 | TC-CMS-006 passed. The review on 2026-12-13 compared the car B format with Trafikverket's pages on the knowledge test for B (last updated 25 November 2026) and on adapted tests (last updated 15 May 2026). The test has 70 questions ("Provet innehåller 70 frågor med svarsalternativ"), 5 of them are test questions that do not count, so 65 are scored, 52 points pass ("Får du 52 poäng eller mer är provet godkänt"), and the time is 50 minutes ("Provtiden är 50 minuter"). The extended time for B is 75 minutes for the written test, and the oral tests take 90 minutes. Both pages are in the record of the check in `content/se-b/package.yaml`. `pnpm content:release` requires that record with the first release and with every change of the format, and `tools/content/content.test.ts` tests it (SWR-CMS-007). The format does not list the tests with an interpreter, which take 100 minutes for the written test of B and 120 minutes for the oral tests. |
| 1.7 | 2026-12-16 | Change request for D-134: TC-CMS-030 checks the free exam's own format, and TC-CMS-031 reviews the free tier of car B. |
| 1.8 | 2026-12-16 | TC-CMS-024 and TC-CMS-030 passed: Vitest tests in tools/content that carry their IDs build releases of the test package with its free tier, with 50 free practice questions, and with faulty free exam formats and exams (WP-085). |
| 1.9 | 2026-12-20 | Change request for the plan (D-151, D-152, D-155): TC-CMS-032 to TC-CMS-035 check the moments and the goals of the course plan, the coverage of the course plan, the check questions and the sources of a lesson, and TC-CMS-036 reviews the moments against two course books. TC-CMS-007 checks the lessons and the link from a question through the moment of its knowledge point. The introduction counts every test case. |
| 1.10 | 2026-12-21 | TC-CMS-032, TC-CMS-033 and TC-CMS-036 passed (WP-124). TC-CMS-032 no longer names the estimated minutes of a moment, which SWR-CMS-055 does not store. Vitest tests in packages/content-schema, packages/test-package and tools/content that carry their IDs check the moments and the course plan of the test package, and build a release without the only moment that covers a goal. The review on 2026-12-21 compared the 60 moments of car B with the tables of contents of two current course books for car B. It found no moment for the car owner's duties or for vehicle types and sizes, which both books give chapters, so WP-124 added the two moments and the knowledge point of cycle streets. After that, every topic that a book gives a chapter or a section of its own within the five test areas is covered by a moment. The introduction of one book, on the licence process and the two tests, lies outside the five test areas (D-151), and the court cases in the other book are examples across the rules, not a topic. The notes are in `.research/`, and no name, text or order of a book is copied. TC-CMS-007 checks the link from a question to its moment (SWR-CMS-011) in a Vitest test that carries its ID, and stays approved until the lessons and the video are built. |
| 1.11 | 2026-12-21 | TC-CMS-034 and TC-CMS-035 passed (WP-129): Vitest tests in packages/content-schema, packages/test-package and tools/content that carry their IDs validate lessons with two, three, five and six check questions, a paragraph without a source and a source that the lesson does not list, and build a release of the test package with a lesson for each moment and no check question in its question bank. TC-CMS-007 has tests for the lessons, and stays approved until the explanation with a video block is tested. |
| 1.12 | 2026-12-21 | D-160: TC-CMS-037 checks the short name of a source. |
| 1.13 | 2026-12-21 | TC-CMS-037 passes in the Vitest tests of packages/content-schema (WP-132). |
| 1.14 | 2026-12-23 | WP-154, D-189: TC-CMS-038 checks the signs that a learner easily takes a sign for, and TC-CMS-039 the description, the moment and the typical sign of a road sign category. Both pass in the Vitest tests of packages/content-schema, packages/test-package and tools/content. |
| 1.15 | 2026-12-26 | WP-102: TC-CMS-040 to TC-CMS-044 check a traffic situation, its order by the rules, its provisions, its playback and its place in a release. |
| 1.16 | 2026-12-26 | WP-102: TC-CMS-040 to TC-CMS-044 pass in the Vitest tests of packages/content-schema, packages/test-package and tools/content. TC-CMS-043 also has a playback in which two touch, and a mistake that shows nothing. |
| 1.17 | 2026-12-26 | WP-127, D-218: TC-CMS-045 to TC-CMS-048 check the places of the simulator with their exercises, an all-way stop, the variants of a situation and the languages of the places. TC-CMS-040 also leaves out the exercise and the number of a situation. They pass in the Vitest tests of packages/content-schema, packages/test-package and tools/content. |
| 1.18 | 2026-12-26 | WP-103, D-212: TC-CMS-049 to TC-CMS-051 are new, for the place of a situation, the road users in a roundabout and the drives (SWR-CMS-082 to SWR-CMS-086). They pass. |
| 1.19 | 2026-12-27 | WP-189, D-220: TC-CMS-052 is new, for a drive on a motorway (SWR-CMS-087). It passes in the Vitest tests of packages/content-schema. |
| 1.20 | 2026-12-27 | WP-190, D-226: TC-CMS-053 is new, for a drive on a country road and for one that does not happen on the road of its place (SWR-CMS-088). It passes in the Vitest tests of packages/content-schema. The introduction counts the test cases again. |
| 1.21 | 2026-12-27 | WP-185, D-227: TC-CMS-055 is new, for somebody who walks or cycles over a road (SWR-CMS-090). It passes in the Vitest tests of packages/content-schema. |
| 1.22 | 2026-12-27 | WP-185, D-227: TC-CMS-056 is new, for a drive through a roundabout in which somebody walks over the road (SWR-CMS-091). It passes in the Vitest tests of packages/content-schema. |
| 1.23 | 2026-12-27 | WP-196, D-231: TC-CMS-054 is new, for the accident statistics of a place (SWR-CMS-089). It passes in the Vitest tests of packages/content-schema. |
| 1.24 | 2026-12-28 | WP-198, D-235: TC-CMS-058 is new, for the risks of the exercises (SWR-CMS-094). It passes in the Vitest tests of packages/content-schema. TC-CMS-057 is kept for the films. |
| 1.25 | 2026-12-29 | WP-128, D-238 and D-239: section 9 with TC-CMS-059 and TC-CMS-060 is new, for the map of an area and the drives of a tester (SWR-CMS-095 to SWR-CMS-098). They pass in the Vitest tests of tools/roads. |
| 1.26 | 2026-12-29 | WP-245, D-240: TC-CMS-061 is new, for the lanes of the roads (SWR-CMS-099). It passes in the Vitest tests of tools/roads. |
| 1.27 | 2026-12-29 | WP-129, D-241: TC-CMS-062 and TC-CMS-063 are new, for the parts of a lesson and the pictures of the lessons of car B. They pass in the Vitest tests of packages/content-schema and tools/content. |
| 1.28 | 2026-12-30 | WP-245, D-242: TC-CMS-061 also has the mark of a road with one lane for each way. |
| 1.29 | 2026-12-30 | WP-248, D-243: TC-CMS-064 is new and passes, for the lanes of the roundabouts (SWR-CMS-104). TC-CMS-062 and TC-CMS-063 are kept for the digital book. |
| 1.30 | 2026-12-30 | WP-250, D-244: TC-CMS-065 is new and passes, for the signs from photographs (SWR-CMS-105). |
