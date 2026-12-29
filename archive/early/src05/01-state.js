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

