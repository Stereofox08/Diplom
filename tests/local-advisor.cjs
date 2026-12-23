// node tests/local-advisor.cjs
const assert = require('node:assert/strict');
global.window = {BS:{}};
require('../js/data/seed.js');
const BS = window.BS;
const products = BS.seed.rawProducts.map(r => ({
  id:r[0], name:r[1], categoryId:r[2], brand:r[3], price:r[4], stock:r[7], key:r[12], specs:r[13]
}));
BS.db = {byCategory:id=>products.filter(p=>p.categoryId===id), settings:()=>({})};
BS.util = {
  sum:(items,f)=>items.reduce((n,x)=>n+f(x),0),
  norm:s=>s.toLowerCase().trim(), money:n=>String(n)+' ₸'
};
require('../js/ai/advisor.js');
const ad = BS.advisor;
let count = 0;
for (const {id:purpose} of ad.PURPOSES) {
  for (const {id:resolution} of ad.RESOLUTIONS) {
    for (const brandPref of ['intel','amd']) {
      for (const cooler of ['air','liquid']) {
        const result = ad.localBuild({purpose,resolution,brandPref,cooler,budget:2000000,needMonitor:true,needPeripherals:true});
        const b = result.build;
        assert.ok(result.check.ok && ad.buildIsComplete(b) && (b.gpu || b.cpu.specs.igpu));
        assert.ok(b.keyboard && b.mouse && b.monitor);
        assert.equal(b.cpu.brand.toLowerCase(),brandPref);
        assert.equal(b.cooler.specs.type,cooler);
        assert.equal(ad.buildTotal(b),result.total);
        assert.ok(result.total<=2000000);
        count++;
      }
    }
  }
}
assert.equal(ad.extractBudget('RTX 4060 Ti, 1440p, до 750к'),750000);
assert.equal(ad.extractBudget('4K за 1,2 млн'),1200000);
assert.equal(ad.extractBudget('RTX 4070, 1440p'),null);
assert.ok(ad.localBuild({purpose:'gaming',budget:200000}).total>200000);
const test = ad.localChat('Привет, собери ПК для игр за 900к на AMD с монитором в 1080p');
assert.equal(test.products.length,9);
console.log('PASS',count,'configurations and chat');

assert.equal(new Set(products.map(p=>p.id)).size,products.length);
const sample = ad.localBuild({purpose:'gaming',budget:600000}).build;
const fullHD = ad.performance(sample,'1080p');
const ultraHD = ad.performance(sample,'4K');
assert.equal(fullHD.games.length,12);
assert.ok(fullHD.games.every((g,i)=>g.high>=ultraHD.games[i].high && g.low>0));
assert.equal(ad.performance({...sample,ram:null},'1440p'),null);
for (const gpu of products.filter(p=>p.categoryId==='gpu')) {
  const report = ad.performance({cpu:sample.cpu, ram:sample.ram, gpu},'1440p');
  assert.equal(report.games.length,12);
}
console.log('PASS catalog IDs and FPS estimates');

assert.equal(ad.budgetCeiling(),4050380);
for (const [text,value] of [['8 лямов',8000000],['1,5 ляма',1500000],['2кк',2000000],['750 тыщ',750000],['8 000 000',8000000]]) {
  assert.equal(ad.extractBudget(text),value);
}
const high = ad.localBuild({minBudget:4000000,budget:ad.budgetCeiling(),purpose:'gaming',resolution:'4K',
  needMonitor:true,needHeadset:true,needPeripherals:true});
assert.ok(high.total>=4000000 && high.total<=ad.budgetCeiling() && high.check.ok);
const pinned={cpu:'cpu-r5-5600',gpu:'gpu-rtx4060'};
for (const purpose of ['gaming','office','render']) {
  const r=ad.localBuild({purpose,budget:1300000,brandPref:'intel',locked:pinned});
  assert.equal(r.build.cpu.id,pinned.cpu);
  assert.equal(r.build.gpu.id,pinned.gpu);
  assert.ok(r.check.ok && r.total<=1300000 && r.total===ad.buildTotal(r.build));
}
const allPins=Object.fromEntries(Object.entries(high.build).map(([k,p])=>[k==='pcCase'?'case':k,p.id]));
const held=ad.localBuild({budget:ad.budgetCeiling(),locked:allPins});
assert.equal(held.total,high.total);
for(const [slot,id] of Object.entries(allPins)) assert.equal(ad.buildValue(held.build,slot).id,id);
assert.throws(()=>ad.localBuild({locked:{gpu:'no-such-card'}}));
console.log('PASS pinned components and accessories');
BS.db.productsByIds=ids=>ids.map(id=>products.find(p=>p.id===id));
(async()=>{
  let history=[];
  async function ask(text){
    let result=await ad.askChat(text,history);
    history.push({role:'user',content:text},{role:'assistant',context:result.context,content:result.content});
    return result;
  }
  assert.equal(ad.detectIntent('Привет, посоветуй видеокарту до 300к'),'search');
  assert.match((await ask('Что такое оперативная память?')).content,/запущенных программ/);
  const bounded=await ask('Собери пк от 800к до 920к для игр');
  assert.equal(bounded.context.minBudget,800000);
  assert.ok(bounded.context.total>=800000 && bounded.context.total<=920000);
  const expensive=await ask('Собери пк до 8 лямов');
  assert.equal(expensive.context.budget,8000000);
  assert.ok(expensive.products.length>=7);
  assert.ok((await ask('а дешевле?')).context.total<expensive.context.total);
  assert.match((await ask('сколько фпс в доте?')).content,/Dota 2/);
  assert.match((await ask('а в 2к?')).content,/1440p.*\nDota 2/);
  await ask('собери для игр на AMD с монитором');
  const revised=await ask('900к');
  assert.equal(revised.context.needMonitor,true);
  assert.equal(revised.context.brandPref,'amd');
  assert.equal((await ask('без монитора')).context.needMonitor,false);
  assert.match((await ask('Подойдёт Ryzen 5 7600 к B550?')).content,/несовместимы/);
  history=[];
  for (const question of ['Для доты в 200 фпс хочу комп','Собери такой комп','Для доты в 200 фпс, лимита на деньги нет']) {
    const answer=await ask(question);
    assert.equal(answer.context.targetFps,200);
    assert.equal(answer.products.length,8);
    assert.match(answer.content,/Dota 2/);
    assert.ok(ad.performance(ad.buildFromProducts(answer.products).full,'1080p').games[4].low>=200);
  }
  const cpu=products.find(p=>p.id==='cpu-r5-5600');
  for (const board of ad.candidates('motherboard')) {
    assert.equal(ad.canInstall({cpu},'motherboard',board),board.specs.socket==='AM4');
    assert.equal(ad.canInstall({motherboard:board},'cpu',cpu),board.specs.socket==='AM4');
  }
  for (const ram of ad.candidates('ram')) {
    if (ram.specs.type==='DDR5') assert.equal(ad.canInstall({cpu},'ram',ram),false);
  }
  BS.db.inStock=p=>p.stock>0;
  BS.db.productsAll=()=>products;
  BS.db.track=()=>{};
  const answer=await ask('Собери комп для майнкрафта до 1 млн на AMD');
  assert.match(answer.content,/Minecraft Java/);
  assert.equal(ad.performance(ad.buildFromProducts(answer.products).full,'1440p',true).games.length,48);
  assert.equal((await ask('А чё ты мне только проц скинул. Ты мне всё сразу скинь')).products.length,8);
  assert.match((await ask('а сколько FPS в таркове?')).content,/Escape from Tarkov/);
  let calls=0;
  const tagged=answer.products.map(p=>'[id: '+p.id+'] '+p.name).join('\n');
  BS.ai={configured:()=>true,chat:async()=>{ calls++; return {ok:true,content:tagged}; }};
  ad.chatSystemPrompt=()=> 'test';
  assert.equal((await ask('Привет')).products.length,0);
  assert.equal(calls,0);
  const fromAI=await ask('Что порекомендуешь?');
  assert.deepEqual(fromAI.products,answer.products);
  assert.doesNotMatch(fromAI.content,/\[id:/);
  assert.ok(ad.chatBundle(fromAI.products));
  assert.equal(ad.chatBundle([cpu,cpu]),null);
  console.log('PASS budget, picker, game profiles and OpenRouter transfer');
})().catch(e=>{console.error(e);process.exitCode=1});
