// How the learner drives on a fast road with a teacher in the seat beside: the motorway (WP-189 #377) and the country road (WP-190 #378).
// It follows the flow of the roundabouts (teacher.spec.js, D-212), and says what a road with lanes and speed adds (D-220, D-226).
const LX = 60, LW = 276; // the sound, the learner who does not see the picture, and the tests
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the teacher says
window.SPEC = {
  id: 'simulator-fast-road',
  name: 'The learner drives on a fast road',
  title: 'The learner drives on a motorway or a country road',
  subtitle: 'What the app asks, sees and says when the learner drives on a road with speed, in the flow that the PO approved for the roundabouts (D-212). The PO ordered the motorway and the country road on 2026-12-27 (D-220, D-226, WP-189 #377, WP-190 #378), and overtaking the same day (D-230, WP-194 #386).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 480, title: '"Vad gör du?" on a fast road, from S53 or from a round', link: 'flowchart.drawio.svg' },
    { id: 'ask', kind: 'screen', x: MX, below: 'in', gap: 56, w: MW, title: 'S36 The teacher asks for one thing', items: ['On the motorway: "Kör ut på motorvägen", "Ta nästa avfart", "Kör om lastbilen", "Byt till vänster körfält" or "Fortsätt i höger körfält"', 'On the country road: "Följ vägen", "Kör in i samhället", "Kör över järnvägen", "Kör om traktorn när det är fritt", or the same with a cyclist or a slow car', 'Each situation has its own stretch of the same road, so nothing is built again between them', 'Everyone stands still until the learner drives off'], ids: 'SWR-APP-443, SWR-APP-490, SWR-APP-419, SWR-APP-433' },
    { id: 'drive', kind: 'screen', x: MX, below: 'ask', gap: 56, w: MW, title: 'S36 The learner drives', items: ['Two pedals: "Gas" and "Broms". The car rolls on when neither is held, as a real car does', 'One tap on an arrow from the seat: one looks in the side mirror and over the shoulder first, and the arrow comes on after that (D-225). Then the car comes over by itself when the lane is free', 'From outside the arrow comes on at once, and "Döda vinkeln" stands only over somebody who is there (D-232)', 'The speed stands beside the sign with the limit, and on the country road beside the signs that warn of what is ahead', 'The view from above turns with the road, and shows who comes from behind at its lower edge', 'On the country road it leans forward, so that one sees 100 metres ahead, and its upper edge shows who comes towards the learner, an animal that runs and a train, with how far away they are', 'From the seat the mirror hangs over the road. The head turns over the shoulder before the arrow comes on, and to both sides before a railway without lights'], ids: 'SWR-APP-441, SWR-APP-442, SWR-APP-448 to SWR-APP-452, SWR-APP-481, SWR-APP-499 to SWR-APP-504, SWR-APP-531' },
    { id: 'sees', kind: 'step', x: MX, below: 'drive', gap: 56, w: MW, title: 'The teacher sees how it goes (3 kap.)', items: ['Fart: the speed of the others on the way on to the road, the limit in the exit and in a village, and a sharp curve (15 §, 16 §, 17 §, 23\u00a0§)', 'Körfält: who is beside or comes from behind, and back to the right (43 §, 37 §)', 'Avstånd: 3 seconds is good, and under 0.9 is a fault (2 §)', 'Blinkers: in time before each change of lanes (65 §)', 'Flyt: room for who comes on, and no slowing down without a reason (43 §, 16 §)', 'Avfart: the exit that was asked for. To drive past it is the wrong way and no fault', 'Omkörning: who comes towards the learner, the whole line, who behind has begun, who ahead turns left, and back to the right (11\u00a0§, 32 §, 36 §, 37 §)', 'When somebody overtakes the learner: no more gas until they are past (38 §)', 'Järnväg: the lights, the barriers, and room for the car behind the rails (2 kap. 7 §)', 'Djur: the brake in time, and the animal that follows the first one (14 §)'], ids: 'SWR-APP-444, SWR-APP-491, SWR-APP-534' },
    { id: 'dMiss', kind: 'decision', cx: MC, below: 'sees', gap: 64, w: 340, h: 130, html: 'Is something about<br>to be missed?' },
    { id: 'dFree', kind: 'decision', cx: MC, below: 'dMiss', gap: 190, w: 340, h: 130, html: 'Does the car come over<br>where somebody is?' },
    { id: 'dHinder', kind: 'decision', cx: MC, below: 'dFree', gap: 162, w: 340, h: 130, html: 'Does somebody have to<br>brake for the learner?' },
    { id: 'result', kind: 'screen', x: MX, below: 'dHinder', gap: 76, w: MW, title: 'S36 What the teacher saw', items: ['As after a drive in a roundabout: what was not so good comes first, with its provision and a button that plays the moment', 'What went well stands together in one line'], ids: 'SWR-APP-428 to SWR-APP-431, SWR-APP-447, SWR-APP-496' },
    { id: 'help', kind: 'step', x: MX, below: 'result', gap: 56, w: MW, title: 'How much the teacher says the next time', text: ['The same three steps as in a roundabout. The same situation comes with another traffic (SWR-APP-418, SWR-APP-432).'] },
    { id: 'end', kind: 'start', cx: MC, below: 'help', gap: 56, w: 420, title: 'The next situation, or once more' },

    { id: 'word', kind: 'screen', x: RX, alignMid: 'dMiss', w: RW, title: 'S36 A word in time', items: ['"Gasa upp i motorvägens fart", "Välj en lucka", "Nu är det fritt, blinka vänster"', '"Bromsa inte än, vänta till avfarten", "Släpp gasen och håll avstånd"', '"Skarp kurva, bromsa före den", "Rött ljus, stanna vid linjen", "Ett rådjur, bromsa"', '"Vänta, linjen blir snart heldragen", "Öka inte farten, den svarta bilen kör om"', 'The control that the words are about has a ring round it'], ids: 'SWR-APP-444, SWR-APP-491, SWR-APP-422, SWR-APP-533, SWR-APP-534' },
    { id: 'waits', kind: 'screen', x: RX, alignMid: 'dFree', w: RW, title: 'S36 The car waits, or the teacher holds it', items: ['Somebody is beside: the car stays in its lane with its signal on: "Vänta, den vita bilen är bredvid"', 'Somebody comes so fast that they could not brake in time: the teacher keeps the car in its lane: "Jag höll emot, den röda bilen är för nära"', 'Somebody comes towards the learner, and there is no time to overtake: "Jag höll emot, du möter den vita bilen"', 'The line is whole soon, somebody behind has begun, or the one ahead turns left: "Jag höll emot, linjen blir heldragen"'], ids: 'SWR-APP-442, SWR-APP-445, SWR-APP-492, SWR-APP-532' },
    { id: 'told', kind: 'screen', x: RX, alignMid: 'dHinder', w: RW, title: 'S36 The teacher says it at once', items: ['"Den röda bilen fick bromsa", with a mark on that car', 'Too near the one ahead, or at the end of a lane, the teacher brakes: "Stopp!". The drive ends there, and nobody is hit', 'Too fast into a curve, towards red lights at the rails or towards an animal, the teacher brakes too, and lets the car drive on when it is free'], ids: 'SWR-APP-424, SWR-APP-445, SWR-APP-493, SWR-APP-494' },
    { id: 'again', kind: 'screen', x: RX, alignMid: 'result', w: RW, title: 'S36 The moment again', text: ['Slowly and from above, with a mark on the one that the remark is about.'], ids: 'SWR-APP-431' },

    { id: 'nPedal', kind: 'note', x: LX, alignTop: 'drive', dy: 0, w: LW - 20, title: 'Why two pedals here', text: ['In a roundabout, to let go of the pedal brakes the car. At 80 or 110 km/h that would stop the traffic each time a thumb gets tired, and a driver has to learn the difference between to roll and to brake.'] },
    { id: 'nReader', kind: 'note', x: LX, alignTop: 'sees', dy: 0, w: LW - 20, title: 'Without driving', text: ['A learner who uses a screen reader, or has asked for less motion, chooses among three things that a driver could do there. The same traffic and the same teacher work out what it leads to (SWR-APP-435, SWR-APP-446, SWR-APP-495).'] },
    { id: 'nTest', kind: 'note', x: LX, below: 'nReader', gap: 26, w: LW - 20, title: 'The teacher is tested', text: ['Hundreds of drives run without a picture. Who drives by the rules hears no remark, each mistake gets its own, and whoever presses without a thought hits nobody.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'ask', ts: 't' },
    { from: 'ask', fs: 'b', to: 'drive', ts: 't', label: { text: 'Gas', kind: 'button' } },
    { from: 'drive', fs: 'b', to: 'sees', ts: 't' },
    { from: 'sees', fs: 'b', to: 'dMiss', ts: 't' },
    { from: 'dMiss', fs: 'r', to: 'word', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dMiss', fs: 'b', to: 'dFree', ts: 't', label: { text: 'No' } },
    { from: 'dFree', fs: 'r', to: 'waits', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dFree', fs: 'b', to: 'dHinder', ts: 't', label: { text: 'No' } },
    { from: 'dHinder', fs: 'r', to: 'told', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dHinder', fs: 'b', to: 'result', ts: 't', label: { text: 'No' } },
    { from: 'result', fs: 'r', to: 'again', ts: 'l', level: true, style: 'twoWay', label: { text: 'The play button' } },
    { from: 'result', fs: 'b', to: 'help', ts: 't' },
    { from: 'help', fs: 'b', to: 'end', ts: 't' },
  ],
};
