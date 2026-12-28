// The door Övningskörning as a sketch that one can tap through. It needs drawings.js, phone.css and media/.
// The people and the figures in it are made up. The words of the film and of its five steps are the app's own
// (driveInRing in apps/learner/src/i18n/texts/sv.json), and each rule opens with the wording of its provision.
const Phone = (() => {
  const icon = (name, size = 24, width = 2) =>
    `<svg class="i" style="stroke-width:${width}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // ------------------------------------------------------------------ what is made up: how far they have come
  // The six kinds of driving from the PO's approved sketch, in the order that one learns them. A film is an
  // introduction that the simulator has today. The state is what the two of them agreed on last time.
  const STEPS = [
    { id: 'manoeuvre', name: 'Manövrering', about: 'Lär känna bilen där det är tomt.', moments: [
      ['Sitta rätt och kolla bilen', 'alone'], ['Starta och stanna', 'alone'], ['Krypköra och styra', 'alone'],
      ['Bromsa mjukt och hårt', 'alone'], ['Växla och starta i backe', 'alone'], ['Backa och parkera', 'alone']] },
    { id: 'town', name: 'Stad', about: 'Från lugna gator till mycket trafik.', moments: [
      ['Placering och avstånd', 'alone'], ['Högerregeln', 'alone', 1], ['Väjning och stopp', 'alone', 1],
      ['Huvudled', 'alone', 1], ['Svänga i korsning', 'reminded', 1], ['Gående och cyklister', 'alone', 1],
      ['Rondell', 'new', 1], ['Trafikljus', 'new'], ['Byta körfält', 'new']] },
    { id: 'country', name: 'Landsväg', about: 'Högre fart. Omkörning kommer sist.', moments: [
      ['Fart och kurvor', 'new', 1], ['Långsamma fordon', 'new', 1], ['Järnväg', 'new', 1],
      ['Vänstersväng', 'new', 1], ['Omkörning', 'new', 1]] },
    { id: 'motorway', name: 'Motorväg', about: 'På, av och förbi.', moments: [
      ['Köra på', 'new', 1], ['Köra av', 'new', 1], ['Avstånd och körfält', 'new', 1], ['Köra om', 'new', 1]] },
    { id: 'dark', name: 'Mörker', about: 'Först när du klarar allt i dagsljus.', moments: [
      ['Rätt ljus', 'new'], ['Möte i mörker', 'new'], ['Vilt', 'new', 1]] },
    { id: 'ice', name: 'Halkbanan', about: 'Riskutbildningen först, vintervägen sen.', moments: [
      ['Riskutbildning del 2', 'new'], ['Bromsa på vinterväg', 'new'], ['Kurvor på vinterväg', 'new']] },
  ];
  const LOOKS = {
    alone: { fill: 1, ink: '#16a34a', word: 'Själv' },
    once: { fill: 0.75, ink: '#16a34a', word: 'Själv en gång' },
    reminded: { fill: 0.5, ink: '#d26a0c', word: 'Med påminnelse' },
    helped: { fill: 0.25, ink: '#d26a0c', word: 'Med hjälp' },
    new: { fill: 0, ink: '#7d8799', word: 'Inte än' },
  };
  const ORDER = ['helped', 'reminded', 'alone'];

  // The five steps of the film. `at` is when each begins, in seconds of the film.
  const FIVE = [
    { at: 0, name: 'Sakta in', does: 'Titta åt vänster i god tid.', rule: 't322',
      sees: 'Säg vart ni ska i god tid: andra avfarten.', by: 'tsEarly', asks: 'När började du titta åt vänster?', chip: 'Sakta in' },
    { at: 3.75, name: 'Vänta på en lucka', does: 'De i rondellen kör först.', rule: 't322',
      sees: 'Låt eleven välja. Säg stopp om den är för liten.', by: 'k47', asks: 'Hur såg du att luckan var stor nog?', chip: 'Luckan' },
    { at: 8.62, name: 'Kör in', does: 'Titta i backspegeln och höger spegel.', rule: 't343',
      sees: 'Tittar eleven i båda speglarna?', by: 't343', asks: 'Vad såg du i höger spegel?', chip: 'Speglarna' },
    { at: 13.45, name: 'Blinka höger', does: 'Direkt efter avfarten före din.', rule: 't365',
      sees: 'Kommer blinkersen efter avfarten före er?', by: 't365', asks: 'Hur visste du när det var dags att blinka?', chip: 'Blinka höger' },
    { at: 17.9, name: 'Släpp fram gående', does: 'Du har väjningsplikt vid övergångsstället.', rule: 't361',
      sees: 'Ser eleven dem i tid? Titta du också.', by: 't361', asks: 'När såg du dem som skulle gå över?', chip: 'Gående' },
  ];

  const TF = 'Trafikförordningen (1998:1276)', KF = 'Körkortsförordningen (1998:980)', KL = 'Körkortslagen (1998:488)';
  const RULES = {
    t322: [TF, '3 kap. 22 §', 'En förare som kör in i en cirkulationsplats har väjningsplikt mot varje fordon som befinner sig i cirkulationen.'],
    t343: [TF, '3 kap. 43 §', 'En förare får starta från vägkanten, byta körfält eller på annat sätt ändra fordonets placering i sidled endast om det kan ske utan fara eller onödigt hinder för andra vägtrafikanter.'],
    t365: [TF, '3 kap. 65 §', 'Tecken skall ges i god tid innan den avsedda manövern genomförs och vara väl synligt och otvetydigt.'],
    t361: [TF, '3 kap. 61 §', 'Vid ett obevakat övergångsställe har en förare väjningsplikt mot gående som gått ut på eller just ska gå ut på övergångsstället.'],
    t410: [TF, '4 kap. 10 e §', 'Föraren får inte använda denna utrustning på ett sådant sätt att han eller hon håller den i handen.'],
    k45: [KF, '4 kap. 5 §', 'Vid övningskörning skall det på lämpligt sätt anges att fordonet används för övningskörning.', 'Transportstyrelsen: en grön skylt med texten ÖVNINGSKÖR baktill.'],
    k47: [KF, '4 kap. 7 §', 'Den som har uppsikt över övningskörning anses som förare vid körningen.'],
    k49: [KF, '4 kap. 9 §', 'Beviset skall vara med vid övningskörning.', 'Transportstyrelsen: godkännandet och elevens id-handling ska finnas i bilen, godkännandet på papper eller digitalt.'],
    k33: [KF, '3 kap. 3 §', 'Ett körkortstillstånd gäller i fem år.', 'Körkortslagen 4 kap. 1 och 2 §§: tillstånd och 16 år krävs för att övningsköra personbil.'],
    l48: [KL, '4 kap. 8 §', 'Ett godkännande som handledare enligt 7 § gäller i fem år.', '7 §: handledaren har fyllt 24 år och har haft körkort minst fem av de senaste tio åren. Körkortsförordningen 4 kap. 8 §: godkännandet gäller en viss elev.'],
    plan: ['Kursplanen för B (TSFS 2011:20)', '3 kap. 3 §', 'Målet är uppnått när eleven värderar […] det egna körbeteendet.', 'Transportstyrelsen: ”Eleven ska även få möjlighet att göra en egen bedömning av sina körkunskaper.”'],
    tsEarly: ['Transportstyrelsen, Planera övningskörningen', 'Råd', 'Handledaren bör ge instruktioner i god tid så att eleven hinner uppfatta och genomföra dem.'],
    tsHard: ['Transportstyrelsen, Råd till handledaren', 'Råd', 'Öva inte i halka, mörker eller andra besvärliga förhållanden förrän du är säker på att din elev kan klara de speciella kraven vid sådan körning.'],
  };
  const rule = (id) => `<button class="src" data-rule="${id}" aria-label="${RULES[id][0]}, ${RULES[id][1]}">${RULES[id][1]}</button>`;

  // ------------------------------------------------------------------ what the two of them do in the sketch
  const fresh = () => ({ seat: 'you', record: true, you: null, them: null, needs: [], done: false });
  let state = fresh();
  // A moment is done when both have said Själv at two drives, so the first time counts as once.
  const stateOf = (name, was) => (state.done && name === 'Rondell' ? (sure() ? 'once' : lower()) : was);
  const lower = () => ORDER[Math.min(ORDER.indexOf(state.you), ORDER.indexOf(state.them))] ?? 'new';
  const counts = () => {
    const all = STEPS.flatMap(({ moments }) => moments).map(([name, was]) => stateOf(name, was));
    return Object.fromEntries(['alone', 'once', 'reminded', 'helped', 'new'].map((it) => [it, all.filter((one) => one === it).length]));
  };
  const need = () => FIVE.find((_, index) => state.needs.includes(index));
  const agree = () => state.you === state.them;
  const sure = () => agree() && state.you === 'alone';

  // ------------------------------------------------------------------ the drawings
  const sym = (which, size = 16) => {
    const { fill, ink } = LOOKS[which]; const c = size / 2, r = c - 1.6;
    const end = [c + r * Math.sin(2 * Math.PI * fill), c - r * Math.cos(2 * Math.PI * fill)];
    const inside = fill >= 1 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="${ink}"/>`
      : fill > 0 ? `<path d="M${c} ${c}V${c - r}A${r} ${r} 0 0 1 ${end[0]} ${end[1]}Z" fill="${ink}"/>` : '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="#fff" stroke="${ink}" stroke-width="${size > 24 ? 2.6 : 2}"/>${inside}</svg>`;
  };
  const wheel = (size, light = false) => {
    const [rim, foot, hub, edge] = light ? ['#dbe9fa', '#9fc0ea', '#8fb3e3', '#1d456f'] : ['#5e82ad', '#1f4771', '#a9c5ea', '#24507f'];
    const id = light ? 'wl' : 'wd';
    return `<svg width="${size}" height="${size}" viewBox="4 4 40 40" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${rim}"/><stop offset="1" stop-color="${foot}"/></linearGradient></defs>
      <circle cx="24" cy="24" r="15.2" fill="none" stroke="url(#${id})" stroke-width="4.6"/><path d="M11.6 16.2A15.2 15.2 0 0 1 36.4 16.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/>
      <rect x="9.6" y="22.2" width="9.8" height="4.2" rx="2.1" fill="url(#${id})"/><rect x="28.6" y="22.2" width="9.8" height="4.2" rx="2.1" fill="url(#${id})"/><rect x="21.9" y="28.6" width="4.2" height="9.6" rx="2.1" fill="url(#${id})"/>
      <rect x="17" y="18.2" width="14" height="12.2" rx="4.6" fill="${hub}" stroke="${edge}" stroke-width="1.8"/><rect x="20.6" y="22" width="6.8" height="4.4" rx="1.2" fill="#fff" opacity=".85"/></svg>`;
  };
  const car = `<svg width="26" height="44" viewBox="-11 -18 22 36" aria-hidden="true"><defs><linearGradient id="cb" x1="0" x2="1"><stop stop-color="#b8d2ef"/><stop offset=".55" stop-color="#8db3de"/><stop offset="1" stop-color="#668ebf"/></linearGradient><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5b7394"/><stop offset="1" stop-color="#2b3a4f"/></linearGradient></defs>
    <rect x="-8.9" y="-12.4" width="2.4" height="5.6" rx="1" fill="#1f2733"/><rect x="6.5" y="-12.4" width="2.4" height="5.6" rx="1" fill="#1f2733"/><rect x="-8.9" y="5.8" width="2.4" height="5.6" rx="1" fill="#1f2733"/><rect x="6.5" y="5.8" width="2.4" height="5.6" rx="1" fill="#1f2733"/>
    <path d="M-6.8 -14C-7.6 -13.6 -8 -12.6 -8 -11.4L-8 10.6C-8 12.8 -7 14.4 -5 14.8C-2 15.3 2 15.3 5 14.8C7 14.4 8 12.8 8 10.6L8 -11.4C8 -12.6 7.6 -13.6 6.8 -14C4.6 -14.9 -4.6 -14.9 -6.8 -14Z" fill="url(#cb)" stroke="#4c75a7" stroke-width=".5"/>
    <path d="M-5.6 5.4C-2 6 2 6 5.6 5.4L4.8 1.6C2 1.1 -2 1.1 -4.8 1.6Z" fill="url(#cg)"/><rect x="-5" y="-7.8" width="10" height="9.6" rx="2.2" fill="#b8d2ef"/><path d="M-4.8 -7.8L-5.2 -11C-2 -11.6 2 -11.6 5.2 -11L4.8 -7.8Z" fill="url(#cg)"/>
    <ellipse cx="-4.6" cy="14" rx="1.7" ry=".8" fill="#fff4cf"/><ellipse cx="4.6" cy="14" rx="1.7" ry=".8" fill="#fff4cf"/><ellipse cx="-5" cy="-14" rx="1.4" ry=".6" fill="#e5484d"/><ellipse cx="5" cy="-14" rx="1.4" ry=".6" fill="#e5484d"/></svg>`;
  const plate = (size = 5.2) => `<span class="plate" style="font-size:${size}px;line-height:${size * 2.1}px;padding:0 ${size * 0.55}px">ÖVNINGSKÖR</span>`;
  const bars = `<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="1" y="2" width="4.6" height="21" rx="2" fill="#24507f"/><rect x="7.6" y="8" width="4.6" height="15" rx="2" fill="#8fb3e3"/><rect x="14.2" y="12" width="4.6" height="11" rx="2" fill="#8fb3e3"/><rect x="20.8" y="17" width="4.6" height="6" rx="2" fill="#8fb3e3"/></svg>`;
  const papers = `<svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true"><rect x="7.5" y="1" width="18" height="15" rx="2.6" fill="#8fb3e3" transform="rotate(7 16 8)"/><rect x="1.6" y="6" width="21" height="15" rx="2.6" fill="#fff" stroke="#24507f" stroke-width="1.5"/><circle cx="7.4" cy="11.6" r="2.2" fill="#8fb3e3"/><path d="M4.4 17.4C4.7 15.2 10.1 15.2 10.4 17.4" fill="#8fb3e3"/><path d="M13 11H19.4M13 14.6H17.6" stroke="#24507f" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const pair = `<svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true"><circle cx="8.4" cy="6.4" r="4.4" fill="#8fb3e3"/><path d="M1.4 22C1.4 9.6 15.4 9.6 15.4 22Z" fill="#8fb3e3"/><circle cx="21" cy="6.4" r="4.4" fill="#24507f"/><path d="M14 22C14 9.6 28 9.6 28 22Z" fill="#24507f"/></svg>`;
  // The route is a drawing and no real place.
  const map = (wide, high) => `<svg ${wide === 353 ? 'class="map"' : ''} width="${wide}" height="${high}" viewBox="${wide === 353 ? '0 0 353 264' : '60 26 200 200'}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Rutten med tre rondeller">
    <rect width="353" height="264" fill="#e9efe2"/><path d="M0 214C60 196 96 236 160 226C226 216 262 250 353 232V264H0Z" fill="#cfe1f3"/>
    ${[[18, 18, 74, 46], [122, 14, 92, 40], [246, 20, 88, 52], [20, 98, 62, 62], [246, 108, 88, 78], [124, 158, 84, 40]].map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${i % 2 ? '#dbe8d0' : '#f3efe4'}"/>`).join('')}
    <g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="13" d="M104 -6V270M228 -6V270M-6 80H360M-6 196H236M228 134H360"/><path stroke-width="8" d="M-6 128H104M166 80V196M290 80V134"/></g>
    <path d="M36 196H104V80H228V134H318" fill="none" stroke="#24507f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[104, 196], [104, 80], [228, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#fff"/><circle cx="${x}" cy="${y}" r="13.6" fill="none" stroke="#24507f" stroke-width="5"/><circle cx="${x}" cy="${y}" r="6.6" fill="#a9cd93"/>`).join('')}
    <circle cx="36" cy="196" r="7" fill="#24507f" stroke="#fff" stroke-width="2.6"/><circle cx="318" cy="134" r="7" fill="#24507f" stroke="#fff" stroke-width="2.6"/>
    ${[[104, 196, 1, '#24507f'], [104, 80, 2, '#d26a0c'], [228, 80, 3, '#24507f']].map(([x, y, n, c]) => `<g transform="translate(${x + 21} ${y - 21})"><circle r="11.5" fill="${c}" stroke="#fff" stroke-width="2.4"/><text y="4.6" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="Readex Pro,sans-serif">${n}</text></g>`).join('')}</svg>`;

  // ------------------------------------------------------------------ the parts of a page
  const bar = (to, tag = 'Övningskörning') => `<div class="bar"><button class="back" data-back="${to}" aria-label="Tillbaka">${icon('arrow-left', 22)}</button><span class="tag">${tag}</span></div>`;
  const row = ({ pic, name, line, end = `<span class="go">${icon('chevron-right', 22)}</span>`, to }) => {
    const inside = `<span class="pic">${pic}</span><span class="w"><b>${name}</b><span>${line}</span></span>${end}`;
    return to === undefined ? `<div class="row">${inside}</div>` : `<button class="row" ${to}>${inside}</button>`;
  };
  const next = () => (!state.done ? { name: 'Rondell', why: 'Välj en med ett körfält och lite trafik.', meta: 'Stad, 7 av 9' }
    : sure() ? { name: 'Rondell en gång till', why: 'Sen är den klar.', meta: 'Stad, 7 av 9' }
      : { name: 'Rondell igen', why: need() ? `Extra koll: ${need().chip.toLowerCase()}.` : 'Samma mål, med mindre trafik.', meta: 'Stad, 7 av 9' });

  const PAGES = {
    home: () => `<img class="homepic" src="media/home.webp" alt="Hem i appen, med dörren Övningskörning sist"><div class="homehead"></div><div class="newline">${state.done ? `Nästa pass: ${next().name.toLowerCase()}` : 'Nästa pass: rondell'}</div>
      <button class="spot" style="bottom:236px;height:72px" data-go="door" aria-label="Öppna Övningskörning"></button>`,

    door: () => {
      const n = counts(), { name, why, meta } = next();
      const said = [['alone', 'själv'], ['once', 'en gång'], ['reminded', 'med påminnelse'], ['helped', 'med hjälp'], ['new', 'nya']].filter(([it]) => n[it] > 0 || it === 'new');
      return `${bar('home')}<div class="body">
        <h1 class="t">Öva på det ni kör</h1><p class="a">Ett mål för varje pass.\nFöre, under och efter.</p>
        <div class="hero"><div class="top"><div class="say"><small>Du klarar själv</small><strong>${n.alone} av 30 moment</strong></div><div class="art">${wheel(46)}</div></div>
          <div class="parts"><i style="flex-grow:${n.alone};background:#16a34a"></i>${n.once ? '<i style="flex-grow:1;background:#8fd0a5"></i>' : ''}${n.reminded + n.helped ? `<i style="flex-grow:${n.reminded + n.helped};background:#d26a0c"></i>` : ''}<i style="flex-grow:${n.new}"></i></div>
          <div class="tally ${said.length > 3 ? 'four' : ''}">${said.map(([it, word]) => `<span>${sym(it, 14)}<b>${n[it]}</b> ${said.length > 3 ? { reminded: 'påmind', helped: 'hjälp' }[it] ?? word : word}</span>`).join('')}</div></div>
        <div class="card">${row({ pic: bars, name: 'Er körlogg', line: state.done ? '22 pass, men aldrig i mörker' : '21 pass, men aldrig i mörker', to: 'data-sheet="log"' })}${row({ pic: plate(4.9), name: 'Får ni övningsköra?', line: 'Ja, allt gäller till mars 2031', to: 'data-sheet="law"' })}</div>
        <div class="worlds">${STEPS.map(({ id, name: called, moments }) => `<button class="world" data-go="step-${id}"><img src="media/${WORLDS[id]}" alt=""><b>${called}</b><span>${moments.filter(([one, was]) => stateOf(one, was) === 'alone').length} av ${moments.length}</span></button>`).join('')}</div>
      </div><div class="sheetfoot"><div class="h"><b>Nästa pass</b><span>${meta}</span></div><div class="n">${name}</div><div class="y">${why}</div><button class="btn" data-go="before">Förbered passet</button></div>`;
    },

    before: () => `<div class="film"><img class="poster" src="media/ring.jpg" alt=""><video src="media/ring.mp4" poster="media/ring.jpg" muted playsinline loop autoplay preload="auto" aria-label="Filmen ur simulatorn: rakt fram i en rondell"></video>${bar('door')}<button class="hold" aria-label="Pausa filmen">${icon('pause', 20)}</button></div>
      <div class="two"><div class="h"><b>Rondell</b><span>Stad, 7 av 9</span></div>
        <div class="seats ${state.seat === 'you' ? '' : 'b'}" role="tablist"><button role="tab" data-seat="you" aria-selected="${state.seat === 'you'}">Du som kör</button><button role="tab" data-seat="them" aria-selected="${state.seat !== 'you'}">Du bredvid</button></div>
        <ol class="five">${five()}</ol><button class="btn" data-sheet="ready">Vi är redo</button></div>`,

    drive: () => `<div class="under pg"><svg class="lines" viewBox="0 0 390 330" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="${CONTOURS}"/></svg>
      <div class="wheel"><i></i>${wheel(212, true)}</div><h2>Kör lugnt</h2><p class="say">Telefonen ligger undan för er båda.\nAppen är tyst.</p>
      <div class="facts"><span>${icon('timer', 18)}<b id="mins">1 min</b></span>${state.record ? '<span><em></em>Rutten spelas in</span>' : ''}</div>
      <div class="end">Tryck först när bilen står still.<button class="btn" data-go="you">Vi har parkerat</button></div></div>`,

    you: () => `${bar('drive')}<div class="body"><h1 class="t">Hur gick rondellen?</h1><p class="a">Du som körde svarar först.</p>
      ${picks('you', { helped: 'Jag behövde hjälp hela vägen.', reminded: 'Jag behövde höra det ibland.', alone: 'Jag klarade det utan ett ord.' })}
      <div class="why"><span>Att bedöma sig själv är en del av kursplanen.</span>${rule('plan')}</div></div>
      <div class="foot"><button class="btn" data-go="them" ${state.you ? '' : 'disabled'}>Räck över till mamma</button></div>`,

    them: () => `${bar('you', 'Mammas svar')}<div class="body"><h1 class="t">Vad såg du?</h1><p class="a">Du som satt bredvid. Elevens svar visas sen.</p>
      ${picks('them', { helped: 'Jag hjälpte till hela vägen.', reminded: 'Jag påminde ibland.', alone: 'Jag behövde inte säga något.' })}
      <div class="about ${state.them && state.them !== 'alone' ? 'on' : ''}"><b>Vad gällde det?</b><div class="chips">${FIVE.map(({ chip }, index) => `<button data-need="${index}" aria-pressed="${state.needs.includes(index)}">${chip}</button>`).join('')}</div></div></div>
      <div class="foot"><button class="btn" data-go="both" ${state.them ? '' : 'disabled'}>Visa båda svaren</button></div>`,

    both: () => {
      const { name, why } = next(), about = need();
      return `${bar('them')}<div class="body"><h1 class="t">${agree() ? 'Ni ser lika på det' : 'Ni ser olika på det'}</h1>
        <p class="a">${sure() ? 'En gång till så här, så är rondellen klar.' : agree() ? 'Då vet ni vad nästa pass ska handla om.' : 'Bra. Då har ni något att prata om.'}</p>
        <div class="both"><div>${sym(state.you, 44)}<b>${LOOKS[state.you].word}</b><small>Du</small></div><div>${sym(state.them, 44)}<b>${LOOKS[state.them].word}</b><small>Mamma</small></div></div>
        <div class="talk"><div class="h"><span>${about ? `Prata om: ${about.chip.toLowerCase()}` : 'Prata om passet'}</span>${about ? rule(about.rule) : ''}</div><p>${about ? about.asks : sure() ? 'Vad gjorde att det gick så bra?' : 'Vilken rondell kändes svårast, och varför?'}</p></div>
        <div class="card">${row({ pic: `<img src="media/world-ring.webp" alt="" width="50" style="margin-top:4px">`, name: 'Hemma i simulatorn', line: about?.chip === 'Gående' ? 'Tre rondeller där någon går över' : 'Tre rondeller före nästa pass', end: '' })}
          ${state.record ? row({ pic: map(44, 44), name: 'Rutten ni körde', line: '34 minuter, 3 rondeller', to: 'data-go="route"' }) : ''}
          ${row({ pic: wheel(34), name: `Nästa pass: ${name.toLowerCase()}`, line: why, end: '' })}</div></div>
        <div class="foot"><button class="btn" data-go="door">Klart</button></div>`;
    },

    route: () => `${bar('both')}<div class="body"><h1 class="t">Rutten ni körde</h1><p class="a">34 minuter, 17 km och 11 korsningar.</p>${map(353, 264)}
      <div class="card">${[['1', '', 'Första rondellen', 'In i 19 km/h'], ['2', 'o', 'Andra rondellen', 'Hård inbromsning strax före'], ['3', '', 'Tredje rondellen', 'In i 17 km/h']].map(([n, o, name, line]) => `<div class="row"><span class="numb ${o}">${n}</span><span class="w"><b>${name}</b><span>${line}</span></span></div>`).join('')}</div>
      <p class="why">Fakta från telefonen och kartan. Aldrig ett betyg.</p></div><div class="foot"><button class="btn" data-go="before">Öva på rutten</button></div>`,
  };
  for (const { id, name, about, moments } of STEPS) {
    PAGES[`step-${id}`] = () => {
      const upcoming = id === 'town';
      return `${bar('door')}<div class="body"><h1 class="t">${name}</h1><p class="a">${about}</p><img class="art-wide" src="media/${WORLDS[id]}" alt="">
        <div class="card">${moments.map(([one, was, film]) => {
          const now = stateOf(one, was), isNext = one === 'Rondell';
          return `<${isNext ? 'button data-go="before"' : 'div'} class="mom ${isNext ? 'next' : ''}">${sym(now, 24)}<span class="w"><b>${one}</b><span>${isNext && !state.done ? 'Nästa pass' : LOOKS[now].word}</span></span>${film ? `<span class="has" title="Har film">${icon('film', 20, 1.8)}</span>` : ''}</${isNext ? 'button' : 'div'}>`;
        }).join('')}</div>${id === 'dark' || id === 'ice' ? `<div class="why"><span>Vänta tills eleven klarar det andra.</span>${rule('tsHard')}</div>` : ''}</div>
        ${upcoming ? '<div class="foot"><button class="btn" data-go="before">Förbered rondell</button></div>' : ''}`;
    };
  }
  const five = () => FIVE.map(({ name, does, sees, rule: law, by }) => `<li><div class="n"><b>${name}</b>${rule(state.seat === 'you' ? law : by)}</div><p>${state.seat === 'you' ? does : sees}</p></li>`).join('') + `<span class="auto">${car}</span>`;
  const picks = (who, words) => `<div role="radiogroup">${ORDER.map((it) => `<button class="pick" role="radio" aria-checked="${state[who] === it}" data-pick="${who}:${it}">${sym(it, 36)}<span><b>${LOOKS[it].word}</b><span>${words[it]}</span></span></button>`).join('')}</div>`;

  const SHEETS = {
    ready: () => `<h2 class="t">Innan ni rullar</h2><p class="a">Tre saker som ska stämma varje gång.</p>
      <div class="card">${row({ pic: plate(4.9), name: 'Grön skylt baktill', line: 'Väl synlig bakifrån.', end: rule('k45') })}${row({ pic: papers, name: 'Beviset och id med', line: 'På papper eller i telefonen.', end: rule('k49') })}${row({ pic: pair, name: 'Mamma bredvid dig', line: 'Räknas som förare.', end: rule('k47') })}</div>
      <div class="card"><button class="row" role="switch" aria-checked="${state.record}" data-record><span class="pic" style="color:#24507f">${icon('route', 24)}</span><span class="w"><b>Spela in rutten</b><span>Den stannar i telefonen.</span></span><span class="switch"></span></button></div>
      <button class="btn" data-go="drive">Kör</button><button class="quiet" data-close>Inte än</button>`,
    law: () => `<h2 class="t">Ja, ni får övningsköra</h2><p class="a">Allt som lagen kräver är på plats.</p>
      <div class="card">${row({ pic: icon('user-round', 24), name: 'Ditt tillstånd', line: 'Gäller till 14 mars 2031', end: rule('k33') })}${row({ pic: pair, name: 'Mamma är godkänd', line: 'Gäller till 2 oktober 2031', end: rule('l48') })}${row({ pic: plate(4.9), name: 'Skylten på bilen', line: 'Grön, med ÖVNINGSKÖR', end: rule('k45') })}${row({ pic: papers, name: 'I bilen varje gång', line: 'Beviset och ditt id', end: rule('k49') })}</div>
      <button class="btn" data-close>Lägg till en handledare</button><button class="quiet" data-close>Stäng</button>`,
    log: () => `<h2 class="t">${state.done ? '15 timmar på 22 pass' : '14 timmar på 21 pass'}</h2><p class="a">Kör ofta, och i olika väder och ljus.</p>
      <div class="card">${[['Dagsljus', state.done ? 20 : 19], ['Skymning', 2], ['Regn', 3], ['Mörker', 0], ['Vinterväg', 0]].map(([name, times]) => `<div class="meter"><b>${name}</b><i style="--w:${times * 5}%"></i><span>${times ? `${times} pass` : 'Inte än'}</span></div>`).join('')}</div>
      <div class="why"><span>Mörker och halka får vänta tills du klarar det andra.</span>${rule('tsHard')}</div>
      <div class="fact"><b>118 h</b><span>körde de i snitt som började vid 16. De hade färre olyckor per kilometer.<small>Umeå universitet, 2018</small></span></div>
      <button class="btn" data-close>Stäng</button>`,
    rule: (id) => { const [law, at, says, more] = RULES[id]; return `<h2 class="t">${at === 'Råd' ? 'Ett råd' : at}</h2><p class="a">${law}</p><div class="quote">”${says}”</div>${more ? `<p class="why">${more}</p>` : ''}<button class="btn" data-close>Stäng</button>`; },
  };

  // ------------------------------------------------------------------ what moves
  let root, page, sheets = [], tell = () => {}, timers = [];
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const later = (does, ms) => timers.push(setTimeout(does, ms));

  function film(el) {
    const video = el.querySelector('video'); if (!video) return;
    const items = [...el.querySelectorAll('.five li')], list = el.querySelector('.five'), hold = el.querySelector('.hold');
    let last = -1;
    const place = () => {
      const auto = list.querySelector('.auto'); if (!auto) return;
      const now = Math.max(0, FIVE.filter(({ at }) => video.currentTime >= at - 0.05).length - 1);
      const end = FIVE[now + 1]?.at ?? (video.duration || 24), into = Math.min(1, Math.max(0, (video.currentTime - FIVE[now].at) / (end - FIVE[now].at)));
      auto.style.transform = `translateY(${(now + into * 0.86) * (list.clientHeight / 5)}px)`;
      if (now !== last || !list.querySelector('.now')) { last = now; [...list.querySelectorAll('li')].forEach((li, index) => li.classList.toggle('now', index === now)); }
    };
    video.addEventListener('timeupdate', place); video.addEventListener('loadedmetadata', place); place();
    const plays = () => { hold.innerHTML = icon(video.paused ? 'play' : 'pause', 20); hold.setAttribute('aria-label', video.paused ? 'Spela filmen' : 'Pausa filmen'); };
    video.addEventListener('play', plays); video.addEventListener('pause', plays);
    hold.onclick = () => (video.paused ? video.play().catch(() => {}) : video.pause());
    // A tap on one of the five goes to it in the film.
    list.onclick = ({ target }) => { if (target.closest('[data-rule]')) return; const at = [...list.querySelectorAll('li')].indexOf(target.closest('li')); if (at >= 0) { video.currentTime = FIVE[at].at + 0.02; video.play().catch(() => {}); } };
    if (still.matches) video.removeAttribute('autoplay'); else video.play().catch(plays);
    void items;
  }
  function clock(el) {
    const mins = el.querySelector('#mins'); if (!mins) return;
    let now = 1; const tick = () => { now += 1; mins.textContent = `${now} min`; if (now < 34) later(tick, now < 6 ? 420 : 110); }; later(tick, 700);
  }

  function open(name, way = 'in') {
    if (!PAGES[name]) name = 'home';
    timers.forEach(clearTimeout); timers = [];
    shut(true);
    if (name === 'both') state.done = true;
    const old = root.querySelector(':scope>.pg');
    const el = document.createElement('div');
    el.className = `pg ${old ? (way === 'back' ? 'home' : 'forth') : ''}`; el.dataset.page = name; el.innerHTML = PAGES[name]();
    root.insertBefore(el, root.firstChild?.nextSibling ?? null);
    if (old) { old.className = 'pg out'; old.querySelector('video')?.pause(); setTimeout(() => old.remove(), 190); root.appendChild(el); }
    page = name;
    const dark = name === 'drive' || name === 'before';
    root.querySelector('.hi').hidden = name === 'home'; root.querySelector('.sb').classList.toggle('light', dark); root.querySelector('.hi').classList.toggle('light', name === 'drive');
    root.append(root.querySelector('.sb'), root.querySelector('.hi'));
    film(el); clock(el); tell(name, null);
  }
  function lift(name, id) {
    const veil = document.createElement('div'), el = document.createElement('div');
    veil.className = 'veil'; el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.innerHTML = SHEETS[name](id);
    if (sheets.length) { veil.style.zIndex = 24; el.style.zIndex = 25; }
    veil.onclick = () => shut(); root.append(veil, el, root.querySelector('.hi')); sheets.push([veil, el, name]);
    if (name !== 'rule') tell(page, name);
  }
  function shut(all = false) {
    do { const top = sheets.pop(); if (!top) break; top[0].remove(); top[1].remove(); } while (all);
    if (!all) tell(page, sheets.at(-1)?.[2] ?? null);
  }
  const redraw = (part) => { const el = root.querySelector(':scope>.pg:not(.out)'); const made = document.createElement('div'); made.innerHTML = PAGES[page](); for (const one of [].concat(part)) el.querySelector(one).replaceWith(made.querySelector(one)); };

  function tap(event) {
    const it = event.target.closest('[data-rule],[data-go],[data-back],[data-sheet],[data-close],[data-seat],[data-record],[data-pick],[data-need]');
    if (!it || it.disabled) return;
    const { go, back, sheet, seat, pick, need: which, rule: law } = it.dataset;
    if (law) lift('rule', law);
    else if (seat) {
      state.seat = seat; const el = root.querySelector('.two');
      el.querySelector('.seats').classList.toggle('b', seat !== 'you');
      el.querySelectorAll('[data-seat]').forEach((one) => one.setAttribute('aria-selected', String(one.dataset.seat === seat)));
      const list = el.querySelector('.five'), auto = list.querySelector('.auto'), now = [...list.querySelectorAll('li')].findIndex((li) => li.classList.contains('now'));
      list.querySelectorAll('li').forEach((li) => li.remove()); auto.insertAdjacentHTML('beforebegin', five().replace(/<span class="auto">[\s\S]*$/, '')); list.querySelectorAll('li')[now]?.classList.add('now');
      tell(page, null, seat);
    } else if ('record' in it.dataset) { state.record = !state.record; it.setAttribute('aria-checked', String(state.record)); }
    else if (pick) {
      const [who, what] = pick.split(':'); state[who] = what; if (who === 'them' && what === 'alone') state.needs = [];
      root.querySelectorAll('.pg:not(.out) .pick').forEach((one) => one.setAttribute('aria-checked', String(one.dataset.pick === pick)));
      root.querySelector('.pg:not(.out) .about')?.classList.toggle('on', what !== 'alone');
      redraw('.foot');
      if (who === 'them') root.querySelectorAll('.chips button').forEach((one) => one.setAttribute('aria-pressed', String(state.needs.includes(Number(one.dataset.need)))));
    } else if (which !== undefined) {
      const at = Number(which); state.needs = state.needs.includes(at) ? state.needs.filter((one) => one !== at) : [...state.needs, at]; it.setAttribute('aria-pressed', String(state.needs.includes(at)));
    } else if (sheet) lift(sheet);
    else if ('close' in it.dataset) shut();
    else if (back) open(back, 'back');
    else if (go) {
      if (go === 'before' && state.done) Object.assign(state, { you: null, them: null, needs: [], done: false, seat: 'you' });
      open(go, go === 'door' && page === 'both' ? 'back' : 'in');
    }
  }

  const WORLDS = { manoeuvre: 'world-manoeuvre.webp', town: 'world-town.webp', country: 'world-country.webp', motorway: 'world-motorway.webp', dark: 'world-dark.webp', ice: 'world-ice.webp' };

  return {
    STEPS, WORLDS, icon, CAR: car,
    start(at, says) {
      root = at; tell = says ?? tell; root.classList.add('ph');
      root.innerHTML = `<div class="sb" aria-hidden="true"><span>09:41</span><svg width="38" height="14" viewBox="0 0 38 14" fill="currentColor"><path d="M8 13L.6 4.2C4.9.4 11.1.4 15.4 4.2Z"/><path d="M25 2.4H27V1.2H30V2.4H32V13H25Z"/></svg></div><div class="hi" aria-hidden="true"></div>`;
      root.addEventListener('click', tap); open('home');
    },
    /** Shows a page or a sheet of the sketch, with what has to have happened before it. */
    show(name, set = {}) {
      Object.assign(state, set);
      shut(true);
      if (name in SHEETS) { const under = name === 'ready' ? 'before' : 'door'; if (page !== under) open(under); lift(name); } else open(name);
    },
    again() { state = fresh(); open('home', 'back'); },
    get at() { return page; },
  };
})();
