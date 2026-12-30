"""Simulate the mobile Telegram bridge while using the actual room service."""
import os, socket
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import ROOT, server

with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url=f'http://127.0.0.1:{port}'
with TemporaryDirectory(dir=ROOT.parent) as db, patch.dict(os.environ,TELEGRAM_BOT_NAME='DemoTestBot'),server(db,port),sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROMIUM,args=["--enable-unsafe-swiftshader"])
    p=browser.new_page(viewport={'width':390,'height':810})
    p.set_default_timeout(10000)
    p.add_init_script('window.msg=[];window.TelegramWebviewProxy={postEvent:(k,v)=>msg.push([k,JSON.parse(v)])}')
    p.goto(url+'/')
    assert p.evaluate('msg')==[]
    p.goto(url+'/telegram?tgWebAppStartParam=room_abc1234567#tgWebAppData=demo')
    assert p.evaluate('msg.map(x=>x[0])')==['web_app_ready','web_app_expand']
    assert p.url==url+'/telegram#invite=ABC1234567'
    p.reload()
    assert p.inner_text('#entryTitle')=='به بازی دعوت شدی'
    assert p.evaluate('netName')==''
    assert p.evaluate("parseInvite('https://t.me/DemoTestBot?startapp=room_ABC1234567')")=='ABC1234567'
    assert not p.evaluate("parseInvite('https://t.me/OtherBot?startapp=room_ABC1234567')")
    p.goto(url+'/telegram?tgWebAppStartParam=bad')
    assert p.inner_text('#entryTitle')=='پای میز خوش اومدی'
    p.evaluate("""async()=>{netName=(await requestGame('register',{name:'tester',password:'test-only-pass'})).name;
        await openNet('create',{cap:2,rounds:0})}""")
    code=p.inner_text('#inviteCode')
    p.click('#shareRoom')
    event,data=p.evaluate('msg.at(-1)')
    assert event=='web_app_open_tg_link'
    query=parse_qs(urlparse(data['path_full']).query)
    assert query['url']==['https://t.me/DemoTestBot?startapp=room_'+code] and code in query['text'][0]
    android = browser.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    errors=[]
    android.on("pageerror",lambda e:errors.append(str(e)))
    android.add_init_script('window.msg=[];window.TelegramWebviewProxy={postEvent:k=>msg.push(k)}')
    def event(name,**data):
        android.evaluate("args=>Telegram.WebView.receiveEvent(...args)",[name,data])
    def launch(version):
        android.goto('about:blank')
        android.goto(url+'/telegram#tgWebAppPlatform=android&tgWebAppVersion='+version)
        return android.evaluate("msg")
    assert 'web_app_request_fullscreen' not in launch('7.10')
    android.evaluate("toggleFullscreen()")
    assert android.evaluate("msg.at(-1)")== 'web_app_expand'
    assert 'web_app_request_fullscreen' in launch('8.0')
    event('fullscreen_failed',error='UNSUPPORTED')
    assert android.evaluate("msg.filter(k=>k==='web_app_expand').length")==2
    android.evaluate("toggleFullscreen()")
    assert android.evaluate("msg.at(-1)")== 'web_app_request_fullscreen'
    event('fullscreen_changed',is_fullscreen=True)
    android.evaluate("toggleFullscreen()")
    assert android.evaluate("msg.at(-1)")== 'web_app_exit_fullscreen'
    event('fullscreen_changed',is_fullscreen=False)
    event('viewport_changed',height=510,is_state_stable=True)
    event('viewport_changed',height=315,is_state_stable=False)
    assert android.evaluate("document.body.clientHeight")==510
    android.evaluate("usePreset('solo');startGame();togglePanel(true);if(view3D)toggle3D()")
    event('fullscreen_changed',is_fullscreen=True)
    for w,h in [(360,740),(390,844),(430,932),(780,360)]:
        android.set_viewport_size(dict(width=w,height=h))
        android.wait_for_timeout(180)
        event('viewport_changed',height=h,is_state_stable=True)
        event('safe_area_changed',top=24,bottom=16,left=0,right=0)
        event('content_safe_area_changed',top=44,bottom=0,left=0,right=0)
        android.wait_for_timeout(200)
        android.evaluate('focus5(3)')
        android.wait_for_timeout(320)
        assert android.evaluate("""()=>{
          const rect=id=>el(id).getBoundingClientRect()
          const b=rect('board'), t=rect('floatBtns')
          return t.top>=68 && b.top>=t.bottom && b.left>=0 && b.right<=innerWidth &&
            b.bottom<=innerHeight-16 && getComputedStyle(el('boardWrap')).touchAction==='pan-x pan-y' &&
            getComputedStyle(el('board')).transform==='none'
        }"""),(w,h)
        android.evaluate('resetFocus()')
    android.evaluate("toggle3D()")
    android.wait_for_selector('#gl3d:visible',timeout=6000)
    android.evaluate("focus5(3)")
    android.wait_for_timeout(350)
    assert android.evaluate("""()=>{
      const canvas=el('gl3d'), r=canvas.getBoundingClientRect()
      return getComputedStyle(canvas).transform==='none' && gl.camera.zoom===1 &&
        r.top>=el('floatBtns').getBoundingClientRect().bottom && r.bottom<=innerHeight-16
    }""")
    android.evaluate("resetFocus();zoomCamera(1.12)")
    assert android.evaluate("gl.camera.zoom>1")
    android.evaluate("resetCamera()")
    assert android.evaluate("gl.camera.zoom===1")
    assert not errors, errors
    print('PASS Android Telegram fullscreen, fallback, stable viewport, safe areas and 2D/3D focus')
    browser.close()
print('PASS Telegram bridge, routing, explicit join and sharing')
