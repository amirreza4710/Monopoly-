"""Fixed daily game, date boundaries, streak aggregation and vault failure recovery."""
import json
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import server, ROOT


def check(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    ev=page.evaluate
    assert ev("""()=>{
      const D=DailyTable
      if(D.today(Date.parse('2026-03-20T20:29:59Z'))!==20260320||
         D.today(Date.parse('2026-03-20T20:30:00Z'))!==20260321)return false
      const result=(daily,turns,wealth,won)=>({daily,turns,players:[{won,wealth}]})
      const h=[result(20251231,25,300,true),result(20260101,20,800,true),
        result(20260101,19,400,true),result(20260101,15,1000,false)]
      const r=D.record(h,20260101)
      return r.turns===19&&r.wealth===1000&&r.streak===2&&D.record(h,20260103).streak===0
    }""")
    assert not page.is_visible('#dailyTable')
    page.click('#guest')
    ev("useRules({...defaults,fair:false,cash:123,auction:false});el('seedInput').value='123'")
    page.click('#soloMode')
    page.click('#dailyTable')
    state='[G.seed,G.decks,G.players.map(p=>[p.style,p.money,p.mood]),snapshot().random]'
    initial=ev(state)
    assert ev("G.fairDice&&G.auctionEnabled&&G.seed===DailyTable.today()&&G.rules.limit===8&&G.rules.cash===1000")
    ev("G.turn=6;saveGame()")
    page.reload()
    page.click('#soloMode')
    page.click('#dailyTable')
    assert ev("G.turn===6&&matchReport.daily===G.seed")
    ev("finishMatch('پایان فوری');render()")
    assert ev('DailyTable.record(db.history).streak===0')
    ev('replayMatch()')
    assert ev(state)==initial
    ev("""()=>{
      storageBlocked=true;G.turn=32;G.round=8;G.current=3
      G.players[0].money=1999;G.phase='rolled';endTurn()
    }""")
    assert page.is_visible('#saveNotice')
    page.wait_for_selector('#board .story-preview:enabled')
    with page.expect_download() as download:
        page.click('#saveNotice button:last-child')
    backup=json.loads(download.value.path().read_text())
    assert ev('data=>!!verifyBackup(data)',backup)
    assert backup['data']['history'][ev('G.id')]['daily']==initial[0]
    ev('storageBlocked=false;retrySave()')
    page.reload()
    page.click('#guest')
    assert ev('DailyTable.record(db.history)')==dict(wealth=1999,turns=32,streak=1)
    page.click('#soloMode')
    assert '۱٬۹۹۹' in page.inner_text('#dailyRecord')
    ev("usePreset('solo');startGame()")
    assert ev('!matchReport.daily&&G.rules.end==="last"')
    assert not errors,errors
    print('PASS Tehran boundary, daily seed, resume, streak, record, backup, retry and isolation')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=CHROMIUM)
        check(b.new_page(viewport=dict(width=360,height=740),is_mobile=True,has_touch=True),f'http://127.0.0.1:{port}')
        b.close()
