// Generated from the offline rules, one isolated state per operation.
module.exports=async function play(names,limit,save,id,action,publish){
'use strict';

// ==================== Constants ====================
let SPEED_MULT = 3;

const GROUPS = {
  brown:  { color:'#8B4513', houseCost:50 },
  lb:     { color:'#5DADE2', houseCost:50 },
  pink:   { color:'#EC7063', houseCost:100 },
  orange: { color:'#F39C12', houseCost:100 },
  red:    { color:'#C0392B', houseCost:150 },
  yellow: { color:'#F1C40F', houseCost:150 },
  green:  { color:'#27AE60', houseCost:200 },
  db:     { color:'#1F3A93', houseCost:200 },
};

const BOARD = [
  { t:'go', name:'شروع' },
  { t:'prop', name:'بازار تجریش', group:'brown', price:60, rent:[2,10,30,90,160,250] },
  { t:'cc', name:'صندوق همیاری' },
  { t:'prop', name:'بازار وکیل', group:'brown', price:60, rent:[4,20,60,180,320,450] },
  { t:'tax', name:'مالیات بر درآمد', amount:200 },
  { t:'rr', name:'ایستگاه راه‌آهن تهران', price:200 },
  { t:'prop', name:'کاشان', group:'lb', price:100, rent:[6,30,90,270,400,550] },
  { t:'chance', name:'شانس' },
  { t:'prop', name:'یزد', group:'lb', price:100, rent:[6,30,90,270,400,550] },
  { t:'prop', name:'همدان', group:'lb', price:120, rent:[8,40,100,300,450,600] },
  { t:'jail', name:'زندان' },
  { t:'prop', name:'شیراز', group:'pink', price:140, rent:[10,50,150,450,625,750] },
  { t:'utility', name:'شرکت برق', price:150 },
  { t:'prop', name:'رشت', group:'pink', price:140, rent:[10,50,150,450,625,750] },
  { t:'prop', name:'سنندج', group:'pink', price:160, rent:[12,60,180,500,700,900] },
  { t:'rr', name:'فرودگاه مهرآباد', price:200 },
  { t:'prop', name:'اصفهان', group:'orange', price:180, rent:[14,70,200,550,750,950] },
  { t:'cc', name:'صندوق همیاری' },
  { t:'prop', name:'کرمان', group:'orange', price:180, rent:[14,70,200,550,750,950] },
  { t:'prop', name:'قم', group:'orange', price:200, rent:[16,80,220,600,800,1000] },
  { t:'parking', name:'پارک شهر' },
  { t:'prop', name:'تبریز', group:'red', price:220, rent:[18,90,250,700,875,1050] },
  { t:'chance', name:'شانس' },
  { t:'prop', name:'کرمانشاه', group:'red', price:220, rent:[18,90,250,700,875,1050] },
  { t:'prop', name:'اهواز', group:'red', price:240, rent:[20,100,300,750,925,1100] },
  { t:'rr', name:'فرودگاه امام خمینی', price:200 },
  { t:'prop', name:'مشهد', group:'yellow', price:260, rent:[22,110,330,800,975,1150] },
  { t:'prop', name:'بوشهر', group:'yellow', price:260, rent:[22,110,330,800,975,1150] },
  { t:'utility', name:'شرکت آب', price:150 },
  { t:'prop', name:'گرگان', group:'yellow', price:280, rent:[24,120,360,850,1025,1200] },
  { t:'gotojail', name:'برو به زندان' },
  { t:'prop', name:'خیابان ولیعصر', group:'green', price:300, rent:[26,130,390,900,1100,1275] },
  { t:'prop', name:'میدان انقلاب', group:'green', price:300, rent:[26,130,390,900,1100,1275] },
  { t:'cc', name:'صندوق همیاری' },
  { t:'prop', name:'خیابان آزادی', group:'green', price:320, rent:[28,150,450,1000,1200,1400] },
  { t:'rr', name:'بندر شهید رجایی', price:200 },
  { t:'chance', name:'شانس' },
  { t:'prop', name:'میدان آزادی', group:'db', price:350, rent:[35,175,500,1100,1300,1500] },
  { t:'tax', name:'مالیات تجملات', amount:100 },
  { t:'prop', name:'برج میلاد', group:'db', price:400, rent:[50,200,600,1400,1700,2000] },
];

const CHANCE = [
  { id:'c1', text:'به خیابان ولیعصر بروید', moveTo:31 },
  { id:'c2', text:'به بازار تجریش بروید', moveTo:1 },
  { id:'c3', text:'جریمه ترافیکی: ۱۵۰ هزار تومان بپردازید', money:-150 },
  { id:'c4', text:'برنده جایزه سفر مشهد شدید: ۱۰۰ هزار تومان', money:100 },
  { id:'c5', text:'به زندان افتادید!', jail:true },
  { id:'c6', text:'کارت خوش‌شانسی: ۲۰۰ هزار تومان دریافت کنید', money:200 },
  { id:'c7', text:'تعمیر خودرو: ۱۰۰ هزار تومان بپردازید', money:-100 },
  { id:'c8', text:'به نزدیک‌ترین فرودگاه بروید', nearestRR:true },
  { id:'c9', text:'به نزدیک‌ترین شرکت خدماتی بروید', nearestUtility:true },
  { id:'c10', text:'بانک به شما ۵۰ هزار تومان وام می‌دهد', money:50 },
  { id:'c11', text:'۳ خانه به عقب برگردید', back:3 },
  { id:'c12', text:'به اصفهان سفر کنید و ۱۰۰ هزار تومان بپردازید', moveTo:16, thenMoney:-100 },
  { id:'c13', text:'به شروع بروید و ۲۰۰ هزار تومان بگیرید', goToStart:true },
  { id:'c14', text:'رئیس هیئت مدیره: به هر بازیکن ۵۰ هزار تومان بپردازید', payEach:50 },
  { id:'c15', text:'تعمیرات عمومی: برای هر خانه ۲۵، هر هتل ۱۰۰ هزار تومان بپردازید', repairs:{ house:25, hotel:100 } },
  { id:'c16', text:'کارت آزادی از زندان — نگه دارید', jailFree:true },
  { id:'c17', text:'به نزدیک‌ترین فرودگاه بروید و دو برابر اجاره بپردازید', nearestRRDouble:true },
  { id:'c18', text:'به نزدیک‌ترین شرکت خدماتی بروید و ۱۰ برابر تاس بپردازید', nearestUtility10x:true },
  { id:'c19', text:'به خیابان آزادی بروید', moveTo:34 },
];

const CC = [
  { id:'k1', text:'ارثیه: ۲۰۰ هزار تومان', money:200 },
  { id:'k2', text:'درمان پزشکی: ۱۰۰ هزار تومان بپردازید', money:-100 },
  { id:'k3', text:'فروش سهام: ۵۰ هزار تومان دریافت کنید', money:50 },
  { id:'k4', text:'برنده قرعه‌کشی: ۱۰۰ هزار تومان', money:100 },
  { id:'k5', text:'جریمه پارک: ۵۰ هزار تومان بپردازید', money:-50 },
  { id:'k6', text:'عیدی عید نوروز: ۱۵۰ هزار تومان', money:150 },
  { id:'k7', text:'شهریه دانشگاه: ۱۰۰ هزار تومان بپردازید', money:-100 },
  { id:'k8', text:'به زندان بروید!', jail:true },
  { id:'k9', text:'کمک به خیریه: ۱۰۰ هزار تومان بپردازید', money:-100 },
  { id:'k10', text:'به نزدیک‌ترین فرودگاه بروید', nearestRR:true },
  { id:'k11', text:'به نزدیک‌ترین شرکت خدماتی بروید', nearestUtility:true },
  { id:'k12', text:'۲ خانه به عقب برگردید', back:2 },
  { id:'k13', text:'به شروع بروید و ۲۰۰ هزار تومان بگیرید', goToStart:true },
  { id:'k14', text:'برنده مسابقه شدید: از هر بازیکن ۲۵ هزار تومان بگیرید', collectEach:25 },
  { id:'k15', text:'کارت آزادی از زندان — نگه دارید', jailFree:true },
  { id:'k16', text:'به نزدیک‌ترین فرودگاه بروید و دو برابر اجاره بپردازید', nearestRRDouble:true },
  { id:'k17', text:'به نزدیک‌ترین شرکت خدماتی بروید و ۱۰ برابر تاس بپردازید', nearestUtility10x:true },
];

const DESCS = {
  go:'از اینجا عبور کنی ۲۰۰ هزار تومان می‌گیری',
  jail:'فقط بازدید — اتفاقی نمی‌افتد',
  parking:'استراحت آزاد',
  gotojail:'مستقیم به زندان می‌روی',
  chance:'یک کارت شانس بکش',
  cc:'یک کارت صندوق همیاری بکش',
  tax:'مالیات پرداخت کن',
  rr:'ایستگاه راه‌آهن / فرودگاه',
  utility:'شرکت خدماتی',
};

const PALETTE = ['#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6','#1abc9c','#d35400','#ff6b9d'];
const SHAPES = ['car','hat','ship','dog','cat','shoe','plane','rocket'];
const SHAPE_NAMES = { car:'ماشین', hat:'کلاه', ship:'کشتی', dog:'سگ', cat:'گربه', shoe:'کفش', plane:'هواپیما', rocket:'موشک' };
const DEFAULT_NAMES = ['آرش','پریسا','کاوه','نیلوفر','سینا','مریم','بهرام','لیلا'];

// ==================== Setup state ====================
let playerConfig = [
  { name:'آرش', color:PALETTE[0], shape:SHAPES[0], isBot:false },
  { name:'پریسا', color:PALETTE[1], shape:SHAPES[1], isBot:false },
];

// ==================== Game state ====================
const G = {
  players:[], current:0, phase:'idle',
  doubles:0, dice:null, pending:null,
  log:[], over:false,
  card:null, cardClosed:false,
  animating:false,
  fairDice:true, seed:0,
  fastEnd:false, rentMult:1, startMoney:1500,
  decks:{ chance:[], cc:[] },
  jailFreeHeld:{ chance:null, cc:null },
  pendingOffer:null,
  auctionEnabled:true,
  auction:null,
  paused:false,
  hotseat:false,
  botTradeCooldown:0,
};

let botSpeed = 500 * SPEED_MULT;
let botGen = 0;
let botTimer = null;
let auctionBotTimer = null;
let zoom = 1;
let animGen = 0;
let tradeState = null;


let rngGame = null, rngBot = null;

function mulberry32(a){
  function next(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  next.state=()=>a|0;return next;
}
function genSeed(){ const s = (Math.floor(Math.random() * 0xFFFFFFFF) >>> 0); return s || 1; }
function setSeed(seed){
  G.seed = seed >>> 0;
  rngGame = mulberry32(G.seed);
  rngBot = mulberry32((G.seed ^ 0x9e3779b9) >>> 0);
}

function shuffleWith(arr, rng){
  for (let i=arr.length-1;i>0;i--){
    const j = Math.floor(rng()*(i+1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

// ==================== Utilities ====================
function fmt(n){ return n.toLocaleString('fa-IR'); }

function refillBag(p){
  const bag = [];
  for (let a=1;a<=6;a++) for (let b=1;b<=6;b++) bag.push([a,b]);
  shuffleWith(bag, rngGame);
  p.diceBag = bag;
}
function rollDiceFor(p){
  let d1, d2;
  if (G.fairDice){
    if (!p.diceBag || !p.diceBag.length) refillBag(p);
    const pair = p.diceBag.pop();
    d1 = pair[0]; d2 = pair[1];
  } else {
    d1 = Math.floor(rngGame()*6) + 1;
    d2 = Math.floor(rngGame()*6) + 1;
  }
  p.stats.rolls++;
  p.stats.sum += d1 + d2;
  if (d1 === d2) p.stats.doubles++;
  return [d1, d2];
}


function cellRC(pos){
  if (pos <= 10) return { r:10, c:10-pos };
  if (pos <= 20) return { r:20-pos, c:0 };
  if (pos <= 30) return { r:0, c:pos-20 };
  return { r:pos-30, c:10 };
}

function calcRent(cell, pos, dice, extra=1){
  if (cell.mortgaged) return 0;
  let base = 0;
  if (cell.t === 'prop'){
    if (cell.houses > 0) base = cell.rent[cell.houses];
    else {
      const group = BOARD.filter(c => c.t === 'prop' && c.group === cell.group);
      const owned = group.filter(c => c.owner === cell.owner).length;
      base = owned === group.length ? cell.rent[0]*2 : cell.rent[0];
    }
  } else if (cell.t === 'rr'){
    const owned = BOARD.filter(c => c.t === 'rr' && c.owner === cell.owner).length;
    base = [0,25,50,100,200][owned];
  } else if (cell.t === 'utility'){
    const owned = BOARD.filter(c => c.t === 'utility' && c.owner === cell.owner).length;
    const sum = dice ? dice[0]+dice[1] : 7;
    base = (owned === 2 ? 10 : 4) * sum;
  }
  return Math.round(base * G.rentMult * extra);
}

// Capture resolved facts only. Notifications never enter G or the dice stream.
function announce(p,kind,amount,card){
  publish?.({player:p.id,pos:p.pos,kind,amount,card:card?.id,bankrupt:p.bankrupt});
}

function movePlayer(p, steps){
  const old = p.pos;
  p.pos = (p.pos + steps) % 40;
  if (p.pos < old && steps > 0){
    p.money += G.rules.bonus;
    log(`${p.name} از شروع گذشت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
  }
}

function nearestRRAhead(pos){
  for (let i=1;i<=40;i++){
    const p = (pos + i) % 40;
    if (BOARD[p].t === 'rr') return { pos:p, steps:i };
  }
  return null;
}
function nearestUtilityAhead(pos){
  for (let i=1;i<=40;i++){
    const p = (pos + i) % 40;
    if (BOARD[p].t === 'utility') return { pos:p, steps:i };
  }
  return null;
}

function sendToJail(p){
  
  p.pos = 10;
  p.jail = true;
  p.jailTurns = 0;
  G.doubles = 0;
}

function pay(from, to, amount){
  if (from.money < amount){
    for (const c of BOARD.filter(c => c.owner === from.id && c.houses > 0)){
      while (c.houses > 0 && from.money < amount){
        c.houses--;
        from.money += Math.floor(GROUPS[c.group].houseCost / 2);
      }
    }
    for (const c of BOARD.filter(c => c.owner === from.id)){
      if (from.money >= amount) break;
      if (c.t === 'prop' && c.houses > 0) continue;
      if (c.mortgaged){
        c.owner = undefined;
        c.mortgaged = false;
        log(`${from.name} ${c.name} (مرهونه) را به بانک واگذار کرد`);
      } else {
        c.mortgaged = true;
        from.money += Math.floor(c.price / 2);
        log(`${from.name} ${c.name} را رهن گذاشت`);
        if (from.money >= amount) break;
      }
    }
  }
  if (from.money >= amount){
    from.money -= amount;
    if (to) to.money += amount;
    return true;
  }
  G.lastPaid=from.money;if (to) to.money += from.money;
  from.money = 0;
  for (const c of BOARD.filter(c => c.owner === from.id)){
    c.owner = to ? to.id : undefined;
    c.houses = 0;
  }
  from.bankrupt = true;
  log(`💀 ${from.name} ورشکست شد!`);
  
  return false;
}

function landOn(p, noChain = false, rentMult = 1, fixedRent = null){
  const cell = BOARD[p.pos];
  if(noChain && ['chance','cc'].includes(cell.t))announce(p,'noDraw');
  if (cell.t === 'prop' || cell.t === 'rr' || cell.t === 'utility'){
    if (cell.owner === undefined){
      if (p.money >= cell.price){
        G.pending = { type:'buy', pos:p.pos };
        G.card = { pos:p.pos, mode:'buy' };
        G.cardClosed = false;
        log(`می‌خواهید ${cell.name} را به قیمت ${fmt(cell.price)} هزار تومان بخرید؟`);
      } else {
        log(`${p.name} پول کافی برای خرید ${cell.name} ندارد`);
      }
    } else if (cell.owner !== p.id){
      const owner = G.players[cell.owner];
      if (owner && !owner.bankrupt){
        if (cell.mortgaged){
          log(`${p.name} به ${cell.name} (مرهونه) رسید — اجاره‌ای پرداخت نشد`);
        } else {
          const rent = fixedRent !== null
            ? fixedRent
            : calcRent(cell, p.pos, G.dice,rentMult);
          log(`${p.name} اجاره ${cell.name} (${fmt(rent)}) را به ${owner.name} پرداخت`);
          
          const paid=pay(p,owner,rent)?rent:G.lastPaid;
          if(noChain)announce(p,'rent',-paid);
          owner.stats.income=(owner.stats.income||0)+paid;
        }
      }
    } else {
      log(`${p.name} به ملک خودش ${cell.name} رسید`);
    }
  } else if (cell.t === 'tax'){
    log(`${p.name} ${cell.name}: ${fmt(cell.amount)} پرداخت`);
    
    const ok=pay(p,null,cell.amount);if(G.rules.pot)G.pot+=ok?cell.amount:G.lastPaid;
    announce(p,'tax',-(ok?cell.amount:G.lastPaid));
  } else if (cell.t === 'gotojail'){
    log(`${p.name} به زندان رفت!`);
    announce(p,'gotojail');
    sendToJail(p);
  } else if (cell.t === 'chance'){
    if (noChain) log(`${p.name} روی شانس فرود آمد (کارت جدید کشیده نمی‌شود)`);
    else drawCard(p, 'chance');
  } else if (cell.t === 'cc'){
    if (noChain) log(`${p.name} روی صندوق همیاری فرود آمد (کارت جدید کشیده نمی‌شود)`);
    else drawCard(p, 'cc');
  } else if (cell.t === 'go'){
    if(!noChain)announce(p,'go',G.rules.bonus);
    log(`${p.name} روی شروع ایستاد`);
  } else if (cell.t === 'jail'){
    log(`${p.name} به بازدید زندان آمد`);
    announce(p,'visit');
  } else if (cell.t === 'parking'){
    announce(p,'park',G.rules.pot?G.pot:undefined);
    if(G.rules.pot){p.money+=G.pot;log(`${p.name} از پارک ${fmt(G.pot)} گرفت`);G.pot=0}
    else log(`${p.name} در پارک استراحت کرد`);
  }
}

function drawCard(p, deckName){
  
  const src = deckName === 'chance' ? CHANCE : CC;
  let deck = G.decks[deckName];
  if (!deck || !deck.length){
    const heldJailFree = G.jailFreeHeld[deckName];
    deck = src.filter(c => !(c.jailFree && heldJailFree !== null));
    shuffleWith(deck, rngGame);
    G.decks[deckName] = deck;
  }
  const card = deck.pop();
  p.stats.cards++;
  log(`${p.name} کارت ${deckName === 'chance' ? 'شانس' : 'همیاری'} کشید: «${card.goToStart?DESCS.go:card.text}»`);
  resolveCard(p, card, deckName);
}

function resolveCard(p, card, deckName){
  const origin=p.pos;
  function movement(){
    const amount=card.thenMoney ? (p.bankrupt?-G.lastPaid:card.thenMoney) : undefined;
    announce(p,'card',amount,card);
    if(card.goToStart)announce(p,'go',G.rules.bonus);
    else if(card.back && p.pos===0)announce(p,'backStart');
    else if(!card.back && p.pos<origin)announce(p,'pass',G.rules.bonus);
  }
  if(card.jail||card.jailFree)announce(p,'card',undefined,card);
  if (card.jail){ sendToJail(p); return; }
  if (card.jailFree){
    p.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = p.id;
    log(`${p.name} کارت آزادی از زندان را نگه داشت`);
    return;
  }
  if (card.money){
    if (card.money > 0) p.money += card.money;
    else pay(p, null, -card.money);
    announce(p,'card',p.bankrupt?-G.lastPaid:card.money,card);
    return;
  }
  if (card.goToStart){
    p.pos = 0; p.money += G.rules.bonus;
    log(`${p.name} به شروع رفت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
    movement();
    landOn(p, true);
    return;
  }
  if (card.moveTo !== undefined){
    const steps = (card.moveTo - p.pos + 40) % 40;
    if (steps > 0) movePlayer(p, steps);
    log(`${p.name} به ${BOARD[p.pos].name} رفت`);
    if (card.thenMoney){
      if (card.thenMoney > 0) p.money += card.thenMoney;
      else pay(p, null, -card.thenMoney);
    }
    movement();
    landOn(p, true);
    return;
  }
  if (card.nearestRRDouble){
    const target = nearestRRAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین فرودگاه (${BOARD[p.pos].name}) رفت — دو برابر اجاره`);
      movement();
      landOn(p, true, 2);
    }
    return;
  }
  if (card.nearestUtility10x){
    const target = nearestUtilityAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین شرکت خدماتی (${BOARD[p.pos].name}) رفت — ۱۰ برابر تاس`);
      const diceSum = G.dice ? G.dice[0] + G.dice[1] : 7;
      const fixed = Math.round(10 * diceSum * G.rentMult);
      movement();
      landOn(p, true, 1, fixed);
    }
    return;
  }
  if (card.nearestRR){
    const target = nearestRRAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین فرودگاه (${BOARD[p.pos].name}) رفت`);
      movement();
      landOn(p, true);
    }
    return;
  }
  if (card.nearestUtility){
    const target = nearestUtilityAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین شرکت خدماتی (${BOARD[p.pos].name}) رفت`);
      movement();
      landOn(p, true);
    }
    return;
  }
  if (card.back){
    p.pos = (p.pos - card.back + 40) % 40;
    log(`${p.name} ${fmt(card.back)} خانه به عقب برگشت و به ${BOARD[p.pos].name} رسید`);
    movement();
    landOn(p, true);
    return;
  }
  if (card.payEach){
    let paidTotal=0;
    const others = G.players.filter(q => q.id !== p.id && !q.bankrupt);
    log(`${p.name} به هر بازیکن ${fmt(card.payEach)} هزار تومان پرداخت`);
    for (const q of others){
      if (p.bankrupt) break;
      pay(p, q, card.payEach);
      paidTotal+=p.bankrupt?G.lastPaid:card.payEach;
    }
    announce(p,'card',-paidTotal,card);
    return;
  }
  if (card.collectEach){
    const balance=p.money;
    const others = G.players.filter(q => q.id !== p.id && !q.bankrupt);
    log(`${p.name} از هر بازیکن ${fmt(card.collectEach)} هزار تومان گرفت`);
    for (const q of others){
      if (q.bankrupt) continue;
      pay(q, p, card.collectEach);
    }
    announce(p,'card',p.money-balance,card);
    return;
  }
  if (card.repairs){
    let total = 0;
    for (const c of BOARD.filter(c => c.owner === p.id)){
      if (c.t !== 'prop') continue;
      if (c.houses === 5) total += card.repairs.hotel;
      else total += c.houses * card.repairs.house;
    }
    if (total > 0){
      log(`${p.name} بابت تعمیرات ${fmt(total)} هزار تومان پرداخت`);
      pay(p, null, total);
    } else {
      log(`${p.name} تعمیراتی ندارد`);
    }
    announce(p,'card',-(p.bankrupt?G.lastPaid:total),card);
    return;
  }
}

function canBuildOn(p, prop){
  if (prop.t !== 'prop') return false;
  if (prop.mortgaged) return false;
  if (prop.houses >= 5) return false;
  const group = BOARD.filter(c => c.t === 'prop' && c.group === prop.group);
  if (!group.every(c => c.owner === p.id)) return false;
  const minH = Math.min(...group.map(c => c.houses));
  if (prop.houses > minH) return false;
  if (p.money < GROUPS[prop.group].houseCost) return false;
  return true;
}

// ==================== Animated movement ====================
async function animateMove(p, steps, dir, gen){
  const n = Math.abs(steps);
  const baseDelay = p.isBot ? Math.max(45, Math.min(110, botSpeed/6)) : 120;
  const delay = baseDelay * SPEED_MULT;
  for (let i=0;i<n;i++){
    await sleep(delay);
    while(paused5()&&gen===animGen)await sleep(100);
    if (gen !== animGen) return false;
    p.pos = (p.pos + dir + 40) % 40;
    if (dir > 0 && p.pos === 0){
      p.money += G.rules.bonus;
      log(`${p.name} از شروع گذشت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
      if(i<n-1)announce(p,'pass',G.rules.bonus);
    }
    renderBoard();
  }
  return gen === animGen;
}

async function doRoll(replay=false){
  if(!replay)resetFocus();
  if (G.over || G.phase !== 'idle' || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (p.bankrupt){ endTurn(); return; }

  G.animating = true;
  const gen = ++animGen;

  const [d1,d2] = replay ? G.dice : rollDiceFor(p);
  G.dice = [d1,d2];
  const sum = d1 + d2;
  G.rolling=true;
  
  if(!replay)log(`${p.name} تاس ${fmt(d1)} و ${fmt(d2)} (جمع ${fmt(sum)}) ریخت`);
  rollBase=copy(G);render();
  await sleep((p.isBot ? 160 : 260) * SPEED_MULT);
  if (gen !== animGen) return;

  while(paused5()&&gen===animGen)await sleep(100);
  if(gen!==animGen)return;
  let justFreed = false;
  if (p.jail){
    if (d1 === d2){
      p.jail = false; p.jailTurns = 0; justFreed = true;
      log(`${p.name} با دوبل از زندان آزاد شد`);
      announce(p,'doubles');
    } else {
      p.jailTurns++;
      if (p.jailTurns >= G.rules.jail){
        log(`${p.name} پس از ${fmt(G.rules.jail)} نوبت از زندان آزاد شد و ${fmt(G.rules.fee)} هزار تومان پرداخت`);
        pay(p,null,G.rules.fee);
        announce(p,'fee',-(p.bankrupt?G.lastPaid:G.rules.fee));
        if (p.bankrupt){ G.animating = false;G.rolling=false;rollBase=null; endTurn(); return; }
        p.jail = false; p.jailTurns = 0; justFreed = true;
      } else {
        log(`${p.name} در زندان ماند`);
        announce(p,'stay');
        G.doubles = 0;
        G.phase = 'rolled';
        G.animating = false;G.rolling=false;rollBase=null;
        render();
        return;
      }
    }
  }

  if (d1 === d2){
    if (!justFreed) G.doubles++;
    if (G.doubles >= 3){
      log(`${p.name} ۳ بار پشت سر هم دوبل آورد و به زندان رفت!`);
      announce(p,'triple');
      sendToJail(p);
      G.phase = 'rolled';
      G.animating = false;G.rolling=false;rollBase=null;
      render();
      return;
    }
  } else {
    G.doubles = 0;
  }

  const moved = await animateMove(p, sum, +1, gen);
  if (!moved || gen !== animGen) return;

  log(`${p.name} به ${BOARD[p.pos].name} رسید`);
  landOn(p);
  G.animating=false;G.rolling=false;rollBase=null;
  checkWin();
  if(G.over){render();return}
  if (p.bankrupt){ G.animating = false;G.rolling=false;rollBase=null; endTurn(); return; }

  if (G.pending) G.phase = 'rolled';
  else if (d1 === d2 && !justFreed) G.phase = 'idle';
  else G.phase = 'rolled';

  G.animating = false;G.rolling=false;rollBase=null;
  render();
}

function resolveBuy(skip){
  if (!G.pending || G.animating) return;
  const p = G.players[G.current];
  resetFocus();
  const cell = BOARD[G.pending.pos];
  const pos = G.pending.pos;
  if (!skip){
    if (p.money < cell.price){ log('پول کافی نیست'); return; }
    p.money -= cell.price;
    cell.owner = p.id;p.stats.purchases=(p.stats.purchases||0)+1;
    log(`${p.name} ${cell.name} را خرید`);
    
    G.pending = null;
    if (G.card && G.card.mode === 'buy') G.card = null;
    G.cardClosed = false;
    if (G.doubles > 0 && !p.jail) G.phase = 'idle';
    else G.phase = 'rolled';
    render();
    return;
  }
  log(`${p.name} ${cell.name} را نخرید`);
  G.pending = null;
  if (G.card && G.card.mode === 'buy') G.card = null;
  G.cardClosed = false;
  if (G.auctionEnabled){
    G.phase = 'auction';
    startAuction(pos);
  } else {
    if (G.doubles > 0 && !p.jail) G.phase = 'idle';
    else G.phase = 'rolled';
    render();
  }
}

function canInteract(){
  return !G.over && !G.animating && !G.auction;
}

// ==================== Auction ====================
function startAuction(pos) {
  const activePlayers = G.players.filter(p => !p.bankrupt);
  if (activePlayers.length < 2) {
    log(`کسی برای مزایده ${BOARD[pos].name} نیست`);
    finalizeAfterBuy();
    return;
  }
  const order = activePlayers.map(p => p.id);
  const curId = G.players[G.current].id;
  let startIdx = order.indexOf(curId);
  if (startIdx < 0) startIdx = 0;

  const botMaxBids = {};
  for (const id of order) {
    const p = G.players[id];
    if (p.isBot) botMaxBids[id] = botMaxBid(p, BOARD[pos]);
  }

  G.auction = {
    pos,
    currentBid: 0,
    highestBidder: null,
    active: new Set(order),
    order,
    turnIdx: startIdx,
    minIncrement: 10,
    botMaxBids,
    history: [],
  };
  log(`🔨 مزایده ${BOARD[pos].name} آغاز شد (پیشنهاد پایه: ۱۰ هزار تومان)`);
  const fromIdx = (startIdx - 1 + order.length) % order.length;
  advanceAuctionTurn(fromIdx);
}

function advanceAuctionTurn(fromIdx) {
  const A = G.auction;
  if (!A) return;
  clearTimeout(auctionBotTimer);
  auctionBotTimer = null;

  if (A.active.size === 1 && A.highestBidder !== null && A.active.has(A.highestBidder)) {
    endAuction(A.highestBidder, A.currentBid);
    return;
  }
  if (A.active.size === 0) {
    endAuction(null, 0);
    return;
  }

  let nextIdx = -1;
  for (let i = 1; i <= A.order.length; i++) {
    const idx = (fromIdx + i) % A.order.length;
    if (A.active.has(A.order[idx]) && A.order[idx]!==A.highestBidder) { nextIdx = idx; break; }
  }
  if (nextIdx < 0) { endAuction(null, 0); return; }

  A.turnIdx = nextIdx;
  continueAuction();
}

function submitBid() {
  const A = G.auction;
  if (!A) return;
  const player = G.players[A.order[A.turnIdx]];
  if (player.isBot) return;
  const input = {value:action.value};
  const errEl = null;
  if (!input) return;
  let amount = parseInt(input.value, 10);
  if (!isFinite(amount)) amount = 0;
  const minBid = A.currentBid + A.minIncrement;
  const maxBid = player.money;
  if (amount < minBid) { if (errEl) errEl.textContent = `حداقل پیشنهاد ${fmt(minBid)} است`; return; }
  if (amount > maxBid) { if (errEl) errEl.textContent = 'پول کافی نیست'; return; }
  amount = Math.ceil(amount / 10) * 10;
  if (amount > maxBid) { if (errEl) errEl.textContent = 'پول کافی نیست'; return; }

  A.currentBid = amount;
  A.highestBidder = player.id;
  A.history.push(`${player.name}: ${fmt(amount)}`);
  log(`${player.name} در مزایده پیشنهاد ${fmt(amount)} داد`);
  
  advanceAuctionTurn(A.turnIdx);
}

function passBid() {
  const A = G.auction;
  if (!A) return;
  const player = G.players[A.order[A.turnIdx]];
  if (player.isBot) return;
  A.active.delete(player.id);
  A.history.push(`${player.name}: انصراف`);
  log(`${player.name} در مزایده انصراف داد`);
  advanceAuctionTurn(A.turnIdx);
}

function endAuction(winnerId, amount) {
  const A = G.auction;
  if (!A) return;
  clearTimeout(auctionBotTimer);
  auctionBotTimer = null;
  const cell = BOARD[A.pos];
  if (winnerId !== null && amount > 0) {
    const winner = G.players[winnerId];
    if (winner && winner.money >= amount) {
      winner.money -= amount;winner.stats.purchases=(winner.stats.purchases||0)+1;
      cell.owner = winnerId;
      log(`🏆 ${winner.name} ${cell.name} را در مزایده به ${fmt(amount)} هزار تومان برد`);
      
    } else {
      log(`⚠️ برنده مزایده پول کافی نداشت — ${cell.name} فروخته نشد`);
    }
  } else {
    log(`مزایده ${cell.name} بدون فروش پایان یافت`);
  }
  G.auction = null;
  resetFocus();hideAuctionModal();
  finalizeAfterBuy();
}

function finalizeAfterBuy() {
  if (G.animating) return;
  if (G.over) { render(); return; }
  const p = G.players[G.current];
  if (!p || p.bankrupt) { endTurn(); return; }
  if (G.doubles > 0 && !p.jail) G.phase = 'idle';
  else G.phase = 'rolled';
  render();
}


function buildHouse(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (!canBuildOn(p, prop)) return;
  p.money -= GROUPS[prop.group].houseCost;
  prop.houses++;if(prop.houses===5)p.stats.hotel=true;
  log(`${p.name} در ${prop.name} ${prop.houses === 5 ? 'هتل' : 'خانه'} ساخت`);
  
  render();
}

function mortgageProp(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (prop.owner !== p.id) return;
  if (prop.mortgaged) return;
  if (prop.t === 'prop' && prop.houses > 0) return;
  prop.mortgaged = true;
  const amount = Math.floor(prop.price / 2);
  p.money += amount;
  log(`${p.name} ${prop.name} را رهن گذاشت و ${fmt(amount)} هزار تومان گرفت`);
  
  render();
}

function unmortgageProp(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (prop.owner !== p.id) return;
  if (!prop.mortgaged) return;
  const cost = redeemCost(prop);
  if (p.money < cost) return;
  prop.mortgaged = false;
  p.money -= cost;
  log(`${p.name} ${prop.name} را از رهن خارج کرد (${fmt(cost)} هزار تومان)`);
  
  render();
}

function useJailFreeCard(){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  if (!p.jail) return;
  if (!p.jailFreeCards.length) return;
  const deckName = p.jailFreeCards.shift();
  G.jailFreeHeld[deckName] = null;
  p.jail = false;
  p.jailTurns = 0;
  log(`${p.name} از کارت آزادی از زندان استفاده کرد`);
  announce(p,'free');
  render();
}

function payToLeaveJail(){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  if (!p.jail) return;
  if (p.money < G.rules.fee) return;
  pay(p,null,G.rules.fee);
  if (p.bankrupt){ endTurn(); return; }
  p.jail = false;
  p.jailTurns = 0;
  log(`${p.name} ${fmt(G.rules.fee)} هزار تومان پرداخت و از زندان آزاد شد`);
  announce(p,'fee',-G.rules.fee);
  render();
}

function endTurn(){
  if(G.over||G.animating||G.auction||G.pending||G.pendingOffer)return;
  resetFocus();tick();
  G.doubles = 0;
  G.pending = null;
  G.dice = null;
  G.card = null;
  G.cardClosed = false;
  let next = (G.current + 1) % G.players.length;
  let tries = 0;
  while (G.players[next].bankrupt && tries < G.players.length){
    next = (next + 1) % G.players.length;
    tries++;
  }
  checkWin();
  if(G.over){render();return}
  if(next<=G.current){
    if(G.expired||(G.rules.end==='rounds'&&G.round>=G.rules.limit)){
      finishMatch(G.expired?'پایان زمان':'پایان دورها');render();return
    }
    G.round++;
  }
  G.turn++;G.current = next;
  if(G.players[next].style===5)G.players[next].mood=rngBot();
  G.phase = 'idle';
  if (G.botTradeCooldown > 0) G.botTradeCooldown--;
  checkWin();
  if(false){}
  else render();
}

function initGame(playerDefs){
  animGen++;
  botGen++;
  clearTimeout(botTimer); botTimer = null;
  clearTimeout(auctionBotTimer); auctionBotTimer = null;
  G.animating = false;G.rolling=false;rollBase=null;
  G.pendingOffer = null;
  G.auction = null;

  const seed = require("node:crypto").randomBytes(4).readUInt32BE();
  setSeed(seed);
  const fairEl = null;
  const fastEl = null;
  const auctionEl = null;
  const hotseatEl = null;
  G.fairDice = fairEl ? fairEl.checked : true;
  G.fastEnd = fastEl ? fastEl.checked : false;
  G.auctionEnabled = auctionEl ? auctionEl.checked : true;
  G.hotseat=false;
  G.startMoney = G.fastEnd ? 1000 : 1500;
  G.rentMult = G.fastEnd ? 1.5 : 1;

  initMatch();
  BOARD.forEach(c => { c.owner = undefined; c.houses = 0; c.mortgaged = false; });
  G.players = playerDefs.map((def,i) => ({
    id:i, name:def.name, color:def.color,
    shape: def.shape || SHAPES[i % SHAPES.length],
    isBot: !!def.isBot,profile:def.isBot?null:def.profile||null,
    style:def.style===7?Math.floor(rngBot()*7):def.style??1,level:def.level??1,mood:def.isBot?rngBot():0,
    money:G.startMoney, pos:0, jail:false, jailTurns:0, bankrupt:false,
    stats:{ rolls:0, sum:0, doubles:0, cards:0 },
    diceBag:null,
    jailFreeCards:[],
  }));
  G.decks = {
    chance: shuffleWith(CHANCE.slice(), rngGame),
    cc: shuffleWith(CC.slice(), rngGame),
  };
  G.jailFreeHeld = { chance:null, cc:null };
  G.current = 0;
  G.phase = 'idle';
  G.doubles = 0;
  G.dice = null;
  G.pending = null;
  G.card = null;
  G.cardClosed = false;
  
  G.log = [`🎲 بازی شروع شد!${G.fastEnd ? ' (سناریو پایان سریع — پول اولیه ۱۰۰۰)' : ''}${G.auctionEnabled ? '' : ' (مزایده خاموش)'}`];
  G.over = false;

  ['hotseatGate','tradeModal','offerModal','msgModal','statsModal','auctionModal'].forEach(id => {
    const el = null;
    if (el) el.classList.add('hidden');
  });

  
  
  if(false){}
  else render();
}


function canTradeNow(){
  if(!G.rules?.trade)return false;
  if (G.over || G.animating) return false;
  if (G.auction) return false;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return false;
  if (G.pending) return false;
  if (G.players.filter(q => !q.bankrupt).length < 2) return false;
  return G.phase === 'idle' || G.phase === 'rolled';
}


function validateTradeNow(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  if (!from || !to || from.bankrupt || to.bankrupt) return false;
  if (offer.giveMoney > from.money || offer.getMoney > to.money) return false;
  if (offer.giveCard && !from.jailFreeCards.length) return false;
  if (offer.getCard && !to.jailFreeCards.length) return false;
  for (const pos of offer.give){
    if (BOARD[pos].owner !== from.id) return false;
    if (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0) return false;
  }
  for (const pos of offer.get){
    if (BOARD[pos].owner !== to.id) return false;
    if (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0) return false;
  }
  return true;
}

function applyTrade(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  if (!from || !to) return;
  for(const p of [from,to])p.stats.trades=(p.stats.trades||0)+1;
  from.money -= offer.giveMoney || 0;
  to.money += offer.giveMoney || 0;
  to.money -= offer.getMoney || 0;
  from.money += offer.getMoney || 0;
  offer.give.forEach(pos => { if (BOARD[pos].owner === from.id) BOARD[pos].owner = to.id; });
  offer.get.forEach(pos => { if (BOARD[pos].owner === to.id) BOARD[pos].owner = from.id; });
  if (offer.giveCard && from.jailFreeCards.length){
    const deckName = from.jailFreeCards.shift();
    to.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = to.id;
  }
  if (offer.getCard && to.jailFreeCards.length){
    const deckName = to.jailFreeCards.shift();
    from.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = from.id;
  }
  log(`🤝 ترید انجام شد`);
  
  render();
}


const defaults={cash:1500,bonus:200,rent:1,build:1,income:200,luxury:100,jail:3,fee:50,auction:true,trade:true,fair:true,pot:false,end:'last',limit:30};
const fields=[
 ['cash','سرمایهٔ اولیه',1,100000],['bonus','جایزهٔ عبور از شروع',0,10000],
 ['rent','ضریب اجاره',.5,3,.1],['build','ضریب هزینهٔ ساخت',.1,5,.1],
 ['income','مالیات درآمد',0,10000],['luxury','مالیات تجملات',0,10000],
 ['jail','تعداد نوبت زندان',1,20],['fee','هزینهٔ آزادی',0,10000],
 ['limit','دقیقه یا تعداد دور',1,999]
];
const labels={auction:'مزایده',trade:'معامله',fair:'تاس متوازن',pot:'پرداخت صندوق مالیات به مسافر پارک'};
let rules={...defaults},running=false,lastTick=0;
const costs=Object.fromEntries(Object.entries(GROUPS).map(([k,v])=>[k,v.houseCost]));
function setRules(r){
 G.rules={...defaults,...r};
 G.startMoney=r.cash;G.rentMult=r.rent;G.auctionEnabled=r.auction;G.fairDice=r.fair;
 BOARD[4].amount=r.income; BOARD[38].amount=r.luxury;
 for(const [k,cost] of Object.entries(costs))GROUPS[k].houseCost=Math.round(cost*r.build);
 DESCS.go='پاداش عبور از شروع '+fmt(r.bonus)+' هزار تومان';
 DESCS.parking=r.pot?'دریافت مالیات‌های جمع‌شده':'استراحت در پارک';
}

function redeemCost(c){return Math.ceil(c.price*55/100)}
function score(p){
 const own=BOARD.filter(c=>c.owner===p.id);
 let net=p.money,houses=0,hotels=0;
 for(const c of own){
   net+=c.price-(c.mortgaged?redeemCost(c):0);
   if(c.houses){net+=GROUPS[c.group].houseCost*c.houses;if(c.houses===5)hotels++;else houses+=c.houses}
 }
 return [net,hotels,houses,own.length,p.money];
}
function compareScore(a,b){
 const x=score(a),y=score(b);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];
 return 0;
}
function spectating(){return running&&!G.over&&G.players.length&&!humansAliveCount()}
function finishMatch(reason){
 if(G.over)return;
 const alive=G.players.filter(p=>!p.bankrupt).sort(compareScore);
 G.winners=alive.filter(p=>compareScore(p,alive[0])===0).map(p=>p.id);
 G.finish=reason;G.over=true;G.animating=false;G.rolling=false;rollBase=null;G.paused=false;G.pending=G.pendingOffer=G.card=G.auction=null;
 stopActivity();resetFocus();hideAuctionModal();
 log('🏆 '+champions());archiveMatch();
}
function champions(){return G.winners.map(id=>G.players[id].name).join(' و ')+(G.winners.length>1?' • برد مشترک':' • برنده')}
function checkWin(){
 if(G.players.filter(p=>!p.bankrupt).length<=1)finishMatch('پایان رقابت');
}
function finishNow(){if(spectating()){finishMatch('پایان فوری');render()}}


function log(m){G.log.push(m);if(G.log.length>100)G.log.shift()}
let rollBase=null;
function render(){} function resetFocus(){} function renderBoard(){} function continueAuction(){}
function hideAuctionModal(){} function tick(){} function stopActivity(){} function archiveMatch(){}
function paused5(){return false} function sleep(){} function copy(x){return structuredClone(x)}
function initMatch(){
 setRules({...defaults,end:limit?'rounds':'last',limit:limit||30})
 Object.assign(G,{turn:1,round:1,pot:0,expired:false,remaining:0,finish:null,winners:[]})
}
function assert(v){if(!v)throw new RangeError('حرکت مجاز نیست')}
function snapshotOnline(){
 return {state:{...G,auction:G.auction?{...G.auction,active:[...G.auction.active]}:null},board:BOARD.map(c=>[c.owner??null,c.houses,!!c.mortgaged]),random:rngGame.state()}
}
if(!save){
 initGame(names.map((name,i)=>({name,color:PALETTE[i],shape:SHAPES[i]})))
 return snapshotOnline()
}
Object.assign(G,save.state);setRules(G.rules)
rngGame=mulberry32(save.random);rngBot=mulberry32(1)
save.board.forEach(([owner,houses,mortgaged],i)=>Object.assign(BOARD[i],{owner:owner??undefined,houses,mortgaged}))
const {op,value:v}=action,a=G.auction,offer=G.pendingOffer
const cell=x=>Number.isInteger(x)&&x>=0&&x<40
assert(!G.over&&G.players[id])
if(op==='finishNow'){
 assert(id===0)
 finishMatch('پایان فوری')
 return snapshotOnline()
}
assert(!G.players[id].bankrupt)
if(a){
 a.active=new Set(a.active);assert(a.order[a.turnIdx]===id)
 if(op==='passBid')passBid()
 else{assert(op==='submitBid'&&Number.isSafeInteger(v)&&v>=a.currentBid+a.minIncrement&&v<=G.players[id].money);submitBid()}
}else if(offer){
 assert(op==='respondOffer'&&offer.toId===id&&typeof v==='boolean')
 G.pendingOffer=null
 if(v){assert(validateTradeNow(offer));applyTrade(offer)}
 log(names[id]+(v?' معامله را پذیرفت':' معامله را رد کرد'))
}else{
 assert(id===G.current)
 if(G.pending){assert(op==='resolveBuy'&&typeof v==='boolean');resolveBuy(v)}
 else if(op==='doRoll'){assert(G.phase==='idle');await doRoll()}
 else if(op==='endTurn'){assert(G.phase==='rolled');endTurn()}
 else if(op==='proposeTrade'){
  assert(canTradeNow()&&v&&Number.isInteger(v.toId)&&v.toId!==id)
  for(const list of [v.give,v.get])assert(Array.isArray(list)&&list.every(cell)&&new Set(list).size===list.length)
  for(const n of [v.getMoney,v.giveMoney])assert(Number.isSafeInteger(n)&&n>=0)
  const o={fromId:id,toId:v.toId,give:v.give,get:v.get,giveMoney:v.giveMoney,getMoney:v.getMoney,getCard:!!v.getCard,giveCard:!!v.giveCard}
  assert(validateTradeNow(o)&&(o.get.length||o.give.length||o.getMoney||o.giveMoney||o.getCard||o.giveCard))
  G.pendingOffer=o;log(names[id]+' پیشنهاد معامله داد')
 }else{
  let before=JSON.stringify(snapshotOnline())
  if(op==='payToLeaveJail'&&G.phase==='idle')payToLeaveJail()
  else if(op==='useJailFreeCard'&&G.phase==='idle')useJailFreeCard()
  else if(cell(v)&&op==='buildHouse')buildHouse(v)
  else if(cell(v)&&op==='mortgageProp')mortgageProp(v)
  else if(cell(v)&&op==='unmortgageProp')unmortgageProp(v)
  assert(before!==JSON.stringify(snapshotOnline()))
 }
}
return snapshotOnline()

}
