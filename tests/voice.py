"""Loopback-only game with a mocked ASR and Chromium's artificial microphone."""
import os
import socket
from tempfile import TemporaryDirectory
from unittest.mock import patch
from playwright.sync_api import sync_playwright, expect
from rooms import server
from support import CHROMIUM


def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        return sock.getsockname()[1]


def start(page):
    page.evaluate("usePreset('solo');Settings.setSpeed(5);startGame();togglePanel(true);if(view3D)toggle3D()")


def enable(page):
    page.evaluate("openSettings();el('voiceCheck').click()")
    page.wait_for_selector("#voiceCard",state="attached")
    page.evaluate("closeSettings()")
    expect(page.locator('#tableMic')).to_be_visible()


def hold(page):
    mic=page.locator('#tableMic')
    box=mic.bounding_box()
    page.mouse.move(box['x']+22,box['y']+22)
    page.mouse.down()
    page.wait_for_selector('#tableMic[data-status=recording]',timeout=5000)
    page.wait_for_timeout(350)


def layout(page,active):
    page.wait_for_timeout(180)
    result=page.evaluate("""active=>{
       const rect=e=>e.getBoundingClientRect(), board=rect(el('board'))
       const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&
            Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)
       const mic=el('tableMic'), buttons=[...el('floatBtns').querySelectorAll('button')]
       if(!view3D && (board.left<0||board.right>innerWidth||board.top<0||board.bottom>innerHeight))return 'board'
       if(buttons.some(b=>overlap(rect(b),rect(view3D?el('gl3d'):el('board')))))return 'toolbar'
       if (!!mic!==active)return 'opt-in'
       if (mic) {
         const m=rect(mic),roll=rect(mic.parentNode.querySelector('.go'))
         if(m.width<44||m.height<44||overlap(m,roll)||!mic.contains(document.elementFromPoint(m.x+m.width/2,m.y+m.height/2)))return [m.toJSON(),roll.toJSON()]
       }
       return true
    }""",active)
    assert result is True,result


def run(browser,url):
    page=browser.new_page(viewport=dict(width=360,height=740))
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    calls=[]
    page.on('request',lambda r:calls.append(r.url) if '/voice/' in r.url or '/asr/' in r.url else None)
    page.add_init_script("""window.tracks=[];const media=navigator.mediaDevices;
      const capture=media.getUserMedia.bind(media);
      media.getUserMedia=async c=>{let stream=await capture(c);tracks.push(...stream.getTracks());return stream}""")
    page.route('**/asr/ready',lambda r:r.fulfill(body='ready'))
    pending=[]
    page.route('**/asr/transcribe?profile=monopoly',lambda r:pending.append(r))
    page.goto(url)
    start(page)
    for enabled in [False,True]:
        if enabled:
            enable(page)
        for w,h in [(360,740),(390,844),(430,932),(1440,900)]:
            page.set_viewport_size(dict(width=w,height=h))
            for three in [False,True]:
                page.evaluate("three=>{if(view3D!==three)toggle3D();fitBoard()}",three)
                if three:
                    page.wait_for_selector('#gl3d:visible')
                    page.evaluate('cancelAnimationFrame(gl.frame)')
                layout(page,enabled)
            page.evaluate('toggle3D()')
            print('PASS layout',w,enabled)
        if not enabled:
            assert not calls
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(300)
    def request():
        hold(page)
        page.mouse.up()
        for _ in range(80):
            if pending:break
            page.wait_for_timeout(30)
        assert pending,errors
        route=pending.pop()
        data=route.request.post_data_buffer
        assert 9600<=len(data)<=192000 and not any(data[:4800]) and not any(data[-11200:])
        assert page.evaluate("tracks.every(t=>t.readyState==='ended')")
        return route
    def respond(intent,flag=False):
        request().fulfill(json=dict(intent=intent,requires_confirmation=flag,confidence=None))
        page.wait_for_timeout(150)
    respond('OPEN_PANEL')
    assert page.evaluate("!el('app').classList.contains('panel-hidden')")
    respond('CLOSE_PANEL')
    assert page.evaluate("el('app').classList.contains('panel-hidden')")
    hold(page)
    page.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    page.mouse.up()
    assert page.evaluate("tracks.every(t=>t.readyState==='ended')&&!el('tableMic')")
    page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    respond('FINISH_NOW')
    assert not page.evaluate('G.over')
    respond('ROLL_DICE',True)
    expect(page.locator('#voiceCard')).to_be_visible()
    page.locator('#voiceCard .sec').click()
    hold(page)
    page.evaluate('showHotseatGate(0)')
    page.mouse.up()
    assert page.evaluate("tracks.every(t=>t.readyState==='ended')&&!el('voiceCard').open&&!el('tableMic')")
    page.evaluate("confirmHotseat()")
    delayed=request()
    page.evaluate('G.turn++; render()')
    delayed.fulfill(json=dict(intent='ROLL_DICE',requires_confirmation=False))
    page.wait_for_timeout(200)
    assert page.evaluate("G.phase==='idle'&&!G.animating")
    page.evaluate("G.players[0].pos=3;landOn(G.players[0]);render();focus5(3)")
    respond('BUY_PROPERTY')
    card=page.locator('#voiceCard')
    expect(card).to_contain_text('۶۰ هزار تومان')
    assert page.evaluate('BOARD[3].owner==null')
    page.locator('#voiceCard .sec').click()
    respond('START_AUCTION')
    expect(card).to_contain_text('۶۰ هزار تومان')
    assert page.evaluate('!G.auction')
    page.locator('#voiceCard .go').click()
    respond('PASS_BID')
    expect(card).to_contain_text('۱۰ هزار تومان')
    page.locator('#voiceCard .sec').click()
    page.evaluate("resetFocus();hideAuctionModal();G.auction=null;G.players[0].pos=3;landOn(G.players[0]);render();focus5(3)")
    respond('BUY_PROPERTY')
    page.locator('#voiceCard .go').click()
    assert page.evaluate('BOARD[3].owner===0')
    page.evaluate('G.card=null;G.phase="rolled";render()')
    respond('END_TURN')
    expect(card).to_be_visible()
    page.evaluate("G.current=1;render()")
    expect(card).not_to_be_visible()
    expect(page.locator('#tableMic')).to_have_count(0)
    page.evaluate("G.current=0;G.phase='idle';render()")
    late=request()
    page.evaluate("finishMatch('پایان آزمایشی');render()")
    late.fulfill(json=dict(intent='ROLL_DICE',requires_confirmation=False))
    page.wait_for_timeout(100)
    assert page.evaluate("G.over&&!el('tableMic')&&!el('voiceCard').open")
    page.reload()
    start(page)
    enable(page)
    for event in ['pointercancel','blur']:
        hold(page)
        page.evaluate("event=>(event==='blur'?window:el('tableMic')).dispatchEvent(new Event(event))",event)
        page.mouse.up()
        assert page.evaluate("tracks.every(t=>t.readyState==='ended')")
        assert not pending
    late=request()
    page.evaluate("exitNet()")
    late.fulfill(json=dict(intent='ROLL_DICE',requires_confirmation=False))
    page.wait_for_timeout(100)
    assert page.evaluate("G.phase==='idle'&&!G.animating")
    for status in [503,429,None]:
        route=request()
        if status:
            route.fulfill(status=status)
        expect(page.locator('#tableMic')).to_have_count(0,timeout=7000)
        expect(page.locator('#toast')).to_contain_text('دکمه')
        if not status:
            route.fulfill(json=dict(intent='ROLL_DICE',requires_confirmation=False))
        enable(page)
    hold(page)
    page.evaluate("dispatchEvent(new Event('offline'))")
    page.mouse.up()
    assert page.evaluate("tracks.every(t=>t.readyState==='ended')")
    expect(page.locator('#toast')).to_contain_text('اینترنت')
    enable(page)
    page.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('','NotAllowedError')}}")
    page.locator('#tableMic').click()
    expect(page.locator('#toast')).to_contain_text('مجوز')
    expect(page.locator('#tableMic')).to_have_count(0)
    page.unroute('**/asr/ready')
    page.route('**/asr/ready',lambda r:r.fulfill(status=503))
    page.evaluate("openSettings();el('voiceCheck').click()")
    expect(page.locator('#voiceCheck')).not_to_be_checked()
    expect(page.locator('#tableMic')).to_have_count(0)
    assert not errors,errors
    page.close()
    print('PASS privacy, stale replies, economic confirmation, network fallback')


if __name__=='__main__':
    with sync_playwright() as pw,TemporaryDirectory() as db:
        browser=pw.chromium.launch(executable_path=CHROMIUM,args=['--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        port=free_port()
        url=f'http://127.0.0.1:{port}'
        for enabled,base in [('false',url),('true','https://example.org/;bad'),('true','')]:
            with patch.dict(os.environ,ASR_ENABLED=enabled,ASR_SERVICE_URL=base),server(db,port):
                page=browser.new_page()
                calls=[]
                page.on('request',lambda r:calls.append(r.url) if '/voice/' in r.url or '/asr/' in r.url else None)
                assert "connect-src 'self';" in page.goto(url).headers['content-security-policy']
                assert page.locator('#voiceCheck').count()==0
                start(page)
                assert not calls and not page.locator('#tableMic').count()
                assert page.request.get(url+'/voice/controller.js').status==404
                page.close()
        with patch.dict(os.environ,ASR_ENABLED='true',ASR_SERVICE_URL=url+'/asr'),server(db,port):
            run(browser,url)
        browser.close()
