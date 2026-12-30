"""Compare observable rules on identical snapshots in Chromium and Node."""

import json
import socket
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from support import CHROMIUM
from rooms import ROOT, server

NODE = """
const play=require('./game.cjs')
const {save,op,value}=JSON.parse(require('fs').readFileSync(0,'utf8'))
const a=save?.state.auction
play(['آرش','پریسا','کاوه'],0,save,a?a.order[a.turnIdx]:save?.state.current??0,{op,value})
 .then(s=>console.log(JSON.stringify(s)))
"""
BROWSER = """async ({save,op,value})=>{
  Object.assign(G,structuredClone(save.state))
  setRules(G.rules)
  rngGame=mulberry32(save.random)
  if(G.auction) G.auction.active=new Set(G.auction.active)
  save.board.forEach(([owner,houses,mortgaged],i)=>
      Object.assign(BOARD[i],{owner:owner??undefined,houses,mortgaged}))
  if(op==='submitBid') el('auctionBid').value=value
  await window[op](value)
  return JSON.parse(JSON.stringify({
    state:{...G,auction:G.auction?{...G.auction,active:[...G.auction.active]}:null},
    random:rngGame.state(),board:BOARD.map(c=>[c.owner??null,c.houses,!!c.mortgaged])
  }))
}"""


def online(step):
    return json.loads(
        subprocess.check_output(['node', '-e', NODE], cwd=ROOT, input=json.dumps(step).encode())
    )


def summary(snapshot):
    g = snapshot['state']
    return dict(
        board=snapshot['board'],
        random=snapshot['random'],
        players=[
            [
                p.get(k)
                for k in (
                    'pos',
                    'money',
                    'bankrupt',
                    'jail',
                    'jailTurns',
                    'diceBag',
                    'jailFreeCards',
                    'stats',
                )
            ]
            for p in g['players']
        ],
        **{
            k: g.get(k)
            for k in (
                'current',
                'turn',
                'round',
                'pot',
                'phase',
                'dice',
                'doubles',
                'over',
                'auction',
                'pending',
                'decks',
                'jailFreeHeld',
                'log',
                'winners',
                'lastPaid',
            )
        },
    )


ROLL = ('doRoll', False)
BUY = ('resolveBuy', False)
SKIP = ('resolveBuy', True)
PASS = ('passBid', None)
END = ('endTurn', None)


def compare(
    browser,
    url,
    case,
    pos,
    check,
    *,
    moves=(ROLL,),
    bag=((1, 2),),
    cash=1500,
    assets=None,
    card=None,
    jailed=None,
    rules=None,
    pot=0,
):
    save = online({})
    g = save['state']
    g.update(seed=742, pot=pot)
    save['random'] = 742
    g['rules'].update(rules or {})
    player = g['players'][0]
    player.update(pos=pos, money=cash, diceBag=bag)
    if jailed is not None:
        player.update(jail=True, jailTurns=jailed)
    for index, asset in (assets or {}).items():
        save['board'][index] = asset
    # A known stack order independent of the initial shuffle. Use real deck entries.
    for deck in g['decks'].values():
        deck.sort(key=lambda c: c['id'])
    if card:
        deck = g['decks']['chance' if card.startswith('c') else 'cc']
        chosen = next(c for c in deck if c['id'] == card)
        deck.remove(chosen)
        if moves[0][0] == 'useJailFreeCard':
            player['jailFreeCards'] = ['chance']
            g['jailFreeHeld']['chance'] = 0
        else:
            deck.append(chosen)

    page = browser.new_page()
    try:
        page.goto(url)
        page.evaluate("usePreset('solo');Settings.setSpeed(5);startGame();sleep=async()=>{}")
        for op, value in moves:
            step = dict(save=save, op=op, value=value)
            save = online(step)
            local = summary(page.evaluate(BROWSER, step))
            for k, v in summary(save).items():
                assert local[k] == v, (case, op, k, local[k], v)
        g = save['state']
        assert check(g['players'][0], g, save['board']), case
    finally:
        page.close()
    print('PASS', case)


def run(browser, url):
    names = set()

    def test(name, *args, **kwargs):
        assert name not in names
        names.add(name)
        compare(browser, url, name, *args, **kwargs)

    own = [0, 0, False]
    other = [1, 0, False]
    brown = {1: own, 3: own}
    test(
        'buy',
        0,
        lambda p, g, b: b[3][0] == 0 and p['money'] == 1440 and g['current'] == 1,
        moves=[ROLL, BUY, END],
    )
    test('tax', 1, lambda p, g, b: p['money'] == 1300)
    test('jail', 27, lambda p, g, b: p['jail'] and p['pos'] == 10)
    test(
        'auction',
        0,
        lambda p, g, b: b[3][0] == 0 and p['money'] == 1420,
        moves=[ROLL, SKIP, ('submitBid', 80), PASS, PASS],
    )
    test('bankruptcy', 1, lambda p, g, b: p['bankrupt'] and g['current'] == 1, cash=10)

    test(
        'fair refill',
        0,
        lambda p, g, b: len(p['diceBag']) == 35
        and len(set(map(tuple, p['diceBag'] + [g['dice']]))) == 36,
        bag=[],
    )
    test(
        'fair draw order',
        17,
        lambda p, g, b: p['diceBag'] == [[3, 6]] and g['dice'] == [1, 2],
        bag=[[3, 6], [1, 2]],
    )
    test(
        'three doubles',
        8,
        lambda p, g, b: p['jail'] and p['stats']['doubles'] == 3,
        bag=[[2, 2], [5, 5], [1, 1]],
        moves=[ROLL] * 3,
    )
    test('pass start', 38, lambda p, g, b: p['money'] == 1700 and p['pos'] == 1)
    test(
        'pot payout',
        17,
        lambda p, g, b: g['pot'] == 0 and p['money'] == 1680,
        pot=180,
        rules={'pot': True},
    )
    test(
        'bail',
        10,
        lambda p, g, b: not p['jail'] and p['money'] == 1450,
        jailed=1,
        moves=[('payToLeaveJail', None)],
    )
    test(
        'jail card',
        10,
        lambda p, g, b: not p['jail'] and not p['jailFreeCards'] and g['jailFreeHeld']['chance'] is None,
        jailed=1,
        card='c16',
        moves=[('useJailFreeCard', None)],
    )
    test('last jail attempt', 10, lambda p, g, b: p['money'] == 1450 and p['pos'] == 13, jailed=2)
    test(
        'mortgage',
        0,
        lambda p, g, b: b[1][2] and p['money'] == 1530,
        assets=brown,
        moves=[('mortgageProp', 1)],
    )
    test(
        'redeem',
        0,
        lambda p, g, b: not b[37][2] and p['money'] == 1482,
        assets={37: own},
        moves=[('mortgageProp', 37), ('unmortgageProp', 37)],
    )
    test(
        'build evenly',
        0,
        lambda p, g, b: b[1][1] == b[3][1] == 1 and p['money'] == 1400,
        assets=brown,
        moves=[('buildHouse', 1), ('buildHouse', 3)],
    )
    test(
        'hotel',
        0,
        lambda p, g, b: b[1][1] == 5 and p['stats']['hotel'],
        assets={1: [0, 4, False], 3: [0, 4, False]},
        moves=[('buildHouse', 1)],
    )
    test(
        'complete group rent',
        0,
        lambda p, g, b: p['money'] == 1492 and g['players'][1]['money'] == 1508,
        assets={1: other, 3: other},
    )
    test('mortgaged rent', 0, lambda p, g, b: p['money'] == 1500, assets={3: [1, 0, True]})
    test('hotel rent', 0, lambda p, g, b: p['money'] == 1050, assets={1: [1, 4, False], 3: [1, 5, False]})
    test('utility pair', 9, lambda p, g, b: p['money'] == 1470, assets={12: other, 28: other})
    test('chance back to tax', 4, lambda p, g, b: p['pos'] == 4 and p['money'] == 1300, card='c11')
    test(
        'chance no nested draw',
        33,
        lambda p, g, b: p['pos'] == 33 and p['stats']['cards'] == 1 and len(g['decks']['cc']) == 17,
        card='c11',
    )
    test(
        'chance airport double rent',
        4,
        lambda p, g, b: p['pos'] == 15 and p['money'] == 1450,
        card='c17',
        assets={15: other},
    )
    test(
        'chest utility multiplier',
        14,
        lambda p, g, b: p['pos'] == 28 and p['money'] == 1470,
        card='k17',
        assets={28: other},
    )
    test(
        'auction no sale',
        0,
        lambda p, g, b: b[3][0] is None and g['auction'] is None,
        moves=[ROLL, SKIP, PASS, PASS, PASS],
    )
    test(
        'auction counterbid',
        0,
        lambda p, g, b: b[3][0] == 1 and g['players'][1]['money'] == 1410,
        moves=[ROLL, SKIP, ('submitBid', 60), ('submitBid', 90), PASS, PASS],
    )
    test(
        'bankruptcy after liquidation',
        1,
        lambda p, g, b: p['bankrupt'] and g['lastPaid'] == 120 and b[1][0] is None and b[3][0] is None,
        assets={1: [0, 1, False], 3: [0, 1, False]},
        cash=10,
    )
    test(
        'bankruptcy to creditor',
        36,
        lambda p, g, b: p['bankrupt'] and b[1][0] == 1 and g['players'][1]['money'] == 1540,
        assets={1: own, 37: other, 39: other},
        cash=10,
    )
    test(
        'bankruptcy mid distribution',
        4,
        lambda p, g, b: p['bankrupt'] and [q['money'] for q in g['players']] == [0, 1550, 1520],
        card='c14',
        cash=70,
    )
    assert len(names) >= 25
    print('PASS parity scenarios:', len(names))


if __name__ == '__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    with TemporaryDirectory() as db, server(db, port), sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROMIUM)
        run(b, f'http://127.0.0.1:{port}')
        b.close()
