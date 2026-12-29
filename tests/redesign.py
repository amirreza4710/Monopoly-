"""Presentation, input and deterministic gameplay checks. Uses isolated SQLite."""
import socket
from tempfile import TemporaryDirectory

from support import CHROMIUM
from playwright.sync_api import expect, sync_playwright
from rooms import ROOT, server

# Recorded on b2c69ae before visual and timing changes.
ROLLS = '53 34 12 14 33 11 45 43 13 52 46 62 65 63 44 42 24 36 64 22 16 51 15 31 25 23 66 32 41 21 56 55 61 54 35 26'


def luminance(rgb):
    if len(rgb)==4: rgb="#"+"".join(c*2 for c in rgb[1:])
    def linear(x):
        n = int(x, 16) / 255
        return n / 12.92 if n <= .04045 else ((n + .055) / 1.055) ** 2.4
    return sum(linear(rgb[i:i+2]) * w for i, w in zip((1, 3, 5), (.2126, .7152, .0722)))


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.contexts=[]
        if(window.AudioContext)window.AudioContext=class extends AudioContext{
            constructor(){super();contexts.push(this)}
        }""")
    page.goto(url)
    ev = page.evaluate
    page.emulate_media(color_scheme='dark')
    expect(page.locator('html')).to_have_attribute('data-theme', 'night')
    page.emulate_media(color_scheme='light')
    expect(page.locator('html')).to_have_attribute('data-theme', 'light')
    for theme in ['night','light','classic','neon','ocean']:
        ev('t=>Settings.setTheme(t)',theme)
        for a,b in [('text','panel-bg'),('muted','panel-bg'),('accent','accent-ink'),('cell-text','cell-bg'),('gold','panel-bg')]:
            pair=ev("keys=>keys.map(key=>cssVar('--'+key))",[a,b])
            l,h=sorted(map(luminance,pair))
            assert (h+.05)/(l+.05)>=4.5,(theme,a,b,pair)
    page.reload()
    assert ev("Settings.theme") == 'ocean'
    ev("Settings.setTheme('auto')")
    assert ev("fmt(1000)")=='۱٬۰۰۰'
    print('PASS themes, contrast, numbers')
    page.click('#guest')
    page.click('#groupMode')
    page.click('#plusHuman')
    page.click('#minusHuman')
    assert ev('humanCount()===2 && el("minusHuman").disabled')
    page.click('#addBot')
    assert ev("el('botCount').textContent==='۱'")
    page.click('#minusBot')
    assert ev('humanCount()===2 && el("minusBot").disabled')
    assert ev('async()=> (await document.fonts.load("24px Lalezar","مونوپولی")).length>0')
    page.click('.cover-settings')
    page.click('#settingsModal [aria-label="بستن"]')
    ev("usePreset('solo');el('seedInput').value='21314';startGame()")
    assert ev("""()=>[Array.from({length:36},()=>rollDiceFor(G.players[0]).join('')).join(' '),
        rngGame.state(),rngBot.state()]""")==[ROLLS,1824010827,2022579941]
    for w,h in [(360,740),(390,844),(430,932),(844,390),(768,1024),(1440,900)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(200)
        assert ev("""()=>{const r=el('board').getBoundingClientRect()
          const button=document.querySelector('#panel .buttons .go')
          return r.width<=innerWidth && r.height<=innerHeight && button.offsetHeight>=52 &&
            el('panel').scrollWidth<=el('panel').clientWidth+1}"""),w
    print('PASS 6 layouts and original seeded sequence')
    page.set_viewport_size(dict(width=360,height=740))
    page.emulate_media(reduced_motion='reduce')
    ev("Settings.setSpeed(1);startGame()")
    for i in range(40):
        assert ev("""i=>{onCellClick(i); const c=BOARD[i],card=document.querySelector('.pcard')
            const ok=card?.innerText.includes(c.name)&&(!c.price||card.innerText.includes(fmt(c.price)))
            closeCard();return ok}""",i),i
    page.click('#panel [aria-label=صدا]')
    assert not ev('soundOn')
    page.click('#panel [aria-label=صدا]')
    assert ev('soundOn && contexts.length===1')
    page.click('#panel .buttons .go')
    page.wait_for_selector('#focusBuy .buy')
    assert ev("G.pending.pos===8 && Motion.reduced.matches")
    page.click('#focusBuy .buy')
    assert ev('BOARD[8].owner===0 && G.players[0].money===1400')
    page.click('#panel .buttons [onclick="endTurn()"]')
    page.wait_for_function('()=>G.players[1].stats.rolls>0')
    ev("newGame();usePreset('all-humans');startGame()")
    assert ev("el('app').inert && G.paused")
    page.click('.gate-btn')
    assert ev("!el('app').inert && !G.paused")
    page.click('#panel .buttons .go')
    page.wait_for_selector('#focusBuy .buy')
    page.click('#focusBuy .sec')
    page.wait_for_selector('#auctionBid')
    page.fill('#auctionBid','100')
    page.click('#auctionModal .buy')
    page.click('#auctionModal [onclick="passBid()"]')
    assert ev('!G.auction && BOARD[8].owner===0')
    print('PASS 40 property cards, sound, bot, hotseat, buy, auction')
    ev("finishNow()")
    expect(page.locator('#keepPlaying')).to_be_focused()
    page.click('#keepPlaying')
    assert not ev('G.over')
    page.click('#panel .finish-now')
    page.click('#finishDialog .finish-now')
    page.click('#panel [onclick="replayMatch(true)"]')
    assert ev("G.fastEnd && G.players[0].money===1000 && G.rentMult===1.5")
    page.click('.gate-btn')
    ev('storageBlocked=true;saveGame()')
    expect(page.locator('#saveNotice')).to_be_visible()
    with page.expect_download() as download:
        page.click('#saveNotice button:last-child')
    import json
    data=json.loads(download.value.path().read_text())['data']
    assert ev('G.id') in data['games']
    ev('storageBlocked=false;retrySave()')
    expect(page.locator('#saveNotice')).to_be_hidden()
    assert not errors, errors
    print('PASS confirmation, replay, emergency backup and retry')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db, server(db,port), sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROMIUM)
        page=browser.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
        page.set_default_timeout(12000)
        check(page,f'http://127.0.0.1:{port}')
        browser.close()
