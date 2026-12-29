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
    browser=pw.chromium.launch(executable_path=CHROMIUM)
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
    browser.close()
print('PASS Telegram bridge, routing, explicit join and sharing')
