// Walks the sketch by taps on a phone with little height, with several answers: node walk.ts <out>
import { mkdirSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { Page } from '../../../../../../tools/world/chrome.ts';
const [out, part = 'pages'] = process.argv.slice(2) as string[];
mkdirSync(out!, { recursive: true });
const page = await Page.open(new URL('../index.html', import.meta.url).href, { width: 390, height: 664, scale: 1.5 });
await page.until('document.readyState === "complete" && typeof Phone === "object"');
await page.run('document.fonts.ready.then(() => true)');
await page.run('document.documentElement.style.scrollBehavior = "auto"; 1');
const seen: string[] = [];
const tap = async (what: string, name?: string) => {
  const said = await page.run(`(() => {
    const at = (s) => { const [css, text] = s.split('::'), on = [...document.querySelectorAll('#phone .sheet')].at(-1) ?? document.querySelector('#phone .pg:not(.out)'); return [...on.querySelectorAll(css)].filter((e) => !text || e.textContent.includes(text)).at(-1); };
    const it = at(${JSON.stringify(what)}); if (!it) return 'NOTHING FOR ${what.replaceAll("'", '')}';
    it.scrollIntoView({ block: 'nearest' });
    const r = it.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    it.click(); return (top && (it === top || it.contains(top) || top.contains(it))) ? 'ok' : 'COVERED by ' + (top?.className ?? 'nothing (out of the screen)') + ' at ' + Math.round(r.top);
  })()`);
  await pause(name === undefined ? 230 : 560);
  const now = await page.run(`(() => { const el = document.querySelector('#phone .sheet') ? [...document.querySelectorAll('#phone .sheet')].at(-1) : document.querySelector('#phone .pg:not(.out)');
    const r = document.querySelector('.frame').getBoundingClientRect();
    const cut = [...document.querySelectorAll('#phone .pg:not(.out) .two, #phone .pg:not(.out) .foot, #phone .pg:not(.out) .sheetfoot')].filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.className + ' ' + e.scrollHeight + '>' + e.clientHeight);
    return Phone.at + ' | ' + (el.querySelector('h1,h2,strong')?.textContent ?? el.querySelector('.h b')?.textContent ?? '') + ' | frame ' + Math.round(r.top) + '..' + Math.round(r.bottom) + (cut.length ? ' CUT ' + cut : ''); })()`);
  seen.push(`${what} -> ${said} -> ${now}`);
  if (name !== undefined) await page.picture(`${out}/${name}.png`);
};
const text = (css: string) => page.run(`[...document.querySelectorAll(${JSON.stringify(css.split(',').map((one) => '#phone .pg:not(.out) ' + one).join(','))})].map((e) => e.textContent.replace(/[ \\n]+/g, ' ')).join(' / ')`);
if (part === 'pages') {
await tap('.spot', '01-door'); await tap('[data-go="step-town"]', '02-town'); await tap('[data-go=before]', '03-before');
await tap('[data-seat=them]', '04-bredvid'); await tap('[data-sheet=ready]', '05-ready'); await tap('[data-rule=k47]', '06-rule'); await tap('[data-close]'); await tap('[data-go=drive]', '07-drive');
await tap('[data-go=you]'); await tap('[data-pick="you:alone"]', '08-you'); await tap('[data-go=them]'); await tap('[data-pick="them:reminded"]'); await tap('[data-need="3"]', '09-them'); await tap('[data-go=both]', '10-both');
await tap('[data-go=route]', '11-route'); await tap('[data-back]'); await tap('[data-go=door]', '12-door'); await tap('[data-sheet=log]', '13-log'); await tap('[data-close]'); await tap('[data-sheet=law]', '14-law'); await tap('[data-close]::Stäng');
} else { await tap('.spot');
// The other answers: each pair once.
for (const you of ['helped', 'reminded', 'alone']) for (const them of ['helped', 'reminded', 'alone']) {
  await tap('[data-go=before]'); await tap('[data-sheet=ready]'); await tap('[data-record]'); await tap('[data-go=drive]'); await tap('[data-go=you]'); await tap(`[data-pick="you:${you}"]`); await tap('[data-go=them]'); await tap(`[data-pick="them:${them}"]`); await tap('[data-go=both]');
  seen.push(`   ${you} and ${them}: ${await text('h1, .a, .talk p, .card .w')}`);
  await tap('[data-go=door]', you === 'alone' && them === 'alone' ? '15-sure' : undefined);
  seen.push(`   the card: ${await text('.hero, .sheetfoot')}`);
}
}
await page.close();
console.log(seen.filter((one, index) => (part === 'pages' && index < 40) || one.startsWith('   ') || /NOTHING|COVERED|CUT/.test(one)).join('\n'));
console.log([...new Set(page.faults)].join('\n').slice(0, 1200) || 'no faults');
process.exit();
