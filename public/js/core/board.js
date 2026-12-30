'use strict'

// Rooms adjust ownership, tax amounts and building costs independently.
// Construct fresh literals, including the nested rent tables, on every call.
function createBoardData() {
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
  return { BOARD, GROUPS }
}

if (typeof module !== 'undefined') module.exports = { createBoardData }
