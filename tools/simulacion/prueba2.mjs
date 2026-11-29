import { launch, newGamePage } from './lib.mjs';
const b = await launch();
const p = await newGamePage(b);
console.log(await p.evaluate(async () => {
  const r = await BOT.runLevel(1, 'equilibrado');
  const g = __game.scene.getScene('Game');
  return { same: g.sv === BOT.M.STORE.load(), gcoins: g.sv.coins, mcoins: BOT.M.STORE.load().coins, urls: performance.getEntriesByType('resource').map(x=>x.name).filter(n=>n.includes('storage')) };
}));
await b.close();
