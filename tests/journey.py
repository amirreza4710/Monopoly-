"""Check both local routes and the public, account-free preview."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright, expect
from rooms import server, ROOT


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    expect(page.locator('#entry')).to_be_visible()
    expect(page.locator('#playerRows')).to_be_hidden()
    page.click('#guest')
    page.click('#soloMode')
    page.select_option('#levelAll', '3')
    page.click('#addBot')
    page.click('#customize')
    page.click('#pathBack')
    page.click('#pathNext')
    assert page.evaluate('G.players.length===4&&G.players.slice(1).every(p=>p.level===3)')
    page.evaluate('newGame()')
    page.click('#accountBtn')
    expect(page.locator('#resumeRow')).to_be_visible()
    page.click('#library [aria-label="بستن"]')
    page.click('#groupMode')
    page.click('#plusHuman')
    page.click('#pathNext')
    page.click('#editor .setup-buttons button:last-child')
    assert page.evaluate('G.players.length===3&&G.paused')
    assert not errors, errors
    print('PASS solo, skill, back, resume and group handoff')


def preview(page, url):
    requests = []
    page.on('request', lambda r: requests.append(r.url))
    page.route(url+'/', lambda route: route.fulfill(content_type='text/html; charset=utf-8',
        body=(ROOT/'public/index.html').read_text().replace('<html ', '<html data-preview ', 1)))
    page.goto(url+'/')
    page.click('#signUp')
    page.fill('#demoForm input', 'سارا')
    page.click('#demoForm button')
    expect(page.locator('#modeTitle')).to_contain_text('سارا')
    page.click('#onlineBtn')
    page.click('#joinChoice')
    page.fill('#joinForm input','ABC1234567')
    page.click('#joinForm button')
    expect(page.locator('#sheet5 strong')).to_contain_text('نمونه')
    page.click('#sheet5 .net button')
    page.click('[onclick="makeNet()"]')
    page.click('.net form button')
    expect(page.locator('#sheet5 strong')).to_contain_text('نمونه')
    assert not any(r.endswith('/api') for r in requests)
    print('PASS preview, both online demos and no API requests')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db, server(db,port), sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROMIUM)
        for test in (check,preview):
            page=browser.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
            page.set_default_timeout(15000)
            test(page,f'http://127.0.0.1:{port}')
            page.close()
        browser.close()
