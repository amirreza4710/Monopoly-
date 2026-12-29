"""End-to-end Telegram sign-in using an isolated, test-only bot and site."""
import os, time, socket, hashlib, hmac
from urllib.parse import urlencode
from tempfile import TemporaryDirectory
from unittest.mock import patch
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import ROOT, server

token='local-only-test-key'
def signed(age=0):
    data={'auth_date':str(int(time.time())-age),'user':'{"id":12345,"first_name":"Ali"}','query_id':'local'}
    key=hmac.digest(b'WebAppData',token.encode(),'sha256')
    body='\n'.join(k+'='+v for k,v in sorted(data.items()))
    return urlencode(dict(data,hash=hmac.new(key,body.encode(),hashlib.sha256).hexdigest()))

with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url=f'http://127.0.0.1:{port}'
with TemporaryDirectory(dir=ROOT.parent) as db,patch.dict(os.environ,TELEGRAM_BOT_NAME='DemoTestBot',TELEGRAM_BOT_TOKEN=token),server(db,port),sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROMIUM)
    p=browser.new_page(viewport={'width':360,'height':740})
    p.set_default_timeout(10000)
    raw=signed()
    p.goto(url+'/telegram#'+urlencode({'tgWebAppData':raw}))
    assert '#' not in p.url and token not in p.content()
    p.click('#signIn')
    p.click('#tgLogin')
    p.wait_for_selector('#modes')
    alias=p.evaluate('netName')
    assert alias.startswith('بازیکن_') and 'Ali' not in alias
    p.evaluate("requestGame('logout')")
    attempt="v=>requestGame('telegram',{initData:v}).then(()=>200).catch(e=>e.status)"
    for invalid in [raw,signed(900),signed(10)+'&extra=1']:
        assert p.evaluate(attempt,invalid)==401
    assert p.evaluate(attempt,signed(20))==200
    assert p.evaluate("requestGame('me').then(r=>r.name)")==alias
    assert p.request.post(url+'/telegram/webhook',data={}).status==403
    for target,selector in [('daily','#dailyTable'),('solo','#soloPace'),('online','#joinChoice'),('profile','#sheet5')]:
        p.goto(url+'/telegram?go='+target)
        p.wait_for_selector(selector)
    browser.close()
print('PASS Telegram sign-in, session, routing and isolated account')
