"""End-to-end touch and desktop checks with isolated users and local game saves."""
import json
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright, expect
from rooms import server, ROOT


def check(browser, url, width, height):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=height), is_mobile=touch,
                            has_touch=touch, color_scheme='dark' if width <= 390 else 'light')
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    hit = page.tap if touch else page.click
    ev = page.evaluate
    page.add_init_script("""window.pulses=[];window.starts=0;
        Object.defineProperty(navigator,'vibrate',{value:ms=>{pulses.push(ms);return true},configurable:true})
        const start=AudioScheduledSourceNode.prototype.start
        AudioScheduledSourceNode.prototype.start=function(...args){starts++;return start.apply(this,args)}
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){
            if(window.quota && k==='mono.local.5')throw new DOMException('Full','QuotaExceededError')
            return write.call(this,k,v)
        }""")
    page.goto(url)
    user = 'player'+str(width)
    for signup in (True, False):
        hit('#signUp' if signup else '#signIn')
        page.fill('.net [name=name]',user)
        page.fill('.net [name=password]','test-local-only')
        if signup:
            page.fill('.net [name=repeat]','test-local-only')
        hit('.net form button')
        expect(page.locator('#modeTitle')).to_contain_text(user)
        expect(page.locator('#modes button:visible')).to_have_count(3)
        if signup:
            hit('#accountBtn')
            expect(page.locator('#library .nav5 button')).to_have_count(3)
            hit('#accountAction')
            expect(page.locator('#entry')).to_be_visible()

    hit('.cover-settings')
    assert ev(r"""()=>!/[\p{Extended_Pictographic}\uFE0F]/u.test(el('settingsModal').innerText)""")
    assert ev("()=>el('settingsModal').querySelectorAll('.settings-label .glyph').length===6")
    hit('#hapticRow .switch-track')
    hit('#settingsModal label:has(#setSound) .switch-track')
    ev("starts=0;TableAudio.play('buy')")
    assert ev('!soundOn && starts===0 && pulses.join() === "14"')
    hit('#settingsModal [aria-label=بستن]')
    page.reload()
    expect(page.locator('#modes')).to_be_visible()
    hit('.cover-settings')
    assert ev('!el("setSound").checked && el("hapticCheck").checked')
    hit('#hapticRow .switch-track')
    hit('#settingsModal label:has(#setSound) .switch-track')
    page.wait_for_timeout(200)
    ev("TableAudio.play('auction')")
    assert ev('soundOn && starts>0 && pulses.length===0')
    hit('#settingsModal [aria-label=بستن]')
    hit('#onlineBtn')
    hit('#joinChoice')
    expect(page.locator('#joinForm input')).to_be_visible()
    hit('#sheet5 [aria-label=بستن]')
    hit('#soloMode')
    for selector in ['#plusHuman','#minusHuman','#handoffOption','#seedInput']:
        expect(page.locator(selector)).to_be_hidden()
    hit('#quickPace')
    assert ev("el('fastEndChk').checked && el('paceHint').innerText.includes('۱٬۰۰۰')")
    hit('#normalPace')
    assert ev('!el("fastEndChk").checked')
    hit('#quickPace')
    hit('#customize')
    hit('#advancedRules summary')
    expect(page.locator('#seedInput')).to_be_visible()
    assert not page.locator('#editor .bot-toggle, #addHuman, .presets').count()
    expect(page.locator('#handoffOption')).to_be_hidden()
    hit('#pathBack')
    hit('#pathBack')
    hit('#groupMode')
    assert not ev('el("fastEndChk").checked')
    hit('#pathNext')
    expect(page.locator('#hotseatChk')).to_be_checked()
    expect(page.locator('#seedInput')).to_be_hidden()
    hit('#hotseatChk')
    hit('#pathBack')
    hit('#pathBack')
    hit('#groupMode')
    assert not ev('el("fastEndChk").checked')
    hit('#pathNext')
    expect(page.locator('#hotseatChk')).to_be_checked()
    hit('#editor .setup-buttons button:last-child')
    expect(page.locator('#hotseatGate')).to_be_visible()
    assert ev("el('app').inert && G.paused")
    hit('.gate-btn')
    ev("quota=true;saveGame()")
    with page.expect_download() as download:
        hit('#saveNotice button:last-child')
    data=json.loads(download.value.path().read_text())['data']
    assert ev('G.id') in data['games']
    ev('quota=false')
    hit('#saveNotice button:first-of-type')
    expect(page.locator('#saveNotice')).to_be_hidden()
    assert ev('!!JSON.parse(localStorage.getItem(vaultKey)).games[G.id]')
    hit('#panel .finish-now')
    expect(page.locator('#keepPlaying')).to_be_focused()
    hit('#keepPlaying')
    assert not ev('G.over')
    hit('#panel .finish-now')
    hit('#finishDialog .finish-now')
    assert ev('G.over')
    assert not errors,errors
    page.close()
    print('PASS',width,height)


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROMIUM)
        for w,h in [(360,740),(390,844),(430,932),(1440,900)]:
            check(browser,f'http://127.0.0.1:{port}',w,h)
        browser.close()
