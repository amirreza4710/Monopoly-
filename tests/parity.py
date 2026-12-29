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
play(['آرش','پریسا','کاوه'],0,save,a?a.order[a.turnIdx]:0,{op,value})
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
    return json.loads(subprocess.check_output(['node','-e',NODE],cwd=ROOT,
                                             input=json.dumps(step).encode()))


def summary(snapshot):
    g = snapshot['state']
    return dict(board=snapshot['board'], random=snapshot['random'],
                players=[[p.get(k) for k in ('pos','money','bankrupt','jail','jailTurns','diceBag')]
                         for p in g['players']],
                **{k:g.get(k) for k in ('current','turn','round','pot','phase','dice','doubles',
                                         'over','auction','pending','decks')})


def compare(browser, url, case, position, actions, cash=1500):
    page = browser.new_page()
    page.goto(url)
    page.evaluate("usePreset('solo');Settings.setSpeed(5);startGame();sleep=async()=>{}")
    save = online({})
    save['random'] = 742
    save['state']['players'][0].update(pos=position, money=cash, diceBag=[[1,2]])
    for op,value in [('doRoll',False)]+actions:
        step=dict(save=save,op=op,value=value)
        save=online(step)
        local=summary(page.evaluate(BROWSER,step))
        for k,v in summary(save).items():
            assert local[k]==v,(case,op,k,local[k],v)
    page.close()
    print('PASS',case)


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory() as db, server(db,port), sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=CHROMIUM)
        url=f'http://127.0.0.1:{port}'
        compare(b,url,'buy',0,[('resolveBuy',False),('endTurn',None)])
        compare(b,url,'tax',1,[])
        compare(b,url,'jail',27,[])
        compare(b,url,'auction',0,[('resolveBuy',True),('submitBid',80),
                                   ('passBid',None),('passBid',None)])
        compare(b,url,'bankruptcy',1,[],10)
        b.close()
