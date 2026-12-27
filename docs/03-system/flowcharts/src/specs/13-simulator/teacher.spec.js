// How the learner drives with a teacher in the seat beside: what it asks, sees and says (D-212, WP-102 #253).
// The playable page has it (docs/06-ux/mockups/src/simulator/page/teacher.js), and the PO approved it with the design of S36 (D-213).
const LX = 60, LW = 276; // the sound, the learner who does not see the picture, and the line
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the teacher says
window.SPEC = {
  id: 'simulator-teacher',
  name: 'The teacher beside the learner',
  title: 'The learner drives with a teacher',
  subtitle: 'What the app asks, sees and says while the learner drives in the simulator, as the PO asked for on 2026-12-26 (D-212, WP-102 #253). The PO approved its design with S36 the same day (D-213). The app has it in the roundabouts with one lane (WP-103 #254). What comes with two lanes (WP-184 #371) says so.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 480, title: '"Vad gör du?" in the simulator, or "Prova själv" after a scene that explains', link: 'flowchart.drawio.svg' },
    { id: 'ask', kind: 'screen', x: MX, below: 'in', gap: 56, w: MW, title: 'S36 The teacher asks: "Ta tredje avfarten"', items: ['Any exit that the rules allow, and another one the next time. "Vänd i rondellen" is one of them', 'The words are heard and written, with the way as a small drawing beside them', 'The traffic stands still until the learner drives off, so nobody has to hurry'], ux: 'designed', ids: 'SWR-APP-407, SWR-APP-408, SWR-APP-419, SWR-APP-433' },
    { id: 'drive', kind: 'screen', x: MX, below: 'ask', gap: 56, w: MW, title: 'S36 The learner drives', items: ['The pedal under one thumb: hold it to drive, and let go to brake', 'The two turn signals under the other. The car follows the one to the right out at the next exit. Without a signal it goes on round', 'A blue line on the road shows where the car goes now, and bends when the learner signals', 'The view from above goes with the car, and in the seat the head turns to those who come from the left, and to who walks over the road', 'In some drives somebody walks over the road on the way in or out, just as the car comes'], ux: 'designed', ids: 'SWR-APP-409 to SWR-APP-413, SWR-APP-437, SWR-APP-438, SWR-APP-487, SWR-APP-507, SWR-APP-508' },
    { id: 'sees', kind: 'step', x: MX, below: 'drive', gap: 56, w: MW, title: 'The teacher sees how it goes (3 kap.)', items: ['Väjning: who is in the ring (22 §)', 'Gående: who walks over the road ahead, or is just about to (61 §)', 'Körfält, not built yet: the lane for the exit, and who is beside (25 §, 43 §, WP-184)', 'Blinkers: in time before the exit (65 §)', 'Flyt: nobody has to wait for the learner without a reason (16 §)', 'Avfart: the exit that was asked for. Another one is the wrong way and no fault'] },
    { id: 'dMiss', kind: 'decision', cx: MC, below: 'sees', gap: 64, w: 340, h: 130, html: 'Is something about<br>to be missed?' },
    { id: 'dHinder', kind: 'decision', cx: MC, below: 'dMiss', gap: 84, w: 340, h: 130, html: 'Does somebody have to<br>brake for the learner?' },
    { id: 'dOut', kind: 'decision', cx: MC, below: 'dHinder', gap: 84, w: 340, h: 130, html: 'Out by the exit<br>that was asked for?' },
    { id: 'result', kind: 'screen', x: MX, below: 'dOut', gap: 76, w: MW, title: 'S36 What the teacher saw', items: ['"Bra kört", "Bra, med lite hjälp" or "Inte riktigt"', 'What was not so good comes first, in one sentence with its provision and a button that plays the moment', 'What went well stands together in one line'], ux: 'designed', ids: 'SWR-APP-428 to SWR-APP-430' },
    { id: 'help', kind: 'step', x: MX, below: 'result', gap: 56, w: MW, title: 'How much the teacher says the next time', text: ['Everything before it comes, then only what the learner forgets, and at last only "Sväng vänster". Less after a drive without remarks, and more after a fault. What was missed comes again with another traffic (SWR-APP-418, SWR-APP-432).'] },
    { id: 'end', kind: 'start', cx: MC, below: 'help', gap: 56, w: 420, title: 'The next situation, or once more' },

    { id: 'full', kind: 'state', x: RX, alignTop: 'drive', dy: 0, w: RW, title: 'Not built yet: the lane beside is not free (WP-184)', items: ['The car waits with its signal on: "Vänta, den bruna bilen är bredvid"', 'Too near the line, the teacher asks for another exit: "Det är fullt, ta andra avfarten". That is no fault', 'Who never changed lanes hears "För sent att byta, ta andra avfarten"'], ids: 'SYS-264, SYS-265' },
    { id: 'word', kind: 'screen', x: RX, alignMid: 'dMiss', w: RW, title: 'S36 A word in time', items: ['"Väj för den bruna bilen", "Släpp fram gående", "Nästa är din, blinka höger"', 'The control that the words are about has a ring round it', 'Who stands still in the ring hears "Kör vidare, du stoppar trafiken". Those behind stop, and one uses the horn'], ux: 'designed', ids: 'SWR-APP-420 to SWR-APP-422, SWR-APP-426, SWR-APP-427, SWR-APP-488' },
    { id: 'told', kind: 'screen', x: RX, alignMid: 'dHinder', w: RW, title: 'S36 The teacher says it at once', items: ['"Den bruna bilen fick bromsa", with a mark on that car', 'When it is about to end in a crash, or before somebody who walks, the teacher brakes: "Stopp!". The drive ends there, and nobody is hit'], ux: 'designed', ids: 'SWR-APP-423 to SWR-APP-425, SWR-APP-489' },
    { id: 'lap', kind: 'state', x: RX, alignMid: 'dOut', w: RW, title: 'Another lap, or another way', items: ['"Du missade avfarten, ta ett varv till", as every driver may', 'Another exit ends the drive: "Det är fel väg, men inget trafikfel"'] },
    { id: 'again', kind: 'screen', x: RX, alignMid: 'result', w: RW, title: 'S36 The moment again', text: ['Slowly and from above, with a mark on the one that the remark is about.'], ux: 'designed', ids: 'SWR-APP-431' },

    { id: 'nVoice', kind: 'note', x: LX, alignTop: 'ask', dy: 6, w: LW - 20, title: 'The voice', text: ['It is the phone\'s own and costs nothing. One button turns the voice, the horn and the tick of the signal off.'] },
    { id: 'nLine', kind: 'note', x: LX, alignTop: 'sees', dy: -20, w: LW - 20, title: 'Not strict at the line', text: ['The nose may be a little over the give-way line. It is a fault only when somebody has to brake, stop or wait, as the rule says (3 kap. 5 §).'] },
    { id: 'nReader', kind: 'note', x: LX, below: 'nLine', gap: 26, w: LW - 20, title: 'Without driving', text: ['A learner who uses a screen reader, or has asked for less motion, chooses from a list what the driver should do (SWR-APP-435, SWR-APP-436).'] },
    { id: 'nTest', kind: 'note', x: LX, below: 'nReader', gap: 26, w: LW - 20, title: 'The teacher is tested', text: ['Hundreds of drives run without a picture, with the traffic that the app can choose. Who drives by the book hears no remark, and who makes a mistake hears about that one.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'ask', ts: 't' },
    { from: 'ask', fs: 'b', to: 'drive', ts: 't', label: { text: 'Håll in för att köra', kind: 'button' } },
    { from: 'drive', fs: 'r', to: 'full', ts: 'l', straight: true, style: 'twoWay' },
    { from: 'drive', fs: 'b', to: 'sees', ts: 't' },
    { from: 'sees', fs: 'b', to: 'dMiss', ts: 't' },
    { from: 'dMiss', fs: 'r', to: 'word', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dMiss', fs: 'b', to: 'dHinder', ts: 't', label: { text: 'No' } },
    { from: 'dHinder', fs: 'r', to: 'told', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dHinder', fs: 'b', to: 'dOut', ts: 't', label: { text: 'No' } },
    { from: 'dOut', fs: 'r', to: 'lap', ts: 'l', level: true, style: 'twoWay', label: { text: 'No' } },
    { from: 'dOut', fs: 'b', to: 'result', ts: 't', label: { text: 'Yes' } },
    { from: 'result', fs: 'r', to: 'again', ts: 'l', level: true, style: 'twoWay', label: { text: 'The play button' } },
    { from: 'result', fs: 'b', to: 'help', ts: 't' },
    { from: 'help', fs: 'b', to: 'end', ts: 't' },
  ],
};
