"""Check the account screens on mobile against an isolated local server."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright, expect
from rooms import ROOT, server


def check(page, url):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url + '/#invite=ABC1234567')
    page.tap('#signIn')
    name = page.locator('.net [name=name]')
    password = page.locator('.net [name=password]')
    repeat = page.locator('.net [name=repeat]')
    submit = page.locator('.net form button')
    alert = page.locator('#netError')
    code = page.locator('.net [name=code]')
    signup = page.get_by_text('ساخت حساب جدید', exact=True)
    logout = page.locator('#sheet5').get_by_text('خروج از حساب', exact=True)
    signup.tap()
    name.fill('بازیکن_۱')
    password.fill('local-test-only')
    repeat.fill('local-mismatch')
    submit.tap()
    expect(alert).to_contain_text('تکرار رمز')
    repeat.fill('local-test-only')
    submit.tap()
    expect(code).to_have_value('ABC1234567')
    logout.tap()
    signup.tap()
    name.fill('بازیکن_۱')
    password.fill('local-test-only')
    repeat.fill('local-test-only')
    submit.tap()
    expect(alert).to_contain_text('قبلاً')
    page.get_by_text('قبلاً ثبت‌نام کرده‌ام', exact=True).tap()
    name.fill('بازیکن_۱')
    password.fill('incorrect-local')
    submit.tap()
    expect(alert).to_contain_text('درست نیست')
    password.fill('local-test-only')
    submit.tap()
    expect(code).to_have_value('ABC1234567')
    page.reload()
    page.tap('#onlineBtn')
    expect(code).to_have_value('ABC1234567')
    logout.tap()
    expect(name).to_be_visible()
    page.reload()
    page.tap('#signIn')
    expect(name).to_be_visible()
    assert not errors, errors
    print('PASS: mismatch, signup, duplicate, wrong password, login, reload, logout, invite')


if __name__ == '__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db, server(db, port), sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROMIUM)
        page = browser.new_page(viewport={'width': 360, 'height': 740}, is_mobile=True, has_touch=True)
        page.set_default_timeout(6000)
        check(page, f'http://127.0.0.1:{port}')
        browser.close()
