import puppeteer from 'puppeteer-core';
const errors=[];const b=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'],defaultViewport:{width:1280,height:720}});
const p=await b.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});const w=ms=>new Promise(r=>setTimeout(r,ms));
await p.goto('http://localhost:5199/?dev',{waitUntil:'load'});await w(800);
await p.evaluate(()=>localStorage.setItem('zmcd_save_v4',JSON.stringify({coins:5,brains:0,ingots:0,nodes:{root:true},cleared:{},stars:{},team:[]})));
await p.reload({waitUntil:'load'});await w(4500);
await p.evaluate(()=>{__game.scene.stop(__game.scene.getScenes(true)[0].scene.key);__game.scene.start('Game',{level:1})});await w(1500);
const R=await p.evaluate(()=>{
 const g=__game.scene.getScene('Game');const o={};const uf=[];g.uiFloat=(x,y,t)=>uf.push(t);g.floatText=()=>{};
 const step=s=>{for(let i=0;i<Math.round(s*30);i++)g.simulate(1/30)};
 o.paso0=g.tut.step;o.bloqueaOleada=g.tutorialBlock();
 // intentar colocar el elfo en el paso 1 -> bloqueado
 g.supplies=5000;g.beginPlacing(1,g.input.activePointer,false);o.elfoBloqueado=!g.placing;o.msg=uf[uf.length-1];
 // colocar barbaro y elfo
 const cands=[];for(let x=100;x<1100;x+=20)for(let y=100;y<500;y+=20)if(g.canPlaceAt(x,y))cands.push([x,y]);
 g.placeAt('barbaro',...cands[10]);g.updateTutorial();o.tras_barbaro=g.tut.step;
 const c2=cands.find(c=>Math.hypot(c[0]-cands[10][0],c[1]-cands[10][1])>120);g.placeAt('elfo',...c2);g.updateTutorial();o.tras_elfo=g.tut.step;
 // sin llamar oleada 15 s no empieza sola (nunca)
 step(20);o.oleadaTras20s=g.waveNo;
 g.callWave();o.oleada1=g.waveNo;g.updateTutorial();o.tras_llamar=g.tut.step;
 g.cycleSpeed();g.updateTutorial();o.tras_speed=g.tut.step;g.cycleSpeed();g.cycleSpeed();
 g.selection={kind:'tower',tower:g.towers[0]};g._tutPrio=true;g.updateTutorial();o.tras_prio=g.tut.step;
 // mejoras del barbaro en tutorial: coste y desbloqueo
 const t=g.towers[0];const sB=g.upgradeState(t,'B');o.B1estado=sB.state;o.B1coste=g.upgCost(t,sB.upg,1);
 g.supplies=5000;for(const P of ['B','B','B']){g.buyUpgrade(t,P)}g.updateTutorial();o.tras_mejora=g.tut.step;o.ups=JSON.stringify(t.ups);
 const sB4=g.upgradeState(t,'B');o.B4estado=sB4.state;o.B4coste=g.upgCost(t,sB4.upg,4);
 // bloqueo de la oleada 4
 g.waveNo=3;o.bloqueoAntesOla4=g.tutorialBlock();
 g.supplies=0;g.buyUpgrade(t,'B');g.updateTutorial();o.tras_compra_B4=g.tut.step;o.supsConB4Gratis=g.supplies;o.skillReady=g.skillReady(t);
 o.bloqueoTrasComprar=g.tutorialBlock();
 g.waveNo=4;o.bloqueoOla5SinUsar=g.tutorialBlock();
 g.enemies.length||g.spawnEnemy('normal',0,0,{});g.useSkill(t);g.updateTutorial();o.tras_usar=g.tut.step;o.bloqueoOla5=g.tutorialBlock();
 g.sellTower(g.towers[1]);g.updateTutorial();o.tras_vender=g.tut.step;
 return o});
console.log(JSON.stringify(R,null,1));
console.log('errores:',errors.length?errors.slice(0,5).join('\n'):'ninguno');await b.close();
