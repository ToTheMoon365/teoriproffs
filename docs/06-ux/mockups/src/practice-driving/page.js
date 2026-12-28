// The page round the phone: its size, the road of stops that follows where one is in the phone, and the stairs.
{
  const $ = (id) => document.getElementById(id);
  $('contours').setAttribute('d', CONTOURS);

  // ------------------------------------------------------------------ the road of stops
  const stops = [
    { go: 'home', name: 'Dörren', says: 'Sist på Hem, där den står i dag. Raden säger vad nästa pass handlar om.' },
    { go: 'door', name: 'Sidan', says: 'Byggd som Simulatorn: kortet, raderna och sex världar.' },
    { go: 'before', name: 'Före', says: 'Samma film, två kort. Byt mellan Du som kör och Du bredvid.' },
    { go: 'ready', name: 'Innan ni rullar', says: 'Det som ska stämma varje gång. Paragrafen öppnas med ett tryck.' },
    { go: 'drive', name: 'Under', says: 'Telefonen ligger undan för er båda.' },
    { go: 'you', name: 'Efter', says: 'Svara olika och se vad som händer. Skillnaden blir samtalet, och nästa mål.' },
    { go: 'route', name: 'Rutten', says: 'Din idé från den 20 december. Fakta, aldrig ett betyg.' },
    { go: 'log', name: 'Körloggen', says: 'Visar det ni aldrig har provat.' },
    { go: 'law', name: 'Får ni övningsköra?', says: 'Tillstånd, godkännande och datum som går ut.' },
  ];
  const at = { them: 'you', both: 'you' };
  const list = $('stops');
  const car = document.createElement('span'); car.className = 'auto'; car.innerHTML = Phone.CAR;
  list.innerHTML = stops.map(({ name, says }, index) => `<li><button type="button" data-stop="${index}"><b>${name}</b><span>${says}</span></button></li>`).join('');
  list.append(car);
  const mark = (page, sheet) => {
    const now = sheet ?? (page.startsWith('step-') ? 'door' : (at[page] ?? page));
    const index = stops.findIndex(({ go }) => go === now); if (index < 0) return;
    [...list.querySelectorAll('li')].forEach((li, one) => li.classList.toggle('on', one === index));
    const li = list.querySelectorAll('li')[index];
    car.style.transform = `translateY(${li.offsetTop + Math.min(8, (li.offsetHeight - 44) / 2)}px)`;
  };
  let seen = ['home', null];
  const frame = document.querySelector('.frame');
  // On a small screen a new page of the phone comes into view as a whole.
  const look = () => {
    if (innerWidth >= 680) return;
    const { top, bottom } = frame.getBoundingClientRect();
    if (top < -2 || bottom > innerHeight + 2) frame.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  let begun = false;
  Phone.start($('phone'), (page, sheet) => { seen = [page, sheet]; mark(page, sheet); if (begun) look(); });
  begun = true;
  list.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-stop]'); if (!button) return;
    const { go } = stops[Number(button.dataset.stop)];
    // The route comes after a drive, so there it has been answered already.
    Phone.show(go, go === 'route' ? { you: 'alone', them: 'reminded', needs: [3], done: true } : {});
  });
  $('again').addEventListener('click', () => Phone.again());

  // ------------------------------------------------------------------ the size of the phone
  const fit = () => {
    const small = innerWidth < 561, room = document.documentElement.clientWidth - (small ? 24 : 40) - (small ? 14 : 22);
    const high = small ? 1 : Math.min(1, Math.max(0.8, (innerHeight - 70) / 874)), scale = Math.min(1, room / 393, high);
    document.documentElement.style.setProperty('--s', String(scale));
    // On a phone the phone of the sketch gets the height that one can see, as an app does.
    document.documentElement.style.setProperty('--ph', `${small ? Math.round(Math.min(852, Math.max(712, (innerHeight - 26) / scale))) : 852}px`);
    mark(...seen);
  };
  addEventListener('resize', fit); fit(); document.fonts?.ready.then(() => mark(...seen));

  // ------------------------------------------------------------------ the stairs
  const looks = [['#d9e7f9', '#1e2a3b'], ['#c0d7f3', '#1e2a3b'], ['#a3c4ea', '#1e2a3b'], ['#5f8dc2', '#ffffff'], ['#2f5f98', '#ffffff'], ['#1d456f', '#ffffff']];
  const heights = [332, 372, 404, 436, 468, 500];
  $('stairs').innerHTML = Phone.STEPS.map(({ id, name, moments }, index) => `<article class="step" style="--bg:${looks[index][0]};--fg:${looks[index][1]};--h:${heights[index]}px"><img src="media/${Phone.WORLDS[id]}" alt="" loading="lazy"><h3>${name}</h3><ul>${moments.map(([one, , film]) => `<li><span>${one}</span>${film ? Phone.icon('film', 15, 2) : ''}</li>`).join('')}</ul></article>`).join('');
  const all = Phone.STEPS.flatMap(({ moments }) => moments);
  $('films').textContent = `${all.filter(([, , film]) => film).length} av ${all.length} har redan en film i simulatorn.`;
}
