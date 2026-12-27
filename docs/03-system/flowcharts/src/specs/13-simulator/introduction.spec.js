// How the learner sees how one does it before the first try: the introduction to an exercise (WP-191 #380).
// The PO ordered it on 2026-12-27 and approved the look of the first one the same day. All the others follow it (D-222, WP-192 #381),
// also those of the country road (D-228, WP-197 #388).
const LX = 60, LW = 276; // which exercises have one, the learner who does not see the picture, and the tests
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the learner can do meanwhile, and the drive
window.SPEC = {
  id: 'simulator-introduction',
  name: 'How one does it, before the first try',
  title: 'How one does it, before the first try',
  subtitle: 'A short film in the same 3D scene, in steps, before the learner drives a new kind of situation. The learner can go past it and come back to it. The PO ordered it on 2026-12-27 and approved the first one, "Köra på", as the pattern for all the others (D-222, WP-191 #380, WP-192 #381, WP-197 #388).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 480, title: 'A situation comes, from S34, S53, a round or with "Nästa"', link: 'flowchart.drawio.svg' },
    { id: 'dHas', kind: 'decision', cx: MC, below: 'in', gap: 60, w: 380, h: 140, html: 'Has it an introduction, which is new<br>or whose exercise the learner opened?' },
    { id: 'film', kind: 'screen', x: MX, below: 'dHas', gap: 76, w: MW, title: 'S36 The introduction: "Köra på"', items: ['The lines of the road are drawn first, and then the scene goes on by itself, step by step', 'A line of steps at the top, beside the close button, fills as each step goes on', 'The sheet under the scene has the title of the step, one short sentence and its provision. The voice reads them while the sound is on', 'Each step comes in the view that shows it best, and lasts as long as it takes to read. A view that the learner chooses stays', 'The camera is always on its way, softly, so that the whole film is one take (D-223)', 'In town and on a country road the film goes as fast as one drives (D-228)'], ux: 'designed', ids: 'SWR-APP-457 to SWR-APP-459, SWR-APP-462, SWR-APP-466, SWR-APP-469, SWR-APP-471' },
    { id: 'steps', kind: 'step', x: MX, below: 'film', gap: 56, w: MW, title: 'The five steps of "Köra på"', items: ['1 "Leta efter en lucka", from above: the gap has a green ground and the name "Luckan" (3 kap. 23 §)', '2 "Öka farten", from behind: up to the speed of the others (23 §)', '3 "Titta först", from the seat: the mirror, then the side mirror, and last the head over the shoulder to the blind spot, each with its name beside it (43\u00a0§)', '4 "Blinka sedan", when the looks are over (65 §, D-225)', '5 "Kör ut i luckan", from above: softly over, with a distance to the one ahead (23 §, 2 §)'], ids: 'SWR-APP-458, SWR-APP-462, SWR-APP-465, SWR-APP-473, SWR-APP-480' },
    { id: 'turn', kind: 'screen', x: MX, below: 'steps', gap: 56, w: MW, title: 'S36 "Nu är det din tur"', items: ['The scene stands still where the film ended, and one sentence says how the learner does it: "Håll in Gas. Titta först, och blinka sedan."', '"Se igen" begins once more, and "Prova själv" goes on. The sheet has the height that it had in the steps'], ux: 'designed', ids: 'SWR-APP-463' },
    { id: 'seen', kind: 'step', x: MX, below: 'turn', gap: 64, w: MW, text: ['The phone keeps that the learner has seen it, also when they went past it. In a round of a place it does not come by itself again. A tap on an exercise always begins with it (D-233).'], ids: 'SWR-APP-457, SWR-APP-536' },
    { id: 'drive', kind: 'screen', x: MX, below: 'seen', gap: 56, w: MW, title: 'S36 The learner drives', items: ['The lines are drawn once more, and the learner sits in the same place with the pedals', 'The last button over the scene, "Visa hur man gör", opens the introduction again, before the drive and after it'], ux: 'designed', ids: 'SWR-APP-464, SWR-APP-443' },
    { id: 'end', kind: 'connector', cx: MC, below: 'drive', gap: 56, w: 480, title: 'The drive with the teacher, and what the teacher saw', link: 'fast-road.drawio.svg' },

    { id: 'skip', kind: 'screen', x: RX, alignTop: 'film', dy: 0, w: RW, title: 'S36 The learner goes past it', text: ['"Hoppa över" stands beside the title in every step.'], ux: 'designed', ids: 'SWR-APP-460' },
    { id: 'moves', kind: 'screen', x: RX, below: 'skip', gap: 44, w: RW, title: 'S36 The learner turns the steps', items: ['The two arrows, or a finger on the words, go to the step before or after. The words turn as the signs of a group do', 'A tap on the scene stops the time, with a play mark over it, and another tap lets it go on', 'The provision opens its wording (S10), and the time stands still meanwhile'], ux: 'designed', ids: 'SWR-APP-460, SWR-APP-461' },

    { id: 'nWhich', kind: 'note', x: LX, alignTop: 'dHas', dy: 0, w: LW - 20, title: 'Which exercises have one', text: ['Every exercise (WP-192, WP-197).', 'In a crossing the film shows where one slows down and looks, who drives first, and those who walk over the road.', 'On a country road it shows what comes, where one brakes, when one drives on, and how one gets past somebody slow.'], ids: 'SWR-APP-472, SWR-APP-477, SWR-APP-484, SWR-APP-509 to SWR-APP-511' },
    { id: 'nReader', kind: 'note', x: LX, alignTop: 'steps', dy: 0, w: LW - 20, title: 'Without a scene that moves', text: ['A learner who has asked for less motion gets one still picture for each step, and turns the steps. A screen reader reads each step. A phone that cannot draw the scene shows the lines of the road with the same words (SWR-APP-467).'] },
    { id: 'nLaw', kind: 'note', x: LX, below: 'nReader', gap: 26, w: LW - 20, title: 'The law, or advice', text: ['What a step says rests on the provision under it. What no provision says begins with "Råd:" or "Tumregel:" (D-230).'] },
    { id: 'nTest', kind: 'note', x: LX, below: 'nLaw', gap: 26, w: LW - 20, title: 'It is driven by the rules', text: ['The film is a real drive in the engine, with the same traffic, the same steering and the same teacher as the learner\'s own. A test sees to it that the teacher has nothing to say of it (SWR-APP-468).'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dHas', ts: 't' },
    { from: 'dHas', fs: 'b', to: 'film', ts: 't', label: { text: 'Yes' } },
    { from: 'dHas', fs: 'r', to: 'drive', ts: 'r', ta: 0.75, via: [{ x: RX + RW + 40 }], label: { text: 'No', seg: 0, t: 0.12 } },
    { from: 'film', fs: 'r', to: 'skip', ts: 'l', straight: true, label: { text: 'Hoppa över', kind: 'link' } },
    { from: 'film', fs: 'r', to: 'moves', ts: 'l', straight: true, style: 'twoWay' },
    { from: 'skip', fs: 'r', to: 'seen', ts: 'r', via: [{ x: RX + RW + 20 }] },
    { from: 'film', fs: 'b', to: 'steps', ts: 't' },
    { from: 'steps', fs: 'b', to: 'turn', ts: 't' },
    { from: 'turn', fs: 'l', to: 'film', ts: 'l', ta: 0.8, via: [{ x: MX - 40 }], label: { text: 'Se igen', kind: 'button', seg: 1, t: 0.12 } },
    { from: 'turn', fs: 'b', to: 'seen', ts: 't', label: { text: 'Prova själv', kind: 'button' } },
    { from: 'seen', fs: 'b', to: 'drive', ts: 't' },
    { from: 'drive', fs: 'l', to: 'film', ts: 'l', ta: 0.5, via: [{ x: MX - 76 }], label: { text: 'Visa hur man gör', kind: 'button', seg: 1, t: 0.1 } },
    { from: 'drive', fs: 'b', to: 'end', ts: 't', label: { text: 'Gas', kind: 'button' } },
  ],
};
