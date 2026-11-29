import { launch, newGamePage } from './lib.mjs';
const b = await launch();
const p = await newGamePage(b);
// estado "bueno": muchas mejoras comprables
await p.evaluate(() => { const sv = BOT.M.STORE.load(); sv.coins = 20000; sv.brains = 10; sv.ingots = 10; sv.cleared = {1:true,2:true,3:true,4:true,5:true}; });
await p.evaluate(() => { BOT.spendTree('equilibrado'); });
console.log(await p.evaluate(() => BOT.state()));
const L = +process.argv[2] || 6;
for (const s of ['equilibrado', 'arqueros', 'magos', 'cuerpo']) {
  const r = await p.evaluate((L, s) => { const snap = BOT.snapshot(); return BOT.runLevel(L, s).then((r) => { BOT.restore(snap); return r; }); }, L, s);
  console.log(s, r.win, 'ola', r.wave, 'vidas', r.lives, 'sobra', r.supplies, 'team', r.team.join(','), r.heroes.join(' '));
  console.log(' fugas', JSON.stringify(r.leaks));
  console.log(' log', JSON.stringify(r.log));
}
await b.close();
