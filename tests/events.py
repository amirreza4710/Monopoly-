"""Exercise actual tile/card resolution with the panel hidden, using isolated matches."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright, expect
from rooms import server, ROOT


def board(page, width, height, three):
    ev=page.evaluate
    page.set_viewport_size(dict(width=width,height=height))
    page.emulate_media(reduced_motion='reduce' if width==360 else 'no-preference')
    ev("""three=>{
        usePreset('solo');Settings.setSpeed(5);startGame();togglePanel(true)
        if(view3D!==three)toggle3D()
    }""",three)
    if three:
        page.wait_for_selector('#gl3d:visible')
        page.click('#cameraBar [onclick="resetCamera()"]',timeout=25000)
        # Exercise a live WebGL frame first, including a real hit test on the notice.
        assert ev("""async()=>{
          const p=G.players[0],frame=gl.frame
          p.pos=7;G.decks.chance=[CHANCE[5]];landOn(p)
          await Promise.resolve()
          gl.az+=0.16;fitGL()
          await new Promise(requestAnimationFrame)
          const c=el('eventCard'),r=c.getBoundingClientRect()
          const visible=gl.frame!==frame && c.innerText.includes('+۲۰۰') &&
            c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
          c.click()
          return visible
        }""")
        # Keep a rendered camera frame while testing the DOM layer on software WebGL.
        ev('cancelAnimationFrame(gl.frame);gl.renderer.render(gl.scene,gl.camera)')
    assert ev('el("app").classList.contains("panel-hidden")')
    card=page.locator('#eventCard')
    def event(*parts,short=False):
        expect(card).to_be_visible()
        assert all(part in card.inner_text() for part in parts),card.inner_text()
        assert ev("""()=>{const c=el('eventCard'),r=c.getBoundingClientRect()
          return [r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
            c.classList.contains('compact-event')]}""")==[True,short]
        if width==360:
            assert ev("getComputedStyle(el('eventCard')).animationName==='none'")
        assert ev("""()=>{const c=el('eventCard'),r=c.getBoundingClientRect()
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(!c.contains(hit))return false
          hit.click();return true}""")
    ev("""()=>{const p=G.players[0];p.pos=7;G.decks.chance=[CHANCE[10]];landOn(p);focusLanding(p)}""")
    event('شانس','۳ خانه','مالیات')
    event('مالیات','−۲۰۰')
    assert ev("G.log.some(m=>m.includes('مالیات')) && !el('eventCard')")
    ev("""()=>{const b=G.players[1];b.pos=2;G.decks.cc=[CC[12]];landOn(b)}""")
    event('صندوق همیاری','پریسا','شروع',short=True)
    event('شروع','+۲۰۰',short=True)
    ev("""()=>{const p=G.players[0];p.pos=30;landOn(p);payToLeaveJail()}""")
    event('انتقال به زندان')
    event('وثیقه','آزادی','−۵۰')
    ev("""async()=>{const p=G.players[0];Settings.setSpeed(2);p.pos=39
        await animateMove(p,2,1,animGen)}""")
    event('عبور','+۲۰۰')
    ev("""async()=>{const p=G.players[0];p.pos=39;await animateMove(p,1,1,animGen);landOn(p)}""")
    event('خانهٔ شروع','+۲۰۰')
    assert not ev("!!el('eventCard')")
    ev("""()=>{const p=G.players[0];p.pos=2;G.decks.cc=[CC[0]];landOn(p)}""")
    expect(card).to_contain_text('ارثیه')
    ev("showHotseatGate(0)")
    expect(card).to_have_count(0)
    expect(page.locator('#hotseatGate')).to_be_visible()
    page.click('.gate-btn')
    event('ارثیه','+۲۰۰')
    ev('newGame()')
    assert not ev("!!el('eventCard')")
    print('PASS',width,'3D' if three else '2D')


def all_cards(page):
    failures=page.evaluate("""async()=>{
      usePreset('solo');startGame();togglePanel(true)
      const missing=[]
      for(const [key,deck] of [['chance',CHANCE],['cc',CC]]){
        for(const card of deck){
          boardEvents.reset()
          const p=G.players[0]
          p.money=5000;p.jail=false;p.pos=key==='chance'?7:2
          G.decks[key]=[card]
          landOn(p)
          await Promise.resolve()
          const text=el('eventCard')?.innerText
          if(!text||text.includes('undefined')||!el('eventCard').querySelector('strong').textContent)missing.push(card.id)
        }
      }
      boardEvents.reset()
      return missing
    }""")
    assert not failures,failures
    page.evaluate("G.players[1].pos=20;Settings.setSpeed(1);landOn(G.players[1])")
    expect(page.locator('#eventCard')).to_contain_text('استراحت')
    expect(page.locator('#eventCard')).to_have_count(0,timeout=3500)
    page.evaluate("G.players[0].money=18;G.players[0].pos=38;landOn(G.players[0])")
    expect(page.locator('#eventCard')).to_contain_text('−۱۸')
    expect(page.locator('#eventCard')).to_contain_text('ورشکستگی')
    print('PASS all 36 cards, auto-dismiss and partial payment')


def online_events(browser, url, directory):
    """Two real clients. Force a chain only in this test's disposable SQLite room."""
    import sqlite3
    import json
    from pathlib import Path
    host=browser.new_page()
    guest=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    for page,name in [(host,'میزبان'),(guest,'بازیکن')]:
        page.goto(url)
        page.evaluate("""async name=>{
            await requestGame('register',{name,password:'only-local-tests'})
            netName=name;Settings.setSpeed(5)
        }""", name)
    code=host.evaluate("async()=> (await requestGame('create',{cap:2,rounds:10})).code")
    version=guest.evaluate("async code=>(await requestGame('join',{code})).version",code)
    host.evaluate("async data=>showNet(await requestGame('start',data))",dict(code=code,version=version))
    guest.evaluate("async code=>showNet(await requestGame('poll',{code}))",code)
    for page in [host,guest]:
        page.evaluate('togglePanel(true)')
    with sqlite3.connect(Path(directory)/'game.sqlite') as conn:
        save=json.loads(conn.execute('SELECT save FROM rooms WHERE code=?',(code,)).fetchone()[0])
        state=save['state']
        state['players'][0]['diceBag']=[[3,4]]
        state['decks']['chance']=[next(c for c in state['decks']['chance'] if c['id']=='c11')]
        conn.execute('UPDATE rooms SET save=? WHERE code=?',(json.dumps(save),code))
    host.evaluate("async()=>{await sendNet('doRoll');await sendNet('endTurn')}")
    expect(host.locator('#eventCard')).to_contain_text('شما')
    # A single poll covers both versions. The sender must still be player zero.
    guest.evaluate("async()=>showNet(await requestGame('poll',{code:online.code,version:online.version}))")
    expect(guest.locator('#eventCard.compact-event')).to_contain_text('رقیب')
    expect(guest.locator('#eventCard')).to_contain_text('میزبان')
    guest.tap('#eventCard')
    expect(guest.locator('#eventCard')).to_contain_text('−۲۰۰')
    guest.tap('#eventCard')
    guest.evaluate("showNet(structuredClone(online))")
    expect(guest.locator('#eventCard')).to_have_count(0)
    host.close()
    guest.close()
    print('PASS two-client delivery, skipped poll, original actor and deduplication')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROMIUM,args=['--enable-unsafe-swiftshader'])
        online_events(browser,f'http://127.0.0.1:{port}',db)
        errors=[]
        for width,height in [(360,740),(390,844),(430,932),(1280,800)]:
            page=browser.new_page(is_mobile=width<600,has_touch=width<600)
            page.set_default_timeout(10000)
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.goto(f'http://127.0.0.1:{port}/')
            for three in [False,True]:
                board(page,width,height,three)
            if width==360:all_cards(page)
            page.close()
        assert not errors,errors
        browser.close()
