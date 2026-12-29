// ==================== Bot AI ====================
function scheduleBot(){
  if (botTimer){ clearTimeout(botTimer); botTimer = null; }
  if (!running||G.over||G.pendingOffer||G.animating||paused5())return;
  if (G.auction) return;
  const p = G.players[G.current];
  if (!p || !p.isBot || p.bankrupt) return;

  const gen = ++botGen;
  botTimer = setTimeout(() => {
    if (gen !== botGen) return;
    botTimer = null;
    if (G.paused){ scheduleBot(); return; }
    if (G.animating){ scheduleBot(); return; }
    if (G.auction) return;
    botAct();
  }, botSpeed);
}

function botAct(){
  if (!running||G.over||G.pendingOffer||G.animating||paused5())return;
  if (G.auction) return;
  const p = G.players[G.current];
  if (!p || !p.isBot || p.bankrupt) return;

  if (p.jail && p.jailFreeCards.length){
    const deckName = p.jailFreeCards.shift();
    G.jailFreeHeld[deckName] = null;
    p.jail = false;
    p.jailTurns = 0;
    log(`${p.name} (ربات) از کارت آزادی از زندان استفاده کرد`);
    render();
    return;
  }

  if (G.pending && G.pending.type === 'buy'){
    const cell = BOARD[G.pending.pos];
    resolveBuy(!botWantsToBuy(p, cell));
    return;
  }
  if (G.phase === 'idle'){
    if (botTryInitiateTrade(p)) return;
    doRoll(); return;
  }
  if (G.phase === 'rolled'){ botBuildHouses(p); endTurn(); return; }
}

// ربات برای کامل کردن گروه، خودش پیشنهاد ترید می‌دهد (v0.5.0)
function botTryInitiateTrade(bot){
  if (!G.rules.trade||G.botTradeCooldown > 0) return false;
  if (G.pendingOffer || G.auction || G.animating || G.over) return false;

  const groups = {};
  BOARD.forEach((c,i) => {
    if (c.t !== 'prop') return;
    (groups[c.group] = groups[c.group] || []).push(i);
  });

  const wants = [];
  for (const g in groups){
    const cells = groups[g];
    const mine = cells.filter(i => BOARD[i].owner === bot.id);
    if (mine.length === cells.length - 1){
      const miss = cells.find(i => BOARD[i].owner !== bot.id && BOARD[i].owner !== undefined);
      if (miss !== undefined && BOARD[miss].houses === 0 && !BOARD[miss].mortgaged){
        const owner = G.players[BOARD[miss].owner];
        if (owner && !owner.bankrupt) wants.push(miss);
      }
    }
  }
  if (!wants.length) return false;

  const wantPos = wants[Math.floor(rngBot() * wants.length)];
  const want = BOARD[wantPos];
  const target = G.players[want.owner];
  const reserve=reserve5(bot);
  const maxPay = bot.money - reserve;
  if (maxPay < Math.floor(want.price * 1.1)) return false;

  const mult = (bot.style===3?1.4:1.15)+rngBot()*.35;
  const offerMoney = Math.min(maxPay, Math.floor(want.price * mult / 10) * 10);
  const offer = { fromId: bot.id, toId: target.id, give: [], get: [wantPos],
    giveMoney: offerMoney, getMoney: 0, giveCard: false, getCard: false };
  if (!validateTradeNow(offer)) return false;

  G.botTradeCooldown = bot.style===3?2:6;
  log(`🤖 ${bot.name} برای خرید ${want.name} به ${target.name} پیشنهاد ${fmt(offerMoney)} هزار تومان داد`);

  if (target.isBot){
    const res = botEvalTrade(target, bot, offer.get, offer.give, offer.getMoney, offer.giveMoney, offer.getCard, offer.giveCard);
    if (res.accept){
      applyTrade(offer);
      log(`✅ ${target.name} پیشنهاد ${bot.name} را پذیرفت`);
    } else {
      log(`❌ ${target.name} پیشنهاد ${bot.name} را رد کرد`);
    }
    render();
  } else {
    showOfferModal(offer);
    toast(`🤖 ${bot.name} پیشنهاد ترید دارد`);
  }
  return true;
}

function botWantsToBuy(p, cell){
  return budget5(p,cell)>=cell.price;
}
function botBuildHouses(p){
  const reserve = Math.round(reserve5(p)*(p.style===4?.55:1));
  let safety = 30;
  while (safety-- > 0){
    const candidates = BOARD.filter(c =>
      canBuildOn(p, c) && p.money - GROUPS[c.group].houseCost >= reserve
    );
    if (!candidates.length) break;
    candidates.sort((a,b) => {
      if(p.style===4||p.level>=2)return buildReturn(b)-buildReturn(a);
      if (a.houses !== b.houses) return b.houses - a.houses;
      return GROUPS[a.group].houseCost - GROUPS[b.group].houseCost;
    });
    const c = candidates[0];
    p.money -= GROUPS[c.group].houseCost;
    c.houses++;if(c.houses===5)p.stats.hotel=true;
    log(`${p.name} در ${c.name} ${c.houses === 5 ? 'هتل' : 'خانه'} ساخت`);
  }
}

function portfolioScore(ownerId, ownerMap){
  let score = 0;
  BOARD.forEach((c,i) => {
    if (ownerMap[i] === ownerId){
      const val = c.mortgaged ? (c.price || 0) * 0.5 : (c.price || 0);
      score += val;
    }
  });
  const grp = {};
  BOARD.forEach((c,i) => {
    if (c.t === 'prop'){
      if (!grp[c.group]) grp[c.group] = { total:0, count:0, owned:0 };
      grp[c.group].total += c.price;
      grp[c.group].count++;
      if (ownerMap[i] === ownerId) grp[c.group].owned++;
    }
  });
  Object.values(grp).forEach(g => {
    if (g.owned === g.count) score += g.total * 0.9;
  });
  const rr = BOARD.filter((c,i) => c.t === 'rr' && ownerMap[i] === ownerId).length;
  score += rr * 55;
  if (rr === 4) score += 110;
  const ut = BOARD.filter((c,i) => c.t === 'utility' && ownerMap[i] === ownerId).length;
  score += ut * 45;
  if (ut === 2) score += 70;
  return score;
}

function countCompleteGroups(ownerId, ownerMap){
  let n = 0;
  const groups = {};
  BOARD.forEach((c,i) => {
    if (c.t === 'prop'){
      if (!groups[c.group]) groups[c.group] = { count:0, owned:0 };
      groups[c.group].count++;
      if (ownerMap[i] === ownerId) groups[c.group].owned++;
    }
  });
  Object.values(groups).forEach(g => { if (g.owned === g.count) n++; });
  if (BOARD.filter((c,i) => c.t === 'rr' && ownerMap[i] === ownerId).length === 4) n++;
  if (BOARD.filter((c,i) => c.t === 'utility' && ownerMap[i] === ownerId).length === 2) n++;
  return n;
}

function botEvalTrade(bot, other, botGives, botGets, botGivesMoney, botGetsMoney, botGivesCard, botGetsCard){
  if (botGivesMoney > bot.money || botGetsMoney > other.money){
    return { accept:false, reason:'پول کافی نیست' };
  }
  if (botGivesCard && !bot.jailFreeCards.length){
    return { accept:false, reason:'کارت آزادی برای معامله ندارد' };
  }
  if (botGetsCard && !other.jailFreeCards.length){
    return { accept:false, reason:'کارت آزادی برای معامله ندارد' };
  }
  for (const pos of botGives){
    if (BOARD[pos].owner !== bot.id || (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0)){
      return { accept:false, reason:'ملک قابل معامله نیست' };
    }
  }
  for (const pos of botGets){
    if (BOARD[pos].owner !== other.id || (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0)){
      return { accept:false, reason:'ملک قابل معامله نیست' };
    }
  }

  const before = BOARD.map(c => c.owner);
  const after = before.slice();
  botGives.forEach(i => { after[i] = other.id; });
  botGets.forEach(i => { after[i] = bot.id; });

  const botMoneyAfter = bot.money - botGivesMoney + botGetsMoney;
  const uBefore = portfolioScore(bot.id, before) + bot.money * 0.85 - portfolioScore(other.id, before) * 0.55;
  const uAfter  = portfolioScore(bot.id, after)  + botMoneyAfter * 0.85 - portfolioScore(other.id, after) * 0.55;

  let delta = uAfter - uBefore;
  if (botGetsCard) delta += 55;
  if (botGivesCard) delta -= 55;
  if (botMoneyAfter < 80) delta -= (80 - botMoneyAfter) * 0.6;
  delta+=(rngBot()-.5)*[85,40,20,5][bot.level];

  const accept = delta > 0;
  let reason = 'ارزش معامله برای ربات به‌صرفه بود';
  if (!accept){
    const oppBefore = countCompleteGroups(other.id, before);
    const oppAfter = countCompleteGroups(other.id, after);
    if (oppAfter > oppBefore) reason = 'ربات نمی‌خواهد گروه کامل به شما بدهد';
    else reason = 'ارزش پیشنهادی برای ربات کافی نیست';
  }
  return { accept, reason, delta };
}

