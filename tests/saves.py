"""Manage local saves in an isolated mobile browser."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright, expect
from rooms import ROOT, server


def check(page, url):
    def button(label):
        return page.get_by_role('button', name=label, exact=True)

    page.goto(url)
    page.tap('#guest')
    page.tap('#accountBtn')
    button('پشتیبان‌گیری').tap()
    expect(page.locator('#sheet5 strong')).to_have_text('پشتیبان‌گیری و بازیابی')
    button('بستن').tap()
    for title in ('بازی اول', 'بازی دوم'):
        page.tap('#soloMode')
        page.tap('#customize')
        page.fill('#matchTitle', title)
        button('شروع بازی').tap()
        page.locator('#panel .bar5').get_by_text('خانه', exact=True).tap()

    page.reload()
    page.tap('#accountBtn')
    button('بازی‌های من').tap()
    cards = page.locator('.saved-game')
    expect(cards).to_have_count(2)
    assert page.evaluate('el("sheet5").scrollWidth <= el("sheet5").clientWidth')
    first = cards.filter(has_text='بازی اول')
    delete = first.get_by_role('button', name='حذف')
    page.once('dialog', lambda dialog: dialog.dismiss())
    delete.tap()
    expect(cards).to_have_count(2)
    page.once('dialog', lambda dialog: dialog.accept())
    delete.tap()
    expect(cards).to_have_count(1)
    page.reload()
    page.tap('#accountBtn')
    button('بازی‌های من').tap()
    expect(cards).to_have_count(1)
    expect(cards).to_contain_text('بازی دوم')
    button('ادامه بازی').tap()
    expect(page.locator('#panel .bar5')).to_be_visible()
    assert page.evaluate('G.title') == 'بازی دوم'
    print('PASS: backup, cancel, delete one save, reload, resume')


if __name__ == '__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db, server(db, port), sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROMIUM)
        page = browser.new_page(viewport={'width': 360, 'height': 740}, is_mobile=True, has_touch=True)
        page.set_default_timeout(5000)
        check(page, f'http://127.0.0.1:{port}')
        browser.close()
