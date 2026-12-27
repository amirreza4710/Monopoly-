"""Exercise a real local service with an isolated temporary SQLite database."""
import os
import socket
import subprocess
import time
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


@contextmanager
def server(directory, port):
    env = dict(os.environ, LOCAL_TEST='1', DATA_DIR=directory, PORT=str(port))
    proc = subprocess.Popen(['node', 'server.cjs'], cwd=ROOT, env=env)
    try:
        for _ in range(100):
            if proc.poll() is not None:
                raise RuntimeError('local server exited')
            try:
                with socket.create_connection(('127.0.0.1', port), timeout=.1):
                    break
            except OSError:
                time.sleep(.05)
        else:
            raise TimeoutError('local server did not start')
        yield
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def main():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    url = f'http://127.0.0.1:{port}'
    with TemporaryDirectory(dir=ROOT.parent) as db, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
        host = browser.new_page(viewport={'width': 360, 'height': 740}, is_mobile=True, has_touch=True)
        guest = browser.new_page()
        host.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin=url)
        host.add_init_script("Object.defineProperty(navigator, 'share', {value: undefined})")
        for page in (host, guest):
            page.set_default_timeout(8000)
        with server(db, port):
            for page, name in [(host, 'میزبان'), (guest, 'بازیکن')]:
                page.goto(url)
                page.click('#onlineBtn')
                page.get_by_text('ساخت حساب جدید', exact=True).click()
                page.fill('[name=name]', name)
                for key in ('password', 'repeat'):
                    page.fill(f'[name={key}]', 'local-test-only')
                page.click('.net form button')
                page.wait_for_selector('input[name=code]')
            host.get_by_text('＋ ساخت اتاق خصوصی', exact=True).click()
            host.click('.net form button')
            code = host.inner_text('#inviteCode')
            host.tap('#shareRoom')
            expect(host.locator('#inviteStatus')).to_contain_text('کپی شدند')
            message = host.evaluate('navigator.clipboard.readText()')
            link = message.splitlines()[-1]
            assert code in message.splitlines()[1] and link == f'{url}/#invite={code}'
            guest.goto(link)
            guest.locator('input[name=code]').wait_for()
            expect(guest.locator('input[name=code]')).to_have_value(code)
            guest.click('.net form button')
            assert guest.inner_text('#inviteCode') == code
            host.get_by_text('شروع مسابقه', exact=True).click()
            for page in (host, guest):
                page.wait_for_selector('.onlineTag')
            assert host.evaluate('G.players.length') == 2
        with server(db, port):
            guest.reload()
            guest.click('#onlineBtn')
            guest.click('.net .recent button')
            guest.wait_for_selector('.onlineTag')
            assert guest.evaluate('online.code') == code
            expect(guest.get_by_role('button', name='پایان فوری بازی')).to_have_count(0)
            finish = host.get_by_role('button', name='پایان فوری بازی')
            expect(finish).to_be_in_viewport()
            host.once('dialog', lambda dialog: dialog.dismiss())
            finish.tap()
            assert not host.evaluate('G.over')
            host.once('dialog', lambda dialog: dialog.accept())
            finish.tap()
            for page in (host, guest):
                expect(page.locator('#panel .hub')).to_contain_text('پایان فوری')
                assert page.evaluate('G.over && G.winners.length === 2')
            guest.reload()
            guest.click('#onlineBtn')
            expect(guest.locator('.net .recent')).to_contain_text('نتیجه')
            guest.click('.net .recent button')
            expect(guest.locator('#panel .hub')).to_contain_text('پایان فوری')

            host.goto(url + '/')
            host.get_by_text('تنظیمات و ترکیب‌های آماده', exact=True).click()
            host.get_by_text('۱ انسان + ۲ ربات', exact=True).click()
            host.get_by_text('شروع بازی', exact=True).click()
            expect(finish).to_be_in_viewport()
            host.once('dialog', lambda dialog: dialog.accept())
            finish.tap()
            expect(host.locator('#panel .hub')).to_contain_text('پایان فوری')
            assert host.evaluate('db.history[G.id].reason === G.finish && !db.games[G.id]')
        browser.close()
        print('PASS: invite, join, start, restart, resume, finish online and local')


if __name__ == '__main__':
    main()
